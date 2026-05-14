import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput, Image, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { databaseService, dtrService, userService, scholarshipService, getFullFileUrl } from "../../lib/api";
import { useUser } from "../../hooks/useUser";
import { Picker } from '@react-native-picker/picker';
import ProfileModal from "../../Components/ProfileModal";
import ImageViewerModal from "../../Components/ImageViewerModal";
import GlobalSearch from "../../Components/GlobalSearch";
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const { width } = Dimensions.get('window');

// Professional Blue, Yellow, White Theme
const colors = {
    primary: '#0066CC',
    primaryLight: '#3399FF',
    primaryDark: '#004C99',
    accent: '#FFB800',
    accentLight: '#FFD54F',
    background: '#FFFFFF',
    backgroundLight: '#F0F7FF',
    text: '#1A365D',
    textSecondary: '#4A6FA5',
    textMuted: '#64748B',
    border: '#D4E5F7',
    success: '#28a745',
    error: '#dc3545',
    warning: '#FFB800',
};

const DSFDashboard = () => {
  const { user, userProfile, logout, refreshProfile } = useUser();
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingContracts, setPendingContracts] = useState([]);
  const [approvedContracts, setApprovedContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState(null);
  const [showContractModal, setShowContractModal] = useState(false);
  const [allowedUnits, setAllowedUnits] = useState("");
  const [dsfNotes, setDsfNotes] = useState("");
  
  // Work Hours Tab State
  const [workHoursStudents, setWorkHoursStudents] = useState([]);
  const [workHoursSummary, setWorkHoursSummary] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingWorkHours, setLoadingWorkHours] = useState(false);
  const [selectedStudentDetail, setSelectedStudentDetail] = useState(null);
  const [showStudentDetailModal, setShowStudentDetailModal] = useState(false);
  const [ratePerHour, setRatePerHour] = useState(0);
  const [studentRates, setStudentRates] = useState({}); // Store individual rates per student/job
  
  // Scholarship Commitment Approval State
  const [scholarshipPending, setScholarshipPending] = useState([]);
  const [selectedScholarshipApp, setSelectedScholarshipApp] = useState(null);
  const [showScholarshipModal, setShowScholarshipModal] = useState(false);
  const [commitmentNotes, setCommitmentNotes] = useState("");
  const [imageViewer, setImageViewer] = useState({ visible: false, uri: null, title: '' });

  useEffect(() => {
    fetchDSFData();
  }, []);

  useEffect(() => {
    if (activeTab === 'workhours') {
      fetchWorkHoursData();
    }
  }, [activeTab, selectedMonth, selectedYear]);

  const fetchDSFData = async () => {
    try {
      setLoading(true);

      // Get contracts pending DSF approval
      const pendingResponse = await databaseService.getContractsPendingDSF();
      setPendingContracts(pendingResponse.contracts || []);

      // Get DSF approved contracts
      const approvedResponse = await databaseService.getDSFApprovedContracts();
      setApprovedContracts(approvedResponse.contracts || []);

      // Get scholarship applications pending DSF commitment approval
      try {
        const scholarshipResponse = await scholarshipService.getDsfPendingApplications();
        setScholarshipPending(scholarshipResponse.applications || []);
      } catch (e) {
        console.log("Could not fetch scholarship pending:", e.message);
      }
      
      // Fetch rate per hour from Finance settings on initial load
      try {
        const rateResponse = await userService.getRatePerHour();
        if (rateResponse?.rate) {
          setRatePerHour(parseFloat(rateResponse.rate) || 0);
        }
      } catch (rateError) {
        console.log("Rate not set yet:", rateError);
        setRatePerHour(0);
      }

    } catch (error) {
      console.error("Error fetching DSF data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleScholarshipCommitment = async (applicationId, approved) => {
    try {
      await scholarshipService.dsfApproveCommitment(applicationId, approved, commitmentNotes);
      Alert.alert(
        "Success", 
        approved ? "Commitment approved successfully" : "Commitment rejected"
      );
      setShowScholarshipModal(false);
      setCommitmentNotes("");
      await fetchDSFData();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to process commitment");
    }
  };

  const fetchWorkHoursData = async () => {
    try {
      setLoadingWorkHours(true);
      const response = await dtrService.getDSFStudentsDTR(selectedMonth, selectedYear, searchQuery || null);
      setWorkHoursStudents(response.students || []);
      setWorkHoursSummary(response.summary || null);
      
      // Build student rates map from individual job rates
      const ratesMap = {};
      (response.students || []).forEach(student => {
        // Use job-specific rate if available, otherwise will fall back to default
        if (student.job_rate) {
          ratesMap[student.contract_id] = parseFloat(student.job_rate);
        }
      });
      setStudentRates(ratesMap);
      
      // Fetch rate per hour from Finance settings (default rate)
      try {
        const rateResponse = await userService.getRatePerHour();
        if (rateResponse?.rate) {
          setRatePerHour(parseFloat(rateResponse.rate) || 0);
        }
      } catch (rateError) {
        console.log("Rate not set yet:", rateError);
        setRatePerHour(0);
      }
    } catch (error) {
      console.error("Error fetching work hours:", error);
      setWorkHoursStudents([]);
      setWorkHoursSummary(null);
    } finally {
      setLoadingWorkHours(false);
    }
  };

  const viewStudentDetail = async (student) => {
    try {
      const response = await dtrService.getDSFStudentDetail(student.student_id, selectedMonth, selectedYear);
      setSelectedStudentDetail({
        ...response.student,
        records: response.records || [],
        weeklyBreakdown: response.weeklyBreakdown || [],
        summary: response.summary || {}
      });
      setShowStudentDetailModal(true);
    } catch (error) {
      console.error("Error fetching student detail:", error);
      Alert.alert("Error", "Failed to load student details");
    }
  };

  const handleSearch = () => {
    fetchWorkHoursData();
  };

  const getMonthName = (monthNum) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthNum - 1];
  };

  // Helper function to get student rate (job-specific or default)
  const getStudentRate = (student) => {
    // Use job-specific rate if available, otherwise use default rate
    if (studentRates[student.contract_id]) {
      return studentRates[student.contract_id];
    }
    if (student.job_rate) {
      return parseFloat(student.job_rate);
    }
    return ratePerHour;
  };

  // Export to Excel/CSV function - Combined Tithes and Student Account
  const exportToExcel = async () => {
    try {
      if (workHoursStudents.length === 0) {
        Alert.alert("No Data", "No student data to export");
        return;
      }

      let csvContent = "";
      const monthName = getMonthName(selectedMonth);
      const filename = `TithesAndStudentAccount_${monthName}_${selectedYear}.csv`;

      // Combined CSV Header
      csvContent = "Student Name,Department,Hours Approved,Hours Not Approved,Rate per Hour,Tithes (10%),Student Account (90%)\n";
      
      let totalTithes = 0;
      let totalStudentAccount = 0;
      
      workHoursStudents.forEach(student => {
        const approvedHours = parseFloat(student.approved_hours || 0);
        const totalSubmittedHours = parseFloat(student.monthly_hours || 0);
        const notApprovedHours = Math.max(0, totalSubmittedHours - approvedHours);
        const rate = getStudentRate(student);
        const tithesAmount = rate * approvedHours * 0.10;
        const accountAmount = rate * approvedHours * 0.90;
        
        totalTithes += tithesAmount;
        totalStudentAccount += accountAmount;
        
        csvContent += `"${student.student_name}","${student.department}",${approvedHours.toFixed(1)},${notApprovedHours.toFixed(1)},${rate.toFixed(2)},${tithesAmount.toFixed(2)},${accountAmount.toFixed(2)}\n`;
      });
      
      // Add total row
      const totalApprovedHours = workHoursStudents.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0);
      const totalSubmittedHours = workHoursStudents.reduce((sum, s) => sum + parseFloat(s.monthly_hours || 0), 0);
      const totalNotApprovedHours = Math.max(0, totalSubmittedHours - totalApprovedHours);
      csvContent += `\n"TOTAL","",${totalApprovedHours.toFixed(1)},${totalNotApprovedHours.toFixed(1)},"",${totalTithes.toFixed(2)},${totalStudentAccount.toFixed(2)}\n`;

      // Add metadata
      csvContent = `Report: Tithes & Student Account Computation\nPeriod: ${monthName} ${selectedYear}\nDefault Rate per Hour: ₱${ratePerHour.toFixed(2)}\nGenerated: ${new Date().toLocaleDateString()}\nNote: Some students may have job-specific rates\n\n` + csvContent;

      if (Platform.OS === 'web') {
        // Web download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        Alert.alert("Success", `${filename} downloaded successfully`);
      } else {
        // Mobile - use Expo FileSystem and Sharing
        const fileUri = FileSystem.documentDirectory + filename;
        await FileSystem.writeAsStringAsync(fileUri, csvContent, { encoding: FileSystem.EncodingType.UTF8 });
        
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert("Success", `File saved to: ${fileUri}`);
        }
      }
    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", "Failed to export data. Please try again.");
    }
  };

  const handleContractDecision = async (decision) => {
    try {
      if (decision === 'dsf_approved' && !allowedUnits) {
        Alert.alert("Error", "Please specify the allowed unit load");
        return;
      }

      await databaseService.dsfApproveContract(selectedContract.id, {
        status: decision,
        allowedUnits: decision === 'dsf_approved' ? parseInt(allowedUnits) : null,
        dsfNotes: dsfNotes
      });

      setShowContractModal(false);
      setSelectedContract(null);
      setAllowedUnits("");
      setDsfNotes("");
      await fetchDSFData();
      
      Alert.alert(
        "Success", 
        decision === 'dsf_approved' 
          ? `Contract approved! Student allowed to take ${allowedUnits} units while working.`
          : "Contract rejected."
      );
    } catch (error) {
      console.error("Error updating contract:", error);
      Alert.alert("Error", `Failed to update contract: ${error.message}`);
    }
  };

  const openContractModal = (contract) => {
    setSelectedContract(contract);
    setAllowedUnits(contract.unit_load?.toString() || "");
    setShowContractModal(true);
  };

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <View style={styles.avatarContainer}>
              <Ionicons name="school" size={28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.welcomeText}>Director of Student Finance</Text>
              <Text style={styles.userName}>
                {userProfile?.full_name || 'DSF Officer'}
              </Text>
              <Text style={styles.departmentLabel}>Unit Load Approval</Text>
            </View>
          </View>
          
          <View style={styles.headerActions}>
            <TouchableOpacity style={styles.headerActionBtn} onPress={() => setShowSearchModal(true)}>
              <Ionicons name="search" size={22} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerActionBtn} onPress={() => setShowProfileModal(true)}>
              <Ionicons name="person-circle-outline" size={24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.headerActionBtn} onPress={logout}>
              <Ionicons name="log-out-outline" size={22} color="#fff" />
          </TouchableOpacity>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="document-text" size={22} color="#fff" />
            <Text style={styles.statNumber}>{pendingContracts.length}</Text>
            <Text style={styles.statLabel}>Pending</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-done" size={22} color="#fff" />
            <Text style={styles.statNumber}>{approvedContracts.length}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="school" size={22} color="#fff" />
            <Text style={styles.statNumber}>
              {approvedContracts.reduce((sum, c) => sum + (c.allowed_units || 0), 0)}
            </Text>
            <Text style={styles.statLabel}>Total Units</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {[
          { id: 'pending', label: 'Pending', icon: 'document-text-outline' },
          { id: 'scholarship', label: 'Scholarship', icon: 'ribbon-outline', count: scholarshipPending.length },
          { id: 'approved', label: 'Approved', icon: 'checkmark-done-outline' },
          { id: 'workhours', label: 'Work Hours', icon: 'time-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons 
              name={tab.icon} 
              size={18} 
              color={activeTab === tab.id ? colors.primary : colors.textMuted} 
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Pending Contracts Tab */}
        {activeTab === "pending" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Contracts Pending Unit Load Approval</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Review and approve student unit loads</Text>

            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : pendingContracts.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-done-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No pending contracts</Text>
                <Text style={styles.emptySubtext}>All caught up!</Text>
              </View>
            ) : (
              pendingContracts.map((contract) => (
                <TouchableOpacity key={contract.id} onPress={() => openContractModal(contract)}>
                  <View style={styles.contractCard}>
                    <View style={styles.contractHeader}>
                      <View style={styles.studentAvatar}>
                        <Ionicons name="person" size={24} color={colors.primary} />
                      </View>
                      <View style={styles.contractInfo}>
                        <Text style={styles.studentName}>{contract.student_name}</Text>
                        <Text style={styles.studentId}>ID: {contract.student_id}</Text>
                        <Text style={styles.jobTitle}>{contract.job_title}</Text>
                      </View>
                      <View style={styles.pendingBadge}>
                        <Ionicons name="time" size={14} color={colors.warning} />
                        <Text style={styles.pendingText}>Pending</Text>
                      </View>
                    </View>

                    <View style={styles.contractDetails}>
                      <View style={styles.detailBox}>
                        <Ionicons name="time-outline" size={18} color={colors.textSecondary} />
                        <View>
                          <Text style={styles.detailLabel}>Working Hours</Text>
                          <Text style={styles.detailValue}>{contract.working_hours} hrs/week</Text>
                        </View>
                      </View>
                      <View style={styles.detailBox}>
                        <Ionicons name="school-outline" size={18} color={colors.textSecondary} />
                        <View>
                          <Text style={styles.detailLabel}>Requested Units</Text>
                          <Text style={styles.detailValue}>{contract.unit_load || 'Not specified'}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.supervisorInfo}>
                      <Text style={styles.supervisorLabel}>Supervisor:</Text>
                      <Text style={styles.supervisorName}>{contract.supervisor_name}</Text>
                      <Text style={styles.departmentName}>{contract.department}</Text>
                    </View>

                    <TouchableOpacity 
                      style={styles.reviewButton}
                      onPress={() => openContractModal(contract)}
                    >
                      <Ionicons name="eye-outline" size={18} color={colors.primary} />
                      <Text style={styles.reviewButtonText}>Review & Approve</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Scholarship Commitment Approvals Tab */}
        {activeTab === "scholarship" && (
          <View>
            {/* Header Card with Explanation */}
            <View style={{
              backgroundColor: colors.primary,
              borderRadius: 16,
              padding: 20,
              marginBottom: 20,
            }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <View style={{
                  width: 50,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                  <Ionicons name="time" size={28} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#fff' }}>
                    Work-Hour Commitment Review
                  </Text>
                  <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>
                    Returning Student Scholarship - Step 1
                  </Text>
                </View>
              </View>
              <View style={{
                backgroundColor: 'rgba(255,255,255,0.15)',
                borderRadius: 12,
                padding: 12,
              }}>
                <Text style={{ fontSize: 13, color: '#fff', lineHeight: 20 }}>
                  <Ionicons name="information-circle" size={14} color="#fff" /> As DSF, you approve work-hour commitments. 
                  After approval, students will upload their academic documents before proceeding to SSO review.
                </Text>
              </View>
            </View>

            {/* What You're Approving */}
            <View style={{
              backgroundColor: colors.backgroundLight,
              borderRadius: 16,
              padding: 16,
              marginBottom: 20,
              borderWidth: 1,
              borderColor: colors.border,
            }}>
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 12 }}>
                <Ionicons name="help-circle" size={16} color={colors.primary} /> What are you approving?
              </Text>
              <View style={{ 
                backgroundColor: colors.warning + '15', 
                padding: 12, 
                borderRadius: 12,
                borderLeftWidth: 4,
                borderLeftColor: colors.warning,
              }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 4 }}>
                  Requirement #1: Work-Hour Commitment
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, lineHeight: 18 }}>
                  The student commits to fulfill their work-hour obligations as a work scholar. 
                  This is required before they can upload other documents.
                </Text>
              </View>
              <View style={{ 
                flexDirection: 'row', 
                marginTop: 12, 
                paddingTop: 12, 
                borderTopWidth: 1, 
                borderTopColor: colors.border,
                alignItems: 'center',
                gap: 8
              }}>
                <Ionicons name="git-branch-outline" size={18} color={colors.textMuted} />
                <Text style={{ fontSize: 11, color: colors.textMuted, flex: 1 }}>
                  After your approval → Student uploads docs → SSO reviews → Student Welfare approval
                </Text>
              </View>
            </View>

            {/* Pending Count */}
            <View style={{ 
              flexDirection: 'row', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              marginBottom: 16 
            }}>
              <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                Pending Approvals
              </Text>
              <View style={{
                backgroundColor: scholarshipPending.length > 0 ? colors.warning + '20' : colors.success + '20',
                paddingHorizontal: 16,
                paddingVertical: 6,
                borderRadius: 20,
              }}>
                <Text style={{ 
                  fontSize: 14, 
                  fontWeight: 'bold', 
                  color: scholarshipPending.length > 0 ? colors.warning : colors.success 
                }}>
                  {scholarshipPending.length} {scholarshipPending.length === 1 ? 'Student' : 'Students'}
                </Text>
              </View>
            </View>

            {scholarshipPending.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: colors.success + '10', borderRadius: 16, padding: 40 }]}>
                <View style={{
                  width: 80,
                  height: 80,
                  borderRadius: 40,
                  backgroundColor: colors.success + '20',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginBottom: 16,
                }}>
                  <Ionicons name="checkmark-done-circle" size={48} color={colors.success} />
                </View>
                <Text style={[styles.emptyText, { color: colors.success }]}>All Caught Up!</Text>
                <Text style={styles.emptySubtext}>No pending work-hour commitment approvals</Text>
              </View>
            ) : (
              scholarshipPending.map((app) => (
                <TouchableOpacity 
                  key={app.id} 
                  style={{
                    backgroundColor: colors.background,
                    borderRadius: 16,
                    marginBottom: 16,
                    borderWidth: 2,
                    borderColor: colors.warning,
                    overflow: 'hidden',
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.08,
                    shadowRadius: 8,
                    elevation: 3,
                  }}
                  onPress={() => {
                    setSelectedScholarshipApp(app);
                    setCommitmentNotes("");
                    setShowScholarshipModal(true);
                  }}
                >
                  {/* Status Banner */}
                  <View style={{
                    backgroundColor: colors.warning,
                    paddingVertical: 10,
                    paddingHorizontal: 16,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="hourglass" size={18} color="#fff" />
                      <Text style={{ color: '#fff', fontWeight: '600', fontSize: 14 }}>
                        Awaiting Your Approval
                      </Text>
                    </View>
                    <View style={{
                      backgroundColor: colors.success,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      borderRadius: 12,
                    }}>
                      <Text style={{ fontSize: 11, color: '#fff', fontWeight: '600' }}>
                        Returning Scholar
                      </Text>
                    </View>
                  </View>

                  {/* Student Info */}
                  <View style={{ padding: 16 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                      <View style={{
                        width: 60,
                        height: 60,
                        borderRadius: 30,
                        backgroundColor: colors.primary + '15',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                        <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.primary }}>
                          {app.full_name?.split(' ').map(n => n[0]).join('').substring(0, 2) || '?'}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.text }}>
                          {app.full_name}
                        </Text>
                        <Text style={{ fontSize: 14, color: colors.textSecondary, marginTop: 2 }}>
                          {app.course_of_study}
                        </Text>
                      </View>
                    </View>

                    {/* Info Grid */}
                    <View style={{
                      backgroundColor: colors.backgroundLight,
                      borderRadius: 12,
                      padding: 14,
                    }}>
                      <View style={{ flexDirection: 'row', marginBottom: 10 }}>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <Ionicons name="mail-outline" size={14} color={colors.textMuted} />
                            <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '500' }}>Email</Text>
                          </View>
                          <Text style={{ fontSize: 13, color: colors.text, fontWeight: '600' }}>{app.email}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <Ionicons name="business-outline" size={14} color={colors.textMuted} />
                            <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '500' }}>Previous Dept</Text>
                          </View>
                          <Text style={{ fontSize: 13, color: colors.text, fontWeight: '600' }}>
                            {app.previous_department || 'N/A'}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row' }}>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <Ionicons name="stats-chart" size={14} color={colors.textMuted} />
                            <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '500' }}>GPA</Text>
                          </View>
                          <Text style={{ fontSize: 13, color: colors.text, fontWeight: '600' }}>
                            {app.cumulative_gpa || 'N/A'}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                            <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '500' }}>Applied</Text>
                          </View>
                          <Text style={{ fontSize: 13, color: colors.text, fontWeight: '600' }}>
                            {new Date(app.submitted_at).toLocaleDateString()}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Action Button */}
                    <TouchableOpacity 
                      style={{
                        backgroundColor: colors.primary,
                        borderRadius: 12,
                        paddingVertical: 14,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 10,
                        marginTop: 16,
                      }}
                      onPress={() => {
                        setSelectedScholarshipApp(app);
                        setCommitmentNotes("");
                        setShowScholarshipModal(true);
                      }}
                    >
                      <Ionicons name="checkmark-circle" size={22} color="#fff" />
                      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>
                        Review & Approve Commitment
                      </Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Approved Contracts Tab */}
        {activeTab === "approved" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-done-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Approved Contracts</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Students with approved unit loads</Text>

            {approvedContracts.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No approved contracts yet</Text>
                <Text style={styles.emptySubtext}>Approved contracts will appear here</Text>
              </View>
            ) : (
              approvedContracts.map((contract) => (
                <View key={contract.id} style={styles.approvedCard}>
                  <View style={styles.contractHeader}>
                    <View style={[styles.studentAvatar, { backgroundColor: '#E8F5E9' }]}>
                      <Ionicons name="person" size={24} color={colors.success} />
                    </View>
                    <View style={styles.contractInfo}>
                      <Text style={styles.studentName}>{contract.student_name}</Text>
                      <Text style={styles.studentEmail}>{contract.student_email}</Text>
                      <Text style={styles.jobTitle}>{contract.job_title}</Text>
                    </View>
                    <View style={styles.approvedBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                      <Text style={styles.approvedText}>Approved</Text>
                    </View>
                  </View>

                  <View style={styles.approvedDetails}>
                    <View style={styles.unitLoadHighlight}>
                      <Ionicons name="school" size={24} color={colors.primary} />
                      <View>
                        <Text style={styles.unitLoadLabel}>Allowed Unit Load</Text>
                        <Text style={styles.unitLoadValue}>{contract.allowed_units} units</Text>
                      </View>
                    </View>
                    <View style={styles.workingHoursBox}>
                      <Text style={styles.workingHoursLabel}>Working</Text>
                      <Text style={styles.workingHoursValue}>{contract.working_hours} hrs/week</Text>
                    </View>
                  </View>

                  {contract.dsf_notes && (
                    <View style={styles.notesBox}>
                      <Text style={styles.notesLabel}>DSF Notes:</Text>
                      <Text style={styles.notesText}>{contract.dsf_notes}</Text>
                    </View>
                  )}

                  <Text style={styles.approvedDate}>
                    Approved: {new Date(contract.dsf_approved_at).toLocaleDateString()}
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* Work Hours Tab */}
        {activeTab === "workhours" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="time-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Student Work Hours & Computation</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              View tithes and student account computations based on approved hours
            </Text>

            {/* Month/Year Filter */}
            <View style={styles.filterContainer}>
              <View style={styles.filterRow}>
                <View style={styles.filterItem}>
                  <Text style={styles.filterLabel}>Month</Text>
                  <View style={styles.pickerWrapper}>
                    <Picker
                      selectedValue={selectedMonth}
                      onValueChange={(value) => setSelectedMonth(value)}
                      style={styles.picker}
                    >
                      {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                        <Picker.Item key={m} label={getMonthName(m)} value={m} />
                      ))}
                    </Picker>
                  </View>
                </View>
                <View style={styles.filterItem}>
                  <Text style={styles.filterLabel}>Year</Text>
                  <View style={styles.pickerWrapper}>
                    <Picker
                      selectedValue={selectedYear}
                      onValueChange={(value) => setSelectedYear(value)}
                      style={styles.picker}
                    >
                      {[2024, 2025, 2026].map(y => (
                        <Picker.Item key={y} label={y.toString()} value={y} />
                      ))}
                    </Picker>
                  </View>
                </View>
              </View>

              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <Ionicons name="search-outline" size={20} color={colors.textMuted} />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search student name, ID, or department..."
                  placeholderTextColor={colors.textMuted}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={handleSearch}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => { setSearchQuery(""); fetchWorkHoursData(); }}>
                    <Ionicons name="close-circle" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Rate Per Hour Display */}
            <View style={styles.rateDisplayCard}>
              <View style={styles.rateDisplayRow}>
                <Ionicons name="cash-outline" size={20} color={colors.primary} />
                <Text style={styles.rateDisplayLabel}>Current Rate per Hour:</Text>
                <Text style={styles.rateDisplayValue}>₱{ratePerHour.toFixed(2)}</Text>
              </View>
            </View>

            {/* Hours Summary Cards */}
            {workHoursSummary && (
              <View style={styles.workHoursSummaryContainer}>
                <View style={[styles.summaryCard, { backgroundColor: '#E8F5E9' }]}>
                  <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                  <Text style={[styles.summaryNumber, { color: colors.success }]}>
                    {parseFloat(workHoursSummary.totalApprovedHours || workHoursSummary.totalMonthlyHours || 0).toFixed(1)}h
                  </Text>
                  <Text style={styles.summaryLabel}>Approved Hours</Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: '#FFF3E0' }]}>
                  <Ionicons name="time" size={24} color={colors.warning} />
                  <Text style={[styles.summaryNumber, { color: colors.warning }]}>
                    {parseFloat(workHoursSummary.totalPendingHours || 0).toFixed(1)}h
                  </Text>
                  <Text style={styles.summaryLabel}>Pending Hours</Text>
                </View>
                <View style={styles.summaryCard}>
                  <Ionicons name="people" size={24} color={colors.primary} />
                  <Text style={styles.summaryNumber}>{workHoursSummary.totalStudents}</Text>
                  <Text style={styles.summaryLabel}>Active Students</Text>
                </View>
              </View>
            )}

            {/* Combined Tithes & Student Account Table */}
            <View style={styles.computationSection}>
              <View style={styles.computationHeader}>
                <View style={styles.computationHeaderRow}>
                  <View>
                    <Text style={styles.computationTitle}>Tithes Computation</Text>
                    <Text style={styles.computationFormula}>Formula: Rate × Approved Hours × 10%</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.exportBtn}
                    onPress={() => exportToExcel()}
                  >
                    <Ionicons name="download-outline" size={18} color="#fff" />
                    <Text style={styles.exportBtnText}>Export</Text>
                  </TouchableOpacity>
                </View>
              </View>
              
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderCell, { flex: 2 }]}>STUDENT</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>APPROVED</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>NOT APPROVED</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'right' }]}>TITHES</Text>
              </View>

              {loadingWorkHours ? (
                <View style={styles.emptyState}>
                  <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                  <Text style={styles.emptyText}>Loading...</Text>
                </View>
              ) : workHoursStudents.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>No students found</Text>
                </View>
              ) : (
                <>
                  {workHoursStudents.map((student) => {
                    const approvedHours = parseFloat(student.approved_hours || 0);
                    const totalSubmittedHours = parseFloat(student.monthly_hours || 0);
                    const notApprovedHours = Math.max(0, totalSubmittedHours - approvedHours);
                    const rate = getStudentRate(student);
                    const tithesAmount = rate * approvedHours * 0.10;
                    return (
                      <TouchableOpacity 
                        key={student.contract_id} 
                        style={styles.tableRow}
                        onPress={() => viewStudentDetail(student)}
                      >
                        <View style={[styles.tableCell, { flex: 2 }]}>
                          <Text style={styles.tableCellName}>{student.student_name}</Text>
                          <Text style={styles.tableCellSub}>{student.department}</Text>
                        </View>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', color: colors.success, fontWeight: '600' }]}>
                          {approvedHours.toFixed(1)}h
                        </Text>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', color: notApprovedHours > 0 ? colors.warning : colors.textMuted, fontWeight: '500' }]}>
                          {notApprovedHours.toFixed(1)}h
                        </Text>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: colors.success, fontWeight: '600' }]}>
                          ₱{tithesAmount.toFixed(2)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  
                  {/* Total Row */}
                  <View style={styles.tableTotalRow}>
                    <Text style={[styles.tableTotalCell, { flex: 2 }]}>TOTAL</Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'center', color: colors.success }]}>
                      {workHoursStudents.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0).toFixed(1)}h
                    </Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'center', color: colors.warning }]}>
                      {Math.max(0, workHoursStudents.reduce((sum, s) => sum + parseFloat(s.monthly_hours || 0), 0) - workHoursStudents.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0)).toFixed(1)}h
                    </Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'right', color: colors.success }]}>
                      ₱{workHoursStudents.reduce((sum, s) => {
                        const hours = parseFloat(s.approved_hours || 0);
                        const rate = getStudentRate(s);
                        return sum + (rate * hours * 0.10);
                      }, 0).toFixed(2)}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Student Account Table */}
            <View style={[styles.computationSection, { marginTop: 20 }]}>
              <View style={styles.computationHeader}>
                <View style={styles.computationHeaderRow}>
                  <View>
                    <Text style={styles.computationTitle}>Student Account Computation</Text>
                    <Text style={styles.computationFormula}>Formula: Rate × Approved Hours × 90%</Text>
                  </View>
                </View>
              </View>
              
              {/* Table Header */}
              <View style={styles.tableHeader}>
                <Text style={[styles.tableHeaderCell, { flex: 2 }]}>STUDENT</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>APPROVED</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'center' }]}>NOT APPROVED</Text>
                <Text style={[styles.tableHeaderCell, { flex: 1, textAlign: 'right' }]}>STUDENT ACCT</Text>
              </View>

              {loadingWorkHours ? (
                <View style={styles.emptyState}>
                  <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                  <Text style={styles.emptyText}>Loading...</Text>
                </View>
              ) : workHoursStudents.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>No students found</Text>
                </View>
              ) : (
                <>
                  {workHoursStudents.map((student) => {
                    const approvedHours = parseFloat(student.approved_hours || 0);
                    const totalSubmittedHours = parseFloat(student.monthly_hours || 0);
                    const notApprovedHours = Math.max(0, totalSubmittedHours - approvedHours);
                    const rate = getStudentRate(student);
                    const studentAccountAmount = rate * approvedHours * 0.90;
                    return (
                      <TouchableOpacity 
                        key={`sa-${student.contract_id}`} 
                        style={styles.tableRow}
                        onPress={() => viewStudentDetail(student)}
                      >
                        <View style={[styles.tableCell, { flex: 2 }]}>
                          <Text style={styles.tableCellName}>{student.student_name}</Text>
                          <Text style={styles.tableCellSub}>{student.department}</Text>
                        </View>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', color: colors.success, fontWeight: '600' }]}>
                          {approvedHours.toFixed(1)}h
                        </Text>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'center', color: notApprovedHours > 0 ? colors.warning : colors.textMuted, fontWeight: '500' }]}>
                          {notApprovedHours.toFixed(1)}h
                        </Text>
                        <Text style={[styles.tableCell, { flex: 1, textAlign: 'right', color: colors.primary, fontWeight: '600' }]}>
                          ₱{studentAccountAmount.toFixed(2)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                  
                  {/* Total Row */}
                  <View style={styles.tableTotalRow}>
                    <Text style={[styles.tableTotalCell, { flex: 2 }]}>TOTAL</Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'center', color: colors.success }]}>
                      {workHoursStudents.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0).toFixed(1)}h
                    </Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'center', color: colors.warning }]}>
                      {Math.max(0, workHoursStudents.reduce((sum, s) => sum + parseFloat(s.monthly_hours || 0), 0) - workHoursStudents.reduce((sum, s) => sum + parseFloat(s.approved_hours || 0), 0)).toFixed(1)}h
                    </Text>
                    <Text style={[styles.tableTotalCell, { flex: 1, textAlign: 'right', color: colors.primary }]}>
                      ₱{workHoursStudents.reduce((sum, s) => {
                        const hours = parseFloat(s.approved_hours || 0);
                        const rate = getStudentRate(s);
                        return sum + (rate * hours * 0.90);
                      }, 0).toFixed(2)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Contract Review Modal */}
      <Modal
        visible={showContractModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowContractModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Review Contract</Text>
              <TouchableOpacity onPress={() => {
                setShowContractModal(false);
                setSelectedContract(null);
                setAllowedUnits("");
                setDsfNotes("");
              }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedContract && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.studentSection}>
                  <View style={styles.modalStudentAvatar}>
                    <Ionicons name="person" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.modalStudentName}>{selectedContract.student_name}</Text>
                  <Text style={styles.modalStudentId}>ID: {selectedContract.student_id}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Job Position</Text>
                  <Text style={styles.modalValue}>{selectedContract.job_title}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Department</Text>
                  <Text style={styles.modalValue}>{selectedContract.department}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Work Supervisor</Text>
                  <Text style={styles.modalValue}>{selectedContract.supervisor_name}</Text>
                </View>

                <View style={styles.modalRow}>
                  <View style={[styles.modalSection, { flex: 1 }]}>
                    <Text style={styles.modalLabel}>Working Hours</Text>
                    <Text style={styles.modalValue}>{selectedContract.working_hours} hrs/week</Text>
                  </View>
                  <View style={[styles.modalSection, { flex: 1 }]}>
                    <Text style={styles.modalLabel}>Requested Units</Text>
                    <Text style={styles.modalValue}>{selectedContract.unit_load || 'Not specified'}</Text>
                  </View>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Tasks & Responsibilities</Text>
                  <Text style={styles.modalValue}>{selectedContract.tasks}</Text>
                </View>

                {selectedContract.additional_terms && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Additional Terms</Text>
                    <Text style={styles.modalValue}>{selectedContract.additional_terms}</Text>
                  </View>
                )}

                <View style={styles.divider} />

                <Text style={styles.decisionTitle}>Your Decision</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Allowed Unit Load *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. 15"
                    placeholderTextColor={colors.textMuted}
                    value={allowedUnits}
                    onChangeText={setAllowedUnits}
                    keyboardType="numeric"
                  />
                  <Text style={styles.inputHint}>
                    Maximum units the student can take while working
                  </Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Notes (Optional)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Add any notes or conditions..."
                    placeholderTextColor={colors.textMuted}
                    value={dsfNotes}
                    onChangeText={setDsfNotes}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.rejectButton}
                onPress={() => handleContractDecision('rejected')}
              >
                <Ionicons name="close" size={18} color={colors.error} />
                <Text style={styles.rejectButtonText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleContractDecision('dsf_approved')}>
                <LinearGradient
                  colors={[colors.accent, colors.accentLight]}
                  style={styles.approveButton}
                >
                  <Ionicons name="checkmark" size={18} color={colors.text} />
                  <Text style={styles.approveButtonText}>Approve Unit Load</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile Modal */}
      <ProfileModal 
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userProfile={userProfile}
        onProfileUpdate={(updatedProfile) => {
          if (refreshProfile) refreshProfile();
        }}
      />

      {/* Global Search Modal */}
      <GlobalSearch 
        visible={showSearchModal}
        onClose={() => setShowSearchModal(false)}
        onSelectResult={(type, item) => {
          console.log('Selected:', type, item);
        }}
      />

      {/* Student Detail Modal */}
      <Modal
        visible={showStudentDetailModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowStudentDetailModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Work Hours Detail</Text>
              <TouchableOpacity onPress={() => setShowStudentDetailModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedStudentDetail && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.studentSection}>
                  <View style={styles.modalStudentAvatar}>
                    <Ionicons name="person" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.modalStudentName}>{selectedStudentDetail.student_name}</Text>
                  <Text style={styles.modalStudentId}>{selectedStudentDetail.job_title}</Text>
                  <Text style={styles.modalStudentId}>{selectedStudentDetail.department}</Text>
                </View>

                {/* Summary Stats */}
                <View style={styles.detailSummaryGrid}>
                  <View style={styles.detailSummaryItem}>
                    <Text style={styles.detailSummaryValue}>{selectedStudentDetail.summary?.totalHours || '0'}h</Text>
                    <Text style={styles.detailSummaryLabel}>Total Hours</Text>
                  </View>
                  <View style={styles.detailSummaryItem}>
                    <Text style={[styles.detailSummaryValue, { color: colors.success }]}>{selectedStudentDetail.summary?.presentDays || 0}</Text>
                    <Text style={styles.detailSummaryLabel}>Present</Text>
                  </View>
                  <View style={styles.detailSummaryItem}>
                    <Text style={[styles.detailSummaryValue, { color: colors.error }]}>{selectedStudentDetail.summary?.absentDays || 0}</Text>
                    <Text style={styles.detailSummaryLabel}>Absent</Text>
                  </View>
                  <View style={styles.detailSummaryItem}>
                    <Text style={[styles.detailSummaryValue, { color: colors.warning }]}>{selectedStudentDetail.summary?.lateDays || 0}</Text>
                    <Text style={styles.detailSummaryLabel}>Late</Text>
                  </View>
                </View>

                {/* Weekly Breakdown */}
                {selectedStudentDetail.weeklyBreakdown && selectedStudentDetail.weeklyBreakdown.length > 0 && (
                  <View style={styles.weeklySection}>
                    <Text style={styles.weeklySectionTitle}>Weekly Breakdown</Text>
                    {selectedStudentDetail.weeklyBreakdown.map((week, index) => (
                      <View key={index} style={styles.weeklyRow}>
                        <Text style={styles.weeklyDate}>Week of {new Date(week.weekStart).toLocaleDateString()}</Text>
                        <View style={styles.weeklyStats}>
                          <Text style={styles.weeklyHours}>{parseFloat(week.hours).toFixed(1)}h</Text>
                          <Text style={styles.weeklyDays}>{week.days} days</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Recent Records */}
                {selectedStudentDetail.records && selectedStudentDetail.records.length > 0 && (
                  <View style={styles.recordsSection}>
                    <Text style={styles.weeklySectionTitle}>Recent Records</Text>
                    {selectedStudentDetail.records.slice(0, 10).map((record, index) => (
                      <View key={index} style={styles.recordRow}>
                        <Text style={styles.recordDate}>
                          {new Date(record.record_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </Text>
                        <Text style={styles.recordTime}>
                          {record.time_in?.slice(0, 5) || '--:--'} - {record.time_out?.slice(0, 5) || '--:--'}
                        </Text>
                        <Text style={[styles.recordHours, { color: colors.primary }]}>
                          {parseFloat(record.hours_worked || 0).toFixed(1)}h
                        </Text>
                        <View style={[styles.recordStatusBadge, {
                          backgroundColor: record.status === 'present' ? '#E8F5E9' : 
                            record.status === 'absent' ? '#FFEBEE' : 
                            record.status === 'late' ? '#FFF8E1' : '#F5F5F5'
                        }]}>
                          <Text style={[styles.recordStatusText, {
                            color: record.status === 'present' ? colors.success : 
                              record.status === 'absent' ? colors.error : 
                              record.status === 'late' ? colors.warning : colors.textMuted
                          }]}>
                            {record.status?.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.closeDetailButton}
                onPress={() => setShowStudentDetailModal(false)}
              >
                <Text style={styles.closeDetailButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Scholarship Commitment Approval Modal */}
      <Modal
        visible={showScholarshipModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowScholarshipModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxWidth: 600 }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="ribbon" size={24} color={colors.warning} />
                <Text style={styles.modalTitle}>Commitment Approval</Text>
              </View>
              <TouchableOpacity onPress={() => setShowScholarshipModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {selectedScholarshipApp && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Student Information */}
                <View style={styles.contractDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Student Name</Text>
                    <Text style={styles.detailValue}>{selectedScholarshipApp.full_name}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Email</Text>
                    <Text style={styles.detailValue}>{selectedScholarshipApp.email}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Course</Text>
                    <Text style={styles.detailValue}>{selectedScholarshipApp.course_of_study}</Text>
                  </View>
                  {selectedScholarshipApp.year_level && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Year Level</Text>
                      <Text style={styles.detailValue}>{selectedScholarshipApp.year_level}</Text>
                    </View>
                  )}
                  {selectedScholarshipApp.cumulative_gpa && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Cumulative GPA</Text>
                      <Text style={styles.detailValue}>{selectedScholarshipApp.cumulative_gpa}</Text>
                    </View>
                  )}
                  {selectedScholarshipApp.previous_department && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Previous Department</Text>
                      <Text style={styles.detailValue}>{selectedScholarshipApp.previous_department}</Text>
                    </View>
                  )}
                  {selectedScholarshipApp.work_supervisor && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Previous Supervisor</Text>
                      <Text style={styles.detailValue}>{selectedScholarshipApp.work_supervisor}</Text>
                    </View>
                  )}
                </View>

                {/* Commitment Requirements */}
                <View style={{
                  backgroundColor: '#FFF8E1',
                  padding: 16,
                  borderRadius: 12,
                  marginTop: 16,
                  borderWidth: 1,
                  borderColor: colors.warning
                }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 }}>
                    <Ionicons name="shield-checkmark" size={16} /> Commitment Requirements
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 22 }}>
                    The student has acknowledged the following requirements:{'\n\n'}
                    a. Commitment to fulfill academic responsibilities and work-hour obligations{'\n'}
                    b. Adherence to all university policies and standards{'\n'}
                    c. No INC grades at the end of each semester{'\n'}
                    d. Minimum work evaluation result of "Satisfactory"{'\n'}
                    e. No record of major or critical infractions{'\n'}
                    f. At least "Satisfactory" in Student Convocation grade
                  </Text>
                </View>

                {/* Uploaded Requirement Documents */}
                {(selectedScholarshipApp.grades_upload || selectedScholarshipApp.evaluation_form_upload || selectedScholarshipApp.convocation_grade_upload) && (
                  <View style={{
                    backgroundColor: colors.backgroundLight,
                    padding: 16,
                    borderRadius: 12,
                    marginTop: 16,
                    borderWidth: 1,
                    borderColor: colors.primary
                  }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 16 }}>
                      <Ionicons name="document-attach" size={16} /> Uploaded Requirement Documents
                    </Text>
                    
                    {/* Grades Photo */}
                    {selectedScholarshipApp.grades_upload && (
                      <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          Academic Grades (AOLIS/RAO)
                        </Text>
                        <TouchableOpacity onPress={() => setImageViewer({ visible: true, uri: getFullFileUrl(selectedScholarshipApp.grades_upload), title: 'Academic Grades' })} activeOpacity={0.8}>
                          <Image 
                            source={{ uri: getFullFileUrl(selectedScholarshipApp.grades_upload) }}
                            style={{ width: '100%', height: 200, borderRadius: 10, resizeMode: 'contain', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}
                          />
                          <Text style={{ fontSize: 12, color: colors.primary, marginTop: 6, textAlign: 'center' }}>Tap to view & zoom</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {/* Evaluation Form Photo */}
                    {selectedScholarshipApp.evaluation_form_upload && (
                      <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          Work Evaluation Form
                        </Text>
                        <TouchableOpacity onPress={() => setImageViewer({ visible: true, uri: getFullFileUrl(selectedScholarshipApp.evaluation_form_upload), title: 'Work Evaluation Form' })} activeOpacity={0.8}>
                          <Image 
                            source={{ uri: getFullFileUrl(selectedScholarshipApp.evaluation_form_upload) }}
                            style={{ width: '100%', height: 200, borderRadius: 10, resizeMode: 'contain', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}
                          />
                          <Text style={{ fontSize: 12, color: colors.primary, marginTop: 6, textAlign: 'center' }}>Tap to view & zoom</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    
                    {/* Convocation Grade Photo */}
                    {selectedScholarshipApp.convocation_grade_upload && (
                      <View style={{ marginBottom: 8 }}>
                        <Text style={{ fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          Student Convocation Grade
                        </Text>
                        <TouchableOpacity onPress={() => setImageViewer({ visible: true, uri: getFullFileUrl(selectedScholarshipApp.convocation_grade_upload), title: 'Student Convocation Grade' })} activeOpacity={0.8}>
                          <Image 
                            source={{ uri: getFullFileUrl(selectedScholarshipApp.convocation_grade_upload) }}
                            style={{ width: '100%', height: 200, borderRadius: 10, resizeMode: 'contain', backgroundColor: '#fff', borderWidth: 1, borderColor: colors.border }}
                          />
                          <Text style={{ fontSize: 12, color: colors.primary, marginTop: 6, textAlign: 'center' }}>Tap to view & zoom</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                  </View>
                )}

                {/* Acknowledged Requirements Details */}
                {selectedScholarshipApp.acknowledged_requirements && (
                  <View style={{
                    backgroundColor: '#E3F2FD',
                    padding: 16,
                    borderRadius: 12,
                    marginTop: 16,
                    borderWidth: 1,
                    borderColor: colors.primary
                  }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12 }}>
                      <Ionicons name="clipboard" size={16} /> Submitted Requirements Info
                    </Text>
                    {(() => {
                      try {
                        const reqData = typeof selectedScholarshipApp.acknowledged_requirements === 'string' 
                          ? JSON.parse(selectedScholarshipApp.acknowledged_requirements) 
                          : selectedScholarshipApp.acknowledged_requirements;
                        return (
                          <View style={{ gap: 8 }}>
                            {reqData.hasIncGrades && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • INC Grades Status: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.hasIncGrades}</Text>
                              </Text>
                            )}
                            {reqData.workEvaluationGrade && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • Work Evaluation Grade: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.workEvaluationGrade}</Text>
                              </Text>
                            )}
                            {reqData.convocationGrade && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • Convocation Grade: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.convocationGrade}</Text>
                              </Text>
                            )}
                            {reqData.hasMajorInfractions && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • Major Infractions: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.hasMajorInfractions}</Text>
                              </Text>
                            )}
                            {reqData.psychTestDate && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • Psych Test Date: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.psychTestDate}</Text>
                              </Text>
                            )}
                            {reqData.willingToWorkHoliday && (
                              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                • Willing to Work During Holiday: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.willingToWorkHoliday}</Text>
                              </Text>
                            )}
                          </View>
                        );
                      } catch (e) {
                        return <Text style={{ fontSize: 13, color: colors.textMuted }}>Unable to parse requirements data</Text>;
                      }
                    })()}
                  </View>
                )}

                {/* DSF Notes Input */}
                <View style={{ marginTop: 16 }}>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8 }}>
                    DSF Notes (Optional)
                  </Text>
                  <TextInput
                    style={[styles.textInput, { height: 80, textAlignVertical: 'top' }]}
                    placeholder="Add any notes about this commitment approval..."
                    placeholderTextColor={colors.textMuted}
                    value={commitmentNotes}
                    onChangeText={setCommitmentNotes}
                    multiline
                  />
                </View>

                {/* Action Buttons */}
                <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                  <TouchableOpacity
                    style={[styles.actionButton, { flex: 1, backgroundColor: colors.error }]}
                    onPress={() => {
                      Alert.alert(
                        "Reject Commitment",
                        "Are you sure you want to reject this student's commitment? This will block their application progress.",
                        [
                          { text: "Cancel", style: "cancel" },
                          { 
                            text: "Reject", 
                            style: "destructive",
                            onPress: () => handleScholarshipCommitment(selectedScholarshipApp.id, false)
                          }
                        ]
                      );
                    }}
                  >
                    <Ionicons name="close-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Reject</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionButton, { flex: 1, backgroundColor: colors.success }]}
                    onPress={() => handleScholarshipCommitment(selectedScholarshipApp.id, true)}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Approve</Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.closeButton, { marginTop: 16 }]}
              onPress={() => setShowScholarshipModal(false)}
            >
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <ImageViewerModal
        visible={imageViewer.visible}
        imageUri={imageViewer.uri}
        title={imageViewer.title}
        onClose={() => setImageViewer({ visible: false, uri: null, title: '' })}
      />
    </View>
  );
};

