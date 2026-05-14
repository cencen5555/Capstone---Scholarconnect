import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from '@react-native-picker/picker';
import { useRouter } from "expo-router";
import { adminService } from "../../lib/api";
import { useUser } from "../../hooks/useUser";
import ProfileModal from "../../Components/ProfileModal";
import GlobalSearch from "../../Components/GlobalSearch";

const { width } = Dimensions.get('window');

// Admin Theme - Dark Professional
const colors = {
    primary: '#2C3E50',
    primaryLight: '#34495E',
    primaryDark: '#1A252F',
    accent: '#E74C3C',
    accentLight: '#EC7063',
    secondary: '#3498DB',
    background: '#FFFFFF',
    backgroundLight: '#F8F9FA',
    backgroundDark: '#ECF0F1',
    text: '#2C3E50',
    textSecondary: '#7F8C8D',
    textMuted: '#95A5A6',
    border: '#BDC3C7',
    success: '#27AE60',
    error: '#E74C3C',
    warning: '#F39C12',
};

const ROLES = [
    { value: 'student', label: 'Student', color: '#3498DB' },
    { value: 'work_supervisor', label: 'Work Supervisor', color: '#9B59B6' },
    { value: 'student_welfare', label: 'Student Welfare', color: '#27AE60' },
    { value: 'finance_office', label: 'Finance Office', color: '#F39C12' },
    { value: 'dsf', label: 'DSF', color: '#E67E22' },
    { value: 'admin', label: 'Admin', color: '#E74C3C' },
    { value: 'sso', label: 'Student Success Office', color: '#6C63FF' },
];

