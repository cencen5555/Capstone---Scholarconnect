import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { databaseService, userService } from "../../lib/api";
import { useUser } from "../../hooks/useUser";
import { Picker } from '@react-native-picker/picker';
import ProfileModal from "../../Components/ProfileModal";
import GlobalSearch from "../../Components/GlobalSearch";
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { PieChart, BarChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

// Web-safe pie chart (avoids react-native-chart-kit transform-origin DOM error)
const JobStatusPieChartWeb = ({ pendingCount, approvedCount, rejectedCount }) => {
  const total = pendingCount + approvedCount + rejectedCount;
  const size = Math.min(width - 80, 200);

  let gradientParts = [];
  let deg = 0;
  if (pendingCount > 0) {
    const pct = (pendingCount / total) * 100;
    gradientParts.push(`#E6B800 ${deg}% ${deg + pct}%`);
    deg += pct;
  }
  if (approvedCount > 0) {
    const pct = (approvedCount / total) * 100;
    gradientParts.push(`#28a745 ${deg}% ${deg + pct}%`);
    deg += pct;
  }
  if (rejectedCount > 0) {
    const pct = (rejectedCount / total) * 100;
    gradientParts.push(`#dc3545 ${deg}% ${deg + pct}%`);
  }

  const conicGradient = total > 0
    ? `conic-gradient(${gradientParts.join(', ')})`
    : 'conic-gradient(#E0E0E0 0% 100%)';

  return (
    <View style={{ alignItems: 'center' }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: conicGradient,
          flexShrink: 0,
        }}
        title={`Total: ${total} jobs`}
      />
    </View>
  );
};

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