export default DSFDashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
  },
  header: {
    paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    justifyContent: 'center',
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
  },
  userName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  departmentLabel: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    marginTop: 2,
  },
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerActionBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 15,
    padding: 15,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 5,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginTop: 2,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    marginHorizontal: 20,
    marginTop: -15,
    borderRadius: 15,
    padding: 5,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  activeTab: {
    backgroundColor: colors.backgroundLight,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    flex: 1,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 15,
    marginLeft: 34,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: colors.background,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '600',
    marginTop: 15,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 5,
    textAlign: 'center',
  },
  contractCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contractHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  studentAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contractInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  studentId: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  studentEmail: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  jobTitle: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 4,
    fontWeight: '500',
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
    alignSelf: 'flex-start',
  },
  pendingText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.warning,
  },
  contractDetails: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 12,
  },
  detailBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    gap: 10,
  },
  detailLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  supervisorInfo: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  supervisorLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  supervisorName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  departmentName: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    gap: 8,
  },
  reviewButtonText: {
    color: colors.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  approvedCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
    alignSelf: 'flex-start',
  },
  approvedText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.success,
  },
  approvedDetails: {
    flexDirection: 'row',
    gap: 15,
    marginTop: 12,
    marginBottom: 12,
  },
  unitLoadHighlight: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    gap: 12,
  },
  unitLoadLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  unitLoadValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  workingHoursBox: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workingHoursLabel: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  workingHoursValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
  },
  notesBox: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
  },
  notesLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 13,
    color: colors.text,
  },
  approvedDate: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'right',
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
    padding: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalBody: {
    maxHeight: 450,
  },
  studentSection: {
    alignItems: 'center',
    marginBottom: 20,
    paddingVertical: 15,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
  },
  modalStudentAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  modalStudentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalStudentId: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  modalSection: {
    marginBottom: 15,
  },
  modalRow: {
    flexDirection: 'row',
    gap: 15,
  },
  modalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  modalValue: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 20,
  },
  decisionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 15,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  inputHint: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
    marginLeft: 4,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.error,
    gap: 6,
  },
  rejectButtonText: {
    color: colors.error,
    fontWeight: '600',
  },
  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  approveButtonText: {
    color: colors.text,
    fontWeight: '600',
  },
  // Work Hours Tab Styles
  filterContainer: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 15,
  },
  filterItem: {
    flex: 1,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  pickerWrapper: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picker: {
    height: 45,
    color: colors.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    height: 45,
    fontSize: 14,
    color: colors.text,
  },
  workHoursSummaryContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  summaryNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 6,
  },
  summaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Rate Display Card
  rateDisplayCard: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rateDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rateDisplayLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  rateDisplayValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
    marginLeft: 'auto',
  },
  // Sub-tabs for Tithes and Student Account
  subTabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 4,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  subTabActive: {
    backgroundColor: colors.backgroundLight,
  },
  subTabText: {
    fontSize: 13,
    color: colors.textMuted,
    fontWeight: '500',
  },
  subTabTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  // Computation Section
  computationSection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  computationHeader: {
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  computationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  computationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  computationFormula: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.success,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  // Table Styles
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  tableHeaderCell: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  tableCell: {
    fontSize: 14,
    color: colors.text,
  },
  tableCellName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  tableCellSub: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  tableTotalRow: {
    flexDirection: 'row',
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
  },
  tableTotalCell: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.text,
  },
  workHoursCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  hoursGrid: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 12,
    marginTop: 12,
    marginBottom: 12,
    alignItems: 'center',
  },
  hoursGridItem: {
    flex: 1,
    alignItems: 'center',
  },
  hoursGridDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  hoursGridLabel: {
    fontSize: 10,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  hoursGridValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  supervisorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  supervisorInfoText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  viewDetailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 4,
  },
  viewDetailText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  // Student Detail Modal Styles
  detailSummaryGrid: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },
  detailSummaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  detailSummaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  detailSummaryLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
  },
  weeklySection: {
    marginBottom: 20,
  },
  weeklySectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  weeklyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  weeklyDate: {
    fontSize: 13,
    color: colors.text,
  },
  weeklyStats: {
    flexDirection: 'row',
    gap: 15,
  },
  weeklyHours: {
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.primary,
  },
  weeklyDays: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  recordsSection: {
    marginBottom: 20,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  recordDate: {
    flex: 2,
    fontSize: 13,
    color: colors.text,
  },
  recordTime: {
    flex: 2,
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  recordHours: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  recordStatusBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recordStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  closeDetailButton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
  },
  closeDetailButtonText: {
    color: colors.textSecondary,
    fontWeight: '600',
  },
});
