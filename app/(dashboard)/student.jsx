import React, { useState, useEffect, useRef } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Platform, Dimensions, Modal, useWindowDimensions, Animated, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useUser } from "../../hooks/useUser";
import { databaseService, applicationService, contractService, chatbotService, profileService, contractRequestService, interviewService, dtrService } from "../../lib/api";

// MULTIPLE JOBS - Students can now have multiple work assignments
// Removed ONE_JOB_AT_A_TIME restriction
import { Ionicons } from "@expo/vector-icons";

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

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

// Animated Typing Indicator Component
const TypingIndicator = () => {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animateDots = () => {
      Animated.loop(
        Animated.stagger(150, [
          Animated.sequence([
            Animated.timing(dot1, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot1, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(dot2, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot2, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(dot3, { toValue: 1, duration: 300, useNativeDriver: true }),
            Animated.timing(dot3, { toValue: 0, duration: 300, useNativeDriver: true }),
          ]),
        ])
      ).start();
    };
    animateDots();
  }, []);

  const dotStyle = (animValue) => ({
    opacity: animValue.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
    transform: [{ scale: animValue.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] }) }],
  });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4 }}>
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot1)]} />
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot2)]} />
      <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, dotStyle(dot3)]} />
    </View>
  );
};

export default function StudentDashboard() {
  const { logout, user, userProfile } = useUser();
  const router = useRouter();
  const windowDimensions = useWindowDimensions();
  const isSmallScreen = windowDimensions.width < 480;
  const isMediumScreen = windowDimensions.width >= 480 && windowDimensions.width < 768;
  const isLargeScreen = windowDimensions.width >= 768;
  
  const [activeTab, setActiveTab] = useState("jobs");
  const [chatMessages, setChatMessages] = useState([
    { role: "bot", text: "Hi! I'm your ScholarConnect assistant. I can help you with:\n\n• Finding and applying for student jobs\n• Understanding application requirements\n• Explaining application statuses\n• Information about required documents\n\nHow can I assist you today?" },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [jobs, setJobs] = useState([]);
  const [recommendedJobs, setRecommendedJobs] = useState([]);
  const [otherJobs, setOtherJobs] = useState([]);
  const [studentSkills, setStudentSkills] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Contract Modal State
  const [contractModalVisible, setContractModalVisible] = useState(false);
  const [selectedContract, setSelectedContract] = useState(null);
  const [loadingContract, setLoadingContract] = useState(false);
  
  // Contract Request State
  const [activeContract, setActiveContract] = useState(null);
  const [myRequests, setMyRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestModalVisible, setRequestModalVisible] = useState(false);
  const [requestType, setRequestType] = useState(null); // 'renewal', 'transfer', 'stop'
  const [submittingRequest, setSubmittingRequest] = useState(false);
  
  // Apply Confirmation Modal State
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [selectedJobToApply, setSelectedJobToApply] = useState(null);

  // Request Form State
  const [renewalForm, setRenewalForm] = useState({
    semester: '',
    schoolYear: '',
    preferredSchedule: '',
    updatedInformation: ''
  });
  const [transferForm, setTransferForm] = useState({
    currentDepartment: '',
    desiredDepartment: '',
    reason: ''
  });
  const [stopForm, setStopForm] = useState({
    effectiveDate: '',
    reason: ''
  });
  
  // MULTIPLE JOBS - State for tracking multiple active assignments
  const [activeContracts, setActiveContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(false);
  
  // Interview Slots State
  const [availableInterviewSlots, setAvailableInterviewSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingInProgress, setBookingInProgress] = useState(false);
  const [myAppointments, setMyAppointments] = useState([]);
  
  // Chat scroll ref
  const chatScrollRef = useRef(null);

  // Hours Worked Tab State
  const [myDtrRecords, setMyDtrRecords] = useState([]);
  const [dtrSummary, setDtrSummary] = useState(null);
  const [dtrEditLogs, setDtrEditLogs] = useState([]);
  const [loadingDtr, setLoadingDtr] = useState(false);
  const [editingJobDone, setEditingJobDone] = useState(null);
  const [jobDoneText, setJobDoneText] = useState('');
  const [workHistoryFilter, setWorkHistoryFilter] = useState('all'); // '7days', '4weeks', 'month', 'year', 'all'
  const [cancellingApp, setCancellingApp] = useState(null);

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
    fetchData();
  }, []);

  // Skill-to-Department matching map
  const skillToDepartmentMap = {
    // IT/Programming related
    'programming': ['Information Technology', 'IT Department', 'Computer Lab', 'IT Services'],
    'coding': ['Information Technology', 'IT Department', 'Computer Lab', 'IT Services'],
    'javascript': ['Information Technology', 'IT Department', 'Computer Lab'],
    'python': ['Information Technology', 'IT Department', 'Computer Lab'],
    'react': ['Information Technology', 'IT Department'],
    'web development': ['Information Technology', 'IT Department', 'Computer Lab'],
    'software': ['Information Technology', 'IT Department'],
    'computer': ['Information Technology', 'IT Department', 'Computer Lab'],
    'database': ['Information Technology', 'IT Department'],
    'networking': ['Information Technology', 'IT Department'],
    
    // Organization/Admin related
    'organize': ['Library', 'Administration', 'Student Services', 'Records Office'],
    'organization': ['Library', 'Administration', 'Student Services', 'Records Office'],
    'filing': ['Library', 'Records Office', 'Administration'],
    'clerical': ['Administration', 'Records Office', 'Student Services'],
    'data entry': ['Records Office', 'Administration', 'Finance'],
    'administrative': ['Administration', 'Records Office', 'Student Services'],
    
    // Communication/Writing related
    'writing': ['Communications', 'Marketing', 'Publications', 'Library'],
    'communication': ['Communications', 'Marketing', 'Student Services', 'Reception'],
    'english': ['Communications', 'Library', 'Publications'],
    'editing': ['Communications', 'Publications', 'Marketing'],
    'social media': ['Communications', 'Marketing'],
    
    // Customer service related
    'customer service': ['Student Services', 'Reception', 'Cafeteria', 'Library'],
    'hospitality': ['Cafeteria', 'Reception', 'Student Services'],
    'food service': ['Cafeteria', 'Food Services'],
    'cashier': ['Cafeteria', 'Finance', 'Cashier'],
    
    // Physical/Manual work
    'cleaning': ['Maintenance', 'Janitorial', 'Housekeeping'],
    'maintenance': ['Maintenance', 'Facilities', 'Grounds'],
    'landscaping': ['Grounds', 'Maintenance', 'Agriculture'],
    'physical': ['Maintenance', 'Grounds', 'Athletics'],
    
    // Academic/Teaching related
    'tutoring': ['Academic Support', 'Learning Center', 'Library'],
    'teaching': ['Academic Support', 'Learning Center'],
    'research': ['Library', 'Academic Support', 'Research'],
    'math': ['Academic Support', 'Learning Center', 'Math Department'],
    'science': ['Academic Support', 'Science Lab', 'Research'],
    
    // Arts/Creative related
    'design': ['Communications', 'Marketing', 'Publications', 'Art Department'],
    'graphic design': ['Communications', 'Marketing', 'Publications'],
    'photography': ['Communications', 'Marketing', 'Publications'],
    'video': ['Communications', 'Marketing', 'AV Department'],
    'art': ['Art Department', 'Publications', 'Marketing'],
    'music': ['Music Department', 'Chapel', 'Events'],
    
    // Accounting/Finance
    'accounting': ['Finance', 'Accounting', 'Business Office'],
    'bookkeeping': ['Finance', 'Accounting', 'Business Office'],
    'finance': ['Finance', 'Accounting', 'Business Office'],
    
    // Healthcare
    'healthcare': ['Clinic', 'Health Services', 'Nursing Department'],
    'first aid': ['Clinic', 'Health Services'],
    'nursing': ['Clinic', 'Health Services', 'Nursing Department'],
  };

  const matchJobsToSkills = (jobs, skills) => {
    if (!skills || skills.length === 0) {
      return { recommended: [], other: jobs };
    }

    const normalizedSkills = skills.map(s => s.toLowerCase().trim());
    const recommended = [];
    const other = [];

    jobs.forEach(job => {
      const jobDepartment = (job.department || '').toLowerCase();
      const jobTitle = (job.title || '').toLowerCase();
      const jobDescription = (job.description || '').toLowerCase();
      
      let isMatch = false;
      let matchScore = 0;

      normalizedSkills.forEach(skill => {
        // Check if skill matches job title or description directly
        if (jobTitle.includes(skill) || jobDescription.includes(skill)) {
          isMatch = true;
          matchScore += 3;
        }

        // Check if skill maps to this job's department
        const mappedDepartments = skillToDepartmentMap[skill] || [];
        mappedDepartments.forEach(dept => {
          if (jobDepartment.includes(dept.toLowerCase())) {
            isMatch = true;
            matchScore += 2;
          }
        });

        // Fuzzy match: check if any part of the skill appears in department
        if (jobDepartment.includes(skill) || skill.includes(jobDepartment.split(' ')[0])) {
          isMatch = true;
          matchScore += 1;
        }
      });

      if (isMatch) {
        recommended.push({ ...job, matchScore });
      } else {
        other.push(job);
      }
    });

    // Sort recommended by match score (highest first)
    recommended.sort((a, b) => b.matchScore - a.matchScore);

    return { recommended, other };
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch jobs and applications
      const [jobsResponse, applicationsResponse] = await Promise.all([
        databaseService.getApprovedJobs(),
        applicationService.getMyApplications()
      ]);
      
      const allJobs = jobsResponse.documents || [];
      const applications = applicationsResponse.documents || [];
      
      // Fetch active contracts separately (don't block on errors)
      let contracts = [];
      try {
        const contractsResponse = await contractService.getMyActiveContracts();
        contracts = contractsResponse?.contracts || [];
      } catch (err) {
        console.log("Could not fetch active contracts:", err);
      }
      
      // MULTIPLE JOBS - Store active contracts for tracking hours separately
      setActiveContracts(contracts);
      
      // Get list of job IDs the student has already applied to (ANY application status except rejected)
      // This prevents students from applying to the same job multiple times
      const appliedJobIds = applications
        .filter(app => app.status !== 'rejected') // Only allow re-applying if previously rejected
        .map(app => app.job_id);
      
      // Get list of job IDs the student already has active contracts for
      const activeContractJobIds = contracts.map(c => c.job_id);
      
      // Filter out jobs the student has applied to (any status except rejected) OR has active contracts for
      const availableJobs = allJobs.filter(job => 
        !appliedJobIds.includes(job.id) && !activeContractJobIds.includes(job.id)
      );
      
      // Try to get student profile for skills
      let skills = [];
      try {
        if (user?.email) {
          const profile = await profileService.getStudentProfile(user.email);
          if (profile?.skills && Array.isArray(profile.skills)) {
            skills = profile.skills;
            setStudentSkills(skills);
          }
        }
      } catch (profileError) {
        console.log("Could not fetch profile skills:", profileError);
      }

      // Match jobs to skills
      const { recommended, other } = matchJobsToSkills(availableJobs, skills);
      
      setJobs(availableJobs);
      setRecommendedJobs(recommended);
      setOtherJobs(other);
      setMyApplications(applications);
      
      // Also fetch interview slots
      fetchInterviewSlots();
    } catch (error) {
      console.error("Error fetching data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchMyApplications = async () => {
    try {
      const response = await applicationService.getMyApplications();
      setMyApplications(response.documents || []);
    } catch (error) {
      console.error("Error fetching applications:", error);
    }
  };

  // Fetch DTR records for Hours Worked tab
  const fetchDtrRecords = async () => {
    setLoadingDtr(true);
    try {
      const response = await dtrService.getMyDTR();
      setMyDtrRecords(response.records || []);
      setDtrSummary(response.summary || null);
      
      // Also fetch edit logs for transparency
      const logs = await dtrService.getMyEditLogs();
      setDtrEditLogs(logs);
    } catch (error) {
      console.error("Error fetching DTR records:", error);
    } finally {
      setLoadingDtr(false);
    }
  };

  // Cancel/withdraw application
  const handleCancelApplication = (applicationId) => {
    setConfirmModalData({
      title: 'Cancel Application',
      message: 'Are you sure you want to cancel this application? This action cannot be undone.',
      confirmText: 'Yes, Cancel',
      confirmStyle: 'danger',
      onConfirm: async () => {
        setShowConfirmModal(false);
        setCancellingApp(applicationId);
        try {
          await applicationService.cancelApplication(applicationId);
          Alert.alert("Success", "Application cancelled successfully");
          fetchMyApplications();
        } catch (error) {
          Alert.alert("Error", error.message || "Failed to cancel application");
        } finally {
          setCancellingApp(null);
        }
      }
    });
    setShowConfirmModal(true);
  };

  // Update job done for DTR record
  const handleUpdateJobDone = async (recordId) => {
    if (!jobDoneText.trim()) {
      Alert.alert("Error", "Please enter what you did today");
      return;
    }
    try {
      await dtrService.updateJobDone(recordId, jobDoneText);
      Alert.alert("Success", "Job done updated successfully");
      setEditingJobDone(null);
      setJobDoneText('');
      fetchDtrRecords();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to update job done");
    }
  };

  // Fetch available interview slots
  const fetchInterviewSlots = async () => {
    setLoadingSlots(true);
    try {
      const [slots, appointments] = await Promise.all([
        interviewService.getAvailableSlots(true),
        interviewService.getMyAppointments().catch(() => [])
      ]);
      // Filter only available slots (not fully booked)
      const availableSlots = slots.filter(slot => !slot.is_fully_booked && slot.available_spots > 0);
      setAvailableInterviewSlots(availableSlots);
      setMyAppointments(appointments);
    } catch (error) {
      console.error("Error fetching interview slots:", error);
    } finally {
      setLoadingSlots(false);
    }
  };

  // Handle booking an interview slot
  const handleBookSlot = async () => {
    if (!selectedSlot) return;
    
    setBookingInProgress(true);
    try {
      const response = await interviewService.bookSlot(selectedSlot.id);
      if (response.success) {
        Alert.alert(
          "Booking Confirmed! 🎉",
          `Your interview has been scheduled for ${new Date(selectedSlot.slot_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })} at ${formatTime(selectedSlot.start_time)}.`,
          [{ text: "OK", onPress: () => {} }]
        );
        setShowBookingModal(false);
        setSelectedSlot(null);
        // Refresh the slots
        fetchInterviewSlots();
      } else {
        Alert.alert("Error", response.message || "Failed to book the slot");
      }
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to book the interview slot. It may have been taken by another student.");
    } finally {
      setBookingInProgress(false);
    }
  };

  // Format time for display
  const formatTime = (timeString) => {
    if (!timeString) return 'TBD';
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Fetch contract request data
  const fetchContractRequests = async () => {
    setLoadingRequests(true);
    try {
      const [contractResponse, requestsResponse] = await Promise.all([
        contractRequestService.getMyActiveContract(),
        contractRequestService.getMyRequests()
      ]);
      
      if (contractResponse.success && contractResponse.contract) {
        setActiveContract(contractResponse.contract);
        // Pre-fill transfer form with current department
        setTransferForm(prev => ({
          ...prev,
          currentDepartment: contractResponse.contract.department || ''
        }));
      } else {
        setActiveContract(null);
      }
      
      setMyRequests(requestsResponse || []);
    } catch (error) {
      console.error("Error fetching contract requests:", error);
    } finally {
      setLoadingRequests(false);
    }
  };

  // Submit renewal request
  const handleSubmitRenewal = async () => {
    if (!renewalForm.semester || !renewalForm.schoolYear) {
      Alert.alert("Error", "Please fill in semester and school year");
      return;
    }
    
    setSubmittingRequest(true);
    try {
      const response = await contractRequestService.submitRenewalRequest({
        contractId: activeContract.id,
        renewalSemester: renewalForm.semester,
        renewalSchoolYear: renewalForm.schoolYear,
        preferredSchedule: renewalForm.preferredSchedule || null,
        updatedInformation: renewalForm.updatedInformation || null
      });
      
      Alert.alert("Success", response.message || "Renewal request submitted successfully!");
      setRequestModalVisible(false);
      setRenewalForm({ semester: '', schoolYear: '', preferredSchedule: '', updatedInformation: '' });
      fetchContractRequests();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit renewal request");
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Submit transfer request
  const handleSubmitTransfer = async () => {
    if (!transferForm.desiredDepartment || !transferForm.reason) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }
    
    setSubmittingRequest(true);
    try {
      const response = await contractRequestService.submitTransferRequest({
        contractId: activeContract.id,
        currentDepartment: transferForm.currentDepartment || activeContract.department,
        desiredDepartment: transferForm.desiredDepartment,
        transferReason: transferForm.reason
      });
      
      Alert.alert("Success", response.message || "Transfer request submitted successfully!");
      setRequestModalVisible(false);
      setTransferForm({ currentDepartment: activeContract?.department || '', desiredDepartment: '', reason: '' });
      fetchContractRequests();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit transfer request");
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Submit stop request
  const handleSubmitStop = async () => {
    if (!stopForm.effectiveDate || !stopForm.reason) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }
    
    setSubmittingRequest(true);
    try {
      const response = await contractRequestService.submitStopRequest({
        contractId: activeContract.id,
        effectiveDate: stopForm.effectiveDate,
        stopReason: stopForm.reason
      });
      
      Alert.alert("Success", response.message || "Stop request submitted successfully!");
      setRequestModalVisible(false);
      setStopForm({ effectiveDate: '', reason: '' });
      fetchContractRequests();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to submit stop request");
    } finally {
      setSubmittingRequest(false);
    }
  };

  // Open request modal
  const openRequestModal = (type) => {
    setRequestType(type);
    setRequestModalVisible(true);
  };

  // Get request status info
  const getRequestStatusInfo = (status) => {
    switch(status) {
      case 'pending':
        return { color: colors.warning, bg: '#FFF8E1', icon: 'time-outline', text: 'Pending Review', message: 'Awaiting Student Welfare review' };
      case 'welfare_approved':
        return { color: colors.primary, bg: colors.backgroundLight, icon: 'arrow-forward-circle', text: 'Endorsed', message: 'Endorsed to Work Supervisor for decision' };
      case 'welfare_rejected':
        return { color: colors.error, bg: '#FFEBEE', icon: 'close-circle', text: 'Rejected', message: 'Request rejected by Student Welfare' };
      case 'supervisor_approved':
        return { color: colors.success, bg: '#E8F5E9', icon: 'checkmark-circle', text: 'Approved', message: 'Request approved by Work Supervisor' };
      case 'supervisor_rejected':
        return { color: colors.error, bg: '#FFEBEE', icon: 'close-circle', text: 'Rejected', message: 'Request rejected by Work Supervisor' };
      default:
        return { color: colors.textMuted, bg: '#F5F5F5', icon: 'help-circle', text: status, message: '' };
    }
  };

  // Get request type label
  const getRequestTypeLabel = (type) => {
    switch(type) {
      case 'renewal': return 'Contract Renewal';
      case 'transfer': return 'Department Transfer';
      case 'stop': return 'Contract Termination';
      default: return type;
    }
  };

  // Fetch contract details for approved application
  const fetchContractForApplication = async (applicationId) => {
    setLoadingContract(true);
    try {
      const response = await contractService.getContractByApplication(applicationId);
      if (response.success && response.contract) {
        setSelectedContract(response.contract);
        setContractModalVisible(true);
      } else {
        Alert.alert("Info", "Contract details are being processed. Please check back later.");
      }
    } catch (error) {
      console.error("Error fetching contract:", error);
      Alert.alert("Error", "Unable to load contract details. Please try again later.");
    } finally {
      setLoadingContract(false);
    }
  };

  // Handle application card click
  const handleApplicationClick = (app) => {
    if (app.status === 'approved') {
      fetchContractForApplication(app.id);
    }
  };

  const handleApply = async (jobId) => {
    const job = jobs.find(j => j.id === jobId);
    
    // Check if student has already applied to this job (any status except rejected)
    const existingApplication = myApplications.find(app => app.job_id === jobId && app.status !== 'rejected');
    if (existingApplication) {
      Alert.alert(
        "Already Applied", 
        `You have already applied for this job.\n\nStatus: ${existingApplication.status === 'pending' ? 'Pending Review' : 
          existingApplication.status === 'interview_scheduled' ? 'Interview Scheduled' :
          existingApplication.status === 'interviewed' ? 'Interviewed' :
          existingApplication.status === 'endorsed' ? 'Endorsed to Supervisor' :
          existingApplication.status === 'approved' ? 'Approved' : existingApplication.status}\n\nYou can track your application in the "My Applications" tab.`,
        [{ text: "OK" }]
      );
      return;
    }
    
    // Check if student already has this job as active contract
    const alreadyHasJob = activeContracts.some(c => c.job_id === jobId);
    if (alreadyHasJob) {
      Alert.alert(
        "Already Assigned", 
        "You already have an active contract for this job position.",
        [{ text: "OK" }]
      );
      return;
    }
    
    // Show custom apply confirmation modal
    setSelectedJobToApply(job);
    setShowApplyModal(true);
  };

  const confirmApply = async () => {
    if (!selectedJobToApply) return;
    
    setShowApplyModal(false);
    const job = selectedJobToApply;
    setSelectedJobToApply(null);
    
    try {
      const applicationData = {
        jobId: job.id,
        jobTitle: job.title,
        studentName: userProfile?.full_name || user?.name || user?.email,
        studentEmail: user?.email,
        studentSkills: studentSkills?.join(', ') || "Not specified",
        studentExperience: "Student applicant"
      };

      await databaseService.createApplication(applicationData);
      Alert.alert(
        "Application Submitted! 🎉", 
        `Your application for "${job.title}" has been submitted successfully!\n\nThe Work Supervisor will review your application and may create a contract if approved.\n\nTrack all your applications in the "My Applications" tab.`,
        [{ text: "OK" }]
      );
      await fetchData(); // This will refresh jobs list and remove the applied job
    } catch (error) {
      console.error("Error applying:", error);
      // Handle specific error for already applied
      if (error.message?.includes('already applied')) {
        Alert.alert(
          "Already Applied", 
          "You have already applied for this job. Please check your applications tab.",
          [{ text: "OK" }]
        );
      } else {
        Alert.alert("Error", error.message || "Failed to submit application");
      }
    }
  };

  // Send message to AI chatbot via backend API
  const handleSendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    
    const userMessage = chatInput.trim();
    const newUserMessage = { role: "user", text: userMessage };
    
    setChatMessages((prev) => [...prev, newUserMessage]);
    setChatInput("");
    setChatLoading(true);
    
    try {
      // Get conversation history (excluding the initial bot message for cleaner context)
      const conversationHistory = chatMessages.slice(1);
      
      // Call backend API instead of Gemini directly
      const response = await chatbotService.sendMessage(userMessage, conversationHistory);
      
      if (response.success && response.response) {
        setChatMessages(prev => [...prev, { role: "bot", text: response.response }]);
      } else {
        throw new Error('Invalid response from chatbot service');
      }
    } catch (error) {
      console.error('Chat error:', error);
      setChatMessages(prev => [...prev, { 
        role: "bot", 
        text: "I apologize, but I'm having trouble connecting right now. Please try again in a moment, or contact the Student Welfare Office directly for assistance." 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Gradient Header */}
      <LinearGradient
        colors={[colors.primary, colors.primaryLight]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.header, isSmallScreen && styles.headerMobile]}
      >
        <View style={[styles.headerContent, isSmallScreen && styles.headerContentMobile]}>
          <View style={[styles.headerLeft, isSmallScreen && styles.headerLeftMobile]}>
            <View style={[styles.avatarContainer, isSmallScreen && styles.avatarContainerMobile]}>
              <Ionicons name="school" size={isSmallScreen ? 22 : 28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={[styles.welcomeText, isSmallScreen && styles.welcomeTextMobile]}>Welcome back,</Text>
              <Text style={[styles.userName, isSmallScreen && styles.userNameMobile]} numberOfLines={1}>
                {userProfile?.full_name || user?.name || user?.email?.split('@')[0]}
              </Text>
            </View>
          </View>
          
          <View style={[styles.headerRight, isSmallScreen && styles.headerRightMobile]}>
            <TouchableOpacity 
              onPress={() => router.push('/(dashboard)/student-profile')}
              style={[styles.headerButton, isSmallScreen && styles.headerButtonMobile]}
            >
              <Ionicons name="person-circle-outline" size={isSmallScreen ? 20 : 24} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.headerButton, isSmallScreen && styles.headerButtonMobile]} onPress={logout}>
              <Ionicons name="log-out-outline" size={isSmallScreen ? 20 : 24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Stats Cards */}
        <View style={[styles.statsRow, isSmallScreen && styles.statsRowMobile]}>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>{jobs.length}</Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Available Jobs</Text>
          </View>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>{myApplications.length}</Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Applications</Text>
          </View>
          <View style={[styles.statCard, isSmallScreen && styles.statCardMobile]}>
            <Text style={[styles.statNumber, isSmallScreen && styles.statNumberMobile]}>
              {myApplications.filter(a => a.status === 'approved').length}
            </Text>
            <Text style={[styles.statLabel, isSmallScreen && styles.statLabelMobile]}>Approved</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={[styles.tabContainer, isSmallScreen && styles.tabContainerMobile]}>
        {[
          { id: 'jobs', label: isSmallScreen ? 'Jobs' : 'Jobs', icon: 'briefcase-outline' },
          { id: 'applications', label: isSmallScreen ? 'Apps' : 'My Applications', icon: 'document-text-outline' },
          { id: 'hours', label: isSmallScreen ? 'Hours' : 'Hours Worked', icon: 'time-outline' },
          { id: 'requests', label: isSmallScreen ? 'Requests' : 'Contract Requests', icon: 'git-pull-request-outline' },
          { id: 'chatbot', label: isSmallScreen ? 'AI' : 'AI Assistant', icon: 'chatbubble-ellipses-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab, isSmallScreen && styles.tabMobile]}
            onPress={() => { 
              setActiveTab(tab.id); 
              if (tab.id === 'applications') fetchMyApplications();
              if (tab.id === 'hours') fetchDtrRecords();
              if (tab.id === 'requests') fetchContractRequests();
            }}
          >
            <Ionicons 
              name={tab.icon} 
              size={isSmallScreen ? 18 : 20} 
              color={activeTab === tab.id ? colors.primary : colors.textMuted} 
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText, isSmallScreen && styles.tabTextMobile]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Interview Slots Section */}
      {availableInterviewSlots.length > 0 && (
        <View style={{
          backgroundColor: '#FFF8E1',
          marginHorizontal: 16,
          marginTop: 12,
          borderRadius: 12,
          padding: 16,
          borderLeftWidth: 4,
          borderLeftColor: colors.warning
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.warning + '20',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Ionicons name="calendar" size={20} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>
                Interview Schedules Available
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                Tap to book • {availableInterviewSlots.length} slot{availableInterviewSlots.length > 1 ? 's' : ''} available
              </Text>
            </View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {availableInterviewSlots.slice(0, 5).map((slot, index) => {
                const hasBooked = myAppointments.some(apt => apt.slot_id === slot.id);
                return (
                  <TouchableOpacity 
                    key={slot.id || index} 
                    style={{
                      backgroundColor: hasBooked ? '#E8F5E9' : '#fff',
                      padding: 12,
                      borderRadius: 10,
                      minWidth: 140,
                      borderWidth: 2,
                      borderColor: hasBooked ? colors.success : colors.primary,
                      opacity: hasBooked ? 0.8 : 1
                    }}
                    onPress={() => {
                      if (hasBooked) {
                        Alert.alert("Already Booked", "You have already booked this interview slot.");
                      } else {
                        setSelectedSlot(slot);
                        setShowBookingModal(true);
                      }
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 4 }}>
                      {new Date(slot.date || slot.slot_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Ionicons name="time-outline" size={14} color={colors.primary} />
                      <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '500' }}>
                        {formatTime(slot.start_time)}
                      </Text>
                    </View>
                    <View style={{ 
                      marginTop: 8, 
                      paddingTop: 8, 
                      borderTopWidth: 1, 
                      borderTopColor: colors.border,
                      alignItems: 'center'
                    }}>
                      {hasBooked ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="checkmark-circle" size={14} color={colors.success} />
                          <Text style={{ fontSize: 11, color: colors.success, fontWeight: '600' }}>Booked</Text>
                        </View>
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Ionicons name="add-circle-outline" size={14} color={colors.primary} />
                          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600' }}>Book Now</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </ScrollView>
          {availableInterviewSlots.length > 5 && (
            <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 8, textAlign: 'center' }}>
              + {availableInterviewSlots.length - 5} more slots available
            </Text>
          )}
        </View>
      )}

      {/* My Booked Interviews */}
      {myAppointments.length > 0 && (
        <View style={{
          backgroundColor: '#E8F5E9',
          marginHorizontal: 16,
          marginTop: 12,
          borderRadius: 12,
          padding: 16,
          borderLeftWidth: 4,
          borderLeftColor: colors.success
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
            <View style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: colors.success + '20',
              justifyContent: 'center',
              alignItems: 'center',
              marginRight: 12
            }}>
              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>
                Your Scheduled Interview{myAppointments.length > 1 ? 's' : ''}
              </Text>
              <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                {myAppointments.filter(a => a.status === 'scheduled').length} upcoming
              </Text>
            </View>
          </View>
          {myAppointments.filter(a => a.status === 'scheduled').slice(0, 3).map((apt, index) => (
            <View key={apt.id || index} style={{
              backgroundColor: '#fff',
              padding: 12,
              borderRadius: 10,
              marginBottom: 8,
              flexDirection: 'row',
              alignItems: 'center'
            }}>
              <View style={{
                width: 44,
                height: 44,
                borderRadius: 8,
                backgroundColor: colors.success + '15',
                justifyContent: 'center',
                alignItems: 'center',
                marginRight: 12
              }}>
                <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.success }}>
                  {new Date(apt.slot_date).getDate()}
                </Text>
                <Text style={{ fontSize: 10, color: colors.success }}>
                  {new Date(apt.slot_date).toLocaleDateString('en-US', { month: 'short' })}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.text }}>
                  {new Date(apt.slot_date).toLocaleDateString('en-US', { weekday: 'long' })}
                </Text>
                <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                  {formatTime(apt.start_time)} - {formatTime(apt.end_time)}
                </Text>
              </View>
              <View style={{
                paddingHorizontal: 10,
                paddingVertical: 4,
                backgroundColor: colors.success + '15',
                borderRadius: 12
              }}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: colors.success }}>Confirmed</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Jobs Tab */}
        {activeTab === "jobs" && (
          <View style={styles.section}>
            {/* MULTIPLE JOBS - Active Assignments Info Banner */}
            {activeContracts.length > 0 && (
              <View style={[styles.restrictionBanner, { backgroundColor: '#E8F5E9', borderLeftColor: colors.success }]}>
                <View style={styles.restrictionIconContainer}>
                  <Ionicons 
                    name="briefcase" 
                    size={24} 
                    color={colors.success} 
                  />
                </View>
                <View style={styles.restrictionContent}>
                  <Text style={[styles.restrictionTitle, { color: colors.success }]}>
                    Active Work Assignments ({activeContracts.length})
                  </Text>
                  <Text style={styles.restrictionText}>
                    You currently have {activeContracts.length} active work assignment{activeContracts.length > 1 ? 's' : ''}.
                    Hours are tracked separately for each position.
                  </Text>
                  <View style={styles.restrictionNote}>
                    <Ionicons name="add-circle-outline" size={14} color={colors.textSecondary} />
                    <Text style={styles.restrictionNoteText}>
                      You can apply for additional positions below.
                    </Text>
                  </View>
                </View>
              </View>
            )}

            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading jobs...</Text>
              </View>
            ) : jobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No jobs available</Text>
                <Text style={styles.emptySubtext}>Check back later for new opportunities</Text>
              </View>
            ) : (
              <>
                {/* Recommended Jobs Section */}
                {recommendedJobs.length > 0 && (
                  <>
                    <View style={styles.jobSectionHeader}>
                      <LinearGradient
                        colors={[colors.success, '#34c759']}
                        style={styles.recommendedBadge}
                      >
                        <Ionicons name="sparkles" size={14} color="#fff" />
                        <Text style={styles.recommendedBadgeText}>Recommended for You</Text>
                      </LinearGradient>
                      {studentSkills.length > 0 && (
                        <Text style={styles.matchedSkillsText}>
                          Based on your skills: {studentSkills.slice(0, 3).join(', ')}{studentSkills.length > 3 ? '...' : ''}
                        </Text>
                      )}
                    </View>
                    {recommendedJobs.map((job) => (
                      <View key={job.id} style={[styles.jobCard, styles.recommendedJobCard]}>
                        <View style={styles.recommendedIndicator}>
                          <Ionicons name="star" size={12} color={colors.accent} />
                        </View>
                        <View style={styles.jobCardGradient}>
                          <View style={styles.jobHeader}>
                            <View style={styles.jobInfo}>
                              <Text style={styles.jobTitle}>{job.title}</Text>
                              <Text style={styles.jobDepartment}>{job.department}</Text>
                            </View>
                            <View style={[styles.jobTypeBadge, 
                              { backgroundColor: job.type === 'Internship' ? colors.primary : 
                                job.type === 'Part-time' ? colors.success : colors.accent }
                            ]}>
                              <Text style={styles.jobTypeText}>{job.type}</Text>
                            </View>
                          </View>
                          
                          <Text style={styles.jobDescription} numberOfLines={2}>
                            {job.description}
                          </Text>
                          
                          <View style={styles.jobFooter}>
                            <View style={styles.jobMetaRow}>
                              <View style={styles.jobMeta}>
                                <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                                <Text style={styles.jobMetaText}>{job.applicants || 0} applicants</Text>
                              </View>
                              {job.max_workers && (
                                <View style={[styles.vacancyBadge, 
                                  { backgroundColor: job.total_vacancies > 0 ? colors.success + '20' : colors.error + '20' }
                                ]}>
                                  <Ionicons 
                                    name={job.total_vacancies > 0 ? "checkmark-circle" : "close-circle"} 
                                    size={14} 
                                    color={job.total_vacancies > 0 ? colors.success : colors.error} 
                                  />
                                  <Text style={[styles.vacancyText, 
                                    { color: job.total_vacancies > 0 ? colors.success : colors.error }
                                  ]}>
                                    {job.total_vacancies > 0 ? `${job.total_vacancies} slots left` : 'Full'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {job.total_vacancies === 0 && job.max_workers ? (
                              <View style={[styles.applyButton, { opacity: 0.5 }]}>
                                <View style={[styles.applyButtonGradient, { backgroundColor: colors.textMuted }]}>
                                  <Text style={[styles.applyButtonText, { color: '#fff' }]}>Position Full</Text>
                                </View>
                              </View>
                            ) : (
                              <TouchableOpacity 
                                style={styles.applyButton}
                                onPress={() => handleApply(job.id)}
                              >
                                <LinearGradient
                                  colors={[colors.accent, colors.accentLight]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 0 }}
                                  style={styles.applyButtonGradient}
                                >
                                  <Text style={styles.applyButtonText}>Apply Now</Text>
                                  <Ionicons 
                                    name="arrow-forward" 
                                    size={16} 
                                    color={colors.text} 
                                  />
                                </LinearGradient>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                  </>
                )}

                {/* Other Jobs Section */}
                {otherJobs.length > 0 && (
                  <>
                    {recommendedJobs.length > 0 && (
                      <View style={styles.jobSectionHeader}>
                        <View style={styles.otherJobsBadge}>
                          <Ionicons name="briefcase-outline" size={14} color={colors.textSecondary} />
                          <Text style={styles.otherJobsBadgeText}>Other Available Jobs</Text>
                        </View>
                      </View>
                    )}
                    {otherJobs.map((job) => (
                      <View key={job.id} style={styles.jobCard}>
                        <View style={styles.jobCardGradient}>
                          <View style={styles.jobHeader}>
                            <View style={styles.jobInfo}>
                              <Text style={styles.jobTitle}>{job.title}</Text>
                              <Text style={styles.jobDepartment}>{job.department}</Text>
                            </View>
                            <View style={[styles.jobTypeBadge, 
                              { backgroundColor: job.type === 'Internship' ? colors.primary : 
                                job.type === 'Part-time' ? colors.success : colors.accent }
                            ]}>
                              <Text style={styles.jobTypeText}>{job.type}</Text>
                            </View>
                          </View>
                          
                          <Text style={styles.jobDescription} numberOfLines={2}>
                            {job.description}
                          </Text>
                          
                          <View style={styles.jobFooter}>
                            <View style={styles.jobMetaRow}>
                              <View style={styles.jobMeta}>
                                <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                                <Text style={styles.jobMetaText}>{job.applicants || 0} applicants</Text>
                              </View>
                              {job.max_workers && (
                                <View style={[styles.vacancyBadge, 
                                  { backgroundColor: job.total_vacancies > 0 ? colors.success + '20' : colors.error + '20' }
                                ]}>
                                  <Ionicons 
                                    name={job.total_vacancies > 0 ? "checkmark-circle" : "close-circle"} 
                                    size={14} 
                                    color={job.total_vacancies > 0 ? colors.success : colors.error} 
                                  />
                                  <Text style={[styles.vacancyText, 
                                    { color: job.total_vacancies > 0 ? colors.success : colors.error }
                                  ]}>
                                    {job.total_vacancies > 0 ? `${job.total_vacancies} slots left` : 'Full'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {job.total_vacancies === 0 && job.max_workers ? (
                              <View style={[styles.applyButton, { opacity: 0.5 }]}>
                                <View style={[styles.applyButtonGradient, { backgroundColor: colors.textMuted }]}>
                                  <Text style={[styles.applyButtonText, { color: '#fff' }]}>Position Full</Text>
                                </View>
                              </View>
                            ) : (
                              <TouchableOpacity 
                                style={styles.applyButton}
                                onPress={() => handleApply(job.id)}
                              >
                                <LinearGradient
                                  colors={[colors.accent, colors.accentLight]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 0 }}
                                  style={styles.applyButtonGradient}
                                >
                                  <Text style={styles.applyButtonText}>Apply Now</Text>
                                  <Ionicons 
                                    name="arrow-forward" 
                                    size={16} 
                                    color={colors.text} 
                                  />
                                </LinearGradient>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                  </>
                )}

                {/* If no skills set, show all jobs without sections */}
                {recommendedJobs.length === 0 && otherJobs.length === 0 && jobs.length > 0 && (
                  <>
                    <View style={styles.noSkillsHint}>
                      <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
                      <Text style={styles.noSkillsHintText}>
                        Add skills to your profile to get personalized job recommendations!
                      </Text>
                    </View>
                    {jobs.map((job) => (
                      <View key={job.id} style={styles.jobCard}>
                        <View style={styles.jobCardGradient}>
                          <View style={styles.jobHeader}>
                            <View style={styles.jobInfo}>
                              <Text style={styles.jobTitle}>{job.title}</Text>
                              <Text style={styles.jobDepartment}>{job.department}</Text>
                            </View>
                            <View style={[styles.jobTypeBadge, 
                              { backgroundColor: job.type === 'Internship' ? colors.primary : 
                                job.type === 'Part-time' ? colors.success : colors.accent }
                            ]}>
                              <Text style={styles.jobTypeText}>{job.type}</Text>
                            </View>
                          </View>
                          
                          <Text style={styles.jobDescription} numberOfLines={2}>
                            {job.description}
                          </Text>
                          
                          <View style={styles.jobFooter}>
                            <View style={styles.jobMetaRow}>
                              <View style={styles.jobMeta}>
                                <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                                <Text style={styles.jobMetaText}>{job.applicants || 0} applicants</Text>
                              </View>
                              {job.max_workers && (
                                <View style={[styles.vacancyBadge, 
                                  { backgroundColor: job.total_vacancies > 0 ? colors.success + '20' : colors.error + '20' }
                                ]}>
                                  <Ionicons 
                                    name={job.total_vacancies > 0 ? "checkmark-circle" : "close-circle"} 
                                    size={14} 
                                    color={job.total_vacancies > 0 ? colors.success : colors.error} 
                                  />
                                  <Text style={[styles.vacancyText, 
                                    { color: job.total_vacancies > 0 ? colors.success : colors.error }
                                  ]}>
                                    {job.total_vacancies > 0 ? `${job.total_vacancies} slots left` : 'Full'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {job.total_vacancies === 0 && job.max_workers ? (
                              <View style={[styles.applyButton, { opacity: 0.5 }]}>
                                <View style={[styles.applyButtonGradient, { backgroundColor: colors.textMuted }]}>
                                  <Text style={[styles.applyButtonText, { color: '#fff' }]}>Position Full</Text>
                                </View>
                              </View>
                            ) : (
                              <TouchableOpacity 
                                style={styles.applyButton}
                                onPress={() => handleApply(job.id)}
                              >
                                <LinearGradient
                                  colors={[colors.accent, colors.accentLight]}
                                  start={{ x: 0, y: 0 }}
                                  end={{ x: 1, y: 0 }}
                                  style={styles.applyButtonGradient}
                                >
                                  <Text style={styles.applyButtonText}>Apply Now</Text>
                                  <Ionicons 
                                    name="arrow-forward" 
                                    size={16} 
                                    color={colors.text} 
                                  />
                                </LinearGradient>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    ))}
                  </>
                )}
              </>
            )}
          </View>
        )}

        {/* Applications Tab */}
        {activeTab === "applications" && (
          <View style={styles.section}>
            {myApplications.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No applications yet</Text>
                <Text style={styles.emptySubtext}>Start applying to jobs to track your progress</Text>
              </View>
            ) : (
              myApplications.map((app) => {
                // Determine status display info
                const getStatusInfo = (status) => {
                  switch(status) {
                    case 'pending':
                      return { color: colors.warning, bg: '#FFF8E1', icon: 'time', text: 'Pending Interview', message: 'Waiting for work supervisor to schedule an interview.' };
                    case 'endorsed':
                      return { color: colors.primary, bg: colors.backgroundLight, icon: 'arrow-forward-circle', text: 'Endorsed', message: 'You have been endorsed to the Work Supervisor for contract creation.' };
                    case 'approved':
                      return { color: colors.success, bg: '#E8F5E9', icon: 'checkmark-circle', text: 'Approved', message: 'Congratulations! Your contract has been approved by DSF. Tap to view your contract.' };
                    case 'rejected':
                      return { color: colors.error, bg: '#FFEBEE', icon: 'close-circle', text: 'Not Selected', message: 'Unfortunately, you were not selected for this position.' };
                    default:
                      return { color: colors.textMuted, bg: '#F5F5F5', icon: 'help-circle', text: status, message: '' };
                  }
                };
                const statusInfo = getStatusInfo(app.status);
                
                return (
                  <TouchableOpacity 
                    key={app.id} 
                    style={[
                      styles.applicationCard, 
                      { borderLeftColor: statusInfo.color },
                      app.status === 'approved' && styles.clickableCard
                    ]}
                    onPress={() => handleApplicationClick(app)}
                    disabled={app.status !== 'approved' || loadingContract}
                    activeOpacity={app.status === 'approved' ? 0.7 : 1}
                  >
                    <View style={styles.applicationHeader}>
                      <View style={styles.applicationInfo}>
                        <Text style={styles.applicationTitle}>{app.job_title || app.jobTitle}</Text>
                        <Text style={styles.applicationDept}>{app.department}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                        <Ionicons name={statusInfo.icon} size={14} color={statusInfo.color} />
                        <Text style={[styles.statusText, { color: statusInfo.color }]}>
                          {statusInfo.text}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={styles.applicationDate}>
                      Applied: {new Date(app.applied_at || app.appliedDate).toLocaleDateString()}
                    </Text>
                    
                    {statusInfo.message && (
                      <View style={[styles.statusMessageBox, { backgroundColor: statusInfo.bg }]}>
                        <Ionicons name="information-circle" size={16} color={statusInfo.color} />
                        <Text style={[styles.statusMessage, { color: statusInfo.color }]}>
                          {statusInfo.message}
                        </Text>
                      </View>
                    )}
                    
                    {app.status === 'approved' && (
                      <View style={styles.viewContractHint}>
                        <Ionicons name="document-text" size={16} color={colors.primary} />
                        <Text style={styles.viewContractText}>Tap to view contract</Text>
                        <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                      </View>
                    )}
                    
                    {/* Cancel Application Button - only for pending/interviewed/endorsed */}
                    {['pending', 'interviewed', 'endorsed'].includes(app.status) && (
                      <TouchableOpacity
                        style={styles.cancelAppButton}
                        onPress={() => handleCancelApplication(app.id)}
                        disabled={cancellingApp === app.id}
                      >
                        {cancellingApp === app.id ? (
                          <ActivityIndicator size="small" color={colors.error} />
                        ) : (
                          <>
                            <Ionicons name="close-circle-outline" size={16} color={colors.error} />
                            <Text style={styles.cancelAppButtonText}>Cancel Application</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* Hours Worked Tab */}
        {activeTab === "hours" && (
          <View style={styles.section}>
            {loadingDtr ? (
              <View style={styles.emptyState}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.emptyText}>Loading hours...</Text>
              </View>
            ) : myDtrRecords.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="time-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No Hours Recorded</Text>
                <Text style={styles.emptySubtext}>
                  Your work hours will appear here once your supervisor records them.
                </Text>
              </View>
            ) : (
              <>
                {/* Hours Summary */}
                {dtrSummary && (
                  <View style={styles.hoursSummaryCard}>
                    <Text style={styles.hoursSummaryTitle}>Hours Summary</Text>
                    <View style={styles.hoursSummaryRow}>
                      <View style={styles.hoursSummaryItem}>
                        <Text style={styles.hoursSummaryValue}>{dtrSummary.totalHours}</Text>
                        <Text style={styles.hoursSummaryLabel}>Total Hours</Text>
                      </View>
                      <View style={styles.hoursSummaryItem}>
                        <Text style={[styles.hoursSummaryValue, { color: colors.success }]}>{dtrSummary.approvedHours}</Text>
                        <Text style={styles.hoursSummaryLabel}>Approved</Text>
                      </View>
                      <View style={styles.hoursSummaryItem}>
                        <Text style={[styles.hoursSummaryValue, { color: colors.warning }]}>{dtrSummary.pendingHours}</Text>
                        <Text style={styles.hoursSummaryLabel}>Pending</Text>
                      </View>
                      <View style={styles.hoursSummaryItem}>
                        <Text style={styles.hoursSummaryValue}>{dtrSummary.totalDays}</Text>
                        <Text style={styles.hoursSummaryLabel}>Days Worked</Text>
                      </View>
                    </View>
                  </View>
                )}

                {/* Edit Logs for Transparency */}
                {dtrEditLogs.length > 0 && (
                  <View style={styles.editLogsSection}>
                    <TouchableOpacity 
                      style={styles.editLogsHeader}
                      onPress={() => {
                        // Toggle showing logs
                      }}
                    >
                      <Ionicons name="shield-checkmark-outline" size={20} color={colors.primary} />
                      <Text style={styles.editLogsTitle}>Recent Updates by Supervisor</Text>
                    </TouchableOpacity>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      <View style={{ flexDirection: 'row', gap: 8, paddingVertical: 8 }}>
                        {dtrEditLogs.slice(0, 5).map((log) => (
                          <View key={log.id} style={styles.editLogCard}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                              <Ionicons 
                                name={log.action_type === 'approve' ? 'checkmark-circle' : 'pencil'} 
                                size={14} 
                                color={log.action_type === 'approve' ? colors.success : colors.warning} 
                              />
                              <Text style={styles.editLogAction}>
                                {log.action_type === 'approve' ? 'Approved' : 
                                 log.action_type === 'edit_time' ? 'Time Edited' : 
                                 log.action_type === 'edit_job_done' ? 'Job Done Updated' : 
                                 log.action_type === 'create' ? 'Created' : log.action_type}
                              </Text>
                            </View>
                            <Text style={styles.editLogDate}>
                              {new Date(log.record_date).toLocaleDateString()}
                            </Text>
                            <Text style={styles.editLogEditor}>by {log.editor_name}</Text>
                            <Text style={styles.editLogTime}>
                              {new Date(log.created_at).toLocaleString()}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </ScrollView>
                  </View>
                )}

                {/* DTR Records List with Filter */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
                  <Text style={styles.dtrRecordsTitle}>Work History</Text>
                  <View style={styles.workHistoryFilterRow}>
                    {[
                      { key: '7days', label: '7 Days' },
                      { key: '4weeks', label: '4 Weeks' },
                      { key: 'month', label: 'This Month' },
                      { key: 'year', label: 'This Year' },
                      { key: 'all', label: 'All' },
                    ].map((opt) => (
                      <TouchableOpacity
                        key={opt.key}
                        style={[
                          styles.workHistoryFilterBtn,
                          workHistoryFilter === opt.key && styles.workHistoryFilterBtnActive
                        ]}
                        onPress={() => setWorkHistoryFilter(opt.key)}
                      >
                        <Text style={[
                          styles.workHistoryFilterBtnText,
                          workHistoryFilter === opt.key && styles.workHistoryFilterBtnTextActive
                        ]}>{opt.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
                {(() => {
                  const now = new Date();
                  const filterRecords = (records) => {
                    if (workHistoryFilter === 'all') return records;
                    return records.filter((r) => {
                      const d = new Date(r.record_date);
                      if (workHistoryFilter === '7days') {
                        const weekAgo = new Date(now); weekAgo.setDate(weekAgo.getDate() - 7);
                        return d >= weekAgo;
                      }
                      if (workHistoryFilter === '4weeks') {
                        const monthAgo = new Date(now); monthAgo.setDate(monthAgo.getDate() - 28);
                        return d >= monthAgo;
                      }
                      if (workHistoryFilter === 'month') {
                        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
                      }
                      if (workHistoryFilter === 'year') {
                        return d.getFullYear() === now.getFullYear();
                      }
                      return true;
                    });
                  };
                  const filteredRecords = filterRecords(myDtrRecords);
                  return filteredRecords.map((record) => (
                  <View key={record.id} style={styles.dtrRecordCard}>
                    <View style={styles.dtrRecordHeader}>
                      <View>
                        <Text style={styles.dtrRecordDate}>
                          {new Date(record.record_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </Text>
                        <Text style={styles.dtrRecordJob}>{record.job_title}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <View style={[
                          styles.dtrApprovalBadge, 
                          { backgroundColor: record.approved_by ? colors.success + '20' : colors.warning + '20' }
                        ]}>
                          <Ionicons 
                            name={record.approved_by ? 'checkmark-circle' : 'time'} 
                            size={14} 
                            color={record.approved_by ? colors.success : colors.warning} 
                          />
                          <Text style={[
                            styles.dtrApprovalText, 
                            { color: record.approved_by ? colors.success : colors.warning }
                          ]}>
                            {record.approved_by ? 'Approved' : 'Pending'}
                          </Text>
                        </View>
                        <Text style={styles.dtrRecordHours}>{record.hours_worked} hrs</Text>
                      </View>
                    </View>
                    
                    <View style={styles.dtrRecordDetails}>
                      <View style={styles.dtrTimeRow}>
                        <Text style={styles.dtrTimeLabel}>In:</Text>
                        <Text style={styles.dtrTimeValue}>{record.time_in?.slice(0, 5) || '-'}</Text>
                        {(record.break_out || record.break_in) && (
                          <>
                            <Text style={[styles.dtrTimeLabel, { color: colors.warning }]}>Break:</Text>
                            <Text style={styles.dtrTimeValue}>{record.break_out?.slice(0, 5) || '-'} - {record.break_in?.slice(0, 5) || '-'}</Text>
                          </>
                        )}
                        <Text style={styles.dtrTimeLabel}>Out:</Text>
                        <Text style={styles.dtrTimeValue}>{record.time_out?.slice(0, 5) || '-'}</Text>
                      </View>
                    </View>

                    {/* Job Done Section */}
                    <View style={styles.jobDoneSection}>
                      <Text style={styles.jobDoneLabel}>Job Done:</Text>
                      {editingJobDone === record.id ? (
                        <View style={styles.jobDoneEditContainer}>
                          <TextInput
                            style={styles.jobDoneInput}
                            placeholder="What did you do today?"
                            value={jobDoneText}
                            onChangeText={setJobDoneText}
                            multiline
                          />
                          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                            <TouchableOpacity 
                              style={[styles.jobDoneBtn, { backgroundColor: colors.success }]}
                              onPress={() => handleUpdateJobDone(record.id)}
                            >
                              <Ionicons name="checkmark" size={16} color="#fff" />
                              <Text style={styles.jobDoneBtnText}>Save</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              style={[styles.jobDoneBtn, { backgroundColor: colors.textMuted }]}
                              onPress={() => { setEditingJobDone(null); setJobDoneText(''); }}
                            >
                              <Ionicons name="close" size={16} color="#fff" />
                              <Text style={styles.jobDoneBtnText}>Cancel</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <View style={styles.jobDoneDisplay}>
                          <Text style={styles.jobDoneText}>
                            {record.job_done || 'Not specified yet'}
                          </Text>
                          {!record.job_done && (
                            <TouchableOpacity 
                              style={styles.addJobDoneBtn}
                              onPress={() => {
                                setEditingJobDone(record.id);
                                setJobDoneText(record.job_done || '');
                              }}
                            >
                              <Ionicons name="add-circle-outline" size={16} color={colors.primary} />
                              <Text style={styles.addJobDoneBtnText}>Add what you did</Text>
                            </TouchableOpacity>
                          )}
                          {record.job_done && (
                            <TouchableOpacity 
                              style={styles.editJobDoneBtn}
                              onPress={() => {
                                setEditingJobDone(record.id);
                                setJobDoneText(record.job_done || '');
                              }}
                            >
                              <Ionicons name="pencil-outline" size={14} color={colors.textMuted} />
                            </TouchableOpacity>
                          )}
                        </View>
                      )}
                    </View>
                  </View>
                ));
                })()}
              </>
            )}
          </View>
        )}

        {/* Contract Requests Tab */}
        {activeTab === "requests" && (
          <View style={styles.section}>
            {loadingRequests ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : !activeContract ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-lock-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No Active Contract</Text>
                <Text style={styles.emptySubtext}>
                  You need an active/approved contract to submit requests.
                  Apply for a job and get approved first.
                </Text>
              </View>
            ) : (
              <>
                {/* Active Contract Info */}
                <View style={styles.activeContractCard}>
                  <View style={styles.activeContractHeader}>
                    <Ionicons name="ribbon" size={24} color={colors.success} />
                    <Text style={styles.activeContractTitle}>Your Active Contract</Text>
                  </View>
                  <View style={styles.activeContractContent}>
                    <View style={styles.contractInfoRow}>
                      <Text style={styles.contractInfoLabel}>Position:</Text>
                      <Text style={styles.contractInfoValue}>{activeContract.job_title}</Text>
                    </View>
                    <View style={styles.contractInfoRow}>
                      <Text style={styles.contractInfoLabel}>Department:</Text>
                      <Text style={styles.contractInfoValue}>{activeContract.department}</Text>
                    </View>
                    <View style={styles.contractInfoRow}>
                      <Text style={styles.contractInfoLabel}>Supervisor:</Text>
                      <Text style={styles.contractInfoValue}>{activeContract.supervisor_name}</Text>
                    </View>
                    <View style={styles.contractInfoRow}>
                      <Text style={styles.contractInfoLabel}>Hours/Week:</Text>
                      <Text style={styles.contractInfoValue}>{activeContract.working_hours} hours</Text>
                    </View>
                  </View>
                </View>

                {/* Request Action Buttons */}
                <View style={styles.requestActionsContainer}>
                  <Text style={styles.requestActionsTitle}>Submit a Request</Text>
                  <Text style={styles.requestActionsSubtitle}>Select an action for your contract</Text>
                  
                  <View style={styles.requestButtonsRow}>
                    <TouchableOpacity 
                      style={[styles.requestActionButton, { backgroundColor: colors.success + '20' }]}
                      onPress={() => openRequestModal('renewal')}
                    >
                      <View style={[styles.requestActionIcon, { backgroundColor: colors.success }]}>
                        <Ionicons name="refresh-outline" size={24} color="#fff" />
                      </View>
                      <Text style={[styles.requestActionText, { color: colors.success }]}>Renew Contract</Text>
                      <Text style={styles.requestActionDesc}>Continue for next semester</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.requestActionButton, { backgroundColor: colors.primary + '20' }]}
                      onPress={() => openRequestModal('transfer')}
                    >
                      <View style={[styles.requestActionIcon, { backgroundColor: colors.primary }]}>
                        <Ionicons name="swap-horizontal-outline" size={24} color="#fff" />
                      </View>
                      <Text style={[styles.requestActionText, { color: colors.primary }]}>Transfer Department</Text>
                      <Text style={styles.requestActionDesc}>Move to another department</Text>
                    </TouchableOpacity>

                    <TouchableOpacity 
                      style={[styles.requestActionButton, { backgroundColor: colors.error + '20' }]}
                      onPress={() => openRequestModal('stop')}
                    >
                      <View style={[styles.requestActionIcon, { backgroundColor: colors.error }]}>
                        <Ionicons name="stop-circle-outline" size={24} color="#fff" />
                      </View>
                      <Text style={[styles.requestActionText, { color: colors.error }]}>Stop Contract</Text>
                      <Text style={styles.requestActionDesc}>Terminate current contract</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* My Requests List */}
                <View style={styles.myRequestsContainer}>
                  <Text style={styles.myRequestsTitle}>My Request History</Text>
                  {myRequests.length === 0 ? (
                    <View style={styles.noRequestsMessage}>
                      <Ionicons name="document-outline" size={32} color={colors.textMuted} />
                      <Text style={styles.noRequestsText}>No requests submitted yet</Text>
                    </View>
                  ) : (
                    myRequests.map((request) => {
                      const statusInfo = getRequestStatusInfo(request.status);
                      return (
                        <View key={request.id} style={[styles.requestCard, { borderLeftColor: statusInfo.color }]}>
                          <View style={styles.requestCardHeader}>
                            <View style={styles.requestTypeContainer}>
                              <Ionicons 
                                name={request.request_type === 'renewal' ? 'refresh' : request.request_type === 'transfer' ? 'swap-horizontal' : 'stop-circle'} 
                                size={18} 
                                color={colors.text} 
                              />
                              <Text style={styles.requestTypeText}>{getRequestTypeLabel(request.request_type)}</Text>
                            </View>
                            <View style={[styles.requestStatusBadge, { backgroundColor: statusInfo.bg }]}>
                              <Ionicons name={statusInfo.icon} size={14} color={statusInfo.color} />
                              <Text style={[styles.requestStatusText, { color: statusInfo.color }]}>{statusInfo.text}</Text>
                            </View>
                          </View>
                          
                          <View style={styles.requestCardBody}>
                            {request.request_type === 'renewal' && (
                              <Text style={styles.requestDetail}>
                                {request.renewal_semester} - {request.renewal_school_year}
                              </Text>
                            )}
                            {request.request_type === 'transfer' && (
                              <Text style={styles.requestDetail}>
                                {request.current_department} → {request.desired_department}
                              </Text>
                            )}
                            {request.request_type === 'stop' && request.effective_date && (
                              <Text style={styles.requestDetail}>
                                Effective: {new Date(request.effective_date).toLocaleDateString()}
                              </Text>
                            )}
                          </View>
                          
                          <View style={styles.requestCardFooter}>
                            <Text style={styles.requestDate}>
                              Submitted: {new Date(request.submitted_at).toLocaleDateString()}
                            </Text>
                            <Text style={[styles.requestStatusMessage, { color: statusInfo.color }]}>
                              {statusInfo.message}
                            </Text>
                          </View>
                          
                          {(request.welfare_notes || request.supervisor_notes) && (
                            <View style={styles.requestNotes}>
                              {request.welfare_notes && (
                                <Text style={styles.requestNoteText}>
                                  <Text style={styles.requestNoteLabel}>Welfare: </Text>
                                  {request.welfare_notes}
                                </Text>
                              )}
                              {request.supervisor_notes && (
                                <Text style={styles.requestNoteText}>
                                  <Text style={styles.requestNoteLabel}>Supervisor: </Text>
                                  {request.supervisor_notes}
                                </Text>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })
                  )}
                </View>
              </>
            )}
          </View>
        )}

        {/* Chatbot Tab */}
        {activeTab === "chatbot" && (
          <View style={styles.chatSection}>
            <View style={styles.chatContainer}>
              {/* Chat Header */}
              <View style={styles.chatHeader}>
                <Ionicons name="chatbubble-ellipses" size={20} color={colors.primary} />
                <Text style={styles.chatHeaderText}>ScholarConnect Assistant</Text>
                <View style={[styles.statusDot, { backgroundColor: colors.success }]} />
              </View>
              
              <ScrollView 
                style={styles.chatMessages}
                ref={chatScrollRef}
                onContentSizeChange={() => chatScrollRef.current?.scrollToEnd({ animated: true })}
              >
                {chatMessages.map((msg, index) => (
                  <View
                    key={index}
                    style={[
                      styles.messageBubble,
                      msg.role === "user" ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    {msg.role === "bot" && (
                      <View style={styles.botAvatar}>
                        <Ionicons name="sparkles" size={16} color={colors.primary} />
                      </View>
                    )}
                    <View style={[
                      styles.messageContent,
                      msg.role === "user" ? styles.userMessage : styles.botMessage
                    ]}>
                      <Text style={msg.role === "user" ? styles.userText : styles.botText}>
                        {msg.text}
                      </Text>
                    </View>
                  </View>
                ))}
                
                {/* Typing Indicator */}
                {chatLoading && (
                  <View style={[styles.messageBubble, styles.botBubble]}>
                    <View style={styles.botAvatar}>
                      <Ionicons name="sparkles" size={16} color={colors.primary} />
                    </View>
                    <View style={[styles.messageContent, styles.botMessage, styles.typingIndicator]}>
                      <TypingIndicator />
                    </View>
                  </View>
                )}
              </ScrollView>
              
              {/* Quick Actions */}
              <View style={styles.quickActions}>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("What are the requirements for new students?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>📋 Requirements</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("What do the application statuses mean?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>📊 Status Info</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={styles.quickActionButton}
                  onPress={() => setChatInput("How do I apply for a job?")}
                  disabled={chatLoading}
                >
                  <Text style={styles.quickActionText}>💼 How to Apply</Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.chatInputContainer}>
                <TextInput
                  style={[styles.chatInput, chatLoading && styles.chatInputDisabled]}
                  placeholder="Ask about jobs, requirements, application status..."
                  placeholderTextColor={colors.textMuted}
                  value={chatInput}
                  onChangeText={setChatInput}
                  onSubmitEditing={handleSendMessage}
                  editable={!chatLoading}
                  multiline={true}
                  maxLength={500}
                />
                <TouchableOpacity 
                  onPress={handleSendMessage}
                  disabled={chatLoading || !chatInput.trim()}
                  style={[chatLoading && styles.sendButtonDisabled]}
                >
                  <LinearGradient
                    colors={chatLoading || !chatInput.trim() 
                      ? [colors.textMuted, colors.textMuted] 
                      : [colors.primary, colors.primaryLight]}
                    style={styles.sendButton}
                  >
                    {chatLoading ? (
                      <Ionicons name="hourglass-outline" size={20} color="#fff" />
                    ) : (
                      <Ionicons name="send" size={20} color="#fff" />
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
        
        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Interview Booking Modal */}
      <Modal
        visible={showBookingModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowBookingModal(false);
          setSelectedSlot(null);
        }}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.5)'
        }}>
          <View style={{
            backgroundColor: '#fff',
            borderRadius: 20,
            padding: 24,
            width: '90%',
            maxWidth: 400,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8
          }}>
            {/* Header */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View style={{
                width: 60,
                height: 60,
                borderRadius: 30,
                backgroundColor: colors.primary + '15',
                justifyContent: 'center',
                alignItems: 'center',
                marginBottom: 12
              }}>
                <Ionicons name="calendar" size={30} color={colors.primary} />
              </View>
              <Text style={{ fontSize: 20, fontWeight: 'bold', color: colors.text }}>
                Book Interview Slot
              </Text>
              <Text style={{ fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
                Confirm your interview appointment
              </Text>
            </View>

            {/* Slot Details */}
            {selectedSlot && (
              <View style={{
                backgroundColor: colors.backgroundLight,
                borderRadius: 12,
                padding: 16,
                marginBottom: 20
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <View style={{
                    width: 50,
                    height: 50,
                    borderRadius: 10,
                    backgroundColor: colors.primary,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 12
                  }}>
                    <Text style={{ fontSize: 18, fontWeight: 'bold', color: '#fff' }}>
                      {new Date(selectedSlot.slot_date).getDate()}
                    </Text>
                    <Text style={{ fontSize: 10, color: '#fff', opacity: 0.9 }}>
                      {new Date(selectedSlot.slot_date).toLocaleDateString('en-US', { month: 'short' })}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>
                      {new Date(selectedSlot.slot_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
                      <Ionicons name="time-outline" size={14} color={colors.primary} />
                      <Text style={{ fontSize: 14, color: colors.primary, fontWeight: '500' }}>
                        {formatTime(selectedSlot.start_time)} - {formatTime(selectedSlot.end_time)}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  paddingTop: 12, 
                  borderTopWidth: 1, 
                  borderTopColor: colors.border 
                }}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.textMuted} />
                  <Text style={{ fontSize: 12, color: colors.textMuted, marginLeft: 6, flex: 1 }}>
                    {selectedSlot.available_spots} spot{selectedSlot.available_spots > 1 ? 's' : ''} remaining
                  </Text>
                </View>
              </View>
            )}

            {/* Warning */}
            <View style={{
              backgroundColor: '#FFF8E1',
              borderRadius: 8,
              padding: 12,
              marginBottom: 20,
              flexDirection: 'row',
              alignItems: 'flex-start'
            }}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.warning} style={{ marginRight: 8, marginTop: 2 }} />
              <Text style={{ fontSize: 12, color: colors.text, flex: 1, lineHeight: 18 }}>
                Once booked, this time slot will be reserved for you. Please arrive on time for your interview with Student Welfare.
              </Text>
            </View>

            {/* Buttons */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: colors.border,
                  alignItems: 'center'
                }}
                onPress={() => {
                  setShowBookingModal(false);
                  setSelectedSlot(null);
                }}
              >
                <Text style={{ fontSize: 15, fontWeight: '600', color: colors.textSecondary }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={{
                  flex: 1,
                  paddingVertical: 14,
                  borderRadius: 10,
                  backgroundColor: colors.primary,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  gap: 6,
                  opacity: bookingInProgress ? 0.7 : 1
                }}
                onPress={handleBookSlot}
                disabled={bookingInProgress}
              >
                {bookingInProgress ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={{ fontSize: 15, fontWeight: '600', color: '#fff' }}>Confirm Booking</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Contract Modal */}
      <Modal
        visible={contractModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setContractModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.modalContainer,
            isSmallScreen && styles.modalContainerMobile
          ]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Ionicons name="document-text" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Approved Contract</Text>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setContractModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView 
              style={styles.modalContent}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.modalScrollContent}
            >
              {loadingContract ? (
                <View style={styles.modalLoading}>
                  <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                  <Text style={styles.loadingText}>Loading contract details...</Text>
                </View>
              ) : selectedContract ? (
                <View style={styles.contractDetails}>
                  {/* Contract Status Badge */}
                  <View style={styles.contractStatusBadge}>
                    <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                    <Text style={styles.contractStatusText}>DSF Approved</Text>
                  </View>

                  {/* Job Information */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="briefcase-outline" size={18} color={colors.primary} /> Job Information
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Position:</Text>
                      <Text style={styles.contractValue}>{selectedContract.job_title}</Text>
                    </View>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Department:</Text>
                      <Text style={styles.contractValue}>{selectedContract.department}</Text>
                    </View>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Supervisor:</Text>
                      <Text style={styles.contractValue}>{selectedContract.supervisor_name}</Text>
                    </View>
                  </View>

                  {/* Work Schedule */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="time-outline" size={18} color={colors.primary} /> Work Schedule
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Working Hours:</Text>
                      <Text style={styles.contractValue}>{selectedContract.working_hours} hours/week</Text>
                    </View>
                    {selectedContract.start_date && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Start Date:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.start_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                    {selectedContract.end_date && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>End Date:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.end_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                  </View>

                  {/* Academic Load */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="school-outline" size={18} color={colors.primary} /> Academic Load
                    </Text>
                    <View style={styles.contractField}>
                      <Text style={styles.contractLabel}>Unit Load:</Text>
                      <Text style={styles.contractValue}>{selectedContract.unit_load || 'N/A'} units</Text>
                    </View>
                    {selectedContract.allowed_units && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Allowed Units:</Text>
                        <Text style={styles.contractValue}>{selectedContract.allowed_units} units</Text>
                      </View>
                    )}
                  </View>

                  {/* Tasks and Responsibilities */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="list-outline" size={18} color={colors.primary} /> Tasks & Responsibilities
                    </Text>
                    <Text style={styles.contractTasksText}>{selectedContract.tasks}</Text>
                  </View>

                  {/* Additional Terms */}
                  {selectedContract.additional_terms && (
                    <View style={styles.contractSection}>
                      <Text style={styles.contractSectionTitle}>
                        <Ionicons name="document-outline" size={18} color={colors.primary} /> Additional Terms
                      </Text>
                      <Text style={styles.contractTasksText}>{selectedContract.additional_terms}</Text>
                    </View>
                  )}

                  {/* DSF Notes */}
                  {selectedContract.dsf_notes && (
                    <View style={styles.contractSection}>
                      <Text style={styles.contractSectionTitle}>
                        <Ionicons name="chatbubble-outline" size={18} color={colors.primary} /> DSF Notes
                      </Text>
                      <Text style={styles.contractTasksText}>{selectedContract.dsf_notes}</Text>
                    </View>
                  )}

                  {/* Approval Information */}
                  <View style={styles.contractSection}>
                    <Text style={styles.contractSectionTitle}>
                      <Ionicons name="checkmark-done-outline" size={18} color={colors.success} /> Approval Details
                    </Text>
                    {selectedContract.dsf_approved_at && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Approved On:</Text>
                        <Text style={styles.contractValue}>
                          {new Date(selectedContract.dsf_approved_at).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                    {selectedContract.dsf_approved_by_name && (
                      <View style={styles.contractField}>
                        <Text style={styles.contractLabel}>Approved By:</Text>
                        <Text style={styles.contractValue}>{selectedContract.dsf_approved_by_name}</Text>
                      </View>
                    )}
                  </View>

                  {/* Contract ID */}
                  <View style={styles.contractFooter}>
                    <Text style={styles.contractIdText}>Contract ID: #{selectedContract.id}</Text>
                    <Text style={styles.contractDateText}>
                      Created: {new Date(selectedContract.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              ) : (
                <View style={styles.modalLoading}>
                  <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
                  <Text style={styles.loadingText}>Unable to load contract details</Text>
                </View>
              )}
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalCloseButtonLarge}
                onPress={() => setContractModalVisible(false)}
              >
                <Text style={styles.modalCloseButtonText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Apply Confirmation Modal */}
      <Modal
        visible={showApplyModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowApplyModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.applyModalContent}>
            <View style={styles.applyModalIcon}>
              <Ionicons name="briefcase" size={40} color={colors.primary} />
            </View>
            <Text style={styles.applyModalTitle}>Apply for Job</Text>
            <Text style={styles.applyModalMessage}>
              Are you sure you want to apply for this job?
            </Text>
            {selectedJobToApply && (
              <View style={styles.applyModalJobInfo}>
                <Text style={styles.applyModalJobTitle}>{selectedJobToApply.title}</Text>
                <Text style={styles.applyModalJobDept}>{selectedJobToApply.department}</Text>
              </View>
            )}
            <Text style={styles.applyModalNote}>
              You can apply to multiple jobs. Each application will be reviewed separately.
            </Text>
            <View style={styles.applyModalButtons}>
              <TouchableOpacity 
                style={styles.applyCancelBtn}
                onPress={() => {
                  setShowApplyModal(false);
                  setSelectedJobToApply(null);
                }}
              >
                <Text style={styles.applyCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.applyConfirmBtn}
                onPress={confirmApply}
              >
                <Ionicons name="checkmark-circle" size={18} color="#fff" />
                <Text style={styles.applyConfirmBtnText}>Apply Now</Text>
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
                <Text style={styles.confirmCancelBtnText}>No, Keep It</Text>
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

      {/* Contract Request Modal */}
      <Modal
        visible={requestModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setRequestModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, isSmallScreen && styles.modalContainerMobile]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleContainer}>
                <Ionicons 
                  name={requestType === 'renewal' ? 'refresh' : requestType === 'transfer' ? 'swap-horizontal' : 'stop-circle'} 
                  size={24} 
                  color={requestType === 'renewal' ? colors.success : requestType === 'transfer' ? colors.primary : colors.error} 
                />
                <Text style={styles.modalTitle}>
                  {requestType === 'renewal' ? 'Renew Contract' : 
                   requestType === 'transfer' ? 'Transfer Department' : 
                   'Stop Contract'}
                </Text>
              </View>
              <TouchableOpacity 
                style={styles.modalCloseButton}
                onPress={() => setRequestModalVisible(false)}
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {/* Modal Content */}
            <ScrollView 
              style={styles.modalContent}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={styles.modalScrollContent}
            >
              {/* Renewal Form */}
              {requestType === 'renewal' && (
                <View style={styles.requestFormContainer}>
                  <Text style={styles.formDescription}>
                    Submit a request to renew your working contract for the next semester.
                  </Text>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Semester *</Text>
                    <View style={styles.pickerContainer}>
                      <TouchableOpacity 
                        style={[styles.pickerOption, renewalForm.semester === '1st Semester' && styles.pickerOptionSelected]}
                        onPress={() => setRenewalForm({...renewalForm, semester: '1st Semester'})}
                      >
                        <Text style={[styles.pickerOptionText, renewalForm.semester === '1st Semester' && styles.pickerOptionTextSelected]}>1st Semester</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, renewalForm.semester === '2nd Semester' && styles.pickerOptionSelected]}
                        onPress={() => setRenewalForm({...renewalForm, semester: '2nd Semester'})}
                      >
                        <Text style={[styles.pickerOptionText, renewalForm.semester === '2nd Semester' && styles.pickerOptionTextSelected]}>2nd Semester</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.pickerOption, renewalForm.semester === 'Summer' && styles.pickerOptionSelected]}
                        onPress={() => setRenewalForm({...renewalForm, semester: 'Summer'})}
                      >
                        <Text style={[styles.pickerOptionText, renewalForm.semester === 'Summer' && styles.pickerOptionTextSelected]}>Summer</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>School Year *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="e.g., 2025-2026"
                      placeholderTextColor={colors.textMuted}
                      value={renewalForm.schoolYear}
                      onChangeText={(text) => setRenewalForm({...renewalForm, schoolYear: text})}
                    />
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Preferred Schedule (Optional)</Text>
                    <TextInput
                      style={[styles.formInput, styles.formTextArea]}
                      placeholder="Enter your preferred working schedule..."
                      placeholderTextColor={colors.textMuted}
                      value={renewalForm.preferredSchedule}
                      onChangeText={(text) => setRenewalForm({...renewalForm, preferredSchedule: text})}
                      multiline
                      numberOfLines={3}
                    />
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Updated Information (Optional)</Text>
                    <TextInput
                      style={[styles.formInput, styles.formTextArea]}
                      placeholder="Any changes in contact info, schedule availability, etc..."
                      placeholderTextColor={colors.textMuted}
                      value={renewalForm.updatedInformation}
                      onChangeText={(text) => setRenewalForm({...renewalForm, updatedInformation: text})}
                      multiline
                      numberOfLines={3}
                    />
                  </View>
                </View>
              )}

              {/* Transfer Form */}
              {requestType === 'transfer' && (
                <View style={styles.requestFormContainer}>
                  <Text style={styles.formDescription}>
                    Submit a request to transfer to a different department.
                  </Text>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Current Department</Text>
                    <View style={styles.readOnlyField}>
                      <Text style={styles.readOnlyText}>{transferForm.currentDepartment || activeContract?.department}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Desired Department *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="Enter the department you want to transfer to"
                      placeholderTextColor={colors.textMuted}
                      value={transferForm.desiredDepartment}
                      onChangeText={(text) => setTransferForm({...transferForm, desiredDepartment: text})}
                    />
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Reason for Transfer *</Text>
                    <TextInput
                      style={[styles.formInput, styles.formTextArea]}
                      placeholder="Explain why you want to transfer departments..."
                      placeholderTextColor={colors.textMuted}
                      value={transferForm.reason}
                      onChangeText={(text) => setTransferForm({...transferForm, reason: text})}
                      multiline
                      numberOfLines={4}
                    />
                  </View>
                </View>
              )}

              {/* Stop Form */}
              {requestType === 'stop' && (
                <View style={styles.requestFormContainer}>
                  <View style={styles.warningBanner}>
                    <Ionicons name="warning" size={24} color={colors.error} />
                    <Text style={styles.warningText}>
                      This action will terminate your current work contract. Please ensure you understand the implications.
                    </Text>
                  </View>
                  
                  <Text style={styles.formDescription}>
                    Submit a request to terminate your current working contract.
                  </Text>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Effective Date *</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="YYYY-MM-DD (e.g., 2026-02-01)"
                      placeholderTextColor={colors.textMuted}
                      value={stopForm.effectiveDate}
                      onChangeText={(text) => setStopForm({...stopForm, effectiveDate: text})}
                    />
                    <Text style={styles.formHelp}>Enter the date when you want your contract to end</Text>
                  </View>
                  
                  <View style={styles.formGroup}>
                    <Text style={styles.formLabel}>Reason for Stopping *</Text>
                    <TextInput
                      style={[styles.formInput, styles.formTextArea]}
                      placeholder="Explain your reason for terminating the contract..."
                      placeholderTextColor={colors.textMuted}
                      value={stopForm.reason}
                      onChangeText={(text) => setStopForm({...stopForm, reason: text})}
                      multiline
                      numberOfLines={4}
                    />
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Modal Footer */}
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => setRequestModalVisible(false)}
                disabled={submittingRequest}
              >
                <Text style={styles.modalCancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[
                  styles.modalSubmitButton, 
                  { backgroundColor: requestType === 'renewal' ? colors.success : requestType === 'transfer' ? colors.primary : colors.error },
                  submittingRequest && styles.modalSubmitButtonDisabled
                ]}
                onPress={() => {
                  if (requestType === 'renewal') handleSubmitRenewal();
                  else if (requestType === 'transfer') handleSubmitTransfer();
                  else handleSubmitStop();
                }}
                disabled={submittingRequest}
              >
                {submittingRequest ? (
                  <Ionicons name="hourglass-outline" size={20} color="#fff" />
                ) : (
                  <Text style={styles.modalSubmitButtonText}>Submit Request</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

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
  headerMobile: {
    paddingTop: Platform.OS === 'ios' ? 44 : 20,
    paddingHorizontal: 12,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerContentMobile: {
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerLeftMobile: {
    flex: 1,
    marginRight: 8,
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
  avatarContainerMobile: {
    width: 38,
    height: 38,
    borderRadius: 19,
    marginRight: 8,
  },
  headerText: {
    justifyContent: 'center',
    flex: 1,
  },
  welcomeText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
  },
  welcomeTextMobile: {
    fontSize: 11,
  },
  userName: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  userNameMobile: {
    fontSize: 16,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 10,
  },
  headerRightMobile: {
    gap: 6,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonMobile: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  statsRowMobile: {
    marginTop: 6,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 15,
    padding: 15,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  statCardMobile: {
    borderRadius: 10,
    padding: 10,
    marginHorizontal: 3,
  },
  statNumber: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  statNumberMobile: {
    fontSize: 18,
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  statLabelMobile: {
    fontSize: 10,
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
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  tabContainerMobile: {
    marginHorizontal: 12,
    marginTop: -12,
    borderRadius: 12,
    padding: 4,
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
  tabMobile: {
    paddingVertical: 10,
    borderRadius: 10,
    gap: 4,
    flexDirection: 'column',
  },
  activeTab: {
    backgroundColor: colors.backgroundLight,
  },
  tabText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  tabTextMobile: {
    fontSize: 10,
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
  section: {
    flex: 1,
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
    marginBottom: 15,
    borderRadius: 20,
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
  recommendedJobCard: {
    borderColor: colors.success,
    borderWidth: 2,
    position: 'relative',
  },
  recommendedIndicator: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 1,
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 4,
  },
  jobSectionHeader: {
    marginBottom: 15,
    marginTop: 5,
  },
  recommendedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  recommendedBadgeText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  matchedSkillsText: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 8,
    marginLeft: 4,
    fontStyle: 'italic',
  },
  otherJobsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
  },
  otherJobsBadgeText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  noSkillsHint: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 15,
    gap: 8,
  },
  noSkillsHintText: {
    flex: 1,
    fontSize: 13,
    color: colors.primary,
    lineHeight: 18,
  },
  jobCardGradient: {
    padding: 20,
  },
  jobHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  jobInfo: {
    flex: 1,
    marginRight: 10,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  jobDepartment: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  jobTypeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  jobTypeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  jobDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 15,
  },
  jobFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  jobMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  jobMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
    flex: 1,
  },
  jobMetaText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  vacancyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  vacancyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  applyButton: {
    borderRadius: 25,
    overflow: 'hidden',
  },
  applyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
  },
  applyButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  applyButtonDisabled: {
    opacity: 0.7,
  },
  applyButtonTextDisabled: {
    color: '#999',
  },
  // ONE JOB AT A TIME - Restriction Banner Styles
  restrictionBanner: {
    backgroundColor: '#FFF8E1',
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.warning,
    shadowColor: colors.warning,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  restrictionIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 184, 0, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  restrictionContent: {
    flex: 1,
  },
  restrictionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#B8860B',
    marginBottom: 6,
  },
  restrictionText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
    marginBottom: 10,
  },
  restrictionNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 184, 0, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  restrictionNoteText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  applicationCard: {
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
  applicationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  applicationInfo: {
    flex: 1,
  },
  applicationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  applicationDept: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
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
  applicationDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 10,
  },
  successMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  statusMessageBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  statusMessage: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
  },
  successText: {
    flex: 1,
    fontSize: 13,
    color: colors.success,
  },
  chatSection: {
    flex: 1,
  },
  chatContainer: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 15,
    minHeight: 450,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 8,
  },
  chatHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chatMessages: {
    flex: 1,
    marginBottom: 10,
    maxHeight: 280,
  },
  messageBubble: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'flex-end',
  },
  userBubble: {
    justifyContent: 'flex-end',
  },
  botBubble: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  messageContent: {
    maxWidth: '75%',
    padding: 12,
    borderRadius: 16,
  },
  userMessage: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  botMessage: {
    backgroundColor: colors.backgroundLight,
    borderBottomLeftRadius: 4,
  },
  userText: {
    color: '#fff',
    fontSize: 14,
  },
  botText: {
    color: colors.text,
    fontSize: 14,
  },
  chatInputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
  },
  chatInput: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    maxHeight: 100,
  },
  chatInputDisabled: {
    backgroundColor: '#F5F5F5',
    color: colors.textMuted,
  },
  sendButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    paddingTop: 8,
  },
  quickActionButton: {
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickActionText: {
    fontSize: 12,
    color: colors.text,
    fontWeight: '500',
  },
  // Typing Indicator
  typingIndicator: {
    paddingVertical: 16,
  },
  typingDots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    opacity: 0.4,
  },
  typingDot1: {
    opacity: 0.4,
  },
  typingDot2: {
    opacity: 0.6,
  },
  typingDot3: {
    opacity: 0.8,
  },
  // Clickable Card Styles
  clickableCard: {
    cursor: 'pointer',
  },
  viewContractHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: 6,
  },
  viewContractText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '500',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContainer: {
    backgroundColor: colors.background,
    borderRadius: 20,
    width: '100%',
    maxWidth: 600,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalContainerMobile: {
    maxWidth: '100%',
    maxHeight: '95%',
    borderRadius: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    flex: 1,
  },
  modalScrollContent: {
    padding: 20,
  },
  modalLoading: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 15,
  },
  contractDetails: {
    gap: 20,
  },
  contractStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  contractStatusText: {
    color: colors.success,
    fontSize: 14,
    fontWeight: '600',
  },
  contractSection: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contractSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  contractField: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    flexWrap: 'wrap',
  },
  contractLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  contractValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '600',
    flex: 2,
    textAlign: 'right',
  },
  contractTasksText: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 22,
  },
  contractFooter: {
    alignItems: 'center',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
  },
  contractIdText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
  },
  contractDateText: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  modalCloseButtonLarge: {
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Contract Requests Styles
  activeContractCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: colors.success,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  activeContractHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 10,
  },
  activeContractTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.success,
  },
  activeContractContent: {
    gap: 8,
  },
  contractInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  contractInfoLabel: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  contractInfoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  requestActionsContainer: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  requestActionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  requestActionsSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  requestButtonsRow: {
    gap: 12,
  },
  requestActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 14,
    marginBottom: 8,
  },
  requestActionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestActionText: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  requestActionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    position: 'absolute',
    bottom: 8,
    left: 74,
  },
  myRequestsContainer: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  myRequestsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 16,
  },
  noRequestsMessage: {
    alignItems: 'center',
    padding: 30,
    gap: 10,
  },
  noRequestsText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  requestCard: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderLeftWidth: 4,
  },
  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  requestTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  requestTypeText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  requestStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  requestStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  requestCardBody: {
    marginBottom: 10,
  },
  requestDetail: {
    fontSize: 14,
    color: colors.text,
  },
  requestCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 10,
    flexWrap: 'wrap',
    gap: 4,
  },
  requestDate: {
    fontSize: 12,
    color: colors.textMuted,
  },
  requestStatusMessage: {
    fontSize: 12,
    fontWeight: '500',
  },
  requestNotes: {
    marginTop: 10,
    padding: 10,
    backgroundColor: colors.background,
    borderRadius: 8,
    gap: 6,
  },
  requestNoteText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  requestNoteLabel: {
    fontWeight: '600',
    color: colors.text,
  },
  // Request Form Styles
  requestFormContainer: {
    gap: 16,
  },
  formDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
    marginBottom: 8,
  },
  formGroup: {
    gap: 8,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  formInput: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
  },
  formTextArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  formHelp: {
    fontSize: 12,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  pickerContainer: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  pickerOption: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerOptionSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pickerOptionText: {
    fontSize: 14,
    color: colors.text,
  },
  pickerOptionTextSelected: {
    color: '#fff',
    fontWeight: '600',
  },
  readOnlyField: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  readOnlyText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  warningBanner: {
    flexDirection: 'row',
    backgroundColor: '#FFEBEE',
    padding: 14,
    borderRadius: 10,
    gap: 12,
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: colors.error,
    lineHeight: 20,
  },
  modalCancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 10,
  },
  modalCancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  modalSubmitButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitButtonDisabled: {
    opacity: 0.6,
  },
  modalSubmitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  // Apply Confirmation Modal Styles
  applyModalContent: {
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
  applyModalIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  applyModalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 10,
  },
  applyModalMessage: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 16,
  },
  applyModalJobInfo: {
    backgroundColor: colors.primary + '10',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    width: '100%',
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  applyModalJobTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  applyModalJobDept: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  applyModalNote: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
    fontStyle: 'italic',
  },
  applyModalButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  applyCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  applyCancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  applyConfirmBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  applyConfirmBtnText: {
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
  
  // Cancel Application Button Styles
  cancelAppButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.error,
    backgroundColor: colors.error + '10',
  },
  cancelAppButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.error,
  },

  // Hours Worked Tab Styles
  hoursSummaryCard: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hoursSummaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  hoursSummaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  hoursSummaryItem: {
    alignItems: 'center',
  },
  hoursSummaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.primary,
  },
  hoursSummaryLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  
  // Edit Logs Section
  editLogsSection: {
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  editLogsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  editLogsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  editLogCard: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    minWidth: 140,
    borderWidth: 1,
    borderColor: colors.border,
  },
  editLogAction: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 4,
  },
  editLogDate: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  editLogEditor: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  editLogTime: {
    fontSize: 10,
    color: colors.textMuted,
    marginTop: 2,
  },
  
  // DTR Records
  dtrRecordsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  workHistoryFilterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  workHistoryFilterBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  workHistoryFilterBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  workHistoryFilterBtnText: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  workHistoryFilterBtnTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  dtrRecordCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  dtrRecordHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  dtrRecordDate: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  dtrRecordJob: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dtrApprovalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  dtrApprovalText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dtrRecordHours: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    marginTop: 6,
  },
  dtrRecordDetails: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    padding: 10,
  },
  dtrTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dtrTimeLabel: {
    fontSize: 12,
    color: colors.textMuted,
  },
  dtrTimeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  
  // Job Done Section
  jobDoneSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  jobDoneLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  jobDoneEditContainer: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    padding: 12,
  },
  jobDoneInput: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 60,
    textAlignVertical: 'top',
    fontSize: 14,
    color: colors.text,
  },
  jobDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 6,
    gap: 4,
  },
  jobDoneBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  jobDoneDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  jobDoneText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
    fontStyle: 'italic',
  },
  addJobDoneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: colors.primary + '10',
  },
  addJobDoneBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  editJobDoneBtn: {
    padding: 6,
    marginLeft: 8,
  },
});