const AdminDashboard = () => {
  const router = useRouter();
  const { user, userProfile, logout, refreshProfile } = useUser();
  const [activeTab, setActiveTab] = useState("overview");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Statistics
  const [statistics, setStatistics] = useState({
    users: { total_users: 0, students: 0, supervisors: 0, active_users: 0, pending_users: 0 },
    jobs: { total_jobs: 0, approved_jobs: 0, pending_jobs: 0 },
    contracts: { total_contracts: 0, active_contracts: 0, pending_contracts: 0 },
    recentActivities: []
  });

  // User Management
  const [users, setUsers] = useState([]);
  const [usersPagination, setUsersPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [usersFilter, setUsersFilter] = useState({ role: '', status: '', search: '' });
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userFormData, setUserFormData] = useState({
    email: '', password: '', fullName: '', role: 'student',
    studentId: '', major: '', department: '', phoneNumber: '', isApproved: true
  });
  const [isEditMode, setIsEditMode] = useState(false);

  // Pending Approvals
  const [pendingApprovals, setPendingApprovals] = useState({
    registrations: [], jobs: [], contracts: [], scholarships: [],
    totals: { total: 0 }
  });

  // Override Modal
  const [showOverrideModal, setShowOverrideModal] = useState(false);
  const [overrideItem, setOverrideItem] = useState(null);
  const [overrideReason, setOverrideReason] = useState('');

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditPagination, setAuditPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  // Password Reset
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [passwordUser, setPasswordUser] = useState(null);

  // Logout Confirmation Modal
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Custom Confirmation Modal
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData, setConfirmModalData] = useState({
    title: '',
    message: '',
    confirmText: 'Confirm',
    confirmStyle: 'primary',
    onConfirm: null,
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, approvalsRes] = await Promise.all([
        adminService.getStatistics(),
        adminService.getPendingApprovals()
      ]);
      setStatistics(statsRes || statistics);
      setPendingApprovals(approvalsRes || pendingApprovals);
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async (page = 1) => {
    try {
      const response = await adminService.getUsers({
        ...usersFilter,
        page,
        limit: 15
      });
      setUsers(response.users || []);
      setUsersPagination(response.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (error) {
      console.error("Error fetching users:", error);
      Alert.alert("Error", "Failed to load users");
    }
  };

  const fetchAuditLogs = async (page = 1) => {
    try {
      const response = await adminService.getAuditLogs({ page, limit: 20 });
      setAuditLogs(response.logs || []);
      setAuditPagination(response.pagination || { total: 0, page: 1, totalPages: 1 });
    } catch (error) {
      console.error("Error fetching audit logs:", error);
    }
  };

  const handleCreateUser = async () => {
    try {
      if (!userFormData.email || !userFormData.password || !userFormData.fullName) {
        Alert.alert("Error", "Email, password, and full name are required");
        return;
      }
      await adminService.createUser(userFormData);
      Alert.alert("Success", "User created successfully");
      setShowUserModal(false);
      resetUserForm();
      fetchUsers();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to create user");
    }
  };

  const handleUpdateUser = async () => {
    try {
      if (!selectedUser) return;
      const updateData = { ...userFormData };
      delete updateData.password; // Don't update password here
      await adminService.updateUser(selectedUser.id, updateData);
      Alert.alert("Success", "User updated successfully");
      setShowUserModal(false);
      resetUserForm();
      fetchUsers();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update user");
    }
  };

  const handleDeactivateUser = (userId) => {
    setConfirmModalData({
      title: 'Deactivate User',
      message: 'Are you sure you want to deactivate this user? They will not be able to log in.',
      confirmText: 'Deactivate',
      confirmStyle: 'danger',
      onConfirm: async () => {
        setShowConfirmModal(false);
        try {
          await adminService.deactivateUser(userId, "Deactivated by admin");
          Alert.alert("Success", "User deactivated successfully");
          fetchUsers();
        } catch (error) {
          Alert.alert("Error", error.message || "Failed to deactivate user");
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleReactivateUser = (userId) => {
    setConfirmModalData({
      title: 'Activate User',
      message: 'Are you sure you want to activate this user? They will be able to log in again.',
      confirmText: 'Activate',
      confirmStyle: 'success',
      onConfirm: async () => {
        setShowConfirmModal(false);
        try {
          await adminService.reactivateUser(userId);
          Alert.alert("Success", "User activated successfully");
          fetchUsers();
        } catch (error) {
          Alert.alert("Error", error.message || "Failed to activate user");
        }
      }
    });
    setShowConfirmModal(true);
  };

  const handleResetPassword = async () => {
    try {
      if (!newPassword || newPassword.length < 6) {
        Alert.alert("Error", "Password must be at least 6 characters");
        return;
      }
      await adminService.resetUserPassword(passwordUser.id, newPassword);
      Alert.alert("Success", "Password reset successfully");
      setShowPasswordModal(false);
      setNewPassword('');
      setPasswordUser(null);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to reset password");
    }
  };

  const handleOverrideApproval = async (action) => {
    try {
      if (!overrideReason.trim()) {
        Alert.alert("Error", "Reason is required for approval override");
        return;
      }
      await adminService.overrideApproval(
        overrideItem.type,
        overrideItem.id,
        action,
        overrideReason
      );
      Alert.alert("Success", `${overrideItem.type} ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
      setShowOverrideModal(false);
      setOverrideItem(null);
      setOverrideReason('');
      fetchDashboardData();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to process override");
    }
  };

  const openEditUser = (user) => {
    setSelectedUser(user);
    setUserFormData({
      email: user.email,
      password: '',
      fullName: user.full_name,
      role: user.role,
      studentId: user.student_id || '',
      major: user.major || '',
      department: user.department || '',
      phoneNumber: user.phone_number || '',
      isApproved: user.is_approved
    });
    setIsEditMode(true);
    setShowUserModal(true);
  };

  const openCreateUser = () => {
    resetUserForm();
    setIsEditMode(false);
    setShowUserModal(true);
  };

  const resetUserForm = () => {
    setSelectedUser(null);
    setUserFormData({
      email: '', password: '', fullName: '', role: 'student',
      studentId: '', major: '', department: '', phoneNumber: '', isApproved: true
    });
    setIsEditMode(false);
  };

  const getRoleColor = (role) => {
    const found = ROLES.find(r => r.value === role);
    return found ? found.color : colors.textMuted;
  };

  const getRoleLabel = (role) => {
    const found = ROLES.find(r => r.value === role);
    return found ? found.label : role;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'CREATE_USER': return 'person-add';
      case 'UPDATE_USER': return 'create';
      case 'DEACTIVATE_USER': return 'person-remove';
      case 'REACTIVATE_USER': return 'checkmark-circle';
      case 'RESET_PASSWORD': return 'key';
      case 'OVERRIDE_APPROVAL': return 'shield-checkmark';
      default: return 'document';
    }
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await logout();
    router.replace("/(auth)/login");
  };

  // Format audit log data into readable text
  const formatAuditData = (action, data) => {
    if (!data) return null;
    
    try {
      const parsed = typeof data === 'string' ? JSON.parse(data) : data;
      
      switch (action) {
        case 'CREATE_USER':
          return `Created user: ${parsed.fullName || parsed.full_name || 'Unknown'} (${parsed.email}) as ${parsed.role?.replace(/_/g, ' ')}`;
        case 'UPDATE_USER':
          const changes = [];
          if (parsed.fullName || parsed.full_name) changes.push(`Name: ${parsed.fullName || parsed.full_name}`);
          if (parsed.email) changes.push(`Email: ${parsed.email}`);
          if (parsed.role) changes.push(`Role: ${parsed.role.replace(/_/g, ' ')}`);
          if (parsed.department) changes.push(`Dept: ${parsed.department}`);
          return changes.length > 0 ? `Updated: ${changes.join(', ')}` : 'User details updated';
        case 'DEACTIVATE_USER':
          return `Deactivated user: ${parsed.email || 'Unknown'}${parsed.reason ? ` - Reason: ${parsed.reason}` : ''}`;
        case 'REACTIVATE_USER':
          return `Reactivated user: ${parsed.email || 'Unknown'}`;
        case 'RESET_PASSWORD':
          return `Password reset for: ${parsed.email || 'Unknown'}`;
        case 'OVERRIDE_APPROVAL':
          return `Override approval${parsed.reason ? `: ${parsed.reason}` : ''}`;
        default:
          // For other actions, try to extract meaningful info
          if (parsed.email) return `User: ${parsed.email}`;
          if (parsed.fullName || parsed.full_name) return `User: ${parsed.fullName || parsed.full_name}`;
          if (parsed.title) return `Item: ${parsed.title}`;
          return null;
      }
    } catch (e) {
      return null;
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.roleIconContainer}>
              <Ionicons name="shield-checkmark" size={24} color={colors.accent} />
            </View>
            <View>
              <Text style={styles.roleLabel}>System Administrator</Text>
              <Text style={styles.userName}>{userProfile?.full_name || user?.fullName || "Admin"}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.iconButton} onPress={() => setShowSearchModal(true)}>
              <Ionicons name="search" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={() => setShowProfileModal(true)}>
              <Ionicons name="person-circle" size={26} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton} onPress={handleLogout}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.quickStats}>
          <TouchableOpacity style={styles.quickStatItem} onPress={() => { setActiveTab('users'); fetchUsers(); }}>
            <Ionicons name="people" size={22} color="#fff" />
            <Text style={styles.quickStatNumber}>{statistics.users?.total_users || 0}</Text>
            <Text style={styles.quickStatLabel}>Users</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickStatItem} onPress={() => { setActiveTab('approvals'); }}>
            <Ionicons name="hourglass" size={22} color={colors.warning} />
            <Text style={[styles.quickStatNumber, { color: colors.warning }]}>
              {pendingApprovals.totals?.total || 0}
            </Text>
            <Text style={styles.quickStatLabel}>Pending</Text>
          </TouchableOpacity>
          <View style={styles.quickStatItem}>
            <Ionicons name="briefcase" size={22} color="#fff" />
            <Text style={styles.quickStatNumber}>{statistics.contracts?.active_contracts || 0}</Text>
            <Text style={styles.quickStatLabel}>Active</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          contentContainerStyle={styles.tabBarContent}
        >
          {[
            { id: 'overview', label: 'Overview', icon: 'grid-outline' },
            { id: 'users', label: 'User Management', icon: 'people-outline' },
            { id: 'approvals', label: 'Approvals', icon: 'checkmark-circle-outline', count: pendingApprovals.totals?.total },
            { id: 'audit', label: 'Audit Logs', icon: 'document-text-outline' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tab, activeTab === tab.id && styles.activeTab]}
              onPress={() => {
                setActiveTab(tab.id);
                if (tab.id === 'users') fetchUsers();
                if (tab.id === 'audit') fetchAuditLogs();
              }}
            >
              <Ionicons 
                name={tab.icon} 
                size={18} 
                color={activeTab === tab.id ? colors.primary : colors.textMuted} 
              />
              <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
                {tab.label}
              </Text>
              {tab.count > 0 && (
                <View style={[styles.tabBadge, activeTab === tab.id && styles.activeTabBadge]}>
                  <Text style={[styles.tabBadgeText, activeTab === tab.id && styles.activeTabBadgeText]}>
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <View>
            <Text style={styles.sectionTitle}>
              <Ionicons name="stats-chart" size={18} color={colors.text} /> System Overview
            </Text>

            {/* User Stats Grid */}
            <View style={styles.statsGrid}>
              {[
                { label: 'Total Users', value: statistics.users?.total_users, icon: 'people', color: colors.primary },
                { label: 'Students', value: statistics.users?.students, icon: 'school', color: '#3498DB' },
                { label: 'Supervisors', value: statistics.users?.supervisors, icon: 'briefcase', color: '#9B59B6' },
                { label: 'Pending', value: statistics.users?.pending_users, icon: 'hourglass', color: colors.warning },
              ].map((stat, index) => (
                <View key={index} style={styles.statCard}>
                  <View style={[styles.statIconBg, { backgroundColor: stat.color + '15' }]}>
                    <Ionicons name={stat.icon} size={24} color={stat.color} />
                  </View>
                  <Text style={styles.statValue}>{stat.value || 0}</Text>
                  <Text style={styles.statLabel}>{stat.label}</Text>
                </View>
              ))}
            </View>

            {/* Job & Contract Stats */}
            <View style={styles.statsRow}>
              <View style={[styles.statRowItem, { borderLeftColor: colors.success }]}>
                <Text style={styles.statRowValue}>{statistics.jobs?.approved_jobs || 0}</Text>
                <Text style={styles.statRowLabel}>Approved Jobs</Text>
              </View>
              <View style={[styles.statRowItem, { borderLeftColor: colors.secondary }]}>
                <Text style={styles.statRowValue}>{statistics.contracts?.active_contracts || 0}</Text>
                <Text style={styles.statRowLabel}>Active Contracts</Text>
              </View>
            </View>

            {/* Recent Activities */}
            <Text style={[styles.sectionTitle, { marginTop: 20 }]}>
              <Ionicons name="time" size={18} color={colors.text} /> Recent Admin Activities
            </Text>
            
            {statistics.recentActivities?.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No recent activities</Text>
              </View>
            ) : (
              statistics.recentActivities?.slice(0, 5).map((activity, index) => (
                <View key={index} style={styles.activityItem}>
                  <View style={[styles.activityIcon, { backgroundColor: colors.primary + '15' }]}>
                    <Ionicons name={getActionIcon(activity.action)} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.activityAction}>{activity.action.replace(/_/g, ' ')}</Text>
                    <Text style={styles.activityMeta}>
                      by {activity.admin_name} • {formatDate(activity.created_at)}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <View>
            <View style={styles.filterRow}>
              <View style={styles.filterItem}>
                <Picker
                  selectedValue={usersFilter.role}
                  onValueChange={(value) => setUsersFilter({ ...usersFilter, role: value })}
                  style={styles.filterPicker}
                >
                  <Picker.Item label="All Roles" value="" />
                  {ROLES.map(role => (
                    <Picker.Item key={role.value} label={role.label} value={role.value} />
                  ))}
                </Picker>
              </View>
              <View style={styles.filterItem}>
                <Picker
                  selectedValue={usersFilter.status}
                  onValueChange={(value) => setUsersFilter({ ...usersFilter, status: value })}
                  style={styles.filterPicker}
                >
                  <Picker.Item label="All Status" value="" />
                  <Picker.Item label="Active" value="active" />
                  <Picker.Item label="Pending" value="pending" />
                </Picker>
              </View>
              <TouchableOpacity 
                style={styles.filterButton}
                onPress={() => fetchUsers()}
              >
                <Ionicons name="search" size={18} color="#fff" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.addButton} onPress={openCreateUser}>
              <Ionicons name="person-add" size={20} color="#fff" />
              <Text style={styles.addButtonText}>Create User</Text>
            </TouchableOpacity>

            {users.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No users found</Text>
              </View>
            ) : (
              users.map((user, index) => (
                <View key={user.id} style={styles.userCard}>
                  <View style={styles.userHeader}>
                    <View style={[styles.userAvatar, { backgroundColor: getRoleColor(user.role) + '20' }]}>
                      <Text style={[styles.userAvatarText, { color: getRoleColor(user.role) }]}>
                        {user.full_name?.charAt(0).toUpperCase() || 'U'}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.userName2}>{user.full_name}</Text>
                      <Text style={styles.userEmail}>{user.email}</Text>
                    </View>
                    <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) + '15' }]}>
                      <Text style={[styles.roleBadgeText, { color: getRoleColor(user.role) }]}>
                        {getRoleLabel(user.role)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.userMeta}>
                    {user.department && (
                      <View style={styles.userMetaItem}>
                        <Ionicons name="business-outline" size={14} color={colors.textMuted} />
                        <Text style={styles.userMetaText}>{user.department}</Text>
                      </View>
                    )}
                    <View style={styles.userMetaItem}>
                      <Ionicons 
                        name={user.is_approved ? "checkmark-circle" : "hourglass"} 
                        size={14} 
                        color={user.is_approved ? colors.success : colors.warning} 
                      />
                      <Text style={[styles.userMetaText, { color: user.is_approved ? colors.success : colors.warning }]}>
                        {user.is_approved ? 'Active' : 'Pending'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.userActions}>
                    <TouchableOpacity 
                      style={[styles.userActionBtn, { backgroundColor: colors.secondary + '15' }]}
                      onPress={() => openEditUser(user)}
                    >
                      <Ionicons name="create-outline" size={16} color={colors.secondary} />
                      <Text style={[styles.userActionText, { color: colors.secondary }]}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={[styles.userActionBtn, { backgroundColor: colors.warning + '15' }]}
                      onPress={() => {
                        setPasswordUser(user);
                        setShowPasswordModal(true);
                      }}
                    >
                      <Ionicons name="key-outline" size={16} color={colors.warning} />
                      <Text style={[styles.userActionText, { color: colors.warning }]}>Reset Password</Text>
                    </TouchableOpacity>
                    {user.is_approved ? (
                      <TouchableOpacity 
                        style={[styles.userActionBtn, { backgroundColor: colors.error + '15' }]}
                        onPress={() => handleDeactivateUser(user.id)}
                      >
                        <Ionicons name="close-circle-outline" size={16} color={colors.error} />
                        <Text style={[styles.userActionText, { color: colors.error }]}>Deactivate</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity 
                        style={[styles.userActionBtn, { backgroundColor: colors.success + '15' }]}
                        onPress={() => handleReactivateUser(user.id)}
                      >
                        <Ionicons name="checkmark-circle-outline" size={16} color={colors.success} />
                        <Text style={[styles.userActionText, { color: colors.success }]}>Activate</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              ))
            )}

            {/* Pagination */}
            {usersPagination.totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity 
                  style={[styles.pageBtn, usersPagination.page === 1 && styles.pageBtnDisabled]}
                  disabled={usersPagination.page === 1}
                  onPress={() => fetchUsers(usersPagination.page - 1)}
                >
                  <Ionicons name="chevron-back" size={18} color={usersPagination.page === 1 ? colors.textMuted : colors.primary} />
                </TouchableOpacity>
                <Text style={styles.pageText}>
                  Page {usersPagination.page} of {usersPagination.totalPages}
                </Text>
                <TouchableOpacity 
                  style={[styles.pageBtn, usersPagination.page === usersPagination.totalPages && styles.pageBtnDisabled]}
                  disabled={usersPagination.page === usersPagination.totalPages}
                  onPress={() => fetchUsers(usersPagination.page + 1)}
                >
                  <Ionicons name="chevron-forward" size={18} color={usersPagination.page === usersPagination.totalPages ? colors.textMuted : colors.primary} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Approvals Tab */}
        {activeTab === "approvals" && (
          <View>
            <LinearGradient
              colors={[colors.warning, '#E67E22']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.summaryCard}
            >
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{pendingApprovals.totals?.registrations || 0}</Text>
                <Text style={styles.summaryLabel}>Registrations</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{pendingApprovals.totals?.jobs || 0}</Text>
                <Text style={styles.summaryLabel}>Jobs</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{pendingApprovals.totals?.contracts || 0}</Text>
                <Text style={styles.summaryLabel}>Contracts</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{pendingApprovals.totals?.scholarships || 0}</Text>
                <Text style={styles.summaryLabel}>Scholarships</Text>
              </View>
            </LinearGradient>

            <Text style={[styles.sectionTitle, { marginTop: 10 }]}>
              <Ionicons name="alert-circle" size={18} color={colors.warning} /> Pending Approvals
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 15 }}>
              As admin, you can override any approval in exceptional cases. All overrides are logged.
            </Text>

            {/* Pending Registrations (Non-students only - work supervisors, etc.) */}
            {pendingApprovals.registrations?.length > 0 && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalSectionTitle}>
                  <Ionicons name="person-add" size={16} color={colors.text} /> Pending Registrations
                </Text>
                {pendingApprovals.registrations.map((item) => (
                  <TouchableOpacity 
                    key={`reg-${item.id}`} 
                    style={styles.approvalItem}
                    onPress={() => {
                      setOverrideItem({ ...item, type: 'registration' });
                      setShowOverrideModal(true);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <Text style={styles.approvalTitle}>{item.title}</Text>
                        {item.role && (
                          <View style={[styles.roleBadgeSmall, { backgroundColor: getRoleColor(item.role) + '20' }]}>
                            <Text style={[styles.roleBadgeSmallText, { color: getRoleColor(item.role) }]}>
                              {getRoleLabel(item.role)}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.approvalSubtitle}>{item.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Pending Jobs */}
            {pendingApprovals.jobs?.length > 0 && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalSectionTitle}>
                  <Ionicons name="briefcase" size={16} color={colors.text} /> Pending Jobs
                </Text>
                {pendingApprovals.jobs.map((item) => (
                  <TouchableOpacity 
                    key={`job-${item.id}`} 
                    style={styles.approvalItem}
                    onPress={() => {
                      setOverrideItem({ ...item, type: 'job' });
                      setShowOverrideModal(true);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.approvalTitle}>{item.title}</Text>
                      <Text style={styles.approvalSubtitle}>{item.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Pending Contracts */}
            {pendingApprovals.contracts?.length > 0 && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalSectionTitle}>
                  <Ionicons name="document-text" size={16} color={colors.text} /> Pending Contracts (DSF)
                </Text>
                {pendingApprovals.contracts.map((item) => (
                  <TouchableOpacity 
                    key={`contract-${item.id}`} 
                    style={styles.approvalItem}
                    onPress={() => {
                      setOverrideItem({ ...item, type: 'contract' });
                      setShowOverrideModal(true);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.approvalTitle}>{item.title}</Text>
                      <Text style={styles.approvalSubtitle}>{item.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Pending Scholarships */}
            {pendingApprovals.scholarships?.length > 0 && (
              <View style={styles.approvalSection}>
                <Text style={styles.approvalSectionTitle}>
                  <Ionicons name="ribbon" size={16} color={colors.text} /> Pending Scholarships
                </Text>
                {pendingApprovals.scholarships.map((item) => (
                  <TouchableOpacity 
                    key={`scholarship-${item.id}`} 
                    style={styles.approvalItem}
                    onPress={() => {
                      setOverrideItem({ ...item, type: 'scholarship' });
                      setShowOverrideModal(true);
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.approvalTitle}>{item.title}</Text>
                      <Text style={styles.approvalSubtitle}>{item.subtitle}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {pendingApprovals.totals?.total === 0 && (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-circle" size={48} color={colors.success} />
                <Text style={styles.emptyText}>All caught up!</Text>
                <Text style={styles.emptySubtext}>No pending approvals</Text>
              </View>
            )}
          </View>
        )}

        {/* Audit Logs Tab */}
        {activeTab === "audit" && (
          <View>
            <Text style={styles.sectionTitle}>
              <Ionicons name="document-text" size={18} color={colors.text} /> Admin Audit Trail
            </Text>
            <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 15 }}>
              All administrative actions are logged for accountability and transparency.
            </Text>

            {auditLogs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No audit logs yet</Text>
              </View>
            ) : (
              auditLogs.map((log, index) => {
                const formattedData = formatAuditData(log.action, log.new_data);
                return (
                  <View key={log.id || index} style={styles.auditItem}>
                    <View style={[styles.auditIcon, { backgroundColor: colors.primary + '15' }]}>
                      <Ionicons name={getActionIcon(log.action)} size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.auditAction}>{log.action.replace(/_/g, ' ')}</Text>
                      <Text style={styles.auditTarget}>
                        {log.target_type} #{log.target_id}
                      </Text>
                      <Text style={styles.auditMeta}>
                        by {log.admin_name || log.admin_email} • {formatDate(log.created_at)}
                      </Text>
                      {formattedData && (
                        <View style={styles.auditData}>
                          <Text style={styles.auditDataText} numberOfLines={3}>
                            {formattedData}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}

            {/* Pagination */}
            {auditPagination.totalPages > 1 && (
              <View style={styles.pagination}>
                <TouchableOpacity 
                  style={[styles.pageBtn, auditPagination.page === 1 && styles.pageBtnDisabled]}
                  disabled={auditPagination.page === 1}
                  onPress={() => fetchAuditLogs(auditPagination.page - 1)}
                >
                  <Ionicons name="chevron-back" size={18} color={auditPagination.page === 1 ? colors.textMuted : colors.primary} />
                </TouchableOpacity>
                <Text style={styles.pageText}>
                  Page {auditPagination.page} of {auditPagination.totalPages}
                </Text>
                <TouchableOpacity 
                  style={[styles.pageBtn, auditPagination.page === auditPagination.totalPages && styles.pageBtnDisabled]}
                  disabled={auditPagination.page === auditPagination.totalPages}
                  onPress={() => fetchAuditLogs(auditPagination.page + 1)}
                >
                  <Ionicons name="chevron-forward" size={18} color={auditPagination.page === auditPagination.totalPages ? colors.textMuted : colors.primary} />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Profile Modal */}
      <ProfileModal 
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        user={user}
        userProfile={userProfile}
        refreshProfile={refreshProfile}
      />

      {/* Global Search Modal */}
      <GlobalSearch
        visible={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelectResult={(result) => {
          setShowSearchModal(false);
          // Handle navigation based on result type
        }}
      />

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.logoutModalContent}>
            <View style={styles.logoutModalIcon}>
              <Ionicons name="log-out-outline" size={40} color={colors.accent} />
            </View>
            <Text style={styles.logoutModalTitle}>Logout</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to logout from your account?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity 
                style={styles.logoutCancelBtn}
                onPress={() => setShowLogoutModal(false)}
              >
                <Text style={styles.logoutCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.logoutConfirmBtn}
                onPress={confirmLogout}
              >
                <Ionicons name="log-out-outline" size={18} color="#fff" />
                <Text style={styles.logoutConfirmBtnText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Custom Confirmation Modal */}
      <Modal
        visible={showConfirmModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowConfirmModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmModalContent}>
            <View style={[styles.confirmModalIcon, { 
              backgroundColor: confirmModalData.confirmStyle === 'danger' ? '#FFEBEE' : 
                confirmModalData.confirmStyle === 'success' ? '#E8F5E9' : '#E3F2FD' 
            }]}>
              <Ionicons 
                name={confirmModalData.confirmStyle === 'danger' ? 'warning-outline' : 
                  confirmModalData.confirmStyle === 'success' ? 'checkmark-circle-outline' : 'help-circle-outline'} 
                size={40} 
                color={confirmModalData.confirmStyle === 'danger' ? colors.error : 
                  confirmModalData.confirmStyle === 'success' ? colors.success : colors.primary} 
              />
            </View>
            <Text style={styles.confirmModalTitle}>{confirmModalData.title}</Text>
            <Text style={styles.confirmModalMessage}>{confirmModalData.message}</Text>
            <View style={styles.confirmModalButtons}>
              <TouchableOpacity 
                style={styles.confirmCancelBtn}
                onPress={() => setShowConfirmModal(false)}
              >
                <Text style={styles.confirmCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmActionBtn, { 
                  backgroundColor: confirmModalData.confirmStyle === 'danger' ? colors.error : 
                    confirmModalData.confirmStyle === 'success' ? colors.success : colors.primary 
                }]}
                onPress={confirmModalData.onConfirm}
              >
                <Text style={styles.confirmActionBtnText}>{confirmModalData.confirmText}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Create/Edit User Modal */}
      <Modal
        visible={showUserModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowUserModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {isEditMode ? 'Edit User' : 'Create New User'}
              </Text>
              <TouchableOpacity onPress={() => setShowUserModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.inputLabel}>Email *</Text>
              <TextInput
                style={styles.input}
                value={userFormData.email}
                onChangeText={(text) => setUserFormData({ ...userFormData, email: text })}
                placeholder="Email address"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!isEditMode}
              />

              {!isEditMode && (
                <>
                  <Text style={styles.inputLabel}>Password *</Text>
                  <TextInput
                    style={styles.input}
                    value={userFormData.password}
                    onChangeText={(text) => setUserFormData({ ...userFormData, password: text })}
                    placeholder="Password (min 6 characters)"
                    secureTextEntry
                  />
                </>
              )}

              <Text style={styles.inputLabel}>Full Name *</Text>
              <TextInput
                style={styles.input}
                value={userFormData.fullName}
                onChangeText={(text) => setUserFormData({ ...userFormData, fullName: text })}
                placeholder="Full name"
              />

              <Text style={styles.inputLabel}>Role *</Text>
              <View style={styles.pickerWrapper}>
                <Picker
                  selectedValue={userFormData.role}
                  onValueChange={(value) => setUserFormData({ ...userFormData, role: value })}
                  style={styles.picker}
                >
                  {ROLES.map(role => (
                    <Picker.Item key={role.value} label={role.label} value={role.value} />
                  ))}
                </Picker>
              </View>

              <Text style={styles.inputLabel}>Department</Text>
              <TextInput
                style={styles.input}
                value={userFormData.department}
                onChangeText={(text) => setUserFormData({ ...userFormData, department: text })}
                placeholder="Department"
              />

              <Text style={styles.inputLabel}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={userFormData.phoneNumber}
                onChangeText={(text) => setUserFormData({ ...userFormData, phoneNumber: text })}
                placeholder="Phone number"
                keyboardType="phone-pad"
              />

              {userFormData.role === 'student' && (
                <>
                  <Text style={styles.inputLabel}>Student ID</Text>
                  <TextInput
                    style={styles.input}
                    value={userFormData.studentId}
                    onChangeText={(text) => setUserFormData({ ...userFormData, studentId: text })}
                    placeholder="Student ID"
                  />

                  <Text style={styles.inputLabel}>Major</Text>
                  <TextInput
                    style={styles.input}
                    value={userFormData.major}
                    onChangeText={(text) => setUserFormData({ ...userFormData, major: text })}
                    placeholder="Major/Program"
                  />
                </>
              )}

              <View style={styles.checkboxRow}>
                <TouchableOpacity 
                  style={styles.checkbox}
                  onPress={() => setUserFormData({ ...userFormData, isApproved: !userFormData.isApproved })}
                >
                  <Ionicons 
                    name={userFormData.isApproved ? "checkbox" : "square-outline"} 
                    size={24} 
                    color={userFormData.isApproved ? colors.success : colors.textMuted} 
                  />
                </TouchableOpacity>
                <Text style={styles.checkboxLabel}>Account is active (approved)</Text>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowUserModal(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton]}
                onPress={isEditMode ? handleUpdateUser : handleCreateUser}
              >
                <Text style={styles.submitButtonText}>
                  {isEditMode ? 'Update User' : 'Create User'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Override Approval Modal */}
      <Modal
        visible={showOverrideModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowOverrideModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Override Approval</Text>
              <TouchableOpacity onPress={() => setShowOverrideModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {overrideItem && (
              <View>
                <View style={styles.overrideInfo}>
                  <Text style={styles.overrideType}>{overrideItem.type?.toUpperCase()}</Text>
                  <Text style={styles.overrideTitle}>{overrideItem.title}</Text>
                  <Text style={styles.overrideSubtitle}>{overrideItem.subtitle}</Text>
                </View>

                <Text style={styles.inputLabel}>Reason for Override *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={overrideReason}
                  onChangeText={setOverrideReason}
                  placeholder="Explain why you are overriding this approval..."
                  multiline
                  numberOfLines={4}
                />

                <Text style={{ fontSize: 12, color: colors.warning, marginBottom: 15 }}>
                  <Ionicons name="warning" size={14} /> This action will be logged in the audit trail
                </Text>

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: colors.error }]}
                    onPress={() => handleOverrideApproval('reject')}
                  >
                    <Text style={styles.submitButtonText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, { backgroundColor: colors.success }]}
                    onPress={() => handleOverrideApproval('approve')}
                  >
                    <Text style={styles.submitButtonText}>Approve</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>

      {/* Password Reset Modal */}
      <Modal
        visible={showPasswordModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reset Password</Text>
              <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {passwordUser && (
              <View>
                <View style={styles.overrideInfo}>
                  <Text style={styles.overrideTitle}>{passwordUser.full_name}</Text>
                  <Text style={styles.overrideSubtitle}>{passwordUser.email}</Text>
                </View>

                <Text style={styles.inputLabel}>New Password *</Text>
                <TextInput
                  style={styles.input}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Enter new password (min 6 characters)"
                  secureTextEntry
                />

                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={() => {
                      setShowPasswordModal(false);
                      setNewPassword('');
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.submitButton]}
                    onPress={handleResetPassword}
                  >
                    <Text style={styles.submitButtonText}>Reset Password</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roleIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  roleLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  userName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  quickStatItem: {
    alignItems: 'center',
    gap: 4,
  },
  quickStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  quickStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  tabBar: {
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  tabBarContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    gap: 6,
  },
  activeTab: {
    backgroundColor: colors.primary + '15',
  },
  tabText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  activeTabText: {
    color: colors.primary,
    fontWeight: '600',
  },
  tabBadge: {
    backgroundColor: colors.textMuted,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginLeft: 4,
  },
  activeTabBadge: {
    backgroundColor: colors.accent,
  },
  tabBadgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: 'bold',
  },
  activeTabBadgeText: {
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    minWidth: width > 600 ? 150 : '45%',
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  statValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statRowItem: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
  },
  statRowValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
  },
  statRowLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityAction: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  activityMeta: {
    fontSize: 12,
    color: colors.textMuted,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  filterItem: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
  },
  filterPicker: {
    height: 44,
  },
  filterButton: {
    width: 44,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    flexDirection: 'row',
    backgroundColor: colors.success,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  userCard: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  userName2: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: colors.textMuted,
  },
  roleBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  roleBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  roleBadgeSmall: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  roleBadgeSmallText: {
    fontSize: 10,
    fontWeight: '600',
  },
  userMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  userMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  userMetaText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  userActions: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  userActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  userActionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  summaryCard: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  summaryLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.3)',
    marginHorizontal: 8,
  },
  approvalSection: {
    marginBottom: 20,
  },
  approvalSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 10,
  },
  approvalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  approvalTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  approvalSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
  },
  auditItem: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundLight,
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  auditIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  auditAction: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  auditTarget: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  auditMeta: {
    fontSize: 11,
    color: colors.textMuted,
  },
  auditData: {
    marginTop: 6,
    backgroundColor: colors.backgroundDark,
    padding: 8,
    borderRadius: 6,
  },
  auditDataText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 16,
  },
  pageBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  pageBtnDisabled: {
    opacity: 0.5,
  },
  pageText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 16,
    color: colors.textMuted,
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 500,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.backgroundLight,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.backgroundLight,
  },
  picker: {
    height: 50,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 10,
  },
  checkbox: {},
  checkboxLabel: {
    fontSize: 14,
    color: colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  submitButton: {
    backgroundColor: colors.primary,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  overrideInfo: {
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  overrideType: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 4,
  },
  overrideTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  overrideSubtitle: {
    fontSize: 13,
    color: colors.textMuted,
  },
  // Logout Modal Styles
  logoutModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '90%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  logoutModalIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.accent + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoutModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 10,
  },
  logoutModalMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 25,
  },
  logoutModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  logoutCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutCancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  logoutConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutConfirmBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  // Custom Confirmation Modal Styles
  confirmModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '90%',
    maxWidth: 380,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  confirmModalIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  confirmModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmModalMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  confirmModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  confirmCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  confirmCancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  confirmActionBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmActionBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
});

export default AdminDashboard;