const FinanceOfficeDashboard = () => {
  const { user, userProfile, logout, refreshProfile } = useUser();
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingJobs, setPendingJobs] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [hoursRequests, setHoursRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobModal, setShowJobModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [requiredWorkingHours, setRequiredWorkingHours] = useState("");
  
  // Profile & Search
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  
  // Work Requirements State
  const [workRequirements, setWorkRequirements] = useState(null);
  const [workStatistics, setWorkStatistics] = useState(null);
  const [loadingRequirements, setLoadingRequirements] = useState(false);
  const [targetStudents, setTargetStudents] = useState("");
  const [requiredHours, setRequiredHours] = useState("");
  const [maxHours, setMaxHours] = useState("");
  const [minHours, setMinHours] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Department Students Modal State
  const [showDepartmentModal, setShowDepartmentModal] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentStudents, setDepartmentStudents] = useState([]);
  const [loadingDepartmentStudents, setLoadingDepartmentStudents] = useState(false);
  
  // Rate per Hour State
  const [ratePerHour, setRatePerHour] = useState("");
  const [savingRate, setSavingRate] = useState(false);
  
  // Grouped jobs by department
  const [groupedPendingJobs, setGroupedPendingJobs] = useState({});
  const [groupedApprovedJobs, setGroupedApprovedJobs] = useState({});
  const [expandedDepartment, setExpandedDepartment] = useState(null);
  
  // Department Jobs Modal State
  const [showDeptJobsModal, setShowDeptJobsModal] = useState(false);
  const [selectedDeptJobs, setSelectedDeptJobs] = useState([]);
  const [selectedDeptName, setSelectedDeptName] = useState("");
  const [deptJobsModalType, setDeptJobsModalType] = useState("pending"); // 'pending' or 'approved'
  
  // Job Vacancies State
  const [jobVacancies, setJobVacancies] = useState({ totalVacancies: 0, departmentBreakdown: [] });
  const [showVacanciesModal, setShowVacanciesModal] = useState(false);
  
  // Approved Students Count
  const [approvedStudentsCount, setApprovedStudentsCount] = useState(0);
  
  // Job Rate Input State
  const [jobRateInput, setJobRateInput] = useState("");

  // Chart stats for Report tab (pendingCount, approvedCount, rejectedCount, departmentNames, departmentCounts)
  const [chartStats, setChartStats] = useState(null);

  useEffect(() => {
    fetchFinanceData();
  }, []);

  useEffect(() => {
    if (activeTab === 'requirements') {
      fetchWorkRequirementsData();
      fetchChartStats();
    }
  }, [activeTab, selectedMonth, selectedYear]);

  const fetchChartStats = async () => {
    try {
      const stats = await databaseService.getFinanceChartStats();
      setChartStats(stats);
    } catch (error) {
      console.error('Error fetching chart stats:', error);
      setChartStats(null);
    }
  };

  const fetchFinanceData = async () => {
    try {
      setLoading(true);

      const pendingResponse = await databaseService.getJobsPendingFinance();
      const pendingJobsList = pendingResponse.jobs || [];
      setPendingJobs(pendingJobsList);
      
      // Group pending jobs by department
      const groupedPending = pendingJobsList.reduce((acc, job) => {
        const dept = job.department || 'Unassigned';
        if (!acc[dept]) {
          acc[dept] = [];
        }
        acc[dept].push(job);
        return acc;
      }, {});
      setGroupedPendingJobs(groupedPending);

      const approvedResponse = await databaseService.getFinanceApprovedJobs();
      const approvedJobsList = approvedResponse.jobs || [];
      setApprovedJobs(approvedJobsList);
      
      // Group approved jobs by department
      const groupedApproved = approvedJobsList.reduce((acc, job) => {
        const dept = job.department || 'Unassigned';
        if (!acc[dept]) {
          acc[dept] = [];
        }
        acc[dept].push(job);
        return acc;
      }, {});
      setGroupedApprovedJobs(groupedApproved);

      const hoursResponse = await databaseService.getPendingHoursRequests();
      setHoursRequests(hoursResponse.requests || []);
      
      // Fetch rate per hour setting
      try {
        const rateResponse = await userService.getRatePerHour();
        if (rateResponse?.rate) {
          setRatePerHour(rateResponse.rate.toString());
        }
      } catch (rateError) {
        console.log("Rate not set yet:", rateError);
      }
      
      // Fetch job vacancies summary
      try {
        const vacanciesResponse = await databaseService.getJobVacanciesSummary();
        setJobVacancies({
          totalVacancies: vacanciesResponse.totalVacancies || 0,
          departmentBreakdown: vacanciesResponse.departmentBreakdown || []
        });
      } catch (vacanciesError) {
        console.log("Could not fetch vacancies:", vacanciesError);
      }
      
      // Fetch approved students count
      try {
        const studentsCount = await databaseService.getApprovedStudentsCount();
        setApprovedStudentsCount(studentsCount);
      } catch (studentsError) {
        console.log("Could not fetch approved students count:", studentsError);
      }

    } catch (error) {
      console.error("Error fetching finance data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkRequirementsData = async () => {
    try {
      setLoadingRequirements(true);
      
      // Fetch requirements settings
      const requirements = await userService.getWorkRequirements();
      setWorkRequirements(requirements);
      setTargetStudents(requirements?.target_working_students?.toString() || "100");
      setRequiredHours(requirements?.required_hours_per_student?.toString() || "20");
      setMaxHours(requirements?.max_hours_per_week?.toString() || "40");
      setMinHours(requirements?.min_hours_per_week?.toString() || "10");
      
      // Fetch statistics
      const stats = await userService.getWorkStatistics(selectedMonth, selectedYear);
      setWorkStatistics(stats);
    } catch (error) {
      console.error("Error fetching work requirements:", error);
    } finally {
      setLoadingRequirements(false);
    }
  };

  const handleSaveRequirements = async () => {
    try {
      await userService.updateWorkRequirements({
        targetWorkingStudents: parseInt(targetStudents) || 100,
        requiredHoursPerStudent: parseInt(requiredHours) || 20,
        maxHoursPerWeek: parseInt(maxHours) || 40,
        minHoursPerWeek: parseInt(minHours) || 10
      });
      
      Alert.alert("Success", "Work requirements updated successfully");
      fetchWorkRequirementsData();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save requirements");
    }
  };
  
  const handleSaveRatePerHour = async () => {
    if (!ratePerHour.trim()) {
      Alert.alert("Error", "Please enter a rate per hour");
      return;
    }
    
    const rate = parseFloat(ratePerHour);
    if (isNaN(rate) || rate <= 0) {
      Alert.alert("Error", "Please enter a valid rate (greater than 0)");
      return;
    }
    
    try {
      setSavingRate(true);
      await userService.updateRatePerHour(rate);
      Alert.alert("Success", "Rate per hour saved successfully");
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save rate");
    } finally {
      setSavingRate(false);
    }
  };

  const getMonthName = (monthNum) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthNum - 1];
  };

  // Export Report to Excel/CSV
  const exportReportToExcel = async () => {
    try {
      if (!workStatistics?.departmentBreakdown || workStatistics.departmentBreakdown.length === 0) {
        Alert.alert("No Data", "No department data to export");
        return;
      }

      const monthName = getMonthName(selectedMonth);
      const filename = `WorkHoursReport_${monthName}_${selectedYear}.csv`;

      // Build CSV content
      let csvContent = "Department,Students,Total Hours,Required Hours\n";
      
      let totalStudents = 0;
      let totalHours = 0;
      let totalRequiredHours = 0;

      workStatistics.departmentBreakdown.forEach(dept => {
        const students = parseInt(dept.student_count) || 0;
        const hours = parseFloat(dept.total_hours) || 0;
        const reqHours = parseFloat(dept.required_hours) || 0;
        
        totalStudents += students;
        totalHours += hours;
        totalRequiredHours += reqHours;
        
        csvContent += `"${dept.department || 'Unassigned'}",${students},${hours.toFixed(1)},${reqHours.toFixed(1)}\n`;
      });

      // Add total row
      csvContent += `\n"TOTAL",${totalStudents},${totalHours.toFixed(1)},${totalRequiredHours.toFixed(1)}\n`;

      // Add metadata
      csvContent = `Work Hours Report\nPeriod: ${monthName} ${selectedYear}\nGenerated: ${new Date().toLocaleDateString()}\n\n` + csvContent;

      if (Platform.OS === 'web') {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        Alert.alert("Success", `${filename} downloaded successfully`);
      } else {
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

  const handleDepartmentPress = async (dept) => {
    setSelectedDepartment(dept);
    setShowDepartmentModal(true);
    setLoadingDepartmentStudents(true);
    
    try {
      const students = await userService.getDepartmentStudentsWithHours(
        dept.department, 
        selectedMonth, 
        selectedYear
      );
      setDepartmentStudents(students || []);
      
      // Calculate total required hours from students' individual required hours
      // Each student now has required_hours from their job/contract
      const totalRequiredHours = (students || []).reduce(
        (sum, s) => sum + (parseFloat(s.required_hours) || 0), 
        0
      );
      
      setSelectedDepartment(prev => ({
        ...prev,
        required_hours: totalRequiredHours
      }));
    } catch (error) {
      console.error("Error fetching department students:", error);
      setDepartmentStudents([]);
    } finally {
      setLoadingDepartmentStudents(false);
    }
  };

  const handleJobDecision = async (jobId, decision) => {
    try {
      if (!jobId) {
        Alert.alert("Error", "No job selected. Please try again.");
        return;
      }

      if (decision === 'rejected' && !rejectionReason.trim()) {
        Alert.alert("Error", "Please provide a reason for rejection");
        return;
      }

      // Validate required working hours for approval
      if (decision === 'approved') {
        if (!requiredWorkingHours.trim()) {
          Alert.alert("Required Field", "Please specify the Required Working Hours/Week before approving this job request.");
          return;
        }
        const hours = parseInt(requiredWorkingHours);
        if (isNaN(hours) || hours <= 0 || hours > 40) {
          Alert.alert("Invalid Hours", "Required Working Hours must be a number between 1 and 40.");
          return;
        }
      }

      // Parse job rate if provided
      let jobRate = null;
      if (jobRateInput.trim()) {
        jobRate = parseFloat(jobRateInput);
        if (isNaN(jobRate) || jobRate <= 0) {
          Alert.alert("Invalid Rate", "Job rate must be a positive number.");
          return;
        }
      }

      const result = await databaseService.financeApproveJob(jobId, {
        status: decision,
        rejectionReason: decision === 'rejected' ? rejectionReason : null,
        requiredWorkingHours: decision === 'approved' ? parseInt(requiredWorkingHours) : null,
        jobRate: decision === 'approved' ? jobRate : null
      });

      setShowJobModal(false);
      setSelectedJob(null);
      setRejectionReason("");
      setRequiredWorkingHours("");
      setJobRateInput("");
      await fetchFinanceData();
      fetchChartStats();
      
      Alert.alert(
        "Success", 
        decision === 'approved' 
          ? "Job approved! It is now visible to students." 
          : "Job request rejected."
      );
    } catch (error) {
      console.error("Error updating job:", error);
      Alert.alert("Error", `Failed to update job: ${error.message}`);
    }
  };

  const handleHoursDecision = async (requestId, decision) => {
    try {
      await databaseService.approveHoursRequest(requestId, decision);
      await fetchFinanceData();
      Alert.alert("Success", `Hours request ${decision}`);
    } catch (error) {
      console.error("Error updating hours request:", error);
      Alert.alert("Error", `Failed to update request: ${error.message}`);
    }
  };

  const openJobModal = (job) => {
    setSelectedJob(job);
    setShowJobModal(true);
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
              <Ionicons name="cash" size={28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.welcomeText}>Finance Office</Text>
              <Text style={styles.userName}>
                {userProfile?.full_name || 'Finance Officer'}
              </Text>
              <Text style={styles.departmentLabel}>Job Approval & Budget</Text>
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
            <Ionicons name="hourglass" size={22} color="#fff" />
            <Text style={styles.statNumber}>{pendingJobs.length}</Text>
            <Text style={styles.statLabel}>Pending Jobs</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={22} color="#fff" />
            <Text style={styles.statNumber}>{approvedJobs.length}</Text>
            <Text style={styles.statLabel}>Approved</Text>
          </View>
        </View>
        
        {/* Additional Stats Row */}
        <View style={[styles.statsRow, { marginTop: 10 }]}>
          <TouchableOpacity 
            style={[styles.statCard, { backgroundColor: 'rgba(255,184,0,0.3)' }]}
            onPress={() => setShowVacanciesModal(true)}
          >
            <Ionicons name="briefcase-outline" size={22} color="#fff" />
            <Text style={styles.statNumber}>{jobVacancies.totalVacancies}</Text>
            <Text style={styles.statLabel}>Job Vacancies</Text>
          </TouchableOpacity>
          <View style={[styles.statCard, { backgroundColor: 'rgba(40,167,69,0.3)' }]}>
            <Ionicons name="people" size={22} color="#fff" />
            <Text style={styles.statNumber}>{approvedStudentsCount}</Text>
            <Text style={styles.statLabel}>Approved Students</Text>
          </View>
        </View>
        
        {/* Rate Per Hour - Prominent Display */}
        <View style={styles.ratePerHourContainer}>
          <View style={styles.ratePerHourCard}>
            <View style={styles.ratePerHourHeader}>
              <Ionicons name="cash-outline" size={24} color={colors.accent} />
              <Text style={styles.ratePerHourTitle}>Rate per Hour (Semester)</Text>
            </View>
            <View style={styles.ratePerHourInputRow}>
              <Text style={styles.ratePerHourCurrency}>₱</Text>
              <TextInput
                style={styles.ratePerHourInput}
                placeholder="Enter rate (e.g. 50.00)"
                placeholderTextColor={colors.textMuted}
                value={ratePerHour}
                onChangeText={setRatePerHour}
                keyboardType="decimal-pad"
              />
              <TouchableOpacity 
                onPress={handleSaveRatePerHour}
                disabled={savingRate || !ratePerHour.trim()}
                style={[styles.ratePerHourSaveBtn, (savingRate || !ratePerHour.trim()) && { opacity: 0.6 }]}
              >
                <Ionicons name={savingRate ? "hourglass-outline" : "save-outline"} size={18} color={colors.text} />
                <Text style={styles.ratePerHourSaveBtnText}>
                  {savingRate ? 'Saving...' : 'Save Rate'}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.ratePerHourNote}>
              This rate will be used for DSF tithes & student account computation
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {[
          { id: 'pending', label: 'Pending', icon: 'briefcase-outline' },
          { id: 'approved', label: 'Approved', icon: 'checkmark-circle-outline' },
          { id: 'requirements', label: 'Report', icon: 'document-text-outline' },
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
        {/* Pending Jobs Tab - Grouped by Department with Popup Modal */}
        {activeTab === "pending" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Job Requests by Department</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Tap a department to view pending job requests</Text>

            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : Object.keys(groupedPendingJobs).length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-done-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No pending job requests</Text>
                <Text style={styles.emptySubtext}>All caught up!</Text>
              </View>
            ) : (
              <View style={styles.departmentGrid}>
                {Object.entries(groupedPendingJobs).map(([department, jobs]) => (
                  <TouchableOpacity 
                    key={department} 
                    style={styles.departmentCard}
                    onPress={() => {
                      setSelectedDeptName(department);
                      setSelectedDeptJobs(jobs);
                      setDeptJobsModalType("pending");
                      setShowDeptJobsModal(true);
                    }}
                  >
                    <View style={styles.departmentCardIcon}>
                      <Ionicons name="business" size={28} color={colors.primary} />
                    </View>
                    <Text style={styles.departmentCardName}>{department}</Text>
                    <View style={styles.departmentCardBadge}>
                      <Text style={styles.departmentCardBadgeText}>{jobs.length}</Text>
                      <Text style={styles.departmentCardBadgeLabel}>pending</Text>
                    </View>
                    <View style={styles.departmentCardAction}>
                      <Ionicons name="arrow-forward-circle" size={24} color={colors.primary} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        )}

        {/* Approved Jobs Tab - Organized by Department with Popup Modal */}
        {activeTab === "approved" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-circle-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Approved Jobs by Department</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Tap a department to view approved jobs</Text>

            {Object.keys(groupedApprovedJobs).length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No approved jobs yet</Text>
                <Text style={styles.emptySubtext}>Approved jobs will appear here</Text>
              </View>
            ) : (
              <View style={styles.departmentGrid}>
                {Object.entries(groupedApprovedJobs).map(([department, jobs]) => {
                  const liveJobs = jobs.filter(j => j.status === 'approved');
                  const totalApplicants = jobs.reduce((sum, j) => sum + (j.applicants || 0), 0);
                  
                  return (
                    <TouchableOpacity 
                      key={department} 
                      style={[styles.departmentCard, styles.departmentCardApproved]}
                      onPress={() => {
                        setSelectedDeptName(department);
                        setSelectedDeptJobs(jobs);
                        setDeptJobsModalType("approved");
                        setShowDeptJobsModal(true);
                      }}
                    >
                      <View style={[styles.departmentCardIcon, { backgroundColor: '#E8F5E9' }]}>
                        <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                      </View>
                      <Text style={styles.departmentCardName}>{department}</Text>
                      <View style={[styles.departmentCardBadge, { backgroundColor: '#E8F5E9' }]}>
                        <Text style={[styles.departmentCardBadgeText, { color: colors.success }]}>{jobs.length}</Text>
                        <Text style={[styles.departmentCardBadgeLabel, { color: colors.success }]}>jobs</Text>
                      </View>
                      <View style={styles.departmentCardStats}>
                        <View style={styles.departmentCardStatItem}>
                          <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
                          <Text style={styles.departmentCardStatText}>{totalApplicants}</Text>
                        </View>
                        <View style={styles.departmentCardStatItem}>
                          <Ionicons name="radio-button-on" size={12} color={colors.success} />
                          <Text style={[styles.departmentCardStatText, { color: colors.success }]}>{liveJobs.length} Live</Text>
                        </View>
                      </View>
                      <View style={styles.departmentCardAction}>
                        <Ionicons name="arrow-forward-circle" size={24} color={colors.success} />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
        )}

        {/* Report Tab */}
        {activeTab === "requirements" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="document-text-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Work Hours Report</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              View statistics and department breakdown
            </Text>

            {/* Month/Year Filter for Statistics */}
            <View style={styles.filterCard}>
              <Text style={styles.filterTitle}>Report Period</Text>
              <View style={styles.filterRowContainer}>
                <View style={styles.filterItemSmall}>
                  <Text style={styles.filterLabelSmall}>Month</Text>
                  <View style={styles.pickerWrapperSmall}>
                    <Picker
                      selectedValue={selectedMonth}
                      onValueChange={(value) => setSelectedMonth(value)}
                      style={styles.pickerSmall}
                    >
                      {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                        <Picker.Item key={m} label={getMonthName(m)} value={m} />
                      ))}
                    </Picker>
                  </View>
                </View>
                <View style={styles.filterItemSmall}>
                  <Text style={styles.filterLabelSmall}>Year</Text>
                  <View style={styles.pickerWrapperSmall}>
                    <Picker
                      selectedValue={selectedYear}
                      onValueChange={(value) => setSelectedYear(value)}
                      style={styles.pickerSmall}
                    >
                      {[2024, 2025, 2026].map(y => (
                        <Picker.Item key={y} label={y.toString()} value={y} />
                      ))}
                    </Picker>
                  </View>
                </View>
              </View>
            </View>

            {/* Statistics Cards */}
            {workStatistics && (
              <View style={styles.statsGrid}>
                <View style={styles.statsGridItem}>
                  <Ionicons name="people" size={28} color={colors.primary} />
                  <Text style={styles.statsGridValue}>{workStatistics.activeStudents}</Text>
                  <Text style={styles.statsGridLabel}>Active Students</Text>
                </View>
                <View style={styles.statsGridItem}>
                  <Ionicons name="time" size={28} color={colors.success} />
                  <Text style={styles.statsGridValue}>{workStatistics.totalMonthlyHours}h</Text>
                  <Text style={styles.statsGridLabel}>Monthly Hours</Text>
                </View>
              </View>
            )}

            {/* Charts - Job Status Distribution & Job Requests per Department */}
            {chartStats && (
              <View style={styles.chartsSection}>
                {/* Pie Chart - Job Status Distribution */}
                <View style={styles.chartCard}>
                  <Text style={styles.chartTitle}>Job Status Distribution</Text>
                  {Platform.OS === 'web' ? (
                    <JobStatusPieChartWeb
                      pendingCount={chartStats.pendingCount ?? 0}
                      approvedCount={chartStats.approvedCount ?? 0}
                      rejectedCount={chartStats.rejectedCount ?? 0}
                    />
                  ) : (
                    <PieChart
                      data={(() => {
                        const pendingCount = chartStats.pendingCount ?? 0;
                        const approvedCount = chartStats.approvedCount ?? 0;
                        const rejectedCount = chartStats.rejectedCount ?? 0;
                        const chartData = [
                          { name: 'Pending', population: pendingCount, color: '#E6B800' },
                          { name: 'Approved', population: approvedCount, color: '#28a745' },
                          { name: 'Rejected', population: rejectedCount, color: '#dc3545' }
                        ].filter(d => d.population > 0);
                        return chartData.length > 0
                          ? chartData
                          : [{ name: 'No data', population: 1, color: colors.border }];
                      })()}
                      width={Math.min(width - 80, 300)}
                      height={200}
                      chartConfig={{
                        color: (opacity = 1) => `rgba(26, 54, 93, ${opacity})`,
                        labelColor: (opacity = 1) => `rgba(26, 54, 93, ${opacity})`
                      }}
                      accessor="population"
                      backgroundColor="transparent"
                      paddingLeft="20"
                      absolute
                    />
                  )}
                  {/* Legend at bottom */}
                  <View style={styles.pieChartLegend}>
                    <View style={styles.pieChartLegendItem}>
                      <View style={[styles.pieChartLegendDot, { backgroundColor: '#E6B800' }]} />
                      <Text style={styles.pieChartLegendText}>Pending ({chartStats.pendingCount ?? 0})</Text>
                    </View>
                    <View style={styles.pieChartLegendItem}>
                      <View style={[styles.pieChartLegendDot, { backgroundColor: '#28a745' }]} />
                      <Text style={styles.pieChartLegendText}>Approved ({chartStats.approvedCount ?? 0})</Text>
                    </View>
                    <View style={styles.pieChartLegendItem}>
                      <View style={[styles.pieChartLegendDot, { backgroundColor: '#dc3545' }]} />
                      <Text style={styles.pieChartLegendText}>Rejected ({chartStats.rejectedCount ?? 0})</Text>
                    </View>
                  </View>
                  <Text style={styles.chartTotalLabel}>
                    Total: {(chartStats.pendingCount ?? 0) + (chartStats.approvedCount ?? 0) + (chartStats.rejectedCount ?? 0)} jobs
                  </Text>
                </View>

                {/* Bar Chart - Job Requests per Department (below pie chart) */}
                {chartStats.departmentNames?.length > 0 && chartStats.departmentCounts?.length > 0 && (
                  <View style={[styles.chartCard, { marginTop: 16 }]}>
                    <Text style={styles.chartTitle}>Job Requests per Department</Text>
                    <View style={styles.barChartWrapper}>
                      <BarChart
                        data={{
                          labels: chartStats.departmentNames.map(d => (d || 'Other').substring(0, 10)),
                          datasets: [{ data: chartStats.departmentCounts.map(c => c || 0) }]
                        }}
                        width={Math.min(width - 80, 360)}
                        height={220}
                        chartConfig={{
                          backgroundColor: '#FFFFFF',
                          backgroundGradientFrom: '#FFFFFF',
                          backgroundGradientTo: '#FFFFFF',
                          decimalPlaces: 0,
                          color: () => '#0066CC',
                          labelColor: () => '#1A365D',
                          fillShadowGradient: '#0066CC',
                          fillShadowGradientTo: '#0066CC',
                          fillShadowGradientOpacity: 1,
                          barPercentage: 0.6,
                        }}
                        style={styles.barChartStyle}
                        fromZero
                        showValuesOnTopOfBars={true}
                        withHorizontalLabels={true}
                        withVerticalLabels={true}
                        withInnerLines={true}
                      />
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* Department Breakdown */}
            {workStatistics?.departmentBreakdown && workStatistics.departmentBreakdown.length > 0 && (
              <View style={styles.departmentSection}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <View>
                    <Text style={styles.departmentTitle}>Department Breakdown</Text>
                    <Text style={styles.departmentSubtitle}>Tap a department to view students</Text>
                  </View>
                  <TouchableOpacity 
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: colors.success,
                      paddingHorizontal: 14,
                      paddingVertical: 8,
                      borderRadius: 8,
                    }}
                    onPress={exportReportToExcel}
                  >
                    <Ionicons name="download-outline" size={18} color="#fff" />
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#fff' }}>Export</Text>
                  </TouchableOpacity>
                </View>
                
                {/* Table Header */}
                <View style={{ 
                  flexDirection: 'row', 
                  backgroundColor: colors.primary, 
                  paddingVertical: 10, 
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  marginBottom: 8
                }}>
                  <Text style={{ flex: 2, fontSize: 11, fontWeight: '600', color: '#fff', textTransform: 'uppercase' }}>Department</Text>
                  <Text style={{ flex: 1, fontSize: 11, fontWeight: '600', color: '#fff', textAlign: 'center', textTransform: 'uppercase' }}>Hours</Text>
                  <Text style={{ flex: 1, fontSize: 11, fontWeight: '600', color: '#fff', textAlign: 'center', textTransform: 'uppercase' }}>Required</Text>
                  <View style={{ width: 24 }} />
                </View>
                
                {workStatistics.departmentBreakdown.map((dept, index) => (
                  <TouchableOpacity 
                    key={index} 
                    style={styles.departmentRow}
                    onPress={() => handleDepartmentPress(dept)}
                  >
                    <View style={[styles.departmentInfo, { flex: 2 }]}>
                      <Text style={styles.departmentName}>{dept.department || 'Unassigned'}</Text>
                      <Text style={styles.departmentStudents}>{dept.student_count} students</Text>
                    </View>
                    <Text style={{ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: 'bold', color: colors.primary }}>
                      {parseFloat(dept.total_hours || 0).toFixed(1)}h
                    </Text>
                    <Text style={{ flex: 1, textAlign: 'center', fontSize: 14, fontWeight: '500', color: colors.warning }}>
                      {parseFloat(dept.required_hours || 0).toFixed(1)}h
                    </Text>
                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </View>
            )}

          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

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
          // Handle navigation to selected item
        }}
      />

      {/* Job Review Modal */}
      <Modal
        visible={showJobModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowJobModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Review Job Request</Text>
              <TouchableOpacity onPress={() => {
                setShowJobModal(false);
                setSelectedJob(null);
                setRejectionReason("");
                setRequiredWorkingHours("");
              }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedJob && (
              <ScrollView style={styles.modalBody}>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Job Title</Text>
                  <Text style={styles.modalValue}>{selectedJob.title}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Type</Text>
                  <Text style={styles.modalValue}>{selectedJob.type}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Department</Text>
                  <Text style={styles.modalValue}>{selectedJob.department}</Text>
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Submitted By</Text>
                  <Text style={styles.modalValue}>{selectedJob.submitted_by_name || selectedJob.submitted_by}</Text>
                </View>

                {selectedJob.description && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Description</Text>
                    <Text style={styles.modalValue}>{selectedJob.description}</Text>
                  </View>
                )}

                {selectedJob.deadline && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Application Deadline</Text>
                    <Text style={styles.modalValue}>{new Date(selectedJob.deadline).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</Text>
                  </View>
                )}

                {/* Job Analysis Section */}
                {selectedJob.job_analysis && (
                  <View style={styles.jobAnalysisContainer}>
                    <View style={styles.jobAnalysisHeaderModal}>
                      <Ionicons name="document-text" size={20} color={colors.primary} />
                      <Text style={styles.jobAnalysisHeaderTitle}>Job Analysis</Text>
                    </View>

                    <View style={styles.jobAnalysisItem}>
                      <Text style={styles.jobAnalysisLabel}>Duties and Responsibilities</Text>
                      <Text style={styles.jobAnalysisValue}>
                        {typeof selectedJob.job_analysis === 'string' 
                          ? JSON.parse(selectedJob.job_analysis).duties 
                          : selectedJob.job_analysis.duties}
                      </Text>
                    </View>

                    <View style={styles.jobAnalysisItem}>
                      <Text style={styles.jobAnalysisLabel}>Required Skills</Text>
                      <Text style={styles.jobAnalysisValue}>
                        {typeof selectedJob.job_analysis === 'string' 
                          ? JSON.parse(selectedJob.job_analysis).requiredSkills 
                          : selectedJob.job_analysis.requiredSkills}
                      </Text>
                    </View>

                    <View style={styles.jobAnalysisRow}>
                      <View style={styles.jobAnalysisHalf}>
                        <Text style={styles.jobAnalysisLabel}>Work Schedule</Text>
                        <Text style={styles.jobAnalysisValue}>
                          {typeof selectedJob.job_analysis === 'string' 
                            ? JSON.parse(selectedJob.job_analysis).workSchedule 
                            : selectedJob.job_analysis.workSchedule}
                        </Text>
                      </View>
                      <View style={styles.jobAnalysisHalf}>
                        <Text style={styles.jobAnalysisLabel}>Expected Hours/Week</Text>
                        <Text style={styles.jobAnalysisValue}>
                          {typeof selectedJob.job_analysis === 'string' 
                            ? JSON.parse(selectedJob.job_analysis).expectedHours 
                            : selectedJob.job_analysis.expectedHours}
                        </Text>
                      </View>
                    </View>

                    {/* Number of Workers Needed */}
                    {((typeof selectedJob.job_analysis === 'string' 
                      ? JSON.parse(selectedJob.job_analysis).numberOfWorkersNeeded 
                      : selectedJob.job_analysis.numberOfWorkersNeeded)) && (
                      <View style={[styles.jobAnalysisItem, { 
                        backgroundColor: '#FFF8E1', 
                        padding: 12, 
                        borderRadius: 10, 
                        borderWidth: 1,
                        borderColor: colors.accent,
                        marginBottom: 14
                      }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                          <Ionicons name="people" size={18} color={colors.accent} />
                          <Text style={[styles.jobAnalysisLabel, { marginBottom: 0 }]}>Number of Workers Needed</Text>
                        </View>
                        <Text style={[styles.jobAnalysisValue, { 
                          fontSize: 18, 
                          fontWeight: 'bold', 
                          color: colors.accent,
                          backgroundColor: 'transparent',
                          padding: 0,
                          borderWidth: 0
                        }]}>
                          {typeof selectedJob.job_analysis === 'string' 
                            ? JSON.parse(selectedJob.job_analysis).numberOfWorkersNeeded 
                            : selectedJob.job_analysis.numberOfWorkersNeeded} worker(s)
                        </Text>
                      </View>
                    )}

                    <View style={styles.jobAnalysisItem}>
                      <Text style={styles.jobAnalysisLabel}>Justification for Position</Text>
                      <Text style={styles.jobAnalysisValue}>
                        {typeof selectedJob.job_analysis === 'string' 
                          ? JSON.parse(selectedJob.job_analysis).justification 
                          : selectedJob.job_analysis.justification}
                      </Text>
                    </View>

                    {((typeof selectedJob.job_analysis === 'string' 
                      ? JSON.parse(selectedJob.job_analysis).additionalNotes 
                      : selectedJob.job_analysis.additionalNotes)) && (
                      <View style={styles.jobAnalysisItem}>
                        <Text style={styles.jobAnalysisLabel}>Additional Notes</Text>
                        <Text style={styles.jobAnalysisValue}>
                          {typeof selectedJob.job_analysis === 'string' 
                            ? JSON.parse(selectedJob.job_analysis).additionalNotes 
                            : selectedJob.job_analysis.additionalNotes}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {!selectedJob.job_analysis && (
                  <View style={styles.noJobAnalysisContainer}>
                    <Ionicons name="warning" size={24} color={colors.warning} />
                    <Text style={styles.noJobAnalysisText}>No Job Analysis submitted</Text>
                    <Text style={styles.noJobAnalysisSubtext}>
                      This request was submitted before Job Analysis was required
                    </Text>
                  </View>
                )}

                {/* Required Working Hours - Finance Office Input */}
                <View style={[styles.modalSection, { 
                  backgroundColor: '#E8F5E9', 
                  padding: 16, 
                  borderRadius: 12, 
                  borderWidth: 2,
                  borderColor: colors.success,
                  marginBottom: 15
                }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                    <Ionicons name="time" size={20} color={colors.success} />
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.text }}>
                      Required Working Hours/Week
                    </Text>
                    <Text style={{ fontSize: 11, color: '#fff', backgroundColor: colors.error, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, fontWeight: '600' }}>
                      REQUIRED
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
                    Specify the required working hours per week for this position. This field must be filled before approval.
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <TextInput
                      style={[styles.input, { 
                        flex: 1, 
                        backgroundColor: '#fff',
                        borderColor: requiredWorkingHours ? colors.success : colors.border,
                        borderWidth: requiredWorkingHours ? 2 : 1
                      }]}
                      placeholder="e.g. 20"
                      placeholderTextColor={colors.textMuted}
                      value={requiredWorkingHours}
                      onChangeText={setRequiredWorkingHours}
                      keyboardType="numeric"
                    />
                    <Text style={{ fontSize: 14, color: colors.textSecondary, fontWeight: '500' }}>hours/week</Text>
                  </View>
                  {requiredWorkingHours && parseInt(requiredWorkingHours) > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 }}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                      <Text style={{ fontSize: 12, color: colors.success, fontWeight: '500' }}>
                        Working hours specified: {requiredWorkingHours} hrs/week
                      </Text>
                    </View>
                  )}
                </View>

                {/* Special Rate per Hour - Optional */}
                <View style={[styles.modalSection, { 
                  backgroundColor: '#FFF8E1', 
                  padding: 16, 
                  borderRadius: 12, 
                  borderWidth: 1,
                  borderColor: colors.warning,
                  marginBottom: 15
                }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 }}>
                    <Ionicons name="cash-outline" size={20} color={colors.warning} />
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.text }}>
                      Special Rate per Hour (Optional)
                    </Text>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
                    Set a custom rate for this job. If left empty, the default semester rate (₱{ratePerHour || '0'}) will be used.
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.warning }}>₱</Text>
                    <TextInput
                      style={[styles.input, { 
                        flex: 1, 
                        backgroundColor: '#fff',
                        borderColor: jobRateInput ? colors.warning : colors.border,
                        borderWidth: jobRateInput ? 2 : 1
                      }]}
                      placeholder={`Default: ${ratePerHour || '0'}`}
                      placeholderTextColor={colors.textMuted}
                      value={jobRateInput}
                      onChangeText={setJobRateInput}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  {jobRateInput && parseFloat(jobRateInput) > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 }}>
                      <Ionicons name="checkmark-circle" size={16} color={colors.warning} />
                      <Text style={{ fontSize: 12, color: colors.warning, fontWeight: '500' }}>
                        Custom rate: ₱{parseFloat(jobRateInput).toFixed(2)}/hour
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Rejection Reason (if rejecting)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Provide reason for rejection..."
                    placeholderTextColor={colors.textMuted}
                    value={rejectionReason}
                    onChangeText={setRejectionReason}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.rejectButton}
                onPress={() => {
                  if (selectedJob && selectedJob.id) {
                    handleJobDecision(selectedJob.id, 'rejected');
                  } else {
                    Alert.alert("Error", "No job selected");
                  }
                }}
              >
                <Ionicons name="close" size={18} color={colors.error} />
                <Text style={styles.rejectButtonText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={() => {
                  if (selectedJob && selectedJob.id) {
                    handleJobDecision(selectedJob.id, 'approved');
                  } else {
                    Alert.alert("Error", "No job selected");
                  }
                }}
              >
                <LinearGradient
                  colors={[colors.accent, colors.accentLight]}
                  style={styles.approveButton}
                >
                  <Ionicons name="checkmark" size={18} color={colors.text} />
                  <Text style={styles.approveButtonText}>Approve</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Department Students Modal */}
      <Modal
        visible={showDepartmentModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDepartmentModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {selectedDepartment?.department || 'Department'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  {getMonthName(selectedMonth)} {selectedYear} • {selectedDepartment?.student_count || 0} students
                </Text>
              </View>
              <TouchableOpacity onPress={() => {
                setShowDepartmentModal(false);
                setSelectedDepartment(null);
                setDepartmentStudents([]);
              }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              {loadingDepartmentStudents ? (
                <View style={styles.loadingContainer}>
                  <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                  <Text style={styles.loadingText}>Loading students...</Text>
                </View>
              ) : departmentStudents.length === 0 ? (
                <View style={styles.emptyStateModal}>
                  <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                  <Text style={styles.emptyText}>No students found</Text>
                  <Text style={styles.emptySubtext}>No work hours recorded for this period</Text>
                </View>
              ) : (
                departmentStudents.map((student, index) => (
                  <View key={student.id || index} style={styles.studentCard}>
                    <View style={styles.studentAvatarContainer}>
                      <Ionicons name="person" size={24} color={colors.primary} />
                    </View>
                    <View style={styles.studentInfo}>
                      <Text style={styles.studentName}>{student.full_name || student.name}</Text>
                      <Text style={styles.studentId}>{student.student_id || 'N/A'}</Text>
                      {student.job_title && (
                        <Text style={styles.studentJob}>{student.job_title}</Text>
                      )}
                    </View>
                    <View style={styles.studentHoursContainer}>
                      <Text style={styles.studentHoursValue}>
                        {parseFloat(student.total_hours || 0).toFixed(1)}
                      </Text>
                      <Text style={styles.studentHoursLabel}>hours</Text>
                    </View>
                    <View style={[styles.studentHoursContainer, { backgroundColor: '#FFF8E1', marginLeft: 8 }]}>
                      <Text style={[styles.studentHoursValue, { color: colors.warning }]}>
                        {parseFloat(student.required_hours || 0).toFixed(1)}
                      </Text>
                      <Text style={[styles.studentHoursLabel, { color: colors.warning }]}>req.</Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <View style={styles.totalHoursBox}>
                <Text style={styles.totalHoursLabel}>Total Department Hours</Text>
                <Text style={styles.totalHoursValue}>
                  {parseFloat(selectedDepartment?.total_hours || 0).toFixed(1)}h
                </Text>
              </View>
              <View style={[styles.totalHoursBox, { marginTop: 10, backgroundColor: '#FFF8E1' }]}>
                <Text style={[styles.totalHoursLabel, { color: colors.warning }]}>Required Hours</Text>
                <Text style={[styles.totalHoursValue, { color: colors.warning }]}>
                  {parseFloat(selectedDepartment?.required_hours || 0).toFixed(1)}h
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Department Jobs Modal - Popup for Pending/Approved Jobs */}
      <Modal
        visible={showDeptJobsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDeptJobsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <View style={[styles.departmentCardIcon, { 
                    width: 40, 
                    height: 40,
                    backgroundColor: deptJobsModalType === 'approved' ? '#E8F5E9' : colors.backgroundLight
                  }]}>
                    <Ionicons 
                      name={deptJobsModalType === 'approved' ? 'checkmark-circle' : 'briefcase'} 
                      size={22} 
                      color={deptJobsModalType === 'approved' ? colors.success : colors.primary} 
                    />
                  </View>
                  <View>
                    <Text style={styles.modalTitle}>{selectedDeptName}</Text>
                    <Text style={styles.modalSubtitle}>
                      {selectedDeptJobs.length} {deptJobsModalType === 'approved' ? 'approved' : 'pending'} job{selectedDeptJobs.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseBtn}
                onPress={() => {
                  setShowDeptJobsModal(false);
                  setSelectedDeptJobs([]);
                  setSelectedDeptName("");
                }}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {selectedDeptJobs.map((job) => (
                <TouchableOpacity 
                  key={job.id} 
                  style={styles.deptJobCard}
                  onPress={() => {
                    if (deptJobsModalType === 'pending') {
                      setShowDeptJobsModal(false);
                      openJobModal(job);
                    }
                  }}
                >
                  <View style={styles.deptJobCardHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deptJobTitle}>{job.title}</Text>
                      <Text style={styles.deptJobType}>{job.type}</Text>
                    </View>
                    {deptJobsModalType === 'approved' ? (
                      <View style={[styles.statusBadge, {
                        backgroundColor: job.status === 'approved' ? '#E8F5E9' : colors.backgroundLight
                      }]}>
                        <Ionicons 
                          name={job.status === 'approved' ? 'checkmark-circle' : 'checkmark'} 
                          size={14} 
                          color={job.status === 'approved' ? colors.success : colors.primary} 
                        />
                        <Text style={[styles.statusText, {
                          color: job.status === 'approved' ? colors.success : colors.primary
                        }]}>
                          {job.status === 'approved' ? 'Live' : 'Finance OK'}
                        </Text>
                      </View>
                    ) : (
                      <View style={[styles.statusBadge, { backgroundColor: '#FFF8E1' }]}>
                        <Ionicons name="time-outline" size={14} color={colors.warning} />
                        <Text style={[styles.statusText, { color: colors.warning }]}>Pending</Text>
                      </View>
                    )}
                  </View>
                  
                  {job.description && (
                    <Text style={styles.deptJobDescription} numberOfLines={2}>{job.description}</Text>
                  )}
                  
                  <View style={styles.deptJobFooter}>
                    <View style={styles.deptJobMeta}>
                      <Ionicons name="person-outline" size={14} color={colors.textSecondary} />
                      <Text style={styles.deptJobMetaText}>{job.submitted_by_name || job.submitted_by}</Text>
                    </View>
                    {job.applicants !== undefined && (
                      <View style={styles.deptJobMeta}>
                        <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
                        <Text style={styles.deptJobMetaText}>{job.applicants} applicants</Text>
                      </View>
                    )}
                    {deptJobsModalType === 'pending' && (
                      <View style={styles.deptJobReviewBtn}>
                        <Ionicons name="eye-outline" size={14} color={colors.primary} />
                        <Text style={styles.deptJobReviewText}>Review</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.button, styles.cancelButton, { flex: 1 }]}
                onPress={() => {
                  setShowDeptJobsModal(false);
                  setSelectedDeptJobs([]);
                  setSelectedDeptName("");
                }}
              >
                <Text style={styles.cancelButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Job Vacancies Modal */}
      <Modal
        visible={showVacanciesModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowVacanciesModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.departmentCardIcon, { 
                  width: 40, 
                  height: 40,
                  backgroundColor: '#FFF8E1'
                }]}>
                  <Ionicons name="briefcase-outline" size={22} color={colors.warning} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Job Vacancies</Text>
                  <Text style={styles.modalSubtitle}>
                    {jobVacancies.totalVacancies} total vacancies available
                  </Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseBtn}
                onPress={() => setShowVacanciesModal(false)}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              {jobVacancies.departmentBreakdown.length === 0 ? (
                <View style={styles.emptyStateModal}>
                  <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.success} />
                  <Text style={styles.emptyText}>All positions filled</Text>
                  <Text style={styles.emptySubtext}>No job vacancies at this time</Text>
                </View>
              ) : (
                jobVacancies.departmentBreakdown.map((dept, index) => (
                  <View key={index} style={[styles.deptJobCard, { marginBottom: 12 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                      <View style={[styles.departmentCardIcon, { 
                        width: 36, 
                        height: 36,
                        backgroundColor: colors.backgroundLight,
                        marginRight: 10
                      }]}>
                        <Ionicons name="business" size={18} color={colors.primary} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text }}>{dept.department}</Text>
                        <Text style={{ fontSize: 12, color: colors.textSecondary }}>{dept.total_jobs} jobs • {dept.total_vacancies} vacancies</Text>
                      </View>
                      <View style={[styles.departmentCardBadge, { backgroundColor: '#FFF8E1' }]}>
                        <Text style={[styles.departmentCardBadgeText, { color: colors.warning }]}>{dept.total_vacancies}</Text>
                      </View>
                    </View>
                    
                    {/* Jobs with vacancies in this department */}
                    {dept.jobs.map((job, jobIndex) => (
                      <View key={jobIndex} style={{
                        backgroundColor: colors.backgroundLight,
                        borderRadius: 8,
                        padding: 10,
                        marginBottom: 6,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 13, fontWeight: '500', color: colors.text }}>{job.title}</Text>
                          <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                            {job.hired_count}/{job.max_workers} hired • {job.applicant_count} applicants
                          </Text>
                        </View>
                        <View style={{
                          backgroundColor: colors.warning + '20',
                          paddingHorizontal: 10,
                          paddingVertical: 4,
                          borderRadius: 12
                        }}>
                          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.warning }}>
                            {job.vacancies} open
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.button, styles.cancelButton, { flex: 1 }]}
                onPress={() => setShowVacanciesModal(false)}
              >
                <Text style={styles.cancelButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default FinanceOfficeDashboard;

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
    fontSize: 12,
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
  logoutBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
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
  // Rate Per Hour Styles
  ratePerHourContainer: {
    marginTop: 15,
  },
  ratePerHourCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  ratePerHourHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  ratePerHourTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  ratePerHourInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ratePerHourCurrency: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  ratePerHourInput: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    borderWidth: 2,
    borderColor: colors.border,
  },
  ratePerHourSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
  },
  ratePerHourSaveBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  ratePerHourNote: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 8,
    fontStyle: 'italic',
  },
  // Department Grid Styles
  departmentGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  departmentCard: {
    width: (width - 64) / 2,
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  departmentCardApproved: {
    borderColor: '#C8E6C9',
  },
  departmentCardIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  departmentCardName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  departmentCardBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 8,
  },
  departmentCardBadgeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.warning,
  },
  departmentCardBadgeLabel: {
    fontSize: 11,
    color: colors.warning,
  },
  departmentCardStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  departmentCardStatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  departmentCardStatText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  departmentCardAction: {
    position: 'absolute',
    bottom: 12,
    right: 12,
  },
  // Department Jobs Modal Styles
  deptJobCard: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  deptJobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  deptJobTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  deptJobType: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deptJobDescription: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 18,
    marginBottom: 10,
  },
  deptJobFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  deptJobMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deptJobMetaText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  deptJobReviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  deptJobReviewText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.primary,
  },
  modalCloseBtn: {
    padding: 8,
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
    shadowOpacity: 0.15,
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
    fontSize: 12,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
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
  jobCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  jobInfo: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  jobType: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8E1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  pendingText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.warning,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  jobDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  jobFooter: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
  },
  jobMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  jobMetaText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    gap: 6,
  },
  reviewButtonText: {
    color: colors.primary,
    fontWeight: '600',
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
  requestCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  requestHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  studentAvatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  requestInfo: {
    flex: 1,
  },
  requestStudent: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  requestJob: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 2,
  },
  requestSupervisor: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  hoursInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
  },
  hoursBox: {
    alignItems: 'center',
  },
  hoursLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  hoursValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  reasonBox: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 13,
    color: colors.text,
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
    maxHeight: '80%',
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
    maxHeight: 400,
  },
  modalSection: {
    marginBottom: 15,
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
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  // Work Requirements Tab Styles
  filterCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  filterRowContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  filterItemSmall: {
    flex: 1,
  },
  filterLabelSmall: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  pickerWrapperSmall: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  pickerSmall: {
    height: 42,
    color: colors.text,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  statsGridItem: {
    flex: 1,
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statsGridValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 8,
  },
  statsGridLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  chartsSection: {
    marginBottom: 15,
  },
  chartsSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  chartsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  chartCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  chartTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  pieChartLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    marginTop: 12,
  },
  pieChartLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pieChartLegendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pieChartLegendText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  chartTotalLabel: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  barChartWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
  },
  barChartStyle: {
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  departmentSection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  departmentTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  departmentSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 12,
  },
  departmentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderRadius: 8,
    marginBottom: 2,
  },
  departmentInfo: {
    flex: 1,
  },
  departmentName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  departmentStudents: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  departmentRowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  departmentHours: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  // Department Modal Styles
  modalSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 12,
  },
  emptyStateModal: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  studentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentAvatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  studentId: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  studentJob: {
    fontSize: 12,
    color: colors.primary,
    marginTop: 2,
  },
  studentHoursContainer: {
    alignItems: 'center',
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minWidth: 60,
  },
  studentHoursValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  studentHoursLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.8)',
  },
  modalFooter: {
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  totalHoursBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
  },
  totalHoursLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  totalHoursValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  // Job Analysis Modal Styles
  jobAnalysisContainer: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 16,
    padding: 16,
    marginVertical: 15,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  jobAnalysisHeaderModal: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  jobAnalysisHeaderTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  jobAnalysisItem: {
    marginBottom: 14,
  },
  jobAnalysisLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  jobAnalysisValue: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
    backgroundColor: colors.background,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  jobAnalysisRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  jobAnalysisHalf: {
    flex: 1,
  },
  noJobAnalysisContainer: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 16,
    marginVertical: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.warning,
  },
  noJobAnalysisText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 8,
  },
  noJobAnalysisSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  requirementsCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  requirementsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  requirementsCardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  requirementRow: {
    flexDirection: 'row',
    gap: 15,
    marginBottom: 15,
  },
  requirementInputGroup: {
    flex: 1,
  },
  requirementLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    marginBottom: 8,
  },
  requirementInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  requirementInput: {
    flex: 1,
    height: 44,
    fontSize: 14,
    color: colors.text,
  },
  saveRequirementsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
    marginTop: 5,
  },
  saveRequirementsText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
  },
  lastUpdated: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 12,
  },
});
