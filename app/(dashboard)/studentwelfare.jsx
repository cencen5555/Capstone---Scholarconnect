import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput, Image, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from '@react-native-picker/picker';
import { useRouter } from "expo-router";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import { databaseService, userService, registrationService, interviewService, scholarshipService, contractRequestService, welfareJobService, getFullFileUrl } from "../../lib/api";
import { useUser } from "../../hooks/useUser";
import ProfileModal from "../../Components/ProfileModal";
import ImageViewerModal from "../../Components/ImageViewerModal";
import GlobalSearch from "../../Components/GlobalSearch";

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

const WelfareDashboard = () => {
  const router = useRouter();
  const { user, userProfile, logout, refreshProfile } = useUser();
  const [activeTab, setActiveTab] = useState("registrations");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [applicants, setApplicants] = useState([]);
  const [endorsedStudents, setEndorsedStudents] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reportStats, setReportStats] = useState({
    totalApplications: 0,
    pendingApplications: 0,
    endorsedApplications: 0,
    rejectedApplications: 0,
    monthlyData: []
  });
  
  // Status List Modal States
  const [showStatusListModal, setShowStatusListModal] = useState(false);
  const [statusListTitle, setStatusListTitle] = useState('');
  const [statusListStudents, setStatusListStudents] = useState([]);
  const [statusListColor, setStatusListColor] = useState(colors.primary);
  const [allApplicationsData, setAllApplicationsData] = useState([]);
  
  // Approval States (simplified - no endorsement letters needed)
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  // Registration Approval States
  const [pendingRegistrations, setPendingRegistrations] = useState([]);
  
  // Scholarship Applications States
  const [scholarshipApplications, setScholarshipApplications] = useState([]);
  const [selectedScholarshipApp, setSelectedScholarshipApp] = useState(null);
  const [showScholarshipModal, setShowScholarshipModal] = useState(false);
  const [imageViewer, setImageViewer] = useState({ visible: false, uri: null, title: '' });
  const [scholarshipReviewNotes, setScholarshipReviewNotes] = useState('');
  
  // Interview Management States
  const [interviewSlots, setInterviewSlots] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [newSlotDate, setNewSlotDate] = useState("");
  const [newSlotStartTime, setNewSlotStartTime] = useState("");
  const [newSlotEndTime, setNewSlotEndTime] = useState("");
  const [newSlotMaxAppointments, setNewSlotMaxAppointments] = useState("1");
  
  // Date and Time Picker States
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [tempTime, setTempTime] = useState({ hour: "09", minute: "00", period: "AM" });
  
  // Contract Request States
  const [pendingContractRequests, setPendingContractRequests] = useState([]);
  const [selectedContractRequest, setSelectedContractRequest] = useState(null);
  const [showContractRequestModal, setShowContractRequestModal] = useState(false);
  const [contractRequestNotes, setContractRequestNotes] = useState('');
  const [processingContractRequest, setProcessingContractRequest] = useState(false);

  // Department Vacancies States
  const [departmentVacancies, setDepartmentVacancies] = useState([]);
  const [vacancySummary, setVacancySummary] = useState({ totalVacancies: 0, totalWorking: 0, totalDepartments: 0 });
  const [showDepartmentJobsModal, setShowDepartmentJobsModal] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentJobs, setDepartmentJobs] = useState([]);
  const [loadingDepartmentJobs, setLoadingDepartmentJobs] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      
      // Fetch all data in parallel
      const results = await Promise.allSettled([
        databaseService.getPendingApplications(),
        databaseService.getApprovedJobs(),
        userService.getAllStudents(),
        userService.getDepartmentStats(),
        databaseService.getAllApplications ? databaseService.getAllApplications() : Promise.resolve({ applications: [] })
      ]);

      // Process results even if some fail
      const [applicantsRes, approvedJobsRes, studentsRes, deptStatsRes, allApplicationsRes] = results;

      if (applicantsRes.status === 'fulfilled') {
        setApplicants(applicantsRes.value?.documents || applicantsRes.value?.applications || []);
      }
      
      if (approvedJobsRes.status === 'fulfilled') {
        setApprovedJobs(approvedJobsRes.value?.documents || approvedJobsRes.value?.jobs || []);
      }
      
      if (studentsRes.status === 'fulfilled') {
        setAllStudents(studentsRes.value?.documents || []);
      }
      
      if (deptStatsRes.status === 'fulfilled') {
        setDepartmentStats(deptStatsRes.value || []);
      }

      // Process report statistics
      const allApps = allApplicationsRes.status === 'fulfilled' 
        ? (allApplicationsRes.value?.applications || allApplicationsRes.value?.documents || [])
        : [];
      
      // Store all applications for status filtering
      setAllApplicationsData(allApps);
      
      // Calculate monthly data for the last 6 months
      const monthlyData = calculateMonthlyData(allApps);
      
      // Get application counts by status
      const pending = applicantsRes.status === 'fulfilled' 
        ? (applicantsRes.value?.documents || applicantsRes.value?.applications || []).length 
        : 0;
      
      // Get endorsed students from all applications
      const endorsedApps = allApps.filter(app => app.status === 'endorsed' || app.status === 'approved');
      setEndorsedStudents(endorsedApps);
      
      const endorsed = endorsedApps.length;
      const rejected = allApps.filter(app => app.status === 'rejected').length;
      
      setReportStats({
        totalApplications: allApps.length || (pending + endorsed + rejected),
        pendingApplications: pending,
        endorsedApplications: endorsed,
        rejectedApplications: rejected,
        monthlyData: monthlyData
      });

      // Fetch registration, interview, scholarship, and contract request data
      await Promise.allSettled([
        fetchPendingRegistrations(),
        fetchInterviewData(),
        fetchScholarshipApplications(),
        fetchContractRequests()
      ]);

    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPendingRegistrations = async () => {
    try {
      const pending = await registrationService.getPendingRegistrations();
      setPendingRegistrations(pending);
    } catch (error) {
      console.error("Error fetching pending registrations:", error);
    }
  };

  const fetchInterviewData = async () => {
    try {
      const [slots, appts] = await Promise.all([
        interviewService.getAvailableSlots(true),
        interviewService.getAllAppointments()
      ]);
      setInterviewSlots(slots);
      setAppointments(appts);
    } catch (error) {
      console.error("Error fetching interview data:", error);
    }
  };

  const fetchScholarshipApplications = async () => {
    try {
      const response = await scholarshipService.getAllApplications();
      setScholarshipApplications(response.applications || []);
    } catch (error) {
      console.error("Error fetching scholarship applications:", error);
    }
  };

  const fetchContractRequests = async () => {
    try {
      const requests = await contractRequestService.getWelfarePendingRequests();
      setPendingContractRequests(requests);
    } catch (error) {
      console.error("Error fetching contract requests:", error);
    }
  };

  const handleViewContractRequest = (request) => {
    setSelectedContractRequest(request);
    setContractRequestNotes('');
    setShowContractRequestModal(true);
  };

  const handleContractRequestReview = async (action) => {
    if (!selectedContractRequest) return;
    
    setProcessingContractRequest(true);
    try {
      const response = await contractRequestService.welfareReviewRequest(
        selectedContractRequest.id,
        action,
        contractRequestNotes || null
      );
      Alert.alert("Success", response.message || `Request ${action === 'approve' ? 'approved and endorsed' : 'rejected'} successfully`);
      setShowContractRequestModal(false);
      await fetchContractRequests();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to process request");
    } finally {
      setProcessingContractRequest(false);
    }
  };

  const getRequestTypeLabel = (type) => {
    switch(type) {
      case 'renewal': return 'Contract Renewal';
      case 'transfer': return 'Department Transfer';
      case 'stop': return 'Contract Termination';
      default: return type;
    }
  };

  const getRequestTypeColor = (type) => {
    switch(type) {
      case 'renewal': return colors.success;
      case 'transfer': return colors.primary;
      case 'stop': return colors.error;
      default: return colors.textMuted;
    }
  };

  const handleViewScholarshipApplication = (application) => {
    setSelectedScholarshipApp(application);
    setScholarshipReviewNotes('');
    setShowScholarshipModal(true);
  };

  const handleScholarshipStatusUpdate = async (applicationId, newStatus) => {
    try {
      await scholarshipService.updateApplicationStatus(applicationId, newStatus, scholarshipReviewNotes);
      Alert.alert("Success", `Application ${newStatus === 'verified' ? 'verified' : newStatus === 'rejected' ? 'rejected' : 'updated'} successfully`);
      setShowScholarshipModal(false);
      await fetchScholarshipApplications();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update application");
    }
  };

  // Function to show students by status
  const showStudentsByStatus = (statusType) => {
    let students = [];
    let title = '';
    let color = colors.primary;
    
    if (statusType === 'pending') {
      // Pending interview - from applicants
      students = applicants.map(app => ({
        id: app.id,
        name: app.student_name || app.full_name || 'Unknown',
        email: app.student_email || app.email || '',
        job: app.job_title || 'N/A',
        appliedDate: app.applied_at || app.created_at
      }));
      title = 'Pending Interview';
      color = colors.warning;
    } else if (statusType === 'endorsed') {
      // Endorsed students
      students = allApplicationsData.filter(app => app.status === 'endorsed').map(app => ({
        id: app.id,
        name: app.student_name || app.full_name || 'Unknown',
        email: app.student_email || app.email || '',
        job: app.job_title || 'N/A',
        appliedDate: app.applied_at || app.created_at
      }));
      title = 'Endorsed Students';
      color = colors.success;
    } else if (statusType === 'rejected') {
      // Rejected students
      students = allApplicationsData.filter(app => app.status === 'rejected').map(app => ({
        id: app.id,
        name: app.student_name || app.full_name || 'Unknown',
        email: app.student_email || app.email || '',
        job: app.job_title || 'N/A',
        appliedDate: app.applied_at || app.created_at
      }));
      title = 'Rejected Applications';
      color = colors.error;
    }
    
    setStatusListStudents(students);
    setStatusListTitle(title);
    setStatusListColor(color);
    setShowStatusListModal(true);
  };

  const getScholarshipStatusColor = (status) => {
    switch(status) {
      case 'submitted': return colors.primary;
      case 'under_review': return colors.warning;
      case 'verified': return colors.success;
      case 'incomplete': return '#ff9800';
      case 'rejected': return colors.error;
      case 'interview_scheduled': return colors.primaryLight;
      case 'interviewed': return '#9c27b0';
      case 'accepted': return colors.success;
      case 'orientation_pending': return '#00bcd4';
      case 'completed': return '#4caf50';
      default: return colors.textMuted;
    }
  };

  const getScholarshipStatusText = (status) => {
    switch(status) {
      case 'submitted': return 'Submitted';
      case 'under_review': return 'Under Review';
      case 'verified': return 'Verified';
      case 'incomplete': return 'Incomplete';
      case 'rejected': return 'Rejected';
      case 'interview_scheduled': return 'Interview Scheduled';
      case 'interviewed': return 'Interviewed';
      case 'accepted': return 'Accepted';
      case 'orientation_pending': return 'Orientation Pending';
      case 'completed': return 'Completed';
      default: return status;
    }
  };

  const handleApproveRegistration = async (userId, userName) => {
    try {
      await registrationService.approveRegistration(userId);
      Alert.alert("Success", `${userName}'s registration has been approved`);
      await fetchPendingRegistrations();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to approve registration");
    }
  };

  const handleRejectRegistration = async (userId, userName) => {
    Alert.alert(
      "Reject Registration",
      `Are you sure you want to reject ${userName}'s registration? This will delete their account.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reject",
          style: "destructive",
          onPress: async () => {
            try {
              await registrationService.rejectRegistration(userId);
              Alert.alert("Success", `${userName}'s registration has been rejected`);
              await fetchPendingRegistrations();
            } catch (error) {
              Alert.alert("Error", error.message || "Failed to reject registration");
            }
          }
        }
      ]
    );
  };

  const handleCreateSlot = async () => {
    if (!newSlotDate || !newSlotStartTime || !newSlotEndTime) {
      Alert.alert("Error", "Please fill in all required fields: Date, Start Time, and End Time");
      return;
    }

    // Validate date is in the future
    const selectedDate = new Date(newSlotDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selectedDate < today) {
      Alert.alert("Error", "Please select a future date for the interview slot");
      return;
    }

    try {
      console.log("Creating slot with:", {
        slotDate: newSlotDate,
        startTime: newSlotStartTime,
        endTime: newSlotEndTime,
        maxAppointments: parseInt(newSlotMaxAppointments) || 1
      });

      const response = await interviewService.createSlot({
        slotDate: newSlotDate,
        startTime: newSlotStartTime,
        endTime: newSlotEndTime,
        maxAppointments: parseInt(newSlotMaxAppointments) || 1
      });

      console.log("Slot creation response:", response);

      if (response.success) {
        Alert.alert("Success", "Interview slot created successfully!");
        setShowSlotModal(false);
        setNewSlotDate("");
        setNewSlotStartTime("");
        setNewSlotEndTime("");
        setNewSlotMaxAppointments("1");
        await fetchInterviewData();
      } else {
        Alert.alert("Error", response.message || "Failed to create slot");
      }
    } catch (error) {
      console.error("Create slot error:", error);
      Alert.alert("Error", error.message || "Failed to create interview slot. Please check if the database is properly configured.");
    }
  };

  const handleUpdateAppointment = async (appointmentId, status) => {
    try {
      await interviewService.updateAppointment(appointmentId, { status });
      Alert.alert("Success", `Appointment marked as ${status}`);
      await fetchInterviewData();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update appointment");
    }
  };

  const calculateMonthlyData = (applications) => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentDate = new Date();
    const last6Months = [];
    
    // Generate last 6 months
    for (let i = 5; i >= 0; i--) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      last6Months.push({
        month: months[date.getMonth()],
        year: date.getFullYear(),
        fullDate: date,
        count: 0
      });
    }
    
    // Count applications per month
    applications.forEach(app => {
      const appDate = new Date(app.applied_at || app.appliedDate || app.created_at);
      if (!isNaN(appDate.getTime())) {
        last6Months.forEach(monthData => {
          if (appDate.getMonth() === monthData.fullDate.getMonth() && 
              appDate.getFullYear() === monthData.fullDate.getFullYear()) {
            monthData.count++;
          }
        });
      }
    });
    
    return last6Months;
  };

  const [exportingReport, setExportingReport] = useState(false);

  const handleExportExcel = async () => {
    try {
      setExportingReport(true);
      const totalApps = reportStats.totalApplications || (applicants.length + reportStats.endorsedApplications + reportStats.rejectedApplications);
      let csv = `Student Welfare Application Report\nGenerated: ${new Date().toLocaleDateString()}\n\n`;
      csv += `Summary\n`;
      csv += `"Metric","Count"\n`;
      csv += `"Total Applications",${totalApps}\n`;
      csv += `"Pending Interview",${applicants.length}\n`;
      csv += `"Endorsed",${reportStats.endorsedApplications}\n`;
      csv += `"Rejected",${reportStats.rejectedApplications}\n\n`;
      csv += `Monthly Applications\n`;
      csv += `"Month","Count"\n`;
      (reportStats.monthlyData || []).forEach(d => {
        csv += `"${d.month} ${d.year || ''}",${d.count}\n`;
      });
      csv += `\nQuick Stats\n`;
      csv += `"Total Students",${allStudents.length}\n`;
      csv += `"Active Jobs",${approvedJobs.length}\n`;
      csv += `"Departments",${departmentStats.length}\n`;

      const filename = `StudentWelfare_Report_${new Date().toISOString().slice(0, 10)}.csv`;
      if (Platform.OS === 'web') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
        URL.revokeObjectURL(link.href);
        Alert.alert("Success", "Report downloaded as Excel-compatible CSV");
      } else {
        const fileUri = FileSystem.documentDirectory + filename;
        await FileSystem.writeAsStringAsync(fileUri, csv, { encoding: FileSystem.EncodingType.UTF8 });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(fileUri);
        } else {
          Alert.alert("Success", `File saved: ${fileUri}`);
        }
      }
    } catch (error) {
      console.error("Export Excel error:", error);
      Alert.alert("Error", "Failed to export report.");
    } finally {
      setExportingReport(false);
    }
  };

  const handleExportPdf = async () => {
    try {
      setExportingReport(true);
      const totalApps = reportStats.totalApplications || (applicants.length + reportStats.endorsedApplications + reportStats.rejectedApplications);
      const html = `
        <!DOCTYPE html><html><head><meta charset="utf-8"><style>
          body { font-family: system-ui, sans-serif; padding: 24px; }
          h1 { color: #0066CC; }
          table { border-collapse: collapse; width: 100%; margin: 16px 0; }
          th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
          th { background: #0066CC; color: white; }
          .stat { margin: 8px 0; }
        </style></head><body>
        <h1>Student Welfare Application Report</h1>
        <p>Generated: ${new Date().toLocaleDateString()}</p>
        <h2>Summary</h2>
        <table>
          <tr><th>Metric</th><th>Count</th></tr>
          <tr><td>Total Applications</td><td>${totalApps}</td></tr>
          <tr><td>Pending Interview</td><td>${applicants.length}</td></tr>
          <tr><td>Endorsed</td><td>${reportStats.endorsedApplications}</td></tr>
          <tr><td>Rejected</td><td>${reportStats.rejectedApplications}</td></tr>
        </table>
        <h2>Monthly Applications</h2>
        <table>
          <tr><th>Month</th><th>Count</th></tr>
          ${(reportStats.monthlyData || []).map(d => `<tr><td>${d.month} ${d.year || ''}</td><td>${d.count}</td></tr>`).join('')}
        </table>
        <h2>Quick Stats</h2>
        <table>
          <tr><th>Metric</th><th>Count</th></tr>
          <tr><td>Total Students</td><td>${allStudents.length}</td></tr>
          <tr><td>Active Jobs</td><td>${approvedJobs.length}</td></tr>
          <tr><td>Departments</td><td>${departmentStats.length}</td></tr>
        </table>
        </body></html>
      `;
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = uri;
        link.download = `StudentWelfare_Report_${new Date().toISOString().slice(0, 10)}.pdf`;
        link.click();
        Alert.alert("Success", "Report downloaded as PDF");
      } else {
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
        } else {
          Alert.alert("Success", `PDF saved: ${uri}`);
        }
      }
    } catch (error) {
      console.error("Export PDF error:", error);
      Alert.alert("Error", "Failed to export PDF report.");
    } finally {
      setExportingReport(false);
    }
  };

  const fetchData = async () => {
    await fetchAllData();
  };

  const fetchStudentsAndDepartments = async () => {
    try {
      const results = await Promise.allSettled([
        userService.getAllStudents(),
        userService.getDepartmentStats(),
        welfareJobService.getDepartmentSummary()
      ]);
      
      const [studentsRes, deptStatsRes, vacanciesRes] = results;
      
      if (studentsRes.status === 'fulfilled') {
        setAllStudents(studentsRes.value?.documents || []);
      }
      
      if (deptStatsRes.status === 'fulfilled') {
        setDepartmentStats(deptStatsRes.value || []);
      }

      if (vacanciesRes.status === 'fulfilled') {
        setDepartmentVacancies(vacanciesRes.value?.departments || []);
        setVacancySummary(vacanciesRes.value?.summary || { totalVacancies: 0, totalWorking: 0, totalDepartments: 0 });
      }
    } catch (error) {
      console.error("Error fetching students/departments:", error);
    }
  };

  const fetchDepartmentJobs = async (department) => {
    try {
      setLoadingDepartmentJobs(true);
      const response = await welfareJobService.getDepartmentJobs(department);
      setDepartmentJobs(response.jobs || []);
      setSelectedDepartment({ name: department, summary: response.summary });
      setShowDepartmentJobsModal(true);
    } catch (error) {
      console.error("Error fetching department jobs:", error);
      Alert.alert("Error", "Failed to load department jobs");
    } finally {
      setLoadingDepartmentJobs(false);
    }
  };

  // Approve application - student can now see available jobs and apply directly
  const handleApproveApplicant = async (applicant) => {
    try {
      setSubmitting(true);
      
      await databaseService.endorseApplication(applicant.id, {
        status: 'approved',
        interviewNotes: 'Approved by Student Welfare - student may now apply for available jobs'
      });
      
      Alert.alert(
        "Success", 
        `${applicant.student_name || applicant.studentName}'s application has been approved! The student can now view and apply for available jobs.`,
        [{ text: "OK" }]
      );
      
      await fetchData();
      
    } catch (error) {
      console.error("Error approving applicant:", error);
      Alert.alert("Error", error.message || "Failed to approve application");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectApplicant = async (applicantId) => {
    try {
      await databaseService.endorseApplication(applicantId, {
        status: 'rejected',
        interviewNotes: 'Student did not meet eligibility requirements'
      });
      await fetchData();
      Alert.alert("Success", "Application rejected");
    } catch (error) {
      console.error("Error rejecting applicant:", error);
      Alert.alert("Error", "Failed to reject applicant");
    }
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
              <Ionicons name="shield-checkmark" size={28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.welcomeText}>Student Welfare</Text>
              <Text style={styles.userName}>
                {user?.full_name || user?.name || user?.email?.split('@')[0] || 'Penny'}
              </Text>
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
            <Ionicons name="people" size={20} color="#fff" />
            <Text style={styles.statNumber}>{applicants.length}</Text>
            <Text style={styles.statLabel}>To Interview</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-done" size={20} color="#fff" />
            <Text style={styles.statNumber}>{endorsedStudents.length}</Text>
            <Text style={styles.statLabel}>Endorsed</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="briefcase" size={20} color="#fff" />
            <Text style={styles.statNumber}>{approvedJobs.length}</Text>
            <Text style={styles.statLabel}>Active Jobs</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        style={styles.tabScrollView}
        contentContainerStyle={styles.tabContainer}
      >
        {[
          { id: 'registrations', label: "Supervisor's Profile", icon: 'person-add-outline', count: pendingRegistrations.filter(r => r.role === 'work_supervisor').length },
          { id: 'scholarship', label: "Applicant's Profile", icon: 'ribbon-outline', count: scholarshipApplications.filter(a => a.status === 'submitted' || a.status === 'under_review').length },
          { id: 'contracts', label: 'Requests', icon: 'git-pull-request-outline', count: pendingContractRequests.length },
          { id: 'interviews', label: 'Interview Schedule', icon: 'calendar-outline', count: appointments.filter(a => a.status === 'scheduled').length },
          { id: 'approved-jobs', label: 'Job Opportunities', icon: 'briefcase-outline', count: approvedJobs.length },
          { id: 'all-students', label: 'Approved Students', icon: 'school-outline' },
          { id: 'departments', label: 'Depts Vacancies', icon: 'business-outline' },
          { id: 'reports', label: 'Reports', icon: 'bar-chart-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => {
              setActiveTab(tab.id);
              if (tab.id === 'all-students' || tab.id === 'departments') {
                fetchStudentsAndDepartments();
              }
              if (tab.id === 'contracts') {
                fetchContractRequests();
              }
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
            {tab.count !== undefined && (
              <View style={[styles.tabBadge, activeTab === tab.id && styles.activeTabBadge]}>
                <Text style={[styles.tabBadgeText, activeTab === tab.id && styles.activeTabBadgeText]}>
                  {tab.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.emptyState}>
            <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
            <Text style={styles.emptyText}>Loading...</Text>
          </View>
        ) : (
          <>
            {/* Registration Approval Tab */}
            {activeTab === "registrations" && (
              <View>
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.infoText}>
                    Review and approve new user registrations. Work Supervisors require approval before accessing the system.
                  </Text>
                </View>
                
                {pendingRegistrations.filter(r => r.role === 'work_supervisor').length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.success} />
                    <Text style={styles.emptyText}>All supervisor registrations approved</Text>
                    <Text style={styles.emptySubtext}>No pending work supervisor registrations</Text>
                  </View>
                ) : (
                  pendingRegistrations.filter(r => r.role === 'work_supervisor').map((user) => (
                    <View key={user.id} style={styles.card}>
                      <View style={styles.cardGradient}>
                        <View style={styles.applicantHeader}>
                          <View style={[styles.applicantAvatar, { backgroundColor: '#FFF3E0' }]}>
                            <Ionicons 
                              name="briefcase" 
                              size={24} 
                              color={colors.warning} 
                            />
                          </View>
                          <View style={styles.applicantInfo}>
                            <Text style={styles.applicantName}>{user.full_name}</Text>
                            <Text style={styles.applicantEmail}>{user.email}</Text>
                          </View>
                          <View style={[styles.pendingBadge, { backgroundColor: '#FFF3E0' }]}>
                            <Text style={[styles.pendingText, { color: colors.warning }]}>
                              Supervisor
                            </Text>
                          </View>
                        </View>
                        
                        <View style={styles.applicationDetails}>
                          <Text style={styles.appliedFor}>Department: {user.department || 'N/A'}</Text>
                          <Text style={styles.appliedDate}>
                            Registered: {new Date(user.created_at).toLocaleDateString()}
                          </Text>
                        </View>
                        
                        <View style={styles.actionButtons}>
                          <TouchableOpacity 
                            style={styles.rejectButton}
                            onPress={() => handleRejectRegistration(user.id, user.full_name)}
                          >
                            <Ionicons name="close" size={18} color={colors.error} />
                            <Text style={styles.rejectButtonText}>Reject</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => handleApproveRegistration(user.id, user.full_name)}>
                            <LinearGradient
                              colors={[colors.success, '#34C759']}
                              style={styles.approveButton}
                            >
                              <Ionicons name="checkmark" size={18} color="#fff" />
                              <Text style={[styles.approveButtonText, { color: '#fff' }]}>Approve</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* Scholarship Applications Tab */}
            {activeTab === "scholarship" && (
              <View>
                <View style={styles.sectionHeader}>
                  <Ionicons name="ribbon" size={24} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Work Scholarship Applications</Text>
                </View>
                
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.infoText}>
                    Review and process Enhanced Work Scholarship Program applications. Verify documents and mark applications as Verified, Incomplete, or Rejected.
                  </Text>
                </View>

                {scholarshipApplications.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="ribbon-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No scholarship applications</Text>
                    <Text style={styles.emptySubtext}>Applications will appear here when students apply</Text>
                  </View>
                ) : (
                  scholarshipApplications.map((app) => (
                    <TouchableOpacity 
                      key={app.id} 
                      style={styles.card}
                      onPress={() => handleViewScholarshipApplication(app)}
                    >
                      <View style={styles.cardGradient}>
                        <View style={styles.applicantHeader}>
                          <View style={[
                            styles.applicantAvatar, 
                            { backgroundColor: app.applicant_type === 'new' ? '#E3F2FD' : '#E8F5E9' }
                          ]}>
                            <Ionicons 
                              name={app.applicant_type === 'new' ? 'person-add' : 'refresh-circle'} 
                              size={24} 
                              color={app.applicant_type === 'new' ? colors.primary : colors.success} 
                            />
                          </View>
                          <View style={styles.applicantInfo}>
                            <Text style={styles.applicantName}>{app.full_name}</Text>
                            <Text style={styles.applicantEmail}>{app.email}</Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                              <View style={{
                                backgroundColor: app.applicant_type === 'new' ? colors.backgroundLight : '#E8F5E9',
                                paddingHorizontal: 8,
                                paddingVertical: 2,
                                borderRadius: 10,
                              }}>
                                <Text style={{ 
                                  fontSize: 11, 
                                  color: app.applicant_type === 'new' ? colors.primary : colors.success,
                                  fontWeight: '600'
                                }}>
                                  {app.applicant_type === 'new' ? 'New Applicant' : 'Returning Applicant'}
                                </Text>
                              </View>
                              {app.applicant_type === 'returning' && (
                                <View style={{
                                  backgroundColor: app.dsf_commitment_status === 'approved' ? '#E8F5E9' : 
                                                   app.dsf_commitment_status === 'rejected' ? '#FFEBEE' : '#FFF8E1',
                                  paddingHorizontal: 8,
                                  paddingVertical: 2,
                                  borderRadius: 10,
                                }}>
                                  <Text style={{ 
                                    fontSize: 11, 
                                    color: app.dsf_commitment_status === 'approved' ? colors.success : 
                                           app.dsf_commitment_status === 'rejected' ? colors.error : colors.warning,
                                    fontWeight: '600'
                                  }}>
                                    DSF: {app.dsf_commitment_status === 'approved' ? 'Approved' : 
                                          app.dsf_commitment_status === 'rejected' ? 'Rejected' : 'Pending'}
                                  </Text>
                                </View>
                              )}
                            </View>
                          </View>
                          <View style={[styles.statusBadge, { backgroundColor: getScholarshipStatusColor(app.status) + '20' }]}>
                            <Text style={[styles.statusBadgeText, { color: getScholarshipStatusColor(app.status) }]}>
                              {getScholarshipStatusText(app.status)}
                            </Text>
                          </View>
                        </View>
                        
                        <View style={styles.applicantDetails}>
                          <View style={styles.detailRow}>
                            <Ionicons name="school-outline" size={16} color={colors.textSecondary} />
                            <Text style={styles.detailText}>{app.course_of_study}</Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Ionicons name="calendar-outline" size={16} color={colors.textSecondary} />
                            <Text style={styles.detailText}>
                              Applied: {new Date(app.submitted_at).toLocaleDateString()}
                            </Text>
                          </View>
                          {app.applicant_type === 'new' && (
                            <View style={styles.detailRow}>
                              <Ionicons name="document-attach-outline" size={16} color={colors.textSecondary} />
                              <Text style={styles.detailText}>
                                Documents: {[
                                  app.certificate_of_indigency ? 'CoI' : null,
                                  app.recommendation_letter ? 'Rec' : null,
                                  app.medical_evaluation ? 'Med' : null,
                                  app.psychological_test ? 'Psych' : null
                                ].filter(Boolean).join(', ') || 'None'}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={{ 
                          flexDirection: 'row', 
                          justifyContent: 'flex-end', 
                          marginTop: 12,
                          paddingTop: 12,
                          borderTopWidth: 1,
                          borderTopColor: colors.border
                        }}>
                          <TouchableOpacity 
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: colors.backgroundLight,
                              paddingHorizontal: 16,
                              paddingVertical: 8,
                              borderRadius: 20,
                              gap: 6
                            }}
                          >
                            <Text style={{ color: colors.primary, fontWeight: '600', fontSize: 13 }}>View Details</Text>
                            <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {/* Contract Requests Tab */}
            {activeTab === "contracts" && (
              <View>
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle" size={20} color={colors.primary} />
                  <Text style={styles.infoText}>
                    Review student contract requests and endorse approved ones to Work Supervisors.
                  </Text>
                </View>

                {pendingContractRequests.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-done-circle" size={64} color={colors.success} />
                    <Text style={styles.emptyTitle}>No Pending Requests</Text>
                    <Text style={styles.emptyText}>All contract requests have been processed.</Text>
                  </View>
                ) : (
                  pendingContractRequests.map((request) => (
                    <TouchableOpacity
                      key={request.id}
                      style={[styles.requestCard, { borderLeftColor: getRequestTypeColor(request.request_type) }]}
                      onPress={() => handleViewContractRequest(request)}
                    >
                      <View style={styles.requestCardHeader}>
                        <View style={styles.requestTypeContainer}>
                          <View style={[styles.requestTypeIcon, { backgroundColor: getRequestTypeColor(request.request_type) + '20' }]}>
                            <Ionicons 
                              name={request.request_type === 'renewal' ? 'refresh' : request.request_type === 'transfer' ? 'swap-horizontal' : 'stop-circle'} 
                              size={20} 
                              color={getRequestTypeColor(request.request_type)} 
                            />
                          </View>
                          <View>
                            <Text style={styles.requestTypeText}>{getRequestTypeLabel(request.request_type)}</Text>
                            <Text style={styles.requestStudentName}>{request.student_name}</Text>
                          </View>
                        </View>
                        <View style={[styles.statusBadge, { backgroundColor: colors.warning + '20' }]}>
                          <Text style={[styles.statusText, { color: colors.warning }]}>Pending</Text>
                        </View>
                      </View>

                      <View style={styles.requestCardBody}>
                        <View style={styles.requestInfoRow}>
                          <Ionicons name="briefcase-outline" size={14} color={colors.textSecondary} />
                          <Text style={styles.requestInfoText}>{request.job_title}</Text>
                        </View>
                        <View style={styles.requestInfoRow}>
                          <Ionicons name="business-outline" size={14} color={colors.textSecondary} />
                          <Text style={styles.requestInfoText}>{request.department}</Text>
                        </View>
                        {request.request_type === 'renewal' && (
                          <View style={styles.requestInfoRow}>
                            <Ionicons name="calendar-outline" size={14} color={colors.textSecondary} />
                            <Text style={styles.requestInfoText}>{request.renewal_semester} - {request.renewal_school_year}</Text>
                          </View>
                        )}
                        {request.request_type === 'transfer' && (
                          <View style={styles.requestInfoRow}>
                            <Ionicons name="arrow-forward" size={14} color={colors.textSecondary} />
                            <Text style={styles.requestInfoText}>To: {request.desired_department}</Text>
                          </View>
                        )}
                        {request.request_type === 'stop' && request.effective_date && (
                          <View style={styles.requestInfoRow}>
                            <Ionicons name="calendar" size={14} color={colors.textSecondary} />
                            <Text style={styles.requestInfoText}>Effective: {new Date(request.effective_date).toLocaleDateString()}</Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.requestCardFooter}>
                        <Text style={styles.requestDate}>
                          Submitted: {new Date(request.submitted_at).toLocaleDateString()}
                        </Text>
                        <View style={styles.viewDetailsLink}>
                          <Text style={styles.viewDetailsText}>Review</Text>
                          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                        </View>
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {/* Interview Management Tab */}
            {activeTab === "interviews" && (
              <View>
                {/* Add Slot Button */}
                <TouchableOpacity onPress={() => setShowSlotModal(true)}>
                  <LinearGradient
                    colors={[colors.accent, colors.accentLight]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.addJobButton}
                  >
                    <Ionicons name="add-circle" size={22} color={colors.text} />
                    <Text style={styles.addJobText}>Add Interview Slot</Text>
                  </LinearGradient>
                </TouchableOpacity>

                {/* Upcoming Appointments */}
                <View style={styles.sectionHeader}>
                  <Ionicons name="calendar" size={20} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Scheduled Interviews ({appointments.filter(a => a.status === 'scheduled').length})</Text>
                </View>

                {appointments.filter(a => a.status === 'scheduled').length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No scheduled interviews</Text>
                    <Text style={styles.emptySubtext}>Students can book available slots</Text>
                  </View>
                ) : (
                  appointments.filter(a => a.status === 'scheduled').map((appt) => (
                    <View key={appt.id} style={styles.card}>
                      <View style={styles.cardGradient}>
                        <View style={styles.applicantHeader}>
                          <View style={styles.applicantAvatar}>
                            <Ionicons name="person" size={24} color={colors.primary} />
                          </View>
                          <View style={styles.applicantInfo}>
                            <Text style={styles.applicantName}>{appt.student_name}</Text>
                            <Text style={styles.applicantEmail}>{appt.student_email}</Text>
                          </View>
                        </View>
                        
                        <View style={styles.applicationDetails}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Ionicons name="calendar-outline" size={16} color={colors.primary} />
                            <Text style={styles.appliedFor}>
                              {new Date(appt.slot_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                            <Ionicons name="time-outline" size={16} color={colors.primary} />
                            <Text style={styles.appliedDate}>
                              {appt.start_time?.slice(0, 5)} - {appt.end_time?.slice(0, 5)}
                            </Text>
                          </View>
                          {appt.job_title && (
                            <Text style={styles.appliedDept}>For: {appt.job_title}</Text>
                          )}
                        </View>
                        
                        <View style={styles.actionButtons}>
                          <TouchableOpacity 
                            style={styles.rejectButton}
                            onPress={() => handleUpdateAppointment(appt.id, 'no_show')}
                          >
                            <Ionicons name="close" size={18} color={colors.error} />
                            <Text style={styles.rejectButtonText}>No Show</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => handleUpdateAppointment(appt.id, 'completed')}>
                            <LinearGradient
                              colors={[colors.success, '#34C759']}
                              style={styles.approveButton}
                            >
                              <Ionicons name="checkmark" size={18} color="#fff" />
                              <Text style={[styles.approveButtonText, { color: '#fff' }]}>Completed</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))
                )}

                {/* Available Slots */}
                <View style={[styles.sectionHeader, { marginTop: 20 }]}>
                  <Ionicons name="time" size={20} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Available Slots ({interviewSlots.length})</Text>
                </View>

                {interviewSlots.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="time-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No interview slots</Text>
                    <Text style={styles.emptySubtext}>Create slots for students to book</Text>
                  </View>
                ) : (
                  interviewSlots.map((slot) => {
                    // Find appointments for this slot
                    const slotAppointments = appointments.filter(a => a.slot_id === slot.id);
                    const bookedCount = slotAppointments.length;
                    const isFullyBooked = bookedCount >= slot.max_appointments;
                    
                    return (
                      <View key={slot.id} style={[styles.studentCard, { 
                        borderLeftColor: isFullyBooked ? colors.warning : colors.success,
                        paddingBottom: slotAppointments.length > 0 ? 8 : 16
                      }]}>
                        <View style={styles.studentHeader}>
                          <View style={styles.studentAvatar}>
                            <Ionicons name="calendar" size={22} color={colors.primary} />
                          </View>
                          <View style={styles.studentInfo}>
                            <Text style={styles.studentName}>
                              {new Date(slot.slot_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                            </Text>
                            <Text style={styles.studentEmail}>
                              {slot.start_time?.slice(0, 5)} - {slot.end_time?.slice(0, 5)}
                            </Text>
                          </View>
                          <View style={isFullyBooked ? styles.workingBadge : styles.availableBadge}>
                            <Text style={isFullyBooked ? styles.workingBadgeText : styles.availableBadgeText}>
                              {isFullyBooked ? 'Booked' : `${slot.max_appointments - bookedCount} open`}
                            </Text>
                          </View>
                        </View>
                        
                        {/* Show booked students */}
                        {slotAppointments.length > 0 && (
                          <View style={{ 
                            marginTop: 12, 
                            paddingTop: 12, 
                            borderTopWidth: 1, 
                            borderTopColor: colors.border 
                          }}>
                            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 8 }}>
                              <Ionicons name="people-outline" size={12} color={colors.textMuted} /> Booked by:
                            </Text>
                            {slotAppointments.map((apt, idx) => (
                              <View key={apt.id || idx} style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                backgroundColor: colors.backgroundLight,
                                padding: 10,
                                borderRadius: 8,
                                marginBottom: 6
                              }}>
                                <View style={{
                                  width: 32,
                                  height: 32,
                                  borderRadius: 16,
                                  backgroundColor: colors.primary + '20',
                                  justifyContent: 'center',
                                  alignItems: 'center',
                                  marginRight: 10
                                }}>
                                  <Text style={{ fontSize: 14, fontWeight: 'bold', color: colors.primary }}>
                                    {(apt.student_name || 'S').charAt(0).toUpperCase()}
                                  </Text>
                                </View>
                                <View style={{ flex: 1 }}>
                                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>
                                    {apt.student_name || 'Student'}
                                  </Text>
                                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                                    {apt.student_email || apt.student_id || 'No email'}
                                  </Text>
                                </View>
                                <View style={{
                                  paddingHorizontal: 8,
                                  paddingVertical: 4,
                                  backgroundColor: apt.status === 'scheduled' ? colors.success + '20' : colors.textMuted + '20',
                                  borderRadius: 6
                                }}>
                                  <Text style={{ 
                                    fontSize: 10, 
                                    fontWeight: '600', 
                                    color: apt.status === 'scheduled' ? colors.success : colors.textMuted 
                                  }}>
                                    {apt.status === 'scheduled' ? 'Confirmed' : apt.status}
                                  </Text>
                                </View>
                              </View>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}
              </View>
            )}

            {/* Approved Jobs Tab */}
            {activeTab === "approved-jobs" && (
              <View>
                {approvedJobs.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No active jobs</Text>
                    <Text style={styles.emptySubtext}>Approved jobs will appear here</Text>
                  </View>
                ) : (
                  approvedJobs.map((job) => (
                    <View key={job.id} style={styles.card}>
                      <View style={styles.cardGradient}>
                        <View style={styles.cardHeader}>
                          <View style={styles.cardInfo}>
                            <Text style={styles.cardTitle}>{job.title}</Text>
                            <Text style={styles.cardDepartment}>{job.department}</Text>
                          </View>
                          <View style={styles.approvedBadge}>
                            <Ionicons name="checkmark-circle" size={12} color={colors.success} />
                            <Text style={styles.approvedBadgeText}>Active</Text>
                          </View>
                        </View>
                        
                        <View style={styles.cardDetails}>
                          <View style={styles.detailRow}>
                            <Ionicons name="briefcase-outline" size={14} color={colors.textSecondary} />
                            <Text style={styles.detailText}>{job.type}</Text>
                          </View>
                          <View style={styles.detailRow}>
                            <Ionicons name="people-outline" size={14} color={colors.textSecondary} />
                            <Text style={styles.detailText}>{job.applicants || 0} applicants</Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* All Students Tab */}
            {activeTab === "all-students" && (
              <View>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>All Students ({allStudents.length})</Text>
                  <View style={styles.legendContainer}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.success }]} />
                      <Text style={styles.legendText}>Working</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: colors.textMuted }]} />
                      <Text style={styles.legendText}>Available</Text>
                    </View>
                  </View>
                </View>

                {allStudents.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="school-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No students registered</Text>
                  </View>
                ) : (
                  allStudents.map((student) => (
                    <View key={student.id} style={[styles.studentCard, {
                      borderLeftColor: student.active_jobs > 0 ? colors.success : colors.textMuted
                    }]}>
                      <View style={styles.studentHeader}>
                        <View style={styles.studentAvatar}>
                          <Ionicons name="person" size={22} color={colors.primary} />
                        </View>
                        <View style={styles.studentInfo}>
                          <Text style={styles.studentName}>{student.full_name}</Text>
                          <Text style={styles.studentEmail}>{student.email}</Text>
                        </View>
                        {student.active_jobs > 0 ? (
                          <View style={styles.workingBadge}>
                            <Text style={styles.workingBadgeText}>{student.active_jobs} Job(s)</Text>
                          </View>
                        ) : (
                          <View style={styles.availableBadge}>
                            <Text style={styles.availableBadgeText}>Available</Text>
                          </View>
                        )}
                      </View>
                      
                      <View style={styles.studentDetails}>
                        <View style={styles.studentDetailRow}>
                          <Text style={styles.studentDetailLabel}>ID:</Text>
                          <Text style={styles.studentDetailValue}>{student.student_id || 'N/A'}</Text>
                        </View>
                        <View style={styles.studentDetailRow}>
                          <Text style={styles.studentDetailLabel}>GPA:</Text>
                          <Text style={styles.studentDetailValue}>{student.gpa || 'N/A'}</Text>
                        </View>
                        <View style={styles.studentDetailRow}>
                          <Text style={styles.studentDetailLabel}>Major:</Text>
                          <Text style={styles.studentDetailValue}>{student.major || 'N/A'}</Text>
                        </View>
                        <View style={styles.studentDetailRow}>
                          <Text style={styles.studentDetailLabel}>Year:</Text>
                          <Text style={styles.studentDetailValue}>{student.year_of_study || 'N/A'}</Text>
                        </View>
                        {student.active_jobs > 0 && student.working_departments && (
                          <View style={styles.workingDeptRow}>
                            <Ionicons name="business-outline" size={14} color={colors.success} />
                            <Text style={styles.workingDeptLabel}>Working at:</Text>
                            <Text style={styles.workingDeptValue}>{student.working_departments}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}

            {/* Departments Tab */}
            {activeTab === "departments" && (
              <View>
                {/* Summary Card */}
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.summaryCard}
                >
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryNumber}>
                      {vacancySummary.totalWorking || departmentStats.reduce((sum, d) => sum + (d.working_students || 0), 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>Working</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryNumber}>{vacancySummary.totalDepartments || departmentVacancies.length || departmentStats.length}</Text>
                    <Text style={styles.summaryLabel}>Departments</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryNumber}>
                      {vacancySummary.totalJobs || departmentStats.reduce((sum, d) => sum + (d.approved_jobs || 0), 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>Active Jobs</Text>
                  </View>
                </LinearGradient>

                <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 12, paddingHorizontal: 4 }}>
                  Tap on any department to view jobs and their availability
                </Text>

                {(departmentVacancies.length === 0 && departmentStats.length === 0) ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="business-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No department data</Text>
                    <Text style={styles.emptySubtext}>Data will appear when jobs are posted</Text>
                  </View>
                ) : (
                  (departmentVacancies.length > 0 ? departmentVacancies : departmentStats).map((dept, index) => (
                    <TouchableOpacity 
                      key={index} 
                      style={styles.deptCard}
                      onPress={() => fetchDepartmentJobs(dept.department)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.deptHeader}>
                        <View style={styles.deptIcon}>
                          <Ionicons name="business" size={20} color={colors.primary} />
                        </View>
                        <Text style={styles.deptName}>{dept.department}</Text>
                        <View style={[styles.deptBadge, {
                          backgroundColor: (dept.working_count || dept.working_students || 0) > 0 ? '#E8F5E9' : '#FFF8E1'
                        }]}>
                          <Text style={[styles.deptBadgeText, {
                            color: (dept.working_count || dept.working_students || 0) > 0 ? colors.success : colors.warning
                          }]}>
                            {dept.working_count || dept.working_students || 0} Working
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.deptStats}>
                        <View style={styles.deptStatItem}>
                          <Text style={[styles.deptStatNumber, { color: colors.primary }]}>
                            {dept.vacancies !== undefined ? dept.vacancies : (dept.total_capacity ? dept.total_capacity - (dept.working_count || 0) : 0)}
                          </Text>
                          <Text style={styles.deptStatLabel}>Vacancies</Text>
                        </View>
                        <View style={styles.deptStatItem}>
                          <Text style={[styles.deptStatNumber, { color: colors.success }]}>
                            {dept.working_count || dept.working_students || 0}
                          </Text>
                          <Text style={styles.deptStatLabel}>Working</Text>
                        </View>
                        <View style={styles.deptStatItem}>
                          <Text style={[styles.deptStatNumber, { color: colors.textMuted }]}>
                            {dept.total_jobs || dept.approved_jobs || 0}
                          </Text>
                          <Text style={styles.deptStatLabel}>Jobs</Text>
                        </View>
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 8 }}>
                        <Text style={{ fontSize: 12, color: colors.primary, marginRight: 4 }}>View Jobs</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                      </View>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}

            {/* Reports Tab */}
            {activeTab === "reports" && (
              <View>
                {/* Total Overview Card */}
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.reportOverviewCard}
                >
                  <View style={styles.reportOverviewHeader}>
                    <Ionicons name="analytics" size={24} color="#fff" />
                    <Text style={styles.reportOverviewTitle}>Application Overview</Text>
                  </View>
                  <Text style={styles.reportTotalNumber}>
                    {reportStats.totalApplications || (applicants.length + reportStats.endorsedApplications + reportStats.rejectedApplications)}
                  </Text>
                  <Text style={styles.reportTotalLabel}>Total Applications</Text>
                </LinearGradient>

                {/* Download Buttons */}
                <View style={styles.reportDownloadRow}>
                  <TouchableOpacity
                    style={[styles.reportDownloadBtn, exportingReport && styles.reportDownloadBtnDisabled]}
                    onPress={handleExportExcel}
                    disabled={exportingReport}
                  >
                    {exportingReport ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Ionicons name="document-text" size={20} color="#fff" />
                    )}
                    <Text style={styles.reportDownloadBtnText}>Download Excel (CSV)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.reportDownloadBtn, styles.reportDownloadBtnPdf, exportingReport && styles.reportDownloadBtnDisabled]}
                    onPress={handleExportPdf}
                    disabled={exportingReport}
                  >
                    {exportingReport ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Ionicons name="document-attach" size={20} color="#fff" />
                    )}
                    <Text style={styles.reportDownloadBtnText}>Download PDF</Text>
                  </TouchableOpacity>
                </View>

                {/* Status Breakdown */}
                <View style={styles.reportSection}>
                  <Text style={styles.reportSectionTitle}>
                    <Ionicons name="pie-chart-outline" size={18} color={colors.text} /> Application Status
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginBottom: 12 }}>
                    Tap on any status to view the list of students
                  </Text>
                  
                  <View style={styles.statusBreakdownContainer}>
                    {/* Pending */}
                    <TouchableOpacity 
                      style={styles.statusItem}
                      onPress={() => showStudentsByStatus('pending')}
                      activeOpacity={0.7}
                    >
                      <View style={styles.statusIconContainer}>
                        <Ionicons name="hourglass-outline" size={22} color={colors.warning} />
                      </View>
                      <View style={styles.statusInfo}>
                        <Text style={styles.statusCount}>{applicants.length}</Text>
                        <Text style={styles.statusLabel}>Pending Interview</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        <View style={[styles.statusIndicator, { backgroundColor: colors.warning }]} />
                      </View>
                    </TouchableOpacity>

                    {/* Endorsed */}
                    <TouchableOpacity 
                      style={styles.statusItem}
                      onPress={() => showStudentsByStatus('endorsed')}
                      activeOpacity={0.7}
                    >
                      <View style={styles.statusIconContainer}>
                        <Ionicons name="checkmark-circle-outline" size={22} color={colors.success} />
                      </View>
                      <View style={styles.statusInfo}>
                        <Text style={styles.statusCount}>{reportStats.endorsedApplications}</Text>
                        <Text style={styles.statusLabel}>Endorsed</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        <View style={[styles.statusIndicator, { backgroundColor: colors.success }]} />
                      </View>
                    </TouchableOpacity>

                    {/* Rejected */}
                    <TouchableOpacity 
                      style={styles.statusItem}
                      onPress={() => showStudentsByStatus('rejected')}
                      activeOpacity={0.7}
                    >
                      <View style={styles.statusIconContainer}>
                        <Ionicons name="close-circle-outline" size={22} color={colors.error} />
                      </View>
                      <View style={styles.statusInfo}>
                        <Text style={styles.statusCount}>{reportStats.rejectedApplications}</Text>
                        <Text style={styles.statusLabel}>Rejected</Text>
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                        <View style={[styles.statusIndicator, { backgroundColor: colors.error }]} />
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Monthly Applications Chart */}
                <View style={styles.reportSection}>
                  <Text style={styles.reportSectionTitle}>
                    <Ionicons name="bar-chart-outline" size={18} color={colors.text} /> Monthly Applications
                  </Text>
                  
                  <View style={styles.chartContainer}>
                    {/* Y-Axis Labels */}
                    <View style={styles.yAxisLabels}>
                      {(() => {
                        const maxCount = Math.max(...reportStats.monthlyData.map(d => d.count), 1);
                        const step = Math.ceil(maxCount / 4);
                        return [maxCount, Math.floor(maxCount * 0.75), Math.floor(maxCount * 0.5), Math.floor(maxCount * 0.25), 0].map((val, idx) => (
                          <Text key={idx} style={styles.yAxisLabel}>{val}</Text>
                        ));
                      })()}
                    </View>
                    
                    {/* Chart Area */}
                    <View style={styles.chartArea}>
                      {/* Horizontal Grid Lines */}
                      <View style={styles.gridLines}>
                        {[0, 1, 2, 3, 4].map((_, idx) => (
                          <View key={idx} style={styles.gridLine} />
                        ))}
                      </View>
                      
                      {/* Bars */}
                      <View style={styles.barsContainer}>
                        {reportStats.monthlyData.map((data, index) => {
                          const maxCount = Math.max(...reportStats.monthlyData.map(d => d.count), 1);
                          const barHeight = maxCount > 0 ? (data.count / maxCount) * 150 : 0;
                          return (
                            <View key={index} style={styles.barWrapper}>
                              <View style={styles.barValueContainer}>
                                {data.count > 0 && (
                                  <Text style={styles.barValue}>{data.count}</Text>
                                )}
                              </View>
                              <LinearGradient
                                colors={[colors.accent, colors.accentLight]}
                                style={[styles.bar, { height: Math.max(barHeight, 4) }]}
                              />
                              <Text style={styles.barLabel}>{data.month}</Text>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </View>
                  
                  {reportStats.monthlyData.every(d => d.count === 0) && (
                    <View style={styles.noDataOverlay}>
                      <Ionicons name="analytics-outline" size={32} color={colors.textMuted} />
                      <Text style={styles.noDataText}>No application data yet</Text>
                    </View>
                  )}
                </View>

                {/* Quick Stats Cards */}
                <View style={styles.quickStatsRow}>
                  <View style={[styles.quickStatCard, { backgroundColor: '#E3F2FD' }]}>
                    <Ionicons name="people" size={24} color={colors.primary} />
                    <Text style={[styles.quickStatNumber, { color: colors.primary }]}>{allStudents.length}</Text>
                    <Text style={styles.quickStatLabel}>Total Students</Text>
                  </View>
                  
                  <View style={[styles.quickStatCard, { backgroundColor: '#E8F5E9' }]}>
                    <Ionicons name="briefcase" size={24} color={colors.success} />
                    <Text style={[styles.quickStatNumber, { color: colors.success }]}>{approvedJobs.length}</Text>
                    <Text style={styles.quickStatLabel}>Active Jobs</Text>
                  </View>
                </View>

                <View style={styles.quickStatsRow}>
                  <View style={[styles.quickStatCard, { backgroundColor: '#FFF8E1' }]}>
                    <Ionicons name="business" size={24} color={colors.warning} />
                    <Text style={[styles.quickStatNumber, { color: colors.warning }]}>{departmentStats.length}</Text>
                    <Text style={styles.quickStatLabel}>Departments</Text>
                  </View>
                  
                  <View style={[styles.quickStatCard, { backgroundColor: '#FCE4EC' }]}>
                    <Ionicons name="trending-up" size={24} color="#E91E63" />
                    <Text style={[styles.quickStatNumber, { color: '#E91E63' }]}>
                      {reportStats.monthlyData.length > 0 ? reportStats.monthlyData[reportStats.monthlyData.length - 1]?.count || 0 : 0}
                    </Text>
                    <Text style={styles.quickStatLabel}>This Month</Text>
                  </View>
                </View>
              </View>
            )}
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Create Interview Slot Modal */}
      <Modal
        visible={showSlotModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSlotModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Interview Slot</Text>
              <TouchableOpacity onPress={() => setShowSlotModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date *</Text>
                <TouchableOpacity 
                  style={styles.pickerButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={20} color={colors.primary} />
                  <Text style={[styles.pickerButtonText, !newSlotDate && { color: colors.textMuted }]}>
                    {newSlotDate ? new Date(newSlotDate).toLocaleDateString('en-US', { 
                      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
                    }) : 'Select Date'}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Start Time *</Text>
                <TouchableOpacity 
                  style={styles.pickerButton}
                  onPress={() => {
                    if (newSlotStartTime) {
                      const [h, m] = newSlotStartTime.split(':');
                      const hour24 = parseInt(h);
                      setTempTime({
                        hour: String(hour24 > 12 ? hour24 - 12 : hour24 === 0 ? 12 : hour24).padStart(2, '0'),
                        minute: m,
                        period: hour24 >= 12 ? 'PM' : 'AM'
                      });
                    } else {
                      setTempTime({ hour: '09', minute: '00', period: 'AM' });
                    }
                    setShowStartTimePicker(true);
                  }}
                >
                  <Ionicons name="time-outline" size={20} color={colors.primary} />
                  <Text style={[styles.pickerButtonText, !newSlotStartTime && { color: colors.textMuted }]}>
                    {newSlotStartTime ? (() => {
                      const [h, m] = newSlotStartTime.split(':');
                      const hour24 = parseInt(h);
                      const hour12 = hour24 > 12 ? hour24 - 12 : hour24 === 0 ? 12 : hour24;
                      const period = hour24 >= 12 ? 'PM' : 'AM';
                      return `${hour12}:${m} ${period}`;
                    })() : 'Select Start Time'}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>End Time *</Text>
                <TouchableOpacity 
                  style={styles.pickerButton}
                  onPress={() => {
                    if (newSlotEndTime) {
                      const [h, m] = newSlotEndTime.split(':');
                      const hour24 = parseInt(h);
                      setTempTime({
                        hour: String(hour24 > 12 ? hour24 - 12 : hour24 === 0 ? 12 : hour24).padStart(2, '0'),
                        minute: m,
                        period: hour24 >= 12 ? 'PM' : 'AM'
                      });
                    } else {
                      setTempTime({ hour: '10', minute: '00', period: 'AM' });
                    }
                    setShowEndTimePicker(true);
                  }}
                >
                  <Ionicons name="time-outline" size={20} color={colors.primary} />
                  <Text style={[styles.pickerButtonText, !newSlotEndTime && { color: colors.textMuted }]}>
                    {newSlotEndTime ? (() => {
                      const [h, m] = newSlotEndTime.split(':');
                      const hour24 = parseInt(h);
                      const hour12 = hour24 > 12 ? hour24 - 12 : hour24 === 0 ? 12 : hour24;
                      const period = hour24 >= 12 ? 'PM' : 'AM';
                      return `${hour12}:${m} ${period}`;
                    })() : 'Select End Time'}
                  </Text>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Max Appointments</Text>
                <TextInput
                  style={styles.input}
                  placeholder="1"
                  placeholderTextColor={colors.textMuted}
                  value={newSlotMaxAppointments}
                  onChangeText={setNewSlotMaxAppointments}
                  keyboardType="numeric"
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowSlotModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateSlot}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.submitBtn}
                >
                  <Ionicons name="add" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Create Slot</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Date Picker Modal */}
      <Modal
        visible={showDatePicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDatePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.pickerModalBody}>
              {Platform.OS === 'web' ? (
                <input
                  type="date"
                  value={newSlotDate}
                  onChange={(e) => setNewSlotDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: 14,
                    fontSize: 16,
                    borderRadius: 10,
                    border: `2px solid ${colors.primary}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    textAlign: 'center',
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                  min={new Date().toISOString().split('T')[0]}
                />
              ) : (
                <TextInput
                  style={[styles.input, { textAlign: 'center', fontSize: 18 }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={newSlotDate}
                  onChangeText={setNewSlotDate}
                />
              )}

              {/* Quick Date Options */}
              <View style={styles.quickDateOptions}>
                <Text style={styles.quickDateLabel}>Quick Select:</Text>
                <View style={styles.quickDateRow}>
                  <TouchableOpacity 
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 1);
                      setNewSlotDate(date.toISOString().split('T')[0]);
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>Tomorrow</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 7);
                      setNewSlotDate(date.toISOString().split('T')[0]);
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>Next Week</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={styles.pickerModalFooter}>
              <TouchableOpacity 
                style={styles.pickerClearBtn}
                onPress={() => {
                  setNewSlotDate('');
                }}
              >
                <Text style={styles.pickerClearBtnText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.pickerConfirmBtn}
                >
                  <Text style={styles.pickerConfirmBtnText}>Done</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Start Time Picker Modal */}
      <Modal
        visible={showStartTimePicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowStartTimePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select Start Time</Text>
              <TouchableOpacity onPress={() => setShowStartTimePicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.timePickerBody}>
              <View style={styles.timePickerRow}>
                {/* Hour Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Hour</Text>
                  <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((hour) => (
                      <TouchableOpacity
                        key={hour}
                        style={[styles.timePickerOption, tempTime.hour === hour && styles.timePickerOptionActive]}
                        onPress={() => setTempTime(prev => ({ ...prev, hour }))}
                      >
                        <Text style={[styles.timePickerOptionText, tempTime.hour === hour && styles.timePickerOptionTextActive]}>
                          {hour}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <Text style={styles.timePickerSeparator}>:</Text>

                {/* Minute Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Minute</Text>
                  <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                    {['00', '15', '30', '45'].map((minute) => (
                      <TouchableOpacity
                        key={minute}
                        style={[styles.timePickerOption, tempTime.minute === minute && styles.timePickerOptionActive]}
                        onPress={() => setTempTime(prev => ({ ...prev, minute }))}
                      >
                        <Text style={[styles.timePickerOptionText, tempTime.minute === minute && styles.timePickerOptionTextActive]}>
                          {minute}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* AM/PM Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Period</Text>
                  <View style={styles.periodPicker}>
                    <TouchableOpacity
                      style={[styles.periodOption, tempTime.period === 'AM' && styles.periodOptionActive]}
                      onPress={() => setTempTime(prev => ({ ...prev, period: 'AM' }))}
                    >
                      <Text style={[styles.periodOptionText, tempTime.period === 'AM' && styles.periodOptionTextActive]}>AM</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.periodOption, tempTime.period === 'PM' && styles.periodOptionActive]}
                      onPress={() => setTempTime(prev => ({ ...prev, period: 'PM' }))}
                    >
                      <Text style={[styles.periodOptionText, tempTime.period === 'PM' && styles.periodOptionTextActive]}>PM</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.selectedTimeDisplay}>
                <Text style={styles.selectedTimeText}>
                  {tempTime.hour}:{tempTime.minute} {tempTime.period}
                </Text>
              </View>
            </View>

            <View style={styles.pickerModalFooter}>
              <TouchableOpacity 
                style={styles.pickerClearBtn}
                onPress={() => setShowStartTimePicker(false)}
              >
                <Text style={styles.pickerClearBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                // Convert to 24h format
                let hour24 = parseInt(tempTime.hour);
                if (tempTime.period === 'PM' && hour24 !== 12) hour24 += 12;
                if (tempTime.period === 'AM' && hour24 === 12) hour24 = 0;
                setNewSlotStartTime(`${String(hour24).padStart(2, '0')}:${tempTime.minute}`);
                setShowStartTimePicker(false);
              }}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.pickerConfirmBtn}
                >
                  <Text style={styles.pickerConfirmBtnText}>Confirm</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* End Time Picker Modal */}
      <Modal
        visible={showEndTimePicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowEndTimePicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.pickerModalContent}>
            <View style={styles.pickerModalHeader}>
              <Text style={styles.pickerModalTitle}>Select End Time</Text>
              <TouchableOpacity onPress={() => setShowEndTimePicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.timePickerBody}>
              <View style={styles.timePickerRow}>
                {/* Hour Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Hour</Text>
                  <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                    {['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'].map((hour) => (
                      <TouchableOpacity
                        key={hour}
                        style={[styles.timePickerOption, tempTime.hour === hour && styles.timePickerOptionActive]}
                        onPress={() => setTempTime(prev => ({ ...prev, hour }))}
                      >
                        <Text style={[styles.timePickerOptionText, tempTime.hour === hour && styles.timePickerOptionTextActive]}>
                          {hour}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                <Text style={styles.timePickerSeparator}>:</Text>

                {/* Minute Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Minute</Text>
                  <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                    {['00', '15', '30', '45'].map((minute) => (
                      <TouchableOpacity
                        key={minute}
                        style={[styles.timePickerOption, tempTime.minute === minute && styles.timePickerOptionActive]}
                        onPress={() => setTempTime(prev => ({ ...prev, minute }))}
                      >
                        <Text style={[styles.timePickerOptionText, tempTime.minute === minute && styles.timePickerOptionTextActive]}>
                          {minute}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>

                {/* AM/PM Picker */}
                <View style={styles.timePickerColumn}>
                  <Text style={styles.timePickerLabel}>Period</Text>
                  <View style={styles.periodPicker}>
                    <TouchableOpacity
                      style={[styles.periodOption, tempTime.period === 'AM' && styles.periodOptionActive]}
                      onPress={() => setTempTime(prev => ({ ...prev, period: 'AM' }))}
                    >
                      <Text style={[styles.periodOptionText, tempTime.period === 'AM' && styles.periodOptionTextActive]}>AM</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.periodOption, tempTime.period === 'PM' && styles.periodOptionActive]}
                      onPress={() => setTempTime(prev => ({ ...prev, period: 'PM' }))}
                    >
                      <Text style={[styles.periodOptionText, tempTime.period === 'PM' && styles.periodOptionTextActive]}>PM</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>

              <View style={styles.selectedTimeDisplay}>
                <Text style={styles.selectedTimeText}>
                  {tempTime.hour}:{tempTime.minute} {tempTime.period}
                </Text>
              </View>
            </View>

            <View style={styles.pickerModalFooter}>
              <TouchableOpacity 
                style={styles.pickerClearBtn}
                onPress={() => setShowEndTimePicker(false)}
              >
                <Text style={styles.pickerClearBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                // Convert to 24h format
                let hour24 = parseInt(tempTime.hour);
                if (tempTime.period === 'PM' && hour24 !== 12) hour24 += 12;
                if (tempTime.period === 'AM' && hour24 === 12) hour24 = 0;
                setNewSlotEndTime(`${String(hour24).padStart(2, '0')}:${tempTime.minute}`);
                setShowEndTimePicker(false);
              }}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.pickerConfirmBtn}
                >
                  <Text style={styles.pickerConfirmBtnText}>Confirm</Text>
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

      {/* Status List Modal - Show students by status */}
      <Modal
        visible={showStatusListModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowStatusListModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '80%', maxWidth: 600 }]}>
            <View style={[styles.modalHeader, { borderBottomColor: statusListColor }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 20, 
                  backgroundColor: statusListColor + '20',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <Ionicons 
                    name={statusListTitle.includes('Pending') ? 'hourglass' : statusListTitle.includes('Endorsed') ? 'checkmark-circle' : 'close-circle'} 
                    size={24} 
                    color={statusListColor} 
                  />
                </View>
                <View>
                  <Text style={styles.modalTitle}>{statusListTitle}</Text>
                  <Text style={{ fontSize: 13, color: colors.textMuted }}>{statusListStudents.length} student(s)</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setShowStatusListModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {statusListStudents.length === 0 ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                  <Text style={{ fontSize: 16, color: colors.textMuted, marginTop: 12 }}>No students found</Text>
                </View>
              ) : (
                statusListStudents.map((student, index) => (
                  <View 
                    key={student.id || index} 
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: 16,
                      backgroundColor: index % 2 === 0 ? colors.backgroundLight : '#fff',
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                      gap: 12
                    }}
                  >
                    <View style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: statusListColor + '15',
                      justifyContent: 'center',
                      alignItems: 'center'
                    }}>
                      <Text style={{ fontSize: 18, fontWeight: 'bold', color: statusListColor }}>
                        {(student.name || 'U').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 }}>
                        {student.name}
                      </Text>
                      <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                        {student.email}
                      </Text>
                      {student.job && student.job !== 'N/A' && (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                          <Ionicons name="briefcase-outline" size={12} color={colors.textMuted} />
                          <Text style={{ fontSize: 12, color: colors.textMuted }}>{student.job}</Text>
                        </View>
                      )}
                    </View>
                    <View style={{
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      backgroundColor: statusListColor + '15',
                      borderRadius: 12
                    }}>
                      <Text style={{ fontSize: 11, fontWeight: '600', color: statusListColor }}>
                        #{index + 1}
                      </Text>
                    </View>
                  </View>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: statusListColor, marginTop: 15 }]}
              onPress={() => setShowStatusListModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Department Jobs Modal - Show jobs and their availability */}
      <Modal
        visible={showDepartmentJobsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDepartmentJobsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '85%', maxWidth: 700 }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.primary }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ 
                  width: 40, 
                  height: 40, 
                  borderRadius: 20, 
                  backgroundColor: colors.primary + '20',
                  justifyContent: 'center',
                  alignItems: 'center'
                }}>
                  <Ionicons name="business" size={24} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.modalTitle}>{selectedDepartment?.name || 'Department'}</Text>
                  <Text style={{ fontSize: 13, color: colors.textMuted }}>
                    {departmentJobs.length} job(s) • {selectedDepartment?.summary?.totalVacancies || 0} vacancies available
                  </Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setShowDepartmentJobsModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {/* Summary Stats */}
            {selectedDepartment?.summary && (
              <View style={{ 
                flexDirection: 'row', 
                backgroundColor: colors.backgroundLight, 
                padding: 15, 
                borderRadius: 12, 
                marginBottom: 15,
                gap: 10
              }}>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.primary }}>
                    {selectedDepartment.summary.totalVacancies || 0}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>Vacancies</Text>
                </View>
                <View style={{ width: 1, backgroundColor: colors.border }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.success }}>
                    {selectedDepartment.summary.totalWorking || 0}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>Working</Text>
                </View>
                <View style={{ width: 1, backgroundColor: colors.border }} />
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontSize: 22, fontWeight: 'bold', color: colors.textSecondary }}>
                    {selectedDepartment.summary.totalCapacity || 0}
                  </Text>
                  <Text style={{ fontSize: 11, color: colors.textMuted }}>Total Slots</Text>
                </View>
              </View>
            )}

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {loadingDepartmentJobs ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Text style={{ fontSize: 16, color: colors.textMuted }}>Loading jobs...</Text>
                </View>
              ) : departmentJobs.length === 0 ? (
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
                  <Text style={{ fontSize: 16, color: colors.textMuted, marginTop: 12 }}>No active jobs found</Text>
                </View>
              ) : (
                departmentJobs.map((job, index) => (
                  <View 
                    key={job.id || index} 
                    style={{
                      padding: 16,
                      backgroundColor: index % 2 === 0 ? colors.backgroundLight : '#fff',
                      borderBottomWidth: 1,
                      borderBottomColor: colors.border,
                      borderRadius: 12,
                      marginBottom: 8
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 4 }}>
                          {job.title}
                        </Text>
                        {job.supervisor_name && (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                            <Ionicons name="person-outline" size={12} color={colors.textMuted} />
                            <Text style={{ fontSize: 12, color: colors.textMuted }}>{job.supervisor_name}</Text>
                          </View>
                        )}
                      </View>
                      <View style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        backgroundColor: job.is_full ? colors.error + '15' : colors.success + '15',
                        borderRadius: 20
                      }}>
                        <Text style={{ 
                          fontSize: 12, 
                          fontWeight: '600', 
                          color: job.is_full ? colors.error : colors.success 
                        }}>
                          {job.is_full ? 'FULL' : `${job.vacancies} Available`}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: 'row', gap: 20, marginTop: 8 }}>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.primary }}>
                          {job.vacancies || 0}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textMuted }}>Vacancies</Text>
                      </View>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.success }}>
                          {job.working_count || 0}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textMuted }}>Working</Text>
                      </View>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.textMuted }}>
                          {job.max_workers || 0}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.textMuted }}>Max Slots</Text>
                      </View>
                      {job.required_working_hours && (
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 18, fontWeight: 'bold', color: colors.warning }}>
                            {job.required_working_hours}
                          </Text>
                          <Text style={{ fontSize: 10, color: colors.textMuted }}>Hrs/Week</Text>
                        </View>
                      )}
                    </View>

                    {job.description && (
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 10, lineHeight: 18 }} numberOfLines={2}>
                        {job.description}
                      </Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.primary, marginTop: 15 }]}
              onPress={() => setShowDepartmentJobsModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Scholarship Application Detail Modal */}
      <Modal
        visible={showScholarshipModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowScholarshipModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%', maxWidth: 700 }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="ribbon" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Scholarship Application</Text>
              </View>
              <TouchableOpacity onPress={() => setShowScholarshipModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {selectedScholarshipApp && (
              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                {/* Application Status Badge */}
                <View style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  marginBottom: 20,
                  padding: 15,
                  backgroundColor: colors.backgroundLight,
                  borderRadius: 12
                }}>
                  <View>
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>Application Type</Text>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                      {selectedScholarshipApp.applicant_type === 'new' ? 'New Applicant' : 'Returning Applicant'}
                    </Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getScholarshipStatusColor(selectedScholarshipApp.status) + '20' }]}>
                    <Text style={[styles.statusBadgeText, { color: getScholarshipStatusColor(selectedScholarshipApp.status) }]}>
                      {getScholarshipStatusText(selectedScholarshipApp.status)}
                    </Text>
                  </View>
                </View>

                {/* Personal Information Section */}
                <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                    <Ionicons name="person" size={20} color={colors.primary} />
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Personal Information</Text>
                  </View>
                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Full Name</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.full_name}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Email</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.email}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Contact</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.contact_number}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Birthday</Text>
                      <Text style={styles.infoValue}>
                        {new Date(selectedScholarshipApp.birthday).toLocaleDateString()}
                      </Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Gender</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.gender}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Religion</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.religion}</Text>
                    </View>
                  </View>
                  <View style={[styles.infoItem, { marginTop: 8 }]}>
                    <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Address</Text>
                    <Text style={styles.infoValue}>{selectedScholarshipApp.permanent_address}</Text>
                  </View>
                </View>

                {/* Educational Information Section */}
                <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                    <Ionicons name="school" size={20} color={colors.primary} />
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Educational Information</Text>
                  </View>
                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Course</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.course_of_study}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Units</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.number_of_units}</Text>
                    </View>
                    {selectedScholarshipApp.applicant_type === 'returning' && (
                      <>
                        <View style={styles.infoItem}>
                          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Year Level</Text>
                          <Text style={styles.infoValue}>{selectedScholarshipApp.year_level || 'N/A'}</Text>
                        </View>
                        <View style={styles.infoItem}>
                          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>GPA</Text>
                          <Text style={styles.infoValue}>{selectedScholarshipApp.cumulative_gpa || 'N/A'}</Text>
                        </View>
                      </>
                    )}
                  </View>
                </View>

                {/* Work Experience Section */}
                {(selectedScholarshipApp.work_experience || selectedScholarshipApp.work_responsibilities) && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="briefcase" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Work Experience</Text>
                    </View>
                    {selectedScholarshipApp.applicant_type === 'returning' ? (
                      <>
                        <View style={styles.infoItem}>
                          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Previous Department</Text>
                          <Text style={styles.infoValue}>{selectedScholarshipApp.previous_department || 'N/A'}</Text>
                        </View>
                        <View style={styles.infoItem}>
                          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Supervisor</Text>
                          <Text style={styles.infoValue}>{selectedScholarshipApp.work_supervisor || 'N/A'}</Text>
                        </View>
                        <View style={styles.infoItem}>
                          <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Responsibilities</Text>
                          <Text style={styles.infoValue}>{selectedScholarshipApp.work_responsibilities || 'N/A'}</Text>
                        </View>
                      </>
                    ) : (
                      <View style={styles.infoItem}>
                        <Text style={styles.infoValue}>{selectedScholarshipApp.work_experience || 'No prior work experience'}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Skills Section */}
                {selectedScholarshipApp.skills && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="construct" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Skills</Text>
                    </View>
                    <Text style={styles.infoValue}>{selectedScholarshipApp.skills}</Text>
                  </View>
                )}

                {/* DSF Commitment Status (Returning Applicants) */}
                {selectedScholarshipApp.applicant_type === 'returning' && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="checkmark-done-circle" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>DSF Commitment Status</Text>
                    </View>
                    <View style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                      padding: 12,
                      backgroundColor: selectedScholarshipApp.dsf_commitment_status === 'approved' ? '#E8F5E9' : 
                                       selectedScholarshipApp.dsf_commitment_status === 'rejected' ? '#FFEBEE' : '#FFF8E1',
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: selectedScholarshipApp.dsf_commitment_status === 'approved' ? colors.success : 
                                   selectedScholarshipApp.dsf_commitment_status === 'rejected' ? colors.error : colors.warning,
                    }}>
                      <Ionicons 
                        name={selectedScholarshipApp.dsf_commitment_status === 'approved' ? 'checkmark-circle' : 
                              selectedScholarshipApp.dsf_commitment_status === 'rejected' ? 'close-circle' : 'time'}
                        size={24}
                        color={selectedScholarshipApp.dsf_commitment_status === 'approved' ? colors.success : 
                               selectedScholarshipApp.dsf_commitment_status === 'rejected' ? colors.error : colors.warning}
                      />
                      <Text style={{ fontWeight: '600', color: colors.text, textTransform: 'capitalize' }}>
                        {selectedScholarshipApp.dsf_commitment_status === 'approved' ? 'Approved by DSF' :
                         selectedScholarshipApp.dsf_commitment_status === 'rejected' ? 'Rejected by DSF' : 'Pending DSF Approval'}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Requirement Documents (Returning Applicants) */}
                {selectedScholarshipApp.applicant_type === 'returning' && 
                 (selectedScholarshipApp.grades_upload || selectedScholarshipApp.evaluation_form_upload || selectedScholarshipApp.convocation_grade_upload) && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="document-attach" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Requirement Documents</Text>
                    </View>
                    
                    {/* Grades Photo */}
                    {selectedScholarshipApp.grades_upload && (
                      <View style={{ marginBottom: 16 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          <Ionicons name="school-outline" size={14} /> Academic Grades (AOLIS/RAO)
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
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          <Ionicons name="star-outline" size={14} /> Work Evaluation Form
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
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
                          <Ionicons name="ribbon-outline" size={14} /> Student Convocation Grade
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

                {/* Acknowledged Requirements Info (Returning Applicants) */}
                {selectedScholarshipApp.applicant_type === 'returning' && selectedScholarshipApp.acknowledged_requirements && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="clipboard" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Requirements Information</Text>
                    </View>
                    {(() => {
                      try {
                        const reqData = typeof selectedScholarshipApp.acknowledged_requirements === 'string' 
                          ? JSON.parse(selectedScholarshipApp.acknowledged_requirements) 
                          : selectedScholarshipApp.acknowledged_requirements;
                        return (
                          <View style={{ gap: 10 }}>
                            {reqData.hasIncGrades && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name={reqData.hasIncGrades === 'Without INC' ? 'checkmark-circle' : 'warning'} size={18} color={reqData.hasIncGrades === 'Without INC' ? colors.success : colors.warning} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  INC Grades: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.hasIncGrades}</Text>
                                </Text>
                              </View>
                            )}
                            {reqData.workEvaluationGrade && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="star" size={18} color={colors.warning} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  Work Evaluation Grade: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.workEvaluationGrade}</Text>
                                </Text>
                              </View>
                            )}
                            {reqData.convocationGrade && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="ribbon" size={18} color={colors.primary} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  Convocation Grade: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.convocationGrade}</Text>
                                </Text>
                              </View>
                            )}
                            {reqData.hasMajorInfractions && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name={reqData.hasMajorInfractions === 'Without record' ? 'checkmark-circle' : 'warning'} size={18} color={reqData.hasMajorInfractions === 'Without record' ? colors.success : colors.error} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  Major Infractions: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.hasMajorInfractions}</Text>
                                </Text>
                              </View>
                            )}
                            {reqData.psychTestDate && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="calendar" size={18} color={colors.primary} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  Psych Test Date: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.psychTestDate}</Text>
                                </Text>
                              </View>
                            )}
                            {reqData.willingToWorkHoliday && (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                                <Ionicons name="sunny" size={18} color={colors.warning} />
                                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                                  Work During Holiday: <Text style={{ fontWeight: '600', color: colors.text }}>{reqData.willingToWorkHoliday}</Text>
                                </Text>
                              </View>
                            )}
                          </View>
                        );
                      } catch (e) {
                        return <Text style={{ fontSize: 13, color: colors.textMuted }}>Unable to parse requirements data</Text>;
                      }
                    })()}
                  </View>
                )}

                {/* Review Notes (Returning Applicants) */}
                {selectedScholarshipApp.applicant_type === 'returning' && selectedScholarshipApp.dsf_commitment_notes && (
                  <View style={[styles.modalSection, { backgroundColor: '#FFF8E1', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.warning }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <Ionicons name="chatbox-ellipses" size={18} color={colors.warning} />
                      <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>DSF Review Notes</Text>
                    </View>
                    <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 20 }}>
                      {selectedScholarshipApp.dsf_commitment_notes}
                    </Text>
                  </View>
                )}

                {/* Financial Information (New Applicants) */}
                {selectedScholarshipApp.applicant_type === 'new' && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="wallet" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Financial Information</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Receiving Other Aid</Text>
                      <Text style={styles.infoValue}>
                        {selectedScholarshipApp.receiving_other_aid || 'Not specified'}
                        {selectedScholarshipApp.other_aid_details && ` - ${selectedScholarshipApp.other_aid_details}`}
                      </Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={[styles.infoLabel, { fontWeight: '700', color: colors.text }]}>Reason for Applying</Text>
                      <Text style={styles.infoValue}>{selectedScholarshipApp.why_applying || 'Not provided'}</Text>
                    </View>
                  </View>
                )}

                {/* Documents (New Applicants) */}
                {selectedScholarshipApp.applicant_type === 'new' && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 12, padding: 16, marginBottom: 16 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.primary }}>
                      <Ionicons name="document-attach" size={20} color={colors.primary} />
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Uploaded Documents</Text>
                    </View>
                    <View style={{ gap: 12 }}>
                      {[
                        { key: 'certificate_of_indigency', label: 'Certificate of Indigency' },
                        { key: 'recommendation_letter', label: 'Recommendation Letter' },
                        { key: 'medical_evaluation', label: 'Medical Evaluation' },
                        { key: 'psychological_test', label: 'Psychological Test' },
                      ].map((doc) => (
                        <View key={doc.key} style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 12,
                          padding: 14,
                          backgroundColor: selectedScholarshipApp[doc.key] ? '#E8F5E9' : '#FFEBEE',
                          borderRadius: 10,
                          borderWidth: 1,
                          borderColor: selectedScholarshipApp[doc.key] ? colors.success : colors.error,
                        }}>
                          <Ionicons 
                            name={selectedScholarshipApp[doc.key] ? 'checkmark-circle' : 'close-circle'} 
                            size={24} 
                            color={selectedScholarshipApp[doc.key] ? colors.success : colors.error} 
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontWeight: '600', color: colors.text, marginBottom: 2 }}>{doc.label}</Text>
                            <Text style={{ 
                              fontSize: 12, 
                              color: selectedScholarshipApp[doc.key] ? colors.success : colors.error 
                            }}>
                              {selectedScholarshipApp[doc.key] ? 'Document uploaded' : 'Not uploaded'}
                            </Text>
                          </View>
                          {selectedScholarshipApp[doc.key] && (
                            <TouchableOpacity 
                              style={{
                                flexDirection: 'row',
                                alignItems: 'center',
                                gap: 6,
                                backgroundColor: colors.primary,
                                paddingHorizontal: 14,
                                paddingVertical: 8,
                                borderRadius: 20,
                              }}
                              onPress={() => {
                                // Get the document URL
                                let docUrl = selectedScholarshipApp[doc.key];
                                
                                // If it's a relative path starting with /api, prepend the base URL
                                if (docUrl.startsWith('/api/')) {
                                  docUrl = 'http://localhost:3000' + docUrl;
                                } else if (!docUrl.startsWith('http')) {
                                  // If it's just a filename, construct the full URL
                                  docUrl = 'http://localhost:3000/api/uploads/view/' + docUrl;
                                }
                                
                                // Open document in new tab/window
                                if (Platform.OS === 'web') {
                                  window.open(docUrl, '_blank');
                                } else {
                                  Alert.alert('View Document', 'Opening document: ' + doc.label);
                                }
                              }}
                            >
                              <Ionicons name="eye" size={16} color="#fff" />
                              <Text style={{ color: '#fff', fontWeight: '600', fontSize: 13 }}>View</Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* DSF Commitment Status (Returning Applicants) */}
                {selectedScholarshipApp.applicant_type === 'returning' && (
                  <View style={[styles.modalSection, {
                    backgroundColor: selectedScholarshipApp.dsf_commitment_status === 'approved' ? '#E8F5E9' : 
                                     selectedScholarshipApp.dsf_commitment_status === 'rejected' ? '#FFEBEE' : '#FFF8E1',
                    borderWidth: 1,
                    borderColor: selectedScholarshipApp.dsf_commitment_status === 'approved' ? colors.success : 
                                 selectedScholarshipApp.dsf_commitment_status === 'rejected' ? colors.error : colors.warning,
                  }]}>
                    <Text style={styles.modalSectionTitle}>
                      <Ionicons name="shield-checkmark-outline" size={16} /> DSF Commitment Status
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{
                        paddingHorizontal: 16,
                        paddingVertical: 8,
                        backgroundColor: selectedScholarshipApp.dsf_commitment_status === 'approved' ? colors.success : 
                                         selectedScholarshipApp.dsf_commitment_status === 'rejected' ? colors.error : colors.warning,
                        borderRadius: 20,
                      }}>
                        <Text style={{ color: '#fff', fontWeight: '600' }}>
                          {selectedScholarshipApp.dsf_commitment_status === 'approved' ? 'Approved by DSF' : 
                           selectedScholarshipApp.dsf_commitment_status === 'rejected' ? 'Rejected by DSF' : 'Pending DSF Review'}
                        </Text>
                      </View>
                    </View>
                    {selectedScholarshipApp.dsf_commitment_notes && (
                      <View style={{ marginTop: 10 }}>
                        <Text style={styles.infoLabel}>DSF Notes:</Text>
                        <Text style={styles.infoValue}>{selectedScholarshipApp.dsf_commitment_notes}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Review Notes Input */}
                <View style={[styles.modalSection, { backgroundColor: '#FFF8E1', borderRadius: 12, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: colors.accent }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: colors.accent }}>
                    <Ionicons name="create" size={20} color={colors.accent} />
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>Review Notes</Text>
                  </View>
                  <TextInput
                    style={[styles.textInput, { height: 100, textAlignVertical: 'top', backgroundColor: '#fff' }]}
                    placeholder="Add notes about this application..."
                    placeholderTextColor={colors.textMuted}
                    value={scholarshipReviewNotes}
                    onChangeText={setScholarshipReviewNotes}
                    multiline
                  />
                </View>

                {/* Action Buttons */}
                <View style={{ gap: 10, marginTop: 10 }}>
                  {(selectedScholarshipApp.status === 'submitted' || selectedScholarshipApp.status === 'under_review') && (
                    <>
                      <TouchableOpacity
                        style={[styles.modalButton, { backgroundColor: colors.success }]}
                        onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'verified')}
                      >
                        <Ionicons name="checkmark-circle" size={20} color="#fff" />
                        <Text style={styles.modalButtonText}>Mark as Verified</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.modalButton, { backgroundColor: '#ff9800' }]}
                        onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'incomplete')}
                      >
                        <Ionicons name="alert-circle" size={20} color="#fff" />
                        <Text style={styles.modalButtonText}>Mark as Incomplete</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.modalButton, { backgroundColor: colors.error }]}
                        onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'rejected')}
                      >
                        <Ionicons name="close-circle" size={20} color="#fff" />
                        <Text style={styles.modalButtonText}>Reject Application</Text>
                      </TouchableOpacity>
                    </>
                  )}
                  {selectedScholarshipApp.status === 'verified' && (
                    <TouchableOpacity
                      style={[styles.modalButton, { backgroundColor: colors.primary }]}
                      onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'interview_scheduled')}
                    >
                      <Ionicons name="calendar" size={20} color="#fff" />
                      <Text style={styles.modalButtonText}>Schedule Interview</Text>
                    </TouchableOpacity>
                  )}
                  {(selectedScholarshipApp.status === 'interview_scheduled' || selectedScholarshipApp.status === 'interviewed') && (
                    <>
                      <View style={{ 
                        backgroundColor: '#E3F2FD', 
                        padding: 16, 
                        borderRadius: 12, 
                        marginBottom: 12,
                        borderWidth: 1,
                        borderColor: '#90CAF9'
                      }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <Ionicons name="information-circle" size={20} color={colors.primary} />
                          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.primary }}>
                            Interview Decision
                          </Text>
                        </View>
                        <Text style={{ fontSize: 13, color: colors.textSecondary, lineHeight: 20 }}>
                          After the interview, please make a final decision to accept or reject this applicant.
                          Accepted students will be able to login and view available jobs.
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.modalButton, { backgroundColor: colors.success }]}
                        onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'accepted')}
                      >
                        <Ionicons name="checkmark-done-circle" size={20} color="#fff" />
                        <Text style={styles.modalButtonText}>Accept Applicant</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.modalButton, { backgroundColor: colors.error }]}
                        onPress={() => handleScholarshipStatusUpdate(selectedScholarshipApp.id, 'rejected')}
                      >
                        <Ionicons name="close-circle" size={20} color="#fff" />
                        <Text style={styles.modalButtonText}>Reject Applicant</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </ScrollView>
            )}

            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: colors.textMuted, marginTop: 15 }]}
              onPress={() => setShowScholarshipModal(false)}
            >
              <Text style={styles.modalButtonText}>Close</Text>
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

      {/* Contract Request Review Modal */}
      <Modal
        visible={showContractRequestModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowContractRequestModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%', maxWidth: 550, padding: 0, borderRadius: 20, overflow: 'hidden' }]}>
            {/* Header with gradient background */}
            <LinearGradient
              colors={
                selectedContractRequest?.request_type === 'renewal' ? ['#10B981', '#059669'] :
                selectedContractRequest?.request_type === 'transfer' ? ['#3B82F6', '#2563EB'] :
                ['#EF4444', '#DC2626']
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={{ padding: 20, paddingTop: 24 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={{ 
                    width: 48, height: 48, borderRadius: 14, 
                    backgroundColor: 'rgba(255,255,255,0.2)', 
                    justifyContent: 'center', alignItems: 'center' 
                  }}>
                    <Ionicons 
                      name={selectedContractRequest?.request_type === 'renewal' ? 'refresh-circle' : selectedContractRequest?.request_type === 'transfer' ? 'swap-horizontal-outline' : 'stop-circle-outline'} 
                      size={26} 
                      color="#fff" 
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1 }}>
                      Request Type
                    </Text>
                    <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#fff', marginTop: 2 }}>
                      {selectedContractRequest ? getRequestTypeLabel(selectedContractRequest.request_type) : 'Contract Request'}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowContractRequestModal(false)}
                  style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' }}
                >
                  <Ionicons name="close" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </LinearGradient>

            {selectedContractRequest && (
              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
                {/* Student Profile Card */}
                <View style={{ 
                  backgroundColor: '#fff', 
                  borderRadius: 16, 
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                    <View style={{ 
                      width: 50, height: 50, borderRadius: 25, 
                      backgroundColor: colors.primaryLight + '20',
                      justifyContent: 'center', alignItems: 'center',
                      marginRight: 14
                    }}>
                      <Ionicons name="person" size={24} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 17, fontWeight: '700', color: colors.text }}>
                        {selectedContractRequest.student_name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 6 }}>
                        <View style={{ backgroundColor: colors.primary + '15', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 }}>
                          <Text style={{ fontSize: 12, color: colors.primary, fontWeight: '600' }}>
                            ID: {selectedContractRequest.student_number || 'N/A'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>
                  <View style={{ backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="mail-outline" size={16} color={colors.textSecondary} />
                      <Text style={{ fontSize: 14, color: colors.textSecondary }}>{selectedContractRequest.student_email}</Text>
                    </View>
                  </View>
                </View>

                {/* Current Contract Card */}
                <View style={{ 
                  backgroundColor: '#fff', 
                  borderRadius: 16, 
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 }}>
                    <View style={{ 
                      width: 32, height: 32, borderRadius: 8, 
                      backgroundColor: colors.accent + '20',
                      justifyContent: 'center', alignItems: 'center'
                    }}>
                      <Ionicons name="briefcase" size={16} color={colors.accent} />
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>Current Contract</Text>
                  </View>
                  
                  <View style={{ gap: 12 }}>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <View style={{ flex: 1, backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                        <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Position</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{selectedContractRequest.job_title}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                        <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Department</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{selectedContractRequest.department}</Text>
                      </View>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 12 }}>
                      <View style={{ flex: 1, backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                        <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Supervisor</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{selectedContractRequest.supervisor_name}</Text>
                      </View>
                      <View style={{ flex: 1, backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                        <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Hours/Week</Text>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{selectedContractRequest.working_hours} hrs</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Request Details Card */}
                <View style={{ 
                  backgroundColor: '#fff', 
                  borderRadius: 16, 
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: selectedContractRequest.request_type === 'renewal' ? '#10B981' : selectedContractRequest.request_type === 'transfer' ? '#3B82F6' : '#EF4444',
                  borderLeftWidth: 4,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 10 }}>
                    <View style={{ 
                      width: 32, height: 32, borderRadius: 8, 
                      backgroundColor: selectedContractRequest.request_type === 'renewal' ? '#10B98120' : selectedContractRequest.request_type === 'transfer' ? '#3B82F620' : '#EF444420',
                      justifyContent: 'center', alignItems: 'center'
                    }}>
                      <Ionicons 
                        name={selectedContractRequest.request_type === 'renewal' ? 'calendar' : selectedContractRequest.request_type === 'transfer' ? 'arrow-forward-circle' : 'alert-circle'} 
                        size={16} 
                        color={selectedContractRequest.request_type === 'renewal' ? '#10B981' : selectedContractRequest.request_type === 'transfer' ? '#3B82F6' : '#EF4444'} 
                      />
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>Request Details</Text>
                  </View>
                  
                  {selectedContractRequest.request_type === 'renewal' && (
                    <View style={{ gap: 12 }}>
                      <View style={{ flexDirection: 'row', gap: 12 }}>
                        <View style={{ flex: 1, backgroundColor: '#10B98110', borderRadius: 10, padding: 12 }}>
                          <Text style={{ fontSize: 11, color: '#059669', fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Semester</Text>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: '#047857' }}>{selectedContractRequest.renewal_semester}</Text>
                        </View>
                        <View style={{ flex: 1, backgroundColor: '#10B98110', borderRadius: 10, padding: 12 }}>
                          <Text style={{ fontSize: 11, color: '#059669', fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>School Year</Text>
                          <Text style={{ fontSize: 15, fontWeight: '700', color: '#047857' }}>{selectedContractRequest.renewal_school_year}</Text>
                        </View>
                      </View>
                      {selectedContractRequest.preferred_schedule && (
                        <View style={{ backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                          <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Preferred Schedule</Text>
                          <Text style={{ fontSize: 14, color: colors.text }}>{selectedContractRequest.preferred_schedule}</Text>
                        </View>
                      )}
                      {selectedContractRequest.updated_information && (
                        <View style={{ backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                          <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Updated Information</Text>
                          <Text style={{ fontSize: 14, color: colors.text }}>{selectedContractRequest.updated_information}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  {selectedContractRequest.request_type === 'transfer' && (
                    <View style={{ gap: 12 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.backgroundLight, borderRadius: 10, padding: 12 }}>
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 11, color: colors.textMuted, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>From</Text>
                          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>{selectedContractRequest.current_department}</Text>
                        </View>
                        <Ionicons name="arrow-forward" size={20} color={colors.primary} />
                        <View style={{ flex: 1 }}>
                          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>To</Text>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.primary }}>{selectedContractRequest.desired_department}</Text>
                        </View>
                      </View>
                      <View style={{ backgroundColor: '#3B82F610', borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: '#3B82F6' }}>
                        <Text style={{ fontSize: 11, color: '#2563EB', fontWeight: '600', textTransform: 'uppercase', marginBottom: 6 }}>Reason for Transfer</Text>
                        <Text style={{ fontSize: 14, color: colors.text, lineHeight: 20 }}>{selectedContractRequest.transfer_reason}</Text>
                      </View>
                    </View>
                  )}

                  {selectedContractRequest.request_type === 'stop' && (
                    <View style={{ gap: 12 }}>
                      <View style={{ backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12 }}>
                        <Text style={{ fontSize: 11, color: '#DC2626', fontWeight: '600', textTransform: 'uppercase', marginBottom: 4 }}>Effective Date</Text>
                        <Text style={{ fontSize: 16, fontWeight: '700', color: '#B91C1C' }}>
                          {new Date(selectedContractRequest.effective_date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </Text>
                      </View>
                      <View style={{ backgroundColor: '#FEF2F2', borderRadius: 10, padding: 12, borderLeftWidth: 3, borderLeftColor: '#EF4444' }}>
                        <Text style={{ fontSize: 11, color: '#DC2626', fontWeight: '600', textTransform: 'uppercase', marginBottom: 6 }}>Reason for Stopping</Text>
                        <Text style={{ fontSize: 14, color: colors.text, lineHeight: 20 }}>{selectedContractRequest.stop_reason}</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Review Notes */}
                <View style={{ 
                  backgroundColor: '#fff', 
                  borderRadius: 16, 
                  padding: 16,
                  marginBottom: 16,
                  borderWidth: 1,
                  borderColor: colors.border,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.05,
                  shadowRadius: 8,
                  elevation: 2
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 10 }}>
                    <View style={{ 
                      width: 32, height: 32, borderRadius: 8, 
                      backgroundColor: colors.textMuted + '20',
                      justifyContent: 'center', alignItems: 'center'
                    }}>
                      <Ionicons name="create-outline" size={16} color={colors.textMuted} />
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.text }}>Review Notes</Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted }}>(Optional)</Text>
                  </View>
                  <TextInput
                    style={{ 
                      backgroundColor: colors.backgroundLight, 
                      borderRadius: 12, 
                      padding: 14,
                      minHeight: 90,
                      fontSize: 14,
                      color: colors.text,
                      textAlignVertical: 'top',
                      borderWidth: 1,
                      borderColor: colors.border
                    }}
                    placeholder="Add any notes or comments about this request..."
                    placeholderTextColor={colors.textMuted}
                    value={contractRequestNotes}
                    onChangeText={setContractRequestNotes}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                {/* Submission Info Footer */}
                <View style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  backgroundColor: colors.backgroundLight,
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 8
                }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="time-outline" size={14} color={colors.textSecondary} />
                    <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                      {new Date(selectedContractRequest.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at {new Date(selectedContractRequest.submitted_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </Text>
                  </View>
                  <View style={{ backgroundColor: colors.primary + '15', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 }}>
                    <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600' }}>
                      ID #{selectedContractRequest.id}
                    </Text>
                  </View>
                </View>
              </ScrollView>
            )}

            {/* Action Buttons */}
            <View style={{ 
              flexDirection: 'row', 
              gap: 12, 
              padding: 20,
              paddingTop: 16,
              borderTopWidth: 1,
              borderTopColor: colors.border,
              backgroundColor: '#fff'
            }}>
              <TouchableOpacity
                style={{ 
                  flex: 1, 
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 14,
                  borderRadius: 12,
                  backgroundColor: '#FEF2F2',
                  borderWidth: 1,
                  borderColor: '#FECACA'
                }}
                onPress={() => handleContractRequestReview('reject')}
                disabled={processingContractRequest}
              >
                {processingContractRequest ? (
                  <Ionicons name="hourglass-outline" size={18} color="#DC2626" />
                ) : (
                  <>
                    <Ionicons name="close-circle" size={18} color="#DC2626" />
                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#DC2626' }}>Reject</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={{ 
                  flex: 2, 
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 14,
                  borderRadius: 12,
                  backgroundColor: colors.success,
                  shadowColor: colors.success,
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 4
                }}
                onPress={() => handleContractRequestReview('approve')}
                disabled={processingContractRequest}
              >
                {processingContractRequest ? (
                  <Ionicons name="hourglass-outline" size={18} color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={{ fontSize: 15, fontWeight: '700', color: '#fff' }}>Approve & Endorse</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default WelfareDashboard;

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
    padding: 12,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  statNumber: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 4,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11,
    marginTop: 2,
  },
  tabScrollView: {
    marginTop: -15,
    maxHeight: 60,
  },
  tabContainer: {
    paddingHorizontal: 15,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 25,
    gap: 6,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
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
  tabBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  activeTabBadge: {
    backgroundColor: colors.primary,
  },
  tabBadgeText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  activeTabBadgeText: {
    color: '#fff',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundLight,
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  addJobButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 15,
    marginBottom: 15,
    gap: 8,
  },
  addJobText: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  // Picker Button Styles
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  pickerButtonText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  // Picker Modal Styles
  pickerModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    width: '90%',
    maxWidth: 380,
    overflow: 'hidden',
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  pickerModalBody: {
    marginBottom: 20,
  },
  quickDateOptions: {
    marginTop: 20,
  },
  quickDateLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 10,
    fontWeight: '500',
  },
  quickDateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickDateBtn: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickDateBtnText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
  },
  pickerModalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pickerClearBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerClearBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  pickerConfirmBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  pickerConfirmBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  // Time Picker Styles
  timePickerBody: {
    marginBottom: 10,
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 10,
  },
  timePickerColumn: {
    alignItems: 'center',
  },
  timePickerLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
    fontWeight: '500',
  },
  timePickerScroll: {
    height: 150,
    width: 70,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  timePickerOption: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  timePickerOptionActive: {
    backgroundColor: colors.primary,
  },
  timePickerOptionText: {
    fontSize: 18,
    color: colors.text,
    fontWeight: '500',
  },
  timePickerOptionTextActive: {
    color: '#fff',
  },
  timePickerSeparator: {
    fontSize: 28,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 40,
  },
  periodPicker: {
    gap: 8,
  },
  periodOption: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  periodOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  periodOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  periodOptionTextActive: {
    color: '#fff',
  },
  selectedTimeDisplay: {
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  selectedTimeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: colors.primary,
  },
  appliedDept: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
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
  },
  card: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.background,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardGradient: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  cardDepartment: {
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
    fontSize: 11,
    color: colors.warning,
    fontWeight: '600',
  },
  approvedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  approvedBadgeText: {
    fontSize: 11,
    color: colors.success,
    fontWeight: '600',
  },
  cardDetails: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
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
  applicantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  applicantAvatar: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  applicantInfo: {
    flex: 1,
  },
  applicantName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  applicantEmail: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  applicationDetails: {
    marginBottom: 12,
  },
  appliedFor: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  jobHighlight: {
    color: colors.primary,
    fontWeight: '600',
  },
  appliedDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  legendContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  studentCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  studentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  studentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  studentInfo: {
    flex: 1,
  },
  studentName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.text,
  },
  studentEmail: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  workingBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  workingBadgeText: {
    fontSize: 11,
    color: colors.success,
    fontWeight: '600',
  },
  availableBadge: {
    backgroundColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  availableBadgeText: {
    fontSize: 11,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  studentDetails: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  studentDetailRow: {
    flexDirection: 'row',
    width: '50%',
    marginBottom: 4,
  },
  studentDetailLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '600',
    marginRight: 4,
  },
  studentDetailValue: {
    fontSize: 12,
    color: colors.text,
  },
  workingDeptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  workingDeptLabel: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '600',
  },
  workingDeptValue: {
    fontSize: 12,
    color: colors.success,
    fontWeight: '500',
    flex: 1,
  },
  summaryCard: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  summaryLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  deptCard: {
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
  deptHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  deptIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  deptName: {
    flex: 1,
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.text,
  },
  deptBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 15,
  },
  deptBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deptStats: {
    flexDirection: 'row',
    gap: 10,
  },
  deptStatItem: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  deptStatNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
  },
  deptStatLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  // Modal Styles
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 15,
  },
  modalForm: {
    maxHeight: 450,
  },
  formFieldsSection: {
    marginBottom: 15,
  },
  letterPreviewSection: {
    marginBottom: 10,
  },
  letterPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  letterPreviewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  letterPreview: {
    backgroundColor: '#FFFEF5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  letterText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  letterBlank: {
    color: colors.primary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  formDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  formDividerText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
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
  pickerContainer: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    color: colors.text,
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
  cancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cancelBtnText: {
    color: colors.textSecondary,
    fontWeight: '500',
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  submitBtnText: {
    color: colors.text,
    fontWeight: '600',
  },
  // Existing Endorsement Modal Styles
  existingEndorsementInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 10,
    marginBottom: 15,
    gap: 10,
  },
  existingEndorsementInfoText: {
    flex: 1,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  endorsementDetails: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  endorsementDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  endorsementDetailLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  endorsementDetailValue: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  existingLetterScroll: {
    maxHeight: 250,
    marginBottom: 10,
  },
  existingLetterContent: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  existingLetterTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
    marginBottom: 10,
  },
  existingLetterText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  // Reports Tab Styles
  reportOverviewCard: {
    borderRadius: 20,
    padding: 25,
    marginBottom: 20,
    alignItems: 'center',
  },
  reportOverviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  reportOverviewTitle: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  reportTotalNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#fff',
  },
  reportTotalLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  reportDownloadRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
    flexWrap: 'wrap',
  },
  reportDownloadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.success,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    minWidth: 140,
  },
  reportDownloadBtnPdf: {
    backgroundColor: colors.error,
  },
  reportDownloadBtnDisabled: {
    opacity: 0.6,
  },
  reportDownloadBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  reportSection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  reportSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  statusBreakdownContainer: {
    gap: 12,
  },
  statusItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 14,
  },
  statusIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  statusInfo: {
    flex: 1,
  },
  statusCount: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
  },
  statusLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statusIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
  },
  chartContainer: {
    flexDirection: 'row',
    height: 220,
    marginTop: 10,
  },
  yAxisLabels: {
    width: 30,
    justifyContent: 'space-between',
    paddingBottom: 25,
    paddingTop: 5,
  },
  yAxisLabel: {
    fontSize: 10,
    color: colors.textMuted,
    textAlign: 'right',
  },
  chartArea: {
    flex: 1,
    marginLeft: 10,
  },
  gridLines: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 25,
    justifyContent: 'space-between',
  },
  gridLine: {
    height: 1,
    backgroundColor: colors.border,
  },
  barsContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingBottom: 25,
    paddingTop: 20,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
  },
  barValueContainer: {
    height: 20,
    justifyContent: 'flex-end',
    marginBottom: 4,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.text,
  },
  bar: {
    width: 32,
    borderRadius: 6,
    minHeight: 4,
  },
  barLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 8,
    fontWeight: '500',
  },
  noDataOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginTop: -180,
    backgroundColor: 'rgba(255,255,255,0.9)',
    marginHorizontal: 40,
    borderRadius: 12,
  },
  noDataText: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 8,
  },
  quickStatsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  quickStatCard: {
    flex: 1,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
  },
  quickStatNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 8,
  },
  quickStatLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
    fontWeight: '500',
  },
  // Contract Request Styles
  requestCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  requestTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  requestTypeIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestTypeText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  requestStudentName: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  requestCardBody: {
    gap: 8,
    marginBottom: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  requestInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requestInfoText: {
    fontSize: 14,
    color: colors.text,
  },
  requestCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  requestDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  viewDetailsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewDetailsText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
});
