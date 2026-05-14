import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Platform, Dimensions, Modal, ActivityIndicator } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { databaseService, dtrService, contractRequestService, profileService, applicationService } from "../../lib/api";
import { useUser } from "../../hooks/useUser";
import { Picker } from '@react-native-picker/picker';
import ProfileModal from "../../Components/ProfileModal";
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

const WorkSupervisorDashboard = () => {
  const { user, userProfile, logout, refreshProfile } = useUser();
  const [activeTab, setActiveTab] = useState("jobs");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  
  // DTR filter
  const [dtrPeriodType, setDtrPeriodType] = useState('month'); // 'day', 'week', 'month', 'year'
  const [selectedDtrMonth, setSelectedDtrMonth] = useState(new Date().getMonth() + 1);
  const [selectedDtrYear, setSelectedDtrYear] = useState(new Date().getFullYear());
  const [dtrFilterDate, setDtrFilterDate] = useState(new Date().toISOString().slice(0, 10)); // YYYY-MM-DD for day filter
  const [dtrFilterWeekStart, setDtrFilterWeekStart] = useState(() => {
    const d = new Date();
    const day = d.getDay();
    const daysToMonday = day === 0 ? 6 : day - 1;
    const monday = new Date(d);
    monday.setDate(d.getDate() - daysToMonday);
    return monday.toISOString().slice(0, 10);
  });
  const [showPostForm, setShowPostForm] = useState(false);
  const [showContractForm, setShowContractForm] = useState(false);
  const [showLetterModal, setShowLetterModal] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [selectedLetter, setSelectedLetter] = useState(null);
  
  // Job form states
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [department, setDepartment] = useState("Computer Science");
  const [requirements, setRequirements] = useState("");
  const [deadline, setDeadline] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  // Job Analysis fields
  const [jobDuties, setJobDuties] = useState("");
  const [jobRequiredSkills, setJobRequiredSkills] = useState("");
  const [jobWorkSchedule, setJobWorkSchedule] = useState("");
  const [jobExpectedHours, setJobExpectedHours] = useState("");
  const [jobJustification, setJobJustification] = useState("");
  const [jobAdditionalNotes, setJobAdditionalNotes] = useState("");
  const [numberOfWorkersNeeded, setNumberOfWorkersNeeded] = useState("");
  
  // Contract form states
  const [contractJobDescription, setContractJobDescription] = useState("");
  const [contractTasks, setContractTasks] = useState("");
  const [requiredWorkAmount, setRequiredWorkAmount] = useState("");
  const [contractWorkSchedule, setContractWorkSchedule] = useState("");
  const [supervisorSignature, setSupervisorSignature] = useState(null);
  const [creatingContract, setCreatingContract] = useState(false);
  
  const [postedJobs, setPostedJobs] = useState([]);
  const [endorsedApplications, setEndorsedApplications] = useState([]);
  const [endorsementLetters, setEndorsementLetters] = useState({});
  const [workingStudents, setWorkingStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Job detail view states
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobApplications, setJobApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  
  // DTR (Daily Time Record) States
  const [dtrStudents, setDtrStudents] = useState([]);
  const [selectedDtrStudent, setSelectedDtrStudent] = useState(null);
  const [dtrRecords, setDtrRecords] = useState([]);
  const [dtrSummary, setDtrSummary] = useState(null);
  const [showDtrModal, setShowDtrModal] = useState(false);
  const [dtrDate, setDtrDate] = useState("");
  const [dtrTimeIn, setDtrTimeIn] = useState("");
  const [dtrTimeOut, setDtrTimeOut] = useState("");
  const [dtrStatus, setDtrStatus] = useState("present");
  const [dtrRemarks, setDtrRemarks] = useState("");
  const [loadingDtr, setLoadingDtr] = useState(false);
  
  // DTR Picker Modal States
  const [showDtrDatePicker, setShowDtrDatePicker] = useState(false);
  const [showDtrTimeInPicker, setShowDtrTimeInPicker] = useState(false);
  const [showDtrTimeOutPicker, setShowDtrTimeOutPicker] = useState(false);
  const [selectedDtrDate, setSelectedDtrDate] = useState(new Date());
  const [selectedTimeIn, setSelectedTimeIn] = useState("08:00");
  const [selectedTimeOut, setSelectedTimeOut] = useState("17:00");

  // RFID Scanning States
  const [rfidMode, setRfidMode] = useState(false); // Toggle between manual and RFID mode
  const [rfidInput, setRfidInput] = useState("");
  const [rfidStudents, setRfidStudents] = useState([]);
  const [todayScanLogs, setTodayScanLogs] = useState([]);
  const [todayDtrRecords, setTodayDtrRecords] = useState([]);
  const [lastScanResult, setLastScanResult] = useState(null);
  const [isProcessingScan, setIsProcessingScan] = useState(false);
  const [showAssignRfidModal, setShowAssignRfidModal] = useState(false);
  const [assignRfidStudentId, setAssignRfidStudentId] = useState(null);
  const [newRfidUid, setNewRfidUid] = useState("");
  const [rfidScanHistory, setRfidScanHistory] = useState([]);
  const rfidInputRef = React.useRef(null);

  // Contract Request States
  const [pendingContractRequests, setPendingContractRequests] = useState([]);
  const [selectedContractRequest, setSelectedContractRequest] = useState(null);
  const [showContractRequestModal, setShowContractRequestModal] = useState(false);
  const [contractRequestNotes, setContractRequestNotes] = useState('');
  const [processingContractRequest, setProcessingContractRequest] = useState(false);
  
  // DTR Edit States
  const [showEditDtrModal, setShowEditDtrModal] = useState(false);
  const [editingDtrRecord, setEditingDtrRecord] = useState(null);
  const [editingDtrField, setEditingDtrField] = useState(null);
  const [editDtrTimeValue, setEditDtrTimeValue] = useState("");
  
  // Job Done Edit States
  const [showJobDoneModal, setShowJobDoneModal] = useState(false);
  const [editingJobDoneRecord, setEditingJobDoneRecord] = useState(null);
  const [jobDoneText, setJobDoneText] = useState("");

  // Student Profile Modal States
  const [showStudentProfileModal, setShowStudentProfileModal] = useState(false);
  const [selectedStudentProfile, setSelectedStudentProfile] = useState(null);
  const [loadingStudentProfile, setLoadingStudentProfile] = useState(false);

  // Confirmation Modal for Delete
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData, setConfirmModalData] = useState({
    title: '',
    message: '',
    confirmText: 'Confirm',
    confirmStyle: 'danger',
    onConfirm: null,
  });
  const [deletingAppId, setDeletingAppId] = useState(null);

  useEffect(() => {
    fetchSupervisorData();
    fetchDtrStudents();
  }, []);

  // Auto-focus RFID input when in RFID mode
  useEffect(() => {
    if (rfidMode && activeTab === 'dtr' && Platform.OS === 'web') {
      setTimeout(() => {
        if (rfidInputRef.current) {
          rfidInputRef.current.focus();
        }
      }, 100);
    }
  }, [rfidMode, activeTab]);

  // Fetch RFID students and today's logs when DTR tab is active
  useEffect(() => {
    if (activeTab === 'dtr' && rfidMode) {
      fetchRfidData();
    }
  }, [activeTab, rfidMode]);

  const fetchDtrStudents = async () => {
    try {
      const students = await dtrService.getStudentsForDTR();
      setDtrStudents(students);
    } catch (error) {
      console.error("Error fetching DTR students:", error);
    }
  };

  // RFID Functions
  const fetchRfidData = async () => {
    try {
      const [studentsResponse, logsResponse] = await Promise.all([
        dtrService.getRfidStudents(),
        dtrService.getTodayScanLogs()
      ]);
      setRfidStudents(studentsResponse);
      setTodayScanLogs(logsResponse.scanLogs || []);
      setTodayDtrRecords(logsResponse.todayRecords || []);
    } catch (error) {
      console.error("Error fetching RFID data:", error);
    }
  };

  const handleRfidScan = async (scannedUid) => {
    if (!scannedUid || scannedUid.trim() === "" || isProcessingScan) return;

    setIsProcessingScan(true);
    setLastScanResult(null);

    try {
      const result = await dtrService.processRfidScan(scannedUid.trim());
      
      setLastScanResult({
        type: result.scanResult,
        message: result.message,
        studentName: result.studentName,
        scanTime: result.scanTime,
        success: result.success
      });

      // Add to scan history
      setRfidScanHistory(prev => [{
        id: Date.now(),
        type: result.scanResult,
        studentName: result.studentName,
        scanTime: result.scanTime,
        success: result.success,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev.slice(0, 19)]); // Keep last 20 entries

      // Refresh data
      await fetchRfidData();

      // Play sound feedback (visual feedback for web)
      if (Platform.OS === 'web') {
        // Visual feedback - the result card will show
      }

    } catch (error) {
      console.error("RFID scan error:", error);
      setLastScanResult({
        type: 'error',
        message: error.message || 'RFID not recognized or not assigned to this supervisor',
        success: false
      });

      setRfidScanHistory(prev => [{
        id: Date.now(),
        type: 'error',
        message: error.message,
        success: false,
        timestamp: new Date().toLocaleTimeString()
      }, ...prev.slice(0, 19)]);
    } finally {
      setIsProcessingScan(false);
      setRfidInput(""); // Clear input for next scan
      // Re-focus input
      if (rfidInputRef.current && Platform.OS === 'web') {
        setTimeout(() => rfidInputRef.current.focus(), 100);
      }
    }
  };

  const handleRfidInputChange = (text) => {
    setRfidInput(text);
  };

  const handleRfidInputSubmit = () => {
    if (rfidInput.trim()) {
      handleRfidScan(rfidInput);
    }
  };

  const handleAssignRfidCard = async () => {
    if (!assignRfidStudentId || !newRfidUid.trim()) {
      Alert.alert("Error", "Please enter an RFID UID");
      return;
    }

    try {
      const result = await dtrService.assignRfidCard(assignRfidStudentId, newRfidUid.trim());
      Alert.alert("Success", result.message || "RFID card assigned successfully");
      setShowAssignRfidModal(false);
      setNewRfidUid("");
      setAssignRfidStudentId(null);
      await fetchRfidData();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to assign RFID card");
    }
  };

  const getScanTypeInfo = (scanType) => {
    switch(scanType) {
      case 'time_in':
        return { icon: 'log-in', color: colors.success, label: 'Time In', bg: '#E8F5E9' };
      case 'time_out':
        return { icon: 'log-out', color: colors.error, label: 'Time Out', bg: '#FFEBEE' };
      case 'break_out':
        return { icon: 'cafe', color: colors.warning, label: 'Break Out', bg: '#FFF8E1' };
      case 'break_in':
        return { icon: 'cafe-outline', color: colors.primary, label: 'Break In', bg: '#E3F2FD' };
      case 'error':
        return { icon: 'alert-circle', color: colors.error, label: 'Error', bg: '#FFEBEE' };
      case 'not_recognized':
        return { icon: 'help-circle', color: colors.error, label: 'Not Recognized', bg: '#FFEBEE' };
      case 'not_assigned':
        return { icon: 'person-remove', color: colors.warning, label: 'Not Assigned', bg: '#FFF8E1' };
      case 'already_completed':
        return { icon: 'checkmark-done', color: colors.textMuted, label: 'Already Done', bg: '#F5F5F5' };
      default:
        return { icon: 'help', color: colors.textMuted, label: scanType, bg: '#F5F5F5' };
    }
  };

  const fetchStudentDtr = async (student, month = selectedDtrMonth, year = selectedDtrYear, periodTypeOverride = null) => {
    const periodType = periodTypeOverride ?? dtrPeriodType;
    setSelectedDtrStudent(student);
    setLoadingDtr(true);
    try {
      let startDate = null, endDate = null;
      if (periodType === 'day') {
        startDate = endDate = dtrFilterDate;
      } else if (periodType === 'week') {
        startDate = dtrFilterWeekStart;
        const end = new Date(dtrFilterWeekStart);
        end.setDate(end.getDate() + 6);
        endDate = end.toISOString().slice(0, 10);
      } else if (periodType === 'month') {
        // use month/year
      } else if (periodType === 'year') {
        startDate = `${selectedDtrYear}-01-01`;
        endDate = `${selectedDtrYear}-12-31`;
      }
      const response = await dtrService.getContractDTR(
        student.contract_id,
        periodType === 'month' ? selectedDtrMonth : null,
        periodType === 'month' || periodType === 'year' ? selectedDtrYear : null,
        startDate,
        endDate
      );
      setDtrRecords(response.records || []);
      setDtrSummary(response.summary || null);
    } catch (error) {
      console.error("Error fetching DTR:", error);
      setDtrRecords([]);
      setDtrSummary(null);
    } finally {
      setLoadingDtr(false);
    }
  };

  const getMonthName = (monthNum) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                    'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthNum - 1];
  };

  // Use local date string to avoid timezone issues (toISOString returns UTC)
  const toLocalDateString = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const openDtrModal = (student) => {
    setSelectedDtrStudent(student);
    const today = new Date();
    setDtrDate(toLocalDateString(today));
    setSelectedDtrDate(today);
    setDtrTimeIn("");
    setDtrTimeOut("");
    setSelectedTimeIn("08:00");
    setSelectedTimeOut("17:00");
    setDtrStatus("present");
    setDtrRemarks("");
    setShowDtrModal(true);
  };

  // Open Edit DTR Time Modal
  const openEditDtrTime = (record, field) => {
    setEditingDtrRecord(record);
    setEditingDtrField(field);
    setEditDtrTimeValue(record[field]?.slice(0, 5) || "");
    setShowEditDtrModal(true);
  };

  // Save Edited DTR Time
  const handleSaveEditDtrTime = async () => {
    if (!editingDtrRecord || !editingDtrField || !editDtrTimeValue) {
      Alert.alert("Error", "Please enter a valid time");
      return;
    }

    try {
      await dtrService.updateDtrRecord(editingDtrRecord.id, {
        [editingDtrField]: editDtrTimeValue
      });
      
      Alert.alert("Success", "Time updated successfully");
      setShowEditDtrModal(false);
      setEditingDtrRecord(null);
      setEditingDtrField(null);
      setEditDtrTimeValue("");
      
      // Refresh DTR records
      if (selectedDtrStudent) {
        fetchStudentDtr(selectedDtrStudent, selectedDtrMonth, selectedDtrYear);
      }
    } catch (error) {
      console.error("Error updating DTR time:", error);
      Alert.alert("Error", "Failed to update time");
    }
  };

  // Approve DTR Record
  const handleApproveDtrRecord = async (recordId) => {
    try {
      await dtrService.approveDtrRecord(recordId);
      Alert.alert("Success", "Hours approved successfully");
      
      // Refresh DTR records
      if (selectedDtrStudent) {
        fetchStudentDtr(selectedDtrStudent, selectedDtrMonth, selectedDtrYear);
      }
    } catch (error) {
      console.error("Error approving DTR record:", error);
      Alert.alert("Error", "Failed to approve hours");
    }
  };

  // Edit Job Done
  const handleEditJobDone = (record) => {
    setEditingJobDoneRecord(record);
    setJobDoneText(record.job_done || "");
    setShowJobDoneModal(true);
  };

  // Save Job Done
  const handleSaveJobDone = async () => {
    if (!editingJobDoneRecord) return;
    
    try {
      await dtrService.supervisorUpdateJobDone(editingJobDoneRecord.id, jobDoneText);
      Alert.alert("Success", "Job done updated successfully");
      setShowJobDoneModal(false);
      setEditingJobDoneRecord(null);
      setJobDoneText("");
      
      // Refresh DTR records
      if (selectedDtrStudent) {
        fetchStudentDtr(selectedDtrStudent, selectedDtrMonth, selectedDtrYear);
      }
    } catch (error) {
      console.error("Error updating job done:", error);
      Alert.alert("Error", "Failed to update job done");
    }
  };

  // DTR Date Picker Handlers
  const handleConfirmDtrDate = () => {
    setDtrDate(toLocalDateString(selectedDtrDate));
    setShowDtrDatePicker(false);
  };

  const handleConfirmTimeIn = () => {
    setDtrTimeIn(selectedTimeIn);
    setShowDtrTimeInPicker(false);
  };

  const handleConfirmTimeOut = () => {
    setDtrTimeOut(selectedTimeOut);
    setShowDtrTimeOutPicker(false);
  };

  // Generate time options for picker
  const generateTimeOptions = () => {
    const options = [];
    for (let h = 0; h < 24; h++) {
      for (let m = 0; m < 60; m += 15) {
        const hour = h.toString().padStart(2, '0');
        const minute = m.toString().padStart(2, '0');
        options.push(`${hour}:${minute}`);
      }
    }
    return options;
  };

  const timeOptions = generateTimeOptions();

  // Format time to 12-hour format
  const formatTime12Hour = (time24) => {
    if (!time24) return '';
    const [hours, minutes] = time24.split(':');
    const h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  const handleSaveDtr = async () => {
    if (!dtrDate) {
      Alert.alert("Error", "Please select a date");
      return;
    }

    try {
      await dtrService.saveDTRRecord({
        contractId: selectedDtrStudent.contract_id,
        recordDate: dtrDate,
        timeIn: dtrTimeIn || null,
        timeOut: dtrTimeOut || null,
        status: dtrStatus,
        remarks: dtrRemarks || null
      });
      Alert.alert("Success", "Time record saved");
      setShowDtrModal(false);
      await fetchStudentDtr(selectedDtrStudent);
      await fetchDtrStudents();
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save time record");
    }
  };

  const fetchSupervisorData = async () => {
    try {
      setLoading(true);
      const userDepartment = userProfile?.department || "Computer Science";
      setDepartment(userDepartment);

      const jobsResponse = await databaseService.getMyJobs();
      setPostedJobs(jobsResponse.jobs || []);

      const endorsedResponse = await databaseService.getEndorsedApplications();
      const endorsedApps = endorsedResponse.applications || [];
      setEndorsedApplications(endorsedApps);

      const lettersMap = {};
      endorsedApps.forEach(app => {
        if (app.endorsement_letter_content) {
          lettersMap[app.id] = {
            id: app.endorsement_id,
            application_id: app.id,
            supervisor_name: app.endorsement_supervisor_name,
            student_name: app.endorsement_student_name,
            degree_program: app.endorsement_degree_program,
            department_name: app.endorsement_department_name,
            welfare_officer_name: app.endorsement_welfare_officer_name,
            starting_month: app.endorsement_starting_month,
            letter_content: app.endorsement_letter_content,
            created_at: app.endorsement_created_at
          };
        }
      });
      setEndorsementLetters(lettersMap);

      const contractsResponse = await databaseService.getMyContracts();
      const contracts = contractsResponse.contracts || [];
      const working = contracts.filter(
        c => c.status === 'dsf_approved' || c.status === 'active' || c.status === 'pending_dsf'
      );
      setWorkingStudents(working);

      // Fetch contract requests
      try {
        const requests = await contractRequestService.getSupervisorPendingRequests();
        setPendingContractRequests(requests);
      } catch (reqError) {
        console.log("Could not fetch contract requests:", reqError);
      }
      
    } catch (error) {
      console.error("Error fetching supervisor data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  // Contract Request Functions
  const fetchContractRequests = async () => {
    try {
      const requests = await contractRequestService.getSupervisorPendingRequests();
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

  const handleContractRequestDecision = async (action) => {
    if (!selectedContractRequest) return;
    
    setProcessingContractRequest(true);
    try {
      const response = await contractRequestService.supervisorDecision(
        selectedContractRequest.id,
        action,
        contractRequestNotes || null
      );
      Alert.alert("Success", response.message || `Request ${action === 'approve' ? 'approved' : 'rejected'} successfully`);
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

  const handleSubmitJob = async () => {
    // Validate required fields including Job Analysis
    if (!jobTitle.trim()) {
      Alert.alert("Error", "Please provide a Job Title");
      return;
    }
    if (!jobDuties.trim()) {
      Alert.alert("Error", "Please provide Duties and Responsibilities in the Job Analysis");
      return;
    }
    if (!jobRequiredSkills.trim()) {
      Alert.alert("Error", "Please provide Required Skills in the Job Analysis");
      return;
    }
    if (!jobWorkSchedule.trim()) {
      Alert.alert("Error", "Please provide Work Schedule in the Job Analysis");
      return;
    }
    if (!jobExpectedHours.trim()) {
      Alert.alert("Error", "Please provide Expected Hours per Week in the Job Analysis");
      return;
    }
    if (!numberOfWorkersNeeded.trim()) {
      Alert.alert("Error", "Please specify the Number of Workers Needed for this position");
      return;
    }
    const workersCount = parseInt(numberOfWorkersNeeded);
    if (isNaN(workersCount) || workersCount <= 0) {
      Alert.alert("Error", "Number of Workers Needed must be a positive number greater than zero");
      return;
    }
    if (!jobJustification.trim()) {
      Alert.alert("Error", "Please provide Justification for needing this position");
      return;
    }

    try {
      const jobData = {
        title: jobTitle,
        type: "Part-time",
        description: jobDescription,
        department: department,
        requirements: requirements,
        deadline: deadline,
        submittedBy: userProfile?.full_name || user?.email,
        createdBy: user?.id,
        // Job Analysis fields
        jobAnalysis: {
          duties: jobDuties,
          requiredSkills: jobRequiredSkills,
          workSchedule: jobWorkSchedule,
          expectedHours: jobExpectedHours,
          numberOfWorkersNeeded: workersCount,
          justification: jobJustification,
          additionalNotes: jobAdditionalNotes
        }
      };

      await databaseService.createJob(jobData);
      // Reset all form fields
      setJobTitle("");
      setJobDescription("");
      setRequirements("");
      setDeadline("");
      setJobDuties("");
      setJobRequiredSkills("");
      setJobWorkSchedule("");
      setJobExpectedHours("");
      setNumberOfWorkersNeeded("");
      setJobJustification("");
      setJobAdditionalNotes("");
      setShowPostForm(false);
      await fetchSupervisorData();
      Alert.alert("Success", "Job request submitted to Finance Office for approval!");
    } catch (error) {
      console.error("Error creating job:", error);
      Alert.alert("Error", `Failed to submit job: ${error.message}`);
    }
  };

  const handleCreateContract = async () => {
    if (!contractJobDescription.trim() || !contractTasks.trim() || !requiredWorkAmount.trim()) {
      Alert.alert("Error", "Please fill in all contract fields");
      return;
    }

    try {
      await databaseService.createContract({
        applicationId: selectedApplication.id,
        workingHours: parseInt(requiredWorkAmount) || 20,
        tasks: `Job Description:\n${contractJobDescription}\n\nTasks & Duties:\n${contractTasks}`,
        additionalTerms: `Required Work Amount: ${requiredWorkAmount} hours per week`
      });

      setShowContractForm(false);
      setSelectedApplication(null);
      setContractJobDescription("");
      setContractTasks("");
      setRequiredWorkAmount("");
      await fetchSupervisorData();
      Alert.alert("Success", "Contract created successfully!");
    } catch (error) {
      console.error("Error creating contract:", error);
      Alert.alert("Error", `Failed to create contract: ${error.message}`);
    }
  };

  const openLetterModal = (app) => {
    setSelectedApplication(app);
    if (app.endorsement_letter_content) {
      setSelectedLetter({
        id: app.endorsement_id,
        application_id: app.id,
        supervisor_name: app.endorsement_supervisor_name,
        student_name: app.endorsement_student_name,
        degree_program: app.endorsement_degree_program,
        department_name: app.endorsement_department_name,
        welfare_officer_name: app.endorsement_welfare_officer_name,
        starting_month: app.endorsement_starting_month,
        letter_content: app.endorsement_letter_content,
        created_at: app.endorsement_created_at
      });
    } else if (endorsementLetters[app.id]) {
      setSelectedLetter(endorsementLetters[app.id]);
    } else {
      setSelectedLetter(null);
    }
    setShowLetterModal(true);
  };

  const closeLetterModal = () => {
    setShowLetterModal(false);
    setSelectedLetter(null);
  };

  const openContractForm = (app) => {
    setSelectedApplication(app);
    // Reset form fields
    setContractJobDescription("");
    setContractTasks("");
    setRequiredWorkAmount("");
    setContractWorkSchedule("");
    setSupervisorSignature(null);
    setShowContractForm(true);
  };

  // Clear signature checkbox
  const clearSignature = () => {
    setSupervisorSignature(null);
  };

  // Handle creating contract with signature
  const handleCreateContractWithSignature = async () => {
    if (!selectedApplication) return;
    
    if (!contractTasks.trim()) {
      Alert.alert("Error", "Please enter the work tasks/duties");
      return;
    }
    
    if (!requiredWorkAmount.trim()) {
      Alert.alert("Error", "Please enter the required work hours");
      return;
    }

    if (!contractWorkSchedule.trim()) {
      Alert.alert("Error", "Please enter the work schedule");
      return;
    }

    if (!supervisorSignature) {
      Alert.alert("Error", "Please check the signature box to authorize this contract");
      return;
    }

    setCreatingContract(true);
    
    try {
      const contractData = {
        applicationId: selectedApplication.id,
        workingHours: parseInt(requiredWorkAmount) || 20,
        workSchedule: contractWorkSchedule,
        tasks: contractTasks,
        additionalTerms: contractJobDescription,
        supervisorSignature: supervisorSignature
      };

      console.log("Creating contract with data:", contractData);
      
      const result = await databaseService.createContract(contractData);
      
      console.log("Contract creation result:", result);
      
      if (result.success) {
        Alert.alert(
          "Contract Created! 📝", 
          "The contract has been created and sent to the Director of Student Finance (DSF) for unit load approval.",
          [{ text: "OK" }]
        );
        
        setShowContractForm(false);
        setSelectedApplication(null);
        clearSignature();
        setContractTasks("");
        setContractJobDescription("");
        setRequiredWorkAmount("");
        setContractWorkSchedule("");
        
        // Refresh data
        await fetchSupervisorData();
      } else {
        Alert.alert("Error", result.message || "Failed to create contract");
      }
      
    } catch (error) {
      console.error("Error creating contract:", error);
      Alert.alert("Error", error.message || "Failed to create contract. Please try again.");
    } finally {
      setCreatingContract(false);
    }
  };

  // Fetch and display student profile
  const viewStudentProfile = async (userId) => {
    if (!userId) {
      console.error("No userId provided to viewStudentProfile");
      return;
    }
    
    // Set modal to visible first
    setShowStudentProfileModal(true);
    setLoadingStudentProfile(true);
    setSelectedStudentProfile(null);
    
    try {
      const profileData = await profileService.getStudentProfileByUserId(userId);
      if (profileData) {
        setSelectedStudentProfile(profileData);
      } else {
        // If no data, show a placeholder profile
        setSelectedStudentProfile({ user: { full_name: 'Profile not available', email: '' }, profile: null });
      }
    } catch (error) {
      console.error("Error fetching student profile:", error);
      // Don't close modal on error, just show error state
      setSelectedStudentProfile({ user: { full_name: 'Error loading profile', email: error.message || 'Please try again' }, profile: null });
    } finally {
      setLoadingStudentProfile(false);
    }
  };

  const closeStudentProfileModal = () => {
    setShowStudentProfileModal(false);
    setSelectedStudentProfile(null);
  };

  // Delete rejected/cancelled application
  const handleDeleteApplication = (applicationId, studentName) => {
    setConfirmModalData({
      title: 'Delete Application',
      message: `Are you sure you want to delete ${studentName}'s application? This action cannot be undone.`,
      confirmText: 'Delete',
      confirmStyle: 'danger',
      onConfirm: async () => {
        setShowConfirmModal(false);
        setDeletingAppId(applicationId);
        try {
          await applicationService.deleteApplication(applicationId);
          Alert.alert("Success", "Application deleted successfully");
          // Refresh the job applications
          if (selectedJob) {
            const response = await databaseService.getApplicationsByJob(selectedJob.id);
            const apps = response.documents || response.applications || [];
            setJobApplications(apps);
          }
        } catch (error) {
          Alert.alert("Error", error.message || "Failed to delete application");
        } finally {
          setDeletingAppId(null);
        }
      }
    });
    setShowConfirmModal(true);
  };

  const openJobDetail = async (job) => {
    if (selectedJob?.id === job.id) {
      setSelectedJob(null);
      setJobApplications([]);
      return;
    }
    
    setSelectedJob(job);
    setLoadingApplications(true);
    
    try {
      const response = await databaseService.getApplicationsByJob(job.id);
      const apps = response.documents || response.applications || [];
      setJobApplications(apps);
    } catch (error) {
      console.error("Error fetching job applications:", error);
      setJobApplications([]);
    } finally {
      setLoadingApplications(false);
    }
  };

  const closeJobDetail = () => {
    setSelectedJob(null);
    setJobApplications([]);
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
              <Ionicons name="business" size={28} color="#fff" />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.welcomeText}>Work Supervisor</Text>
              <Text style={styles.userName}>
                {userProfile?.full_name || user?.email?.split('@')[0]}
              </Text>
              <Text style={styles.departmentLabel}>{department}</Text>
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
            <Ionicons name="briefcase" size={20} color="#fff" />
            <Text style={styles.statNumber}>{postedJobs.length}</Text>
            <Text style={styles.statLabel}>Jobs</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="document-text" size={20} color="#fff" />
            <Text style={styles.statNumber}>{endorsedApplications.length}</Text>
            <Text style={styles.statLabel}>Endorsed</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="people" size={20} color="#fff" />
            <Text style={styles.statNumber}>{workingStudents.length}</Text>
            <Text style={styles.statLabel}>Working</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {[
          { id: 'jobs', label: 'Jobs', icon: 'briefcase-outline', count: endorsedApplications.length > 0 ? endorsedApplications.length : null },
          { id: 'requests', label: 'Requests', icon: 'git-pull-request-outline', count: pendingContractRequests.length > 0 ? pendingContractRequests.length : null },
          { id: 'working', label: 'Working', icon: 'people-outline', count: workingStudents.length > 0 ? workingStudents.length : null },
          { id: 'dtr', label: 'DTR', icon: 'time-outline', count: dtrStudents.length > 0 ? dtrStudents.length : null },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => {
              setActiveTab(tab.id);
              if (tab.id === 'requests') fetchContractRequests();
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
              <View style={[styles.tabBadge, activeTab === tab.id && styles.tabBadgeActive]}>
                <Text style={[styles.tabBadgeText, activeTab === tab.id && styles.tabBadgeTextActive]}>
                  {tab.count}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Jobs Tab */}
        {activeTab === "jobs" && (
          <View>
            {/* Post New Job Button */}
            <TouchableOpacity onPress={() => setShowPostForm(!showPostForm)}>
              <LinearGradient
                colors={[colors.accent, colors.accentLight]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.addJobButton}
              >
                <Ionicons name={showPostForm ? "close" : "add-circle"} size={22} color={colors.text} />
                <Text style={styles.addJobText}>{showPostForm ? "Close Form" : "Request New Job Posting"}</Text>
              </LinearGradient>
            </TouchableOpacity>

            {/* Post Form */}
            {showPostForm && (
              <View style={styles.formCard}>
                <Text style={styles.formTitle}>Request Job Posting</Text>
                <Text style={styles.formSubtitle}>Submit to Finance Office for approval</Text>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Job Title *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Office Assistant"
                    placeholderTextColor={colors.textMuted}
                    value={jobTitle}
                    onChangeText={setJobTitle}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Description</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Brief description of the role..."
                    placeholderTextColor={colors.textMuted}
                    value={jobDescription}
                    onChangeText={setJobDescription}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Application Deadline</Text>
                  <TouchableOpacity 
                    style={styles.datePickerButton}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                    <Text style={[styles.datePickerText, !deadline && { color: colors.textMuted }]}>
                      {deadline ? new Date(deadline).toLocaleDateString('en-US', { 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      }) : 'Select deadline date'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Job Analysis Section */}
                <View style={styles.jobAnalysisSection}>
                  <View style={styles.jobAnalysisHeader}>
                    <Ionicons name="document-text" size={20} color={colors.primary} />
                    <Text style={styles.jobAnalysisTitle}>Job Analysis</Text>
                    <Text style={styles.requiredBadge}>Required</Text>
                  </View>
                  <Text style={styles.jobAnalysisSubtitle}>
                    Complete the following information for Finance Office review
                  </Text>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Duties and Responsibilities *</Text>
                    <TextInput
                      style={[styles.input, styles.textAreaLarge]}
                      placeholder="List the main duties and responsibilities of this position..."
                      placeholderTextColor={colors.textMuted}
                      value={jobDuties}
                      onChangeText={setJobDuties}
                      multiline
                      numberOfLines={5}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Required Skills *</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="e.g. Computer skills, Communication, Microsoft Office proficiency..."
                      placeholderTextColor={colors.textMuted}
                      value={jobRequiredSkills}
                      onChangeText={setJobRequiredSkills}
                      multiline
                      numberOfLines={3}
                    />
                  </View>

                  <View style={styles.inputRowGroup}>
                    <View style={[styles.inputGroup, { flex: 1, marginRight: 10 }]}>
                      <Text style={styles.inputLabel}>Work Schedule *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. Mon-Fri, 8AM-12PM"
                        placeholderTextColor={colors.textMuted}
                        value={jobWorkSchedule}
                        onChangeText={setJobWorkSchedule}
                      />
                    </View>
                    <View style={[styles.inputGroup, { flex: 1, marginLeft: 10 }]}>
                      <Text style={styles.inputLabel}>Expected Hours/Week *</Text>
                      <TextInput
                        style={styles.input}
                        placeholder="e.g. 20 hours"
                        placeholderTextColor={colors.textMuted}
                        value={jobExpectedHours}
                        onChangeText={setJobExpectedHours}
                        keyboardType="numeric"
                      />
                    </View>
                  </View>

                  {/* Number of Workers Needed */}
                  <View style={[styles.inputGroup, { 
                    backgroundColor: '#FFF8E1', 
                    padding: 16, 
                    borderRadius: 12, 
                    borderWidth: 2,
                    borderColor: colors.accent,
                    marginBottom: 16
                  }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                      <Ionicons name="people" size={20} color={colors.accent} />
                      <Text style={styles.inputLabel}>Number of Workers Needed *</Text>
                    </View>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginBottom: 10 }}>
                      Specify how many student workers you need for this position. This helps Finance Office and Student Welfare plan accordingly.
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <TextInput
                        style={[styles.input, { 
                          flex: 1, 
                          backgroundColor: '#fff',
                          borderColor: numberOfWorkersNeeded && parseInt(numberOfWorkersNeeded) > 0 ? colors.success : colors.border,
                          borderWidth: numberOfWorkersNeeded && parseInt(numberOfWorkersNeeded) > 0 ? 2 : 1
                        }]}
                        placeholder="e.g. 2"
                        placeholderTextColor={colors.textMuted}
                        value={numberOfWorkersNeeded}
                        onChangeText={setNumberOfWorkersNeeded}
                        keyboardType="numeric"
                      />
                      <Text style={{ fontSize: 14, color: colors.textSecondary, fontWeight: '500' }}>worker(s)</Text>
                    </View>
                    {numberOfWorkersNeeded && parseInt(numberOfWorkersNeeded) > 0 && (
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 }}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                        <Text style={{ fontSize: 12, color: colors.success, fontWeight: '500' }}>
                          Requesting {numberOfWorkersNeeded} worker{parseInt(numberOfWorkersNeeded) > 1 ? 's' : ''} for this position
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Justification for Position *</Text>
                    <TextInput
                      style={[styles.input, styles.textAreaLarge]}
                      placeholder="Explain why this position is needed, what problems it will solve, and how it benefits the department..."
                      placeholderTextColor={colors.textMuted}
                      value={jobJustification}
                      onChangeText={setJobJustification}
                      multiline
                      numberOfLines={5}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.inputLabel}>Additional Notes (Optional)</Text>
                    <TextInput
                      style={[styles.input, styles.textArea]}
                      placeholder="Any other relevant information for the Finance Office..."
                      placeholderTextColor={colors.textMuted}
                      value={jobAdditionalNotes}
                      onChangeText={setJobAdditionalNotes}
                      multiline
                      numberOfLines={3}
                    />
                  </View>
                </View>

                <View style={styles.formButtons}>
                  <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowPostForm(false)}>
                    <Text style={styles.cancelBtnText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={handleSubmitJob}>
                    <LinearGradient
                      colors={[colors.primary, colors.primaryLight]}
                      style={styles.submitBtn}
                    >
                      <Ionicons name="paper-plane" size={18} color="#fff" />
                      <Text style={styles.submitBtnText}>Submit Request</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Jobs List */}
            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading jobs...</Text>
              </View>
            ) : postedJobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="briefcase-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No jobs posted yet</Text>
                <Text style={styles.emptySubtext}>Request your first job posting above</Text>
              </View>
            ) : (
              postedJobs.map((job) => (
                <View key={job.id} style={styles.jobCard}>
                  <TouchableOpacity 
                    style={styles.jobCardTouchable}
                    onPress={() => job.status === 'approved' && openJobDetail(job)}
                    activeOpacity={job.status === 'approved' ? 0.7 : 1}
                  >
                    <View style={styles.jobCardHeader}>
                      <View style={styles.jobInfo}>
                        <Text style={styles.jobTitle}>{job.title}</Text>
                        <Text style={styles.jobType}>{job.type} • {job.department}</Text>
                      </View>
                      <View style={[styles.statusBadge, {
                        backgroundColor: job.status === 'approved' ? '#E8F5E9' : 
                          job.status === 'rejected' ? '#FFEBEE' : '#FFF8E1'
                      }]}>
                        <Ionicons 
                          name={job.status === 'approved' ? 'checkmark-circle' : 
                            job.status === 'rejected' ? 'close-circle' : 'time'} 
                          size={14} 
                          color={job.status === 'approved' ? colors.success : 
                            job.status === 'rejected' ? colors.error : colors.warning} 
                        />
                        <Text style={[styles.statusText, {
                          color: job.status === 'approved' ? colors.success : 
                            job.status === 'rejected' ? colors.error : colors.warning
                        }]}>
                          {job.status === 'pending' ? 'Pending Finance' : 
                           job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                        </Text>
                      </View>
                    </View>
                    
                    <Text style={styles.jobDescription} numberOfLines={2}>{job.description}</Text>
                    
                    <View style={styles.jobFooter}>
                      <View style={styles.jobMeta}>
                        <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.jobMetaText}>{job.applicant_count || job.applicants || 0} applicants</Text>
                      </View>
                      {job.status === 'approved' && (
                        <View style={styles.tapToExpand}>
                          <Text style={styles.tapToExpandText}>Tap to {selectedJob?.id === job.id ? 'collapse' : 'view applicants'}</Text>
                          <Ionicons 
                            name={selectedJob?.id === job.id ? 'chevron-up' : 'chevron-down'} 
                            size={16} 
                            color={colors.primary} 
                          />
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                  
                  {/* Expanded Applications Section */}
                  {selectedJob?.id === job.id && (
                    <View style={styles.applicationsSection}>
                      <View style={styles.applicationsSectionHeader}>
                        <Ionicons name="people" size={18} color={colors.primary} />
                        <Text style={styles.applicationsSectionTitle}>Applications</Text>
                      </View>
                      
                      {loadingApplications ? (
                        <View style={styles.loadingApps}>
                          <Ionicons name="hourglass-outline" size={24} color={colors.primary} />
                          <Text style={styles.loadingAppsText}>Loading applications...</Text>
                        </View>
                      ) : jobApplications.length === 0 ? (
                        <View style={styles.noAppsContainer}>
                          <Ionicons name="person-outline" size={32} color={colors.textMuted} />
                          <Text style={styles.noAppsText}>No applications yet</Text>
                        </View>
                      ) : (
                        <>
                        {jobApplications.filter(a => a.status === 'pending' && a.status !== 'approved' && a.status !== 'contract_created').length > 0 && (
                          <View style={styles.endorsedCountBanner}>
                            <Ionicons name="people" size={16} color={colors.primary} />
                            <Text style={styles.endorsedCountText}>
                              {jobApplications.filter(a => a.status === 'pending').length} applicant(s) awaiting your review
                            </Text>
                          </View>
                        )}
                        {jobApplications.map((app) => {
                          const isPending = app.status === 'pending';
                          const isContractCreated = app.status === 'contract_created' || app.status === 'approved';
                          const isRejected = app.status === 'rejected';
                          const isCancelled = app.status === 'cancelled';
                          const canDelete = isRejected || isCancelled;
                          const canCreateContract = isPending && !isContractCreated && !isRejected && !isCancelled;
                          
                          return (
                          <View key={app.id} style={[
                            styles.applicationItem,
                            canCreateContract && styles.endorsedApplicationItem
                          ]}>
                            {/* Delete button for rejected/cancelled applications */}
                            {canDelete && (
                              <TouchableOpacity 
                                style={styles.deleteAppButton}
                                onPress={() => handleDeleteApplication(app.id, app.student_name)}
                                disabled={deletingAppId === app.id}
                              >
                                {deletingAppId === app.id ? (
                                  <ActivityIndicator size="small" color={colors.error} />
                                ) : (
                                  <Ionicons name="close-circle" size={22} color={colors.error} />
                                )}
                              </TouchableOpacity>
                            )}
                            <View style={styles.applicationItemHeader}>
                              <TouchableOpacity 
                                style={styles.appStudentInfo}
                                onPress={() => viewStudentProfile(app.user_id)}
                              >
                                <View style={styles.appStudentAvatar}>
                                  <Ionicons name="person" size={18} color={canCreateContract ? colors.primary : colors.textSecondary} />
                                </View>
                                <View>
                                  <Text style={styles.appStudentName}>{app.student_name}</Text>
                                  <Text style={styles.appStudentEmail}>{app.student_email}</Text>
                                  <Text style={styles.viewProfileHint}>Tap to view full profile</Text>
                                </View>
                              </TouchableOpacity>
                              <View style={[styles.appStatusBadge, {
                                backgroundColor: canCreateContract ? '#E3F2FD' : 
                                  isContractCreated ? '#E8F5E9' : 
                                  isRejected || isCancelled ? '#FFEBEE' : '#F5F5F5'
                              }]}>
                                <Text style={[styles.appStatusText, {
                                  color: canCreateContract ? colors.primary : 
                                    isContractCreated ? colors.success : 
                                    isRejected || isCancelled ? colors.error : colors.textMuted
                                }]}>
                                  {canCreateContract ? 'Pending Review' : 
                                   isContractCreated ? '✓ Contract Sent to DSF' :
                                   isRejected ? 'Rejected' : 
                                   isCancelled ? 'cancelled' : app.status}
                                </Text>
                              </View>
                            </View>

                            {/* View Profile Button */}
                            <TouchableOpacity 
                              style={styles.viewProfileButton}
                              onPress={() => viewStudentProfile(app.user_id)}
                            >
                              <Ionicons name="person-circle-outline" size={18} color={colors.primary} />
                              <Text style={styles.viewProfileButtonText}>View Student Profile</Text>
                              <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                            </TouchableOpacity>
                            
                            {/* Contract Button for pending applications */}
                            {canCreateContract && (
                              <View style={styles.endorsedActions}>
                                <TouchableOpacity onPress={() => openContractForm(app)}>
                                  <LinearGradient
                                    colors={[colors.accent, colors.accentLight]}
                                    style={styles.createContractFullBtn}
                                  >
                                    <Ionicons name="document-text-outline" size={20} color={colors.text} />
                                    <Text style={styles.createContractFullBtnText}>Create Contract</Text>
                                  </LinearGradient>
                                </TouchableOpacity>
                              </View>
                            )}

                            {/* Show DSF pending status */}
                            {isContractCreated && (
                              <View style={styles.dsfPendingInfo}>
                                <Ionicons name="time-outline" size={16} color={colors.primary} />
                                <Text style={styles.dsfPendingText}>Contract awaiting DSF approval</Text>
                              </View>
                            )}
                          </View>
                        )})}
                        </>
                      )}
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {/* Contract Requests Tab */}
        {activeTab === "requests" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="git-pull-request" size={20} color={colors.primary} />
              <Text style={styles.sectionTitle}>Pending Contract Requests</Text>
            </View>
            
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={18} color={colors.primary} />
              <Text style={styles.infoText}>
                Review and approve/reject contract requests from your students. These have been endorsed by Student Welfare.
              </Text>
            </View>

            {pendingContractRequests.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-done-circle" size={64} color={colors.success} />
                <Text style={styles.emptyTitle}>No Pending Requests</Text>
                <Text style={styles.emptyText}>All endorsed contract requests have been processed.</Text>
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
                    <View style={[styles.statusBadge, { backgroundColor: colors.primary + '20' }]}>
                      <Text style={[styles.statusText, { color: colors.primary }]}>Endorsed</Text>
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
                        <Text style={styles.requestInfoText}>Transfer to: {request.desired_department}</Text>
                      </View>
                    )}
                    {request.request_type === 'stop' && request.effective_date && (
                      <View style={styles.requestInfoRow}>
                        <Ionicons name="calendar" size={14} color={colors.error} />
                        <Text style={[styles.requestInfoText, { color: colors.error }]}>
                          Effective: {new Date(request.effective_date).toLocaleDateString()}
                        </Text>
                      </View>
                    )}
                    {request.welfare_notes && (
                      <View style={[styles.welfareNotesBox]}>
                        <Text style={styles.welfareNotesLabel}>
                          <Ionicons name="chatbubble-outline" size={12} /> Welfare Notes:
                        </Text>
                        <Text style={styles.welfareNotesText}>{request.welfare_notes}</Text>
                      </View>
                    )}
                  </View>

                  <View style={styles.requestCardFooter}>
                    <Text style={styles.requestDate}>
                      Endorsed: {new Date(request.welfare_reviewed_at).toLocaleDateString()}
                    </Text>
                    <View style={styles.viewDetailsLink}>
                      <Text style={styles.viewDetailsText}>Make Decision</Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.primary} />
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Working Students Tab */}
        {activeTab === "working" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="people" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Working Students</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              Students currently working in your department
            </Text>
            
            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : workingStudents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No working students yet</Text>
                <Text style={styles.emptySubtext}>
                  Students will appear here after you create contracts for applicants.
                </Text>
              </View>
            ) : (
              workingStudents.map((student) => (
                <TouchableOpacity 
                  key={student.id} 
                  style={styles.workingStudentCard}
                  onPress={() => viewStudentProfile(student.student_id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.workingStudentGradient}>
                    <View style={styles.workingStudentHeader}>
                      <View style={styles.studentAvatar}>
                        <Ionicons name="person" size={24} color={colors.primary} />
                      </View>
                      <View style={styles.workingStudentInfo}>
                        <Text style={styles.workingStudentName}>{student.student_name}</Text>
                        <Text style={styles.workingStudentEmail}>{student.student_email}</Text>
                      </View>
                      <View style={[styles.workingStatusBadge, {
                        backgroundColor: student.status === 'dsf_approved' || student.status === 'active' 
                          ? '#E8F5E9' : '#FFF8E1'
                      }]}>
                        <Ionicons 
                          name={student.status === 'dsf_approved' || student.status === 'active' 
                            ? 'checkmark-circle' : 'time'} 
                          size={12} 
                          color={student.status === 'dsf_approved' || student.status === 'active' 
                            ? colors.success : colors.warning} 
                        />
                        <Text style={[styles.workingStatusText, {
                          color: student.status === 'dsf_approved' || student.status === 'active' 
                            ? colors.success : colors.warning
                        }]}>
                          {student.status === 'pending_dsf' ? 'Pending' : 'Active'}
                        </Text>
                      </View>
                    </View>
                    
                    <View style={styles.workingStudentDetails}>
                      <View style={styles.workingDetailRow}>
                        <Ionicons name="briefcase-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.workingDetailText}>{student.job_title}</Text>
                      </View>
                      <View style={styles.workingDetailRow}>
                        <Ionicons name="time-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.workingDetailText}>{student.working_hours} hours/week</Text>
                      </View>
                      {student.tasks && (
                        <View style={styles.workingDetailRow}>
                          <Ionicons name="list-outline" size={16} color={colors.textSecondary} />
                          <Text style={styles.workingDetailText} numberOfLines={2}>{student.tasks}</Text>
                        </View>
                      )}
                      <Text style={{ fontSize: 11, color: colors.primary, marginTop: 8 }}>
                        <Ionicons name="eye-outline" size={12} /> Tap to view profile & contract
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* DTR (Daily Time Record) Tab */}
        {activeTab === "dtr" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="time" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Daily Time Record</Text>
            </View>
            <Text style={styles.sectionSubtitle}>
              Track attendance and working hours for each student
            </Text>

            {/* Mode Toggle: RFID vs Manual */}
            <View style={styles.dtrModeToggle}>
              <TouchableOpacity 
                style={[styles.dtrModeButton, !rfidMode && styles.dtrModeButtonActive]}
                onPress={() => setRfidMode(false)}
              >
                <Ionicons name="create-outline" size={20} color={!rfidMode ? '#fff' : colors.primary} />
                <Text style={[styles.dtrModeButtonText, !rfidMode && styles.dtrModeButtonTextActive]}>Manual Entry</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.dtrModeButton, rfidMode && styles.dtrModeButtonActive]}
                onPress={() => { setRfidMode(true); fetchRfidData(); }}
              >
                <Ionicons name="scan-outline" size={20} color={rfidMode ? '#fff' : colors.primary} />
                <Text style={[styles.dtrModeButtonText, rfidMode && styles.dtrModeButtonTextActive]}>RFID Scanner</Text>
              </TouchableOpacity>
            </View>

            {/* RFID Scanner Mode */}
            {rfidMode ? (
              <View style={styles.rfidContainer}>
                {/* RFID Scanner Input Section */}
                <View style={styles.rfidScannerCard}>
                  <View style={styles.rfidScannerHeader}>
                    <Ionicons name="radio-outline" size={32} color={colors.primary} />
                    <Text style={styles.rfidScannerTitle}>RFID Scanner Ready</Text>
                    <Text style={styles.rfidScannerSubtitle}>
                      Place your card on the reader or scan the RFID tag
                    </Text>
                  </View>

                  {/* Hidden input for RFID reader (acts like keyboard) */}
                  <View style={styles.rfidInputContainer}>
                    <Ionicons name="card-outline" size={24} color={colors.textSecondary} />
                    <TextInput
                      ref={rfidInputRef}
                      style={styles.rfidInput}
                      value={rfidInput}
                      onChangeText={handleRfidInputChange}
                      onSubmitEditing={handleRfidInputSubmit}
                      placeholder="Waiting for RFID scan..."
                      placeholderTextColor={colors.textMuted}
                      autoFocus={Platform.OS === 'web'}
                      returnKeyType="done"
                      blurOnSubmit={false}
                    />
                    {isProcessingScan && (
                      <View style={styles.rfidProcessing}>
                        <Ionicons name="sync" size={20} color={colors.primary} />
                      </View>
                    )}
                  </View>

                  {/* Last Scan Result */}
                  {lastScanResult && (
                    <View style={[styles.rfidResultCard, { backgroundColor: getScanTypeInfo(lastScanResult.type).bg }]}>
                      <Ionicons 
                        name={getScanTypeInfo(lastScanResult.type).icon} 
                        size={40} 
                        color={getScanTypeInfo(lastScanResult.type).color} 
                      />
                      <View style={styles.rfidResultInfo}>
                        <Text style={[styles.rfidResultType, { color: getScanTypeInfo(lastScanResult.type).color }]}>
                          {getScanTypeInfo(lastScanResult.type).label}
                        </Text>
                        {lastScanResult.studentName && (
                          <Text style={styles.rfidResultName}>{lastScanResult.studentName}</Text>
                        )}
                        <Text style={styles.rfidResultMessage}>{lastScanResult.message}</Text>
                        {lastScanResult.scanTime && (
                          <Text style={styles.rfidResultTime}>{lastScanResult.scanTime}</Text>
                        )}
                      </View>
                    </View>
                  )}
                </View>

                {/* Today's DTR Records */}
                <View style={styles.rfidTodaySection}>
                  <View style={styles.rfidTodayHeader}>
                    <Ionicons name="today-outline" size={20} color={colors.primary} />
                    <Text style={styles.rfidTodayTitle}>Today's Time Records</Text>
                    <Text style={styles.rfidTodayDate}>{new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
                  </View>

                  {todayDtrRecords.length === 0 ? (
                    <View style={styles.rfidEmptyState}>
                      <Ionicons name="calendar-outline" size={32} color={colors.textMuted} />
                      <Text style={styles.rfidEmptyText}>No records today</Text>
                      <Text style={styles.rfidEmptySubtext}>Scan RFID cards to start logging</Text>
                    </View>
                  ) : (
                    <View style={styles.rfidTodayTable}>
                      <View style={styles.rfidTableHeader}>
                        <Text style={[styles.rfidTableHeaderText, { flex: 2 }]}>Student</Text>
                        <Text style={[styles.rfidTableHeaderText, { flex: 1 }]}>In</Text>
                        <Text style={[styles.rfidTableHeaderText, { flex: 1 }]}>Break</Text>
                        <Text style={[styles.rfidTableHeaderText, { flex: 1 }]}>Out</Text>
                        <Text style={[styles.rfidTableHeaderText, { flex: 0.8 }]}>Hours</Text>
                      </View>
                      {todayDtrRecords.map((record) => (
                        <View key={record.id} style={styles.rfidTableRow}>
                          <View style={[styles.rfidTableCell, { flex: 2 }]}>
                            <Text style={styles.rfidTableStudentName} numberOfLines={1}>{record.student_name}</Text>
                          </View>
                          <Text style={[styles.rfidTableCellText, { flex: 1, color: colors.success }]}>
                            {record.time_in?.slice(0, 5) || '-'}
                          </Text>
                          <View style={[styles.rfidTableCell, { flex: 1 }]}>
                            <Text style={[styles.rfidTableCellText, { color: colors.warning }]}>
                              {record.break_out?.slice(0, 5) || '-'}
                            </Text>
                            <Text style={[styles.rfidTableCellText, { color: colors.primary, fontSize: 10 }]}>
                              {record.break_in?.slice(0, 5) || ''}
                            </Text>
                          </View>
                          <Text style={[styles.rfidTableCellText, { flex: 1, color: colors.error }]}>
                            {record.time_out?.slice(0, 5) || '-'}
                          </Text>
                          <Text style={[styles.rfidTableCellText, { flex: 0.8, fontWeight: '600' }]}>
                            {parseFloat(record.hours_worked || 0).toFixed(1)}h
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Recent Scan History */}
                {rfidScanHistory.length > 0 && (
                  <View style={styles.rfidHistorySection}>
                    <View style={styles.rfidHistoryHeader}>
                      <Ionicons name="list-outline" size={20} color={colors.primary} />
                      <Text style={styles.rfidHistoryTitle}>Recent Scans</Text>
                    </View>
                    {rfidScanHistory.slice(0, 10).map((scan) => (
                      <View key={scan.id} style={[styles.rfidHistoryItem, { borderLeftColor: getScanTypeInfo(scan.type).color }]}>
                        <Ionicons name={getScanTypeInfo(scan.type).icon} size={18} color={getScanTypeInfo(scan.type).color} />
                        <View style={styles.rfidHistoryInfo}>
                          <Text style={styles.rfidHistoryName}>{scan.studentName || 'Unknown'}</Text>
                          <Text style={styles.rfidHistoryType}>{getScanTypeInfo(scan.type).label}</Text>
                        </View>
                        <Text style={styles.rfidHistoryTime}>{scan.timestamp}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* RFID Card Management */}
                <View style={styles.rfidManagementSection}>
                  <View style={styles.rfidManagementHeader}>
                    <Ionicons name="settings-outline" size={20} color={colors.primary} />
                    <Text style={styles.rfidManagementTitle}>Assign RFID Cards</Text>
                  </View>
                  <Text style={styles.rfidManagementSubtitle}>
                    Tap a student to assign or update their RFID card
                  </Text>

                  {rfidStudents.map((student) => (
                    <TouchableOpacity 
                      key={student.contract_id} 
                      style={styles.rfidStudentItem}
                      onPress={() => {
                        setAssignRfidStudentId(student.student_id);
                        setShowAssignRfidModal(true);
                      }}
                    >
                      <View style={styles.rfidStudentAvatar}>
                        <Ionicons name="person" size={20} color={colors.primary} />
                      </View>
                      <View style={styles.rfidStudentInfo}>
                        <Text style={styles.rfidStudentName}>{student.student_name}</Text>
                        <Text style={styles.rfidStudentJob}>{student.job_title}</Text>
                      </View>
                      <View style={[styles.rfidStatusBadge, { 
                        backgroundColor: student.rfid_uid ? '#E8F5E9' : '#FFF8E1' 
                      }]}>
                        <Ionicons 
                          name={student.rfid_uid ? 'card' : 'card-outline'} 
                          size={14} 
                          color={student.rfid_uid ? colors.success : colors.warning} 
                        />
                        <Text style={[styles.rfidStatusText, { 
                          color: student.rfid_uid ? colors.success : colors.warning 
                        }]}>
                          {student.rfid_uid ? 'Assigned' : 'No Card'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              /* Manual Entry Mode */
              <View>
                {/* Period Type & Filter */}
                <View style={styles.dtrFilterContainer}>
                  <View style={styles.dtrPeriodTypeRow}>
                    {['day', 'week', 'month', 'year'].map((pt) => (
                      <TouchableOpacity
                        key={pt}
                        style={[styles.dtrPeriodTypeBtn, dtrPeriodType === pt && styles.dtrPeriodTypeBtnActive]}
                        onPress={() => {
                          setDtrPeriodType(pt);
                          if (selectedDtrStudent) {
                            fetchStudentDtr(selectedDtrStudent, selectedDtrMonth, selectedDtrYear, pt);
                          }
                        }}
                      >
                        <Text style={[styles.dtrPeriodTypeBtnText, dtrPeriodType === pt && styles.dtrPeriodTypeBtnTextActive]}>
                          {pt.charAt(0).toUpperCase() + pt.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.dtrFilterRow}>
                    {dtrPeriodType === 'day' && (
                      <View style={styles.dtrFilterItem}>
                        <Text style={styles.dtrFilterLabel}>Date</Text>
                        <TextInput
                          style={styles.dtrDateInput}
                          value={dtrFilterDate}
                          onChangeText={setDtrFilterDate}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor={colors.textMuted}
                        />
                        <TouchableOpacity
                          style={styles.dtrFilterApplyBtn}
                          onPress={() => selectedDtrStudent && fetchStudentDtr(selectedDtrStudent)}
                        >
                          <Text style={styles.dtrFilterApplyBtnText}>Apply</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {dtrPeriodType === 'week' && (
                      <View style={styles.dtrFilterItem}>
                        <Text style={styles.dtrFilterLabel}>Week Starting</Text>
                        <TextInput
                          style={styles.dtrDateInput}
                          value={dtrFilterWeekStart}
                          onChangeText={setDtrFilterWeekStart}
                          placeholder="YYYY-MM-DD"
                          placeholderTextColor={colors.textMuted}
                        />
                        <TouchableOpacity
                          style={styles.dtrFilterApplyBtn}
                          onPress={() => selectedDtrStudent && fetchStudentDtr(selectedDtrStudent)}
                        >
                          <Text style={styles.dtrFilterApplyBtnText}>Apply</Text>
                        </TouchableOpacity>
                      </View>
                    )}
                    {dtrPeriodType === 'month' && (
                      <>
                        <View style={styles.dtrFilterItem}>
                          <Text style={styles.dtrFilterLabel}>Month</Text>
                          <View style={styles.dtrPickerWrapper}>
                            <Picker
                              selectedValue={selectedDtrMonth}
                              onValueChange={(value) => {
                                setSelectedDtrMonth(value);
                                if (selectedDtrStudent) fetchStudentDtr(selectedDtrStudent, value, selectedDtrYear);
                              }}
                              style={styles.dtrPicker}
                            >
                              {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => (
                                <Picker.Item key={m} label={getMonthName(m)} value={m} />
                              ))}
                            </Picker>
                          </View>
                        </View>
                        <View style={styles.dtrFilterItem}>
                          <Text style={styles.dtrFilterLabel}>Year</Text>
                          <View style={styles.dtrPickerWrapper}>
                            <Picker
                              selectedValue={selectedDtrYear}
                              onValueChange={(value) => {
                                setSelectedDtrYear(value);
                                if (selectedDtrStudent) fetchStudentDtr(selectedDtrStudent, selectedDtrMonth, value);
                              }}
                              style={styles.dtrPicker}
                            >
                              {[2024, 2025, 2026, 2027].map(y => (
                                <Picker.Item key={y} label={y.toString()} value={y} />
                              ))}
                            </Picker>
                          </View>
                        </View>
                      </>
                    )}
                    {dtrPeriodType === 'year' && (
                      <View style={styles.dtrFilterItem}>
                        <Text style={styles.dtrFilterLabel}>Year</Text>
                        <View style={styles.dtrPickerWrapper}>
                          <Picker
                            selectedValue={selectedDtrYear}
                            onValueChange={(value) => {
                              setSelectedDtrYear(value);
                              if (selectedDtrStudent) fetchStudentDtr(selectedDtrStudent);
                            }}
                            style={styles.dtrPicker}
                          >
                            {[2024, 2025, 2026, 2027].map(y => (
                              <Picker.Item key={y} label={y.toString()} value={y} />
                            ))}
                          </Picker>
                        </View>
                      </View>
                    )}
                  </View>
                </View>

            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : dtrStudents.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="people-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No students with active contracts</Text>
                <Text style={styles.emptySubtext}>
                  Students will appear here after contracts are approved
                </Text>
              </View>
            ) : (
              dtrStudents.map((student) => (
                <View key={student.contract_id} style={styles.dtrStudentCard}>
                  <TouchableOpacity 
                    style={styles.dtrStudentHeader}
                    onPress={() => selectedDtrStudent?.contract_id === student.contract_id 
                      ? setSelectedDtrStudent(null) 
                      : fetchStudentDtr(student)}
                  >
                    <View style={styles.studentAvatar}>
                      <Ionicons name="person" size={24} color={colors.primary} />
                    </View>
                    <View style={styles.dtrStudentInfo}>
                      <Text style={styles.workingStudentName}>{student.student_name}</Text>
                      <Text style={styles.workingStudentEmail}>{student.job_title}</Text>
                      <View style={styles.dtrSummaryRow}>
                        <View style={styles.dtrSummaryItem}>
                          <Ionicons name="time-outline" size={14} color={colors.success} />
                          <Text style={styles.dtrSummaryText}>
                            {parseFloat(student.total_hours_worked || 0).toFixed(1)}h worked
                          </Text>
                        </View>
                        <View style={styles.dtrSummaryItem}>
                          <Ionicons name="calendar-outline" size={14} color={colors.primary} />
                          <Text style={styles.dtrSummaryText}>
                            {student.days_present || 0} days present
                          </Text>
                        </View>
                      </View>
                    </View>
                    <TouchableOpacity 
                      style={styles.addDtrBtn}
                      onPress={() => openDtrModal(student)}
                    >
                      <Ionicons name="add-circle" size={28} color={colors.accent} />
                    </TouchableOpacity>
                  </TouchableOpacity>

                  {/* Expanded DTR Records */}
                  {selectedDtrStudent?.contract_id === student.contract_id && (
                    <View style={styles.dtrRecordsSection}>
                      {loadingDtr ? (
                        <View style={styles.loadingDtr}>
                          <Ionicons name="hourglass-outline" size={24} color={colors.primary} />
                          <Text style={styles.loadingDtrText}>Loading records...</Text>
                        </View>
                      ) : (
                        <>
                          {dtrSummary && (
                            <View style={styles.dtrSummaryCard}>
                              <View style={styles.dtrSummaryStatItem}>
                                <Text style={styles.dtrSummaryStatNumber}>{parseFloat(dtrSummary.totalHours).toFixed(1)}</Text>
                                <Text style={styles.dtrSummaryStatLabel}>Total Hours</Text>
                              </View>
                              <View style={styles.dtrSummaryDivider} />
                              <View style={styles.dtrSummaryStatItem}>
                                <Text style={[styles.dtrSummaryStatNumber, { color: colors.success }]}>{dtrSummary.presentDays}</Text>
                                <Text style={styles.dtrSummaryStatLabel}>Present</Text>
                              </View>
                              <View style={styles.dtrSummaryDivider} />
                              <View style={styles.dtrSummaryStatItem}>
                                <Text style={[styles.dtrSummaryStatNumber, { color: colors.error }]}>{dtrSummary.absentDays}</Text>
                                <Text style={styles.dtrSummaryStatLabel}>Absent</Text>
                              </View>
                              <View style={styles.dtrSummaryDivider} />
                              <View style={styles.dtrSummaryStatItem}>
                                <Text style={[styles.dtrSummaryStatNumber, { color: colors.warning }]}>{dtrSummary.lateDays}</Text>
                                <Text style={styles.dtrSummaryStatLabel}>Late</Text>
                              </View>
                            </View>
                          )}

                          {dtrRecords.length === 0 ? (
                            <View style={styles.noDtrRecords}>
                              <Ionicons name="document-outline" size={32} color={colors.textMuted} />
                              <Text style={styles.noDtrText}>No records this month</Text>
                            </View>
                          ) : (
                            <View style={styles.dtrTable}>
                              {/* Table Header */}
                              <View style={styles.dtrTableHeader}>
                                <Text style={[styles.dtrHeaderCell, { flex: 1.2 }]}>Date</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1 }]}>In</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1 }]}>B out</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1 }]}>B in</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1 }]}>Out</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 0.8 }]}>Hrs</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1.5 }]}>Job Done</Text>
                                <Text style={[styles.dtrHeaderCell, { flex: 1, textAlign: 'center' }]}>Action</Text>
                              </View>
                              
                              {/* Table Rows */}
                              {dtrRecords.slice(0, 10).map((record) => (
                                <View key={record.id} style={styles.dtrTableRow}>
                                  <Text style={[styles.dtrCellDate, { flex: 1.2 }]}>
                                    {new Date(record.record_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                  </Text>
                                  
                                  <TouchableOpacity style={{ flex: 1 }} onPress={() => openEditDtrTime(record, 'time_in')}>
                                    <View style={styles.dtrTimeCell}>
                                      <Text style={[styles.dtrCellTime, { color: colors.success }]}>{record.time_in?.slice(0, 5) || '-'}</Text>
                                      <Ionicons name="pencil" size={8} color={colors.textMuted} />
                                    </View>
                                  </TouchableOpacity>
                                  
                                  <TouchableOpacity style={{ flex: 1 }} onPress={() => openEditDtrTime(record, 'break_out')}>
                                    <View style={styles.dtrTimeCell}>
                                      <Text style={[styles.dtrCellTime, { color: colors.warning }]}>{record.break_out?.slice(0, 5) || '-'}</Text>
                                      <Ionicons name="pencil" size={8} color={colors.textMuted} />
                                    </View>
                                  </TouchableOpacity>
                                  
                                  <TouchableOpacity style={{ flex: 1 }} onPress={() => openEditDtrTime(record, 'break_in')}>
                                    <View style={styles.dtrTimeCell}>
                                      <Text style={[styles.dtrCellTime, { color: colors.warning }]}>{record.break_in?.slice(0, 5) || '-'}</Text>
                                      <Ionicons name="pencil" size={8} color={colors.textMuted} />
                                    </View>
                                  </TouchableOpacity>
                                  
                                  <TouchableOpacity style={{ flex: 1 }} onPress={() => openEditDtrTime(record, 'time_out')}>
                                    <View style={styles.dtrTimeCell}>
                                      <Text style={[styles.dtrCellTime, { color: colors.error }]}>{record.time_out?.slice(0, 5) || '-'}</Text>
                                      <Ionicons name="pencil" size={8} color={colors.textMuted} />
                                    </View>
                                  </TouchableOpacity>
                                  
                                  <Text style={[styles.dtrCellHours, { flex: 0.8 }]}>{parseFloat(record.hours_worked || 0).toFixed(1)}</Text>
                                  
                                  <TouchableOpacity style={{ flex: 1.5 }} onPress={() => handleEditJobDone(record)}>
                                    <Text style={[styles.dtrCellJobDone, { color: record.job_done ? colors.text : colors.textMuted }]} numberOfLines={2}>
                                      {record.job_done || 'Tap to add...'}
                                    </Text>
                                  </TouchableOpacity>
                                  
                                  <View style={{ flex: 1, alignItems: 'center' }}>
                                    {record.approved_by ? (
                                      <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                                    ) : (
                                      <TouchableOpacity style={styles.dtrApproveBtn} onPress={() => handleApproveDtrRecord(record.id)}>
                                        <Text style={styles.dtrApproveBtnText}>Approve</Text>
                                      </TouchableOpacity>
                                    )}
                                  </View>
                                </View>
                              ))}
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  )}
                </View>
              ))
            )}
              </View>
            )}
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* RFID Assign Modal */}
      <Modal
        visible={showAssignRfidModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAssignRfidModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Assign RFID Card</Text>
              <TouchableOpacity onPress={() => { setShowAssignRfidModal(false); setNewRfidUid(""); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.rfidAssignContent}>
              <View style={styles.rfidAssignIcon}>
                <Ionicons name="card-outline" size={48} color={colors.primary} />
              </View>
              <Text style={styles.rfidAssignText}>
                Scan the RFID card or enter the UID manually
              </Text>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>RFID UID *</Text>
                <TextInput
                  style={styles.input}
                  value={newRfidUid}
                  onChangeText={setNewRfidUid}
                  placeholder="Scan card or enter UID..."
                  placeholderTextColor={colors.textMuted}
                  autoFocus={true}
                />
              </View>

              <View style={styles.rfidAssignButtons}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton]}
                  onPress={() => { setShowAssignRfidModal(false); setNewRfidUid(""); }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.button, styles.primaryButton]}
                  onPress={handleAssignRfidCard}
                >
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.primaryButtonText}>Assign Card</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit DTR Time Modal */}
      <Modal
        visible={showEditDtrModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowEditDtrModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: 300 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                Edit {editingDtrField === 'time_in' ? 'Time In' : editingDtrField === 'time_out' ? 'Time Out' : editingDtrField === 'break_out' ? 'Break Out' : 'Break In'}
              </Text>
              <TouchableOpacity onPress={() => {
                setShowEditDtrModal(false);
                setEditingDtrRecord(null);
                setEditingDtrField(null);
                setEditDtrTimeValue("");
              }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 20 }}>
              <Text style={styles.inputLabel}>
                {editingDtrField === 'time_in' ? 'Time In' : editingDtrField === 'time_out' ? 'Time Out' : editingDtrField === 'break_out' ? 'Break Out' : 'Break In'} *
              </Text>
              <TextInput
                style={styles.input}
                value={editDtrTimeValue}
                onChangeText={setEditDtrTimeValue}
                placeholder="HH:MM (e.g., 08:30)"
                placeholderTextColor={colors.textMuted}
                keyboardType="default"
              />
              <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
                Enter time in 24-hour format (e.g., 08:30 or 17:00)
              </Text>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton, { flex: 1 }]}
                  onPress={() => {
                    setShowEditDtrModal(false);
                    setEditingDtrRecord(null);
                    setEditingDtrField(null);
                    setEditDtrTimeValue("");
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.button, styles.primaryButton, { flex: 1 }]}
                  onPress={handleSaveEditDtrTime}
                >
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.primaryButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Job Done Edit Modal */}
      <Modal
        visible={showJobDoneModal}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowJobDoneModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: 400 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Job Done</Text>
              <TouchableOpacity onPress={() => {
                setShowJobDoneModal(false);
                setEditingJobDoneRecord(null);
                setJobDoneText("");
              }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={{ padding: 20 }}>
              {editingJobDoneRecord && (
                <View style={{ backgroundColor: colors.backgroundLight, padding: 12, borderRadius: 8, marginBottom: 16 }}>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    Date: {new Date(editingJobDoneRecord.record_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </Text>
                  <Text style={{ fontSize: 13, color: colors.textSecondary }}>
                    Hours: {parseFloat(editingJobDoneRecord.hours_worked || 0).toFixed(1)} hrs
                  </Text>
                </View>
              )}
              
              <Text style={styles.inputLabel}>What work was done? *</Text>
              <TextInput
                style={[styles.input, { minHeight: 100, textAlignVertical: 'top' }]}
                value={jobDoneText}
                onChangeText={setJobDoneText}
                placeholder="Describe the work completed on this day..."
                placeholderTextColor={colors.textMuted}
                multiline
              />
              <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
                This will be visible to the student in their Hours Worked tab
              </Text>

              <View style={{ flexDirection: 'row', gap: 12, marginTop: 20 }}>
                <TouchableOpacity 
                  style={[styles.button, styles.cancelButton, { flex: 1 }]}
                  onPress={() => {
                    setShowJobDoneModal(false);
                    setEditingJobDoneRecord(null);
                    setJobDoneText("");
                  }}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.button, styles.primaryButton, { flex: 1 }]}
                  onPress={handleSaveJobDone}
                >
                  <Ionicons name="checkmark" size={20} color="#fff" />
                  <Text style={styles.primaryButtonText}>Save</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* DTR Entry Modal */}
      <Modal
        visible={showDtrModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDtrModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Time Record</Text>
              <TouchableOpacity onPress={() => setShowDtrModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedDtrStudent && (
              <View style={styles.contractStudentInfo}>
                <View style={styles.contractStudentAvatar}>
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.contractStudentName}>{selectedDtrStudent.student_name}</Text>
                  <Text style={styles.contractJobTitle}>{selectedDtrStudent.job_title}</Text>
                </View>
              </View>
            )}

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Date *</Text>
                <TouchableOpacity 
                  style={styles.dtrPickerButton}
                  onPress={() => setShowDtrDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.dtrPickerText, !dtrDate && { color: colors.textMuted }]}>
                    {dtrDate ? new Date(dtrDate).toLocaleDateString('en-US', { 
                      weekday: 'short',
                      year: 'numeric', 
                      month: 'short', 
                      day: 'numeric' 
                    }) : 'Select Date'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Time In</Text>
                <TouchableOpacity 
                  style={styles.dtrPickerButton}
                  onPress={() => setShowDtrTimeInPicker(true)}
                >
                  <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.dtrPickerText, !dtrTimeIn && { color: colors.textMuted }]}>
                    {dtrTimeIn ? formatTime12Hour(dtrTimeIn) : 'Select Time In'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Time Out</Text>
                <TouchableOpacity 
                  style={styles.dtrPickerButton}
                  onPress={() => setShowDtrTimeOutPicker(true)}
                >
                  <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                  <Text style={[styles.dtrPickerText, !dtrTimeOut && { color: colors.textMuted }]}>
                    {dtrTimeOut ? formatTime12Hour(dtrTimeOut) : 'Select Time Out'}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Status</Text>
                <View style={styles.dtrStatusOptions}>
                  {['present', 'absent', 'late', 'half_day', 'excused'].map((status) => (
                    <TouchableOpacity
                      key={status}
                      style={[
                        styles.dtrStatusOption,
                        dtrStatus === status && styles.dtrStatusOptionActive
                      ]}
                      onPress={() => setDtrStatus(status)}
                    >
                      <Text style={[
                        styles.dtrStatusOptionText,
                        dtrStatus === status && styles.dtrStatusOptionTextActive
                      ]}>
                        {status.replace('_', ' ').charAt(0).toUpperCase() + status.replace('_', ' ').slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Remarks</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Optional notes..."
                  placeholderTextColor={colors.textMuted}
                  value={dtrRemarks}
                  onChangeText={setDtrRemarks}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowDtrModal(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSaveDtr}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.submitBtn}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Save Record</Text>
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
          <View style={styles.datePickerModal}>
            <View style={styles.datePickerHeader}>
              <Text style={styles.datePickerTitle}>Select Deadline</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.datePickerContent}>
              {Platform.OS === 'web' ? (
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  style={{
                    width: '100%',
                    maxWidth: '100%',
                    padding: 16,
                    fontSize: 16,
                    borderRadius: 12,
                    border: `2px solid ${colors.border}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    cursor: 'pointer',
                    boxSizing: 'border-box',
                  }}
                  min={new Date().toISOString().split('T')[0]}
                />
              ) : (
                <TextInput
                  style={styles.dateInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={deadline}
                  onChangeText={setDeadline}
                />
              )}
              
              <View style={styles.quickDateButtons}>
                <Text style={styles.quickDateLabel}>Quick select:</Text>
                <View style={styles.quickDateRow}>
                  <TouchableOpacity 
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 7);
                      setDeadline(date.toISOString().split('T')[0]);
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>1 Week</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const date = new Date();
                      date.setDate(date.getDate() + 14);
                      setDeadline(date.toISOString().split('T')[0]);
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>2 Weeks</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.quickDateBtn}
                    onPress={() => {
                      const date = new Date();
                      date.setMonth(date.getMonth() + 1);
                      setDeadline(date.toISOString().split('T')[0]);
                    }}
                  >
                    <Text style={styles.quickDateBtnText}>1 Month</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            
            <View style={styles.datePickerButtons}>
              <TouchableOpacity 
                style={styles.clearDateBtn}
                onPress={() => {
                  setDeadline('');
                  setShowDatePicker(false);
                }}
              >
                <Text style={styles.clearDateBtnText}>Clear</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.confirmDateBtn}
                >
                  <Text style={styles.confirmDateBtnText}>Confirm</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Endorsement Letter Modal */}
      <Modal
        visible={showLetterModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeLetterModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.letterModalContent}>
            <View style={styles.modalHeader}>
              <View style={styles.letterModalTitleRow}>
                <Ionicons name="mail" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Endorsement Letter</Text>
              </View>
              <TouchableOpacity onPress={closeLetterModal}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedApplication && (
              <View style={styles.letterStudentInfo}>
                <Text style={styles.letterStudentName}>{selectedApplication.student_name}</Text>
                <Text style={styles.letterJobTitle}>For: {selectedApplication.job_title}</Text>
              </View>
            )}
            
            {selectedLetter ? (
              <>
                <View style={styles.letterInfoRow}>
                  <Text style={styles.letterInfoLabel}>From:</Text>
                  <Text style={styles.letterInfoValue}>{selectedLetter.welfare_officer_name}</Text>
                </View>
                <View style={styles.letterInfoRow}>
                  <Text style={styles.letterInfoLabel}>Date:</Text>
                  <Text style={styles.letterInfoValue}>
                    {new Date(selectedLetter.created_at).toLocaleDateString()}
                  </Text>
                </View>
                
                <ScrollView style={styles.letterScrollView}>
                  <View style={styles.letterFullContent}>
                    <Text style={styles.letterFullText}>{selectedLetter.letter_content}</Text>
                  </View>
                </ScrollView>
              </>
            ) : (
              <View style={styles.noLetterModalContent}>
                <Ionicons name="document-outline" size={48} color={colors.textMuted} />
                <Text style={styles.noLetterModalText}>
                  This student was endorsed without a formal letter.
                </Text>
                <Text style={styles.noLetterModalSubtext}>
                  You can still create a contract for this student.
                </Text>
              </View>
            )}

            <View style={styles.letterModalButtons}>
              <TouchableOpacity style={styles.closeLetterBtn} onPress={closeLetterModal}>
                <Text style={styles.closeLetterBtnText}>Close</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                onPress={() => {
                  closeLetterModal();
                  openContractForm(selectedApplication);
                }}
              >
                <LinearGradient
                  colors={[colors.accent, colors.accentLight]}
                  style={styles.createContractModalBtn}
                >
                  <Ionicons name="document-text" size={18} color={colors.text} />
                  <Text style={styles.createContractModalBtnText}>Create Contract</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Confirmation Modal */}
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

      {/* Student Profile Modal */}
      <Modal
        visible={showStudentProfileModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeStudentProfileModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="person-circle" size={28} color={colors.primary} />
                <Text style={styles.modalTitle}>Student Profile</Text>
              </View>
              <TouchableOpacity onPress={closeStudentProfileModal}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {loadingStudentProfile ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={{ marginTop: 16, color: colors.textSecondary }}>Loading profile...</Text>
              </View>
            ) : selectedStudentProfile ? (
              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                {/* Basic Info Section */}
                <View style={styles.profileSection}>
                  <View style={styles.profileHeader}>
                    <View style={styles.profileAvatarLarge}>
                      <Ionicons name="person" size={40} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.profileNameLarge}>{selectedStudentProfile.user?.full_name || 'N/A'}</Text>
                      <Text style={styles.profileEmailText}>{selectedStudentProfile.user?.email || 'N/A'}</Text>
                      {selectedStudentProfile.profile?.student_id && (
                        <Text style={styles.profileStudentId}>ID: {selectedStudentProfile.profile.student_id}</Text>
                      )}
                    </View>
                  </View>
                </View>

                {/* Contact Information */}
                <View style={styles.profileSection}>
                  <Text style={styles.profileSectionTitle}>
                    <Ionicons name="call-outline" size={16} /> Contact Information
                  </Text>
                  <View style={styles.profileInfoRow}>
                    <Ionicons name="mail-outline" size={18} color={colors.textSecondary} />
                    <Text style={styles.profileInfoText}>{selectedStudentProfile.user?.email || 'Not provided'}</Text>
                  </View>
                  {selectedStudentProfile.profile?.phone && (
                    <View style={styles.profileInfoRow}>
                      <Ionicons name="call-outline" size={18} color={colors.textSecondary} />
                      <Text style={styles.profileInfoText}>{selectedStudentProfile.profile.phone}</Text>
                    </View>
                  )}
                </View>

                {/* Academic Information */}
                {selectedStudentProfile.profile && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="school-outline" size={16} /> Academic Information
                    </Text>
                    {selectedStudentProfile.profile.major && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="book-outline" size={18} color={colors.textSecondary} />
                        <Text style={styles.profileInfoText}>Major: {selectedStudentProfile.profile.major}</Text>
                      </View>
                    )}
                    {selectedStudentProfile.profile.graduation_year && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="calendar-outline" size={18} color={colors.textSecondary} />
                        <Text style={styles.profileInfoText}>Graduation: {selectedStudentProfile.profile.graduation_year}</Text>
                      </View>
                    )}
                    {selectedStudentProfile.profile.gpa && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="ribbon-outline" size={18} color={colors.textSecondary} />
                        <Text style={styles.profileInfoText}>GPA: {selectedStudentProfile.profile.gpa}</Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Bio */}
                {selectedStudentProfile.profile?.bio && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="person-outline" size={16} /> About
                    </Text>
                    <Text style={styles.profileBioText}>{selectedStudentProfile.profile.bio}</Text>
                  </View>
                )}

                {/* Skills */}
                {selectedStudentProfile.profile?.skills && selectedStudentProfile.profile.skills.length > 0 && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="construct-outline" size={16} /> Skills
                    </Text>
                    <View style={styles.skillsContainer}>
                      {selectedStudentProfile.profile.skills.map((skill, idx) => (
                        <View key={idx} style={styles.skillTag}>
                          <Text style={styles.skillTagText}>{skill}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Application History */}
                {selectedStudentProfile.applicationHistory && selectedStudentProfile.applicationHistory.length > 0 && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="document-text-outline" size={16} /> Application History
                    </Text>
                    {selectedStudentProfile.applicationHistory.map((app, idx) => (
                      <View key={idx} style={styles.historyItem}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.historyJobTitle}>{app.job_title}</Text>
                          <Text style={styles.historyDepartment}>{app.department}</Text>
                          <Text style={styles.historyDate}>
                            {new Date(app.applied_at).toLocaleDateString()}
                          </Text>
                        </View>
                        <View style={[styles.historyStatusBadge, {
                          backgroundColor: app.status === 'approved' ? '#E8F5E9' :
                            app.status === 'endorsed' ? '#E3F2FD' :
                            app.status === 'rejected' ? '#FFEBEE' : '#FFF8E1'
                        }]}>
                          <Text style={[styles.historyStatusText, {
                            color: app.status === 'approved' ? colors.success :
                              app.status === 'endorsed' ? colors.primary :
                              app.status === 'rejected' ? colors.error : colors.warning
                          }]}>
                            {app.status.charAt(0).toUpperCase() + app.status.slice(1)}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Active Contracts */}
                {selectedStudentProfile.activeContracts && selectedStudentProfile.activeContracts.length > 0 && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="briefcase-outline" size={16} /> Current Work Assignments
                    </Text>
                    {selectedStudentProfile.activeContracts.map((contract, idx) => (
                      <View key={idx} style={styles.contractHistoryItem}>
                        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.historyJobTitle}>{contract.job_title}</Text>
                          <Text style={styles.historyDepartment}>{contract.department}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* Social Links */}
                {selectedStudentProfile.profile && (selectedStudentProfile.profile.linkedin || selectedStudentProfile.profile.github || selectedStudentProfile.profile.portfolio) && (
                  <View style={styles.profileSection}>
                    <Text style={styles.profileSectionTitle}>
                      <Ionicons name="link-outline" size={16} /> Links
                    </Text>
                    {selectedStudentProfile.profile.linkedin && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="logo-linkedin" size={18} color="#0077B5" />
                        <Text style={[styles.profileInfoText, { color: colors.primary }]}>
                          {selectedStudentProfile.profile.linkedin}
                        </Text>
                      </View>
                    )}
                    {selectedStudentProfile.profile.github && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="logo-github" size={18} color="#333" />
                        <Text style={[styles.profileInfoText, { color: colors.primary }]}>
                          {selectedStudentProfile.profile.github}
                        </Text>
                      </View>
                    )}
                    {selectedStudentProfile.profile.portfolio && (
                      <View style={styles.profileInfoRow}>
                        <Ionicons name="globe-outline" size={18} color={colors.primary} />
                        <Text style={[styles.profileInfoText, { color: colors.primary }]}>
                          {selectedStudentProfile.profile.portfolio}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </ScrollView>
            ) : (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
                <Text style={{ marginTop: 16, color: colors.textSecondary }}>Failed to load profile</Text>
              </View>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.closeLetterBtn} onPress={closeStudentProfileModal}>
                <Text style={styles.closeLetterBtnText}>Close</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Contract Creation Modal with E-Signature */}
      <Modal
        visible={showContractForm}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowContractForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '95%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Ionicons name="document-text" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Create Work Contract</Text>
              </View>
              <TouchableOpacity onPress={() => { setShowContractForm(false); clearSignature(); }}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedApplication && (
              <View style={styles.contractStudentInfo}>
                <View style={styles.contractStudentAvatar}>
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.contractStudentName}>{selectedApplication.student_name}</Text>
                  <Text style={styles.contractJobTitle}>Position: {selectedApplication.job_title || selectedJob?.title}</Text>
                </View>
              </View>
            )}

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              {/* Job Title Display */}
              <View style={styles.contractInfoBox}>
                <Ionicons name="briefcase" size={20} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.contractInfoLabel}>Job Title</Text>
                  <Text style={styles.contractInfoValue}>{selectedApplication?.job_title || selectedJob?.title}</Text>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Work Description *</Text>
                <Text style={styles.inputHelper}>Describe the duties and responsibilities</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Describe what the student will be doing in this position..."
                  placeholderTextColor={colors.textMuted}
                  value={contractTasks}
                  onChangeText={setContractTasks}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Work Schedule *</Text>
                <Text style={styles.inputHelper}>Specify the days and time for work</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. Monday to Friday, 8:00 AM - 12:00 PM"
                  placeholderTextColor={colors.textMuted}
                  value={contractWorkSchedule}
                  onChangeText={setContractWorkSchedule}
                  multiline
                  numberOfLines={2}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Required Work Hours (per week) *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 20"
                  placeholderTextColor={colors.textMuted}
                  value={requiredWorkAmount}
                  onChangeText={setRequiredWorkAmount}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Additional Notes (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Any additional terms or notes..."
                  placeholderTextColor={colors.textMuted}
                  value={contractJobDescription}
                  onChangeText={setContractJobDescription}
                  multiline
                  numberOfLines={3}
                />
              </View>

              {/* E-Signature Section - Checkbox Confirmation */}
              <View style={styles.signatureSection}>
                <View style={styles.signatureHeader}>
                  <Ionicons name="checkbox" size={20} color={colors.primary} />
                  <Text style={styles.signatureSectionTitle}>Supervisor E-Signature *</Text>
                </View>
                <Text style={styles.signatureHelper}>
                  Check the box below to authorize this contract
                </Text>
                
                <TouchableOpacity 
                  style={styles.signatureCheckboxContainer}
                  onPress={() => {
                    if (supervisorSignature) {
                      setSupervisorSignature(null);
                    } else {
                      // Generate signature confirmation with supervisor name and timestamp
                      const timestamp = new Date().toISOString();
                      const signatureName = userProfile?.full_name || user?.email || 'Supervisor';
                      setSupervisorSignature(`confirmed:${signatureName}:${timestamp}`);
                    }
                  }}
                >
                  <View style={[
                    styles.signatureCheckbox,
                    supervisorSignature && styles.signatureCheckboxChecked
                  ]}>
                    {supervisorSignature && (
                      <Ionicons name="checkmark" size={18} color="#fff" />
                    )}
                  </View>
                  <View style={styles.signatureCheckboxTextContainer}>
                    <Text style={styles.signatureCheckboxLabel}>
                      I, <Text style={{ fontWeight: 'bold', color: colors.primary }}>{userProfile?.full_name || user?.email}</Text>, hereby authorize and confirm this work contract.
                    </Text>
                    <Text style={styles.signatureCheckboxSubtext}>
                      By checking this box, I acknowledge that I have reviewed all contract details and approve this student for the position.
                    </Text>
                  </View>
                </TouchableOpacity>

                {supervisorSignature && (
                  <View style={styles.signatureConfirmation}>
                    <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                    <Text style={styles.signatureConfirmationText}>
                      Authorized by: {userProfile?.full_name || user?.email} on {new Date().toLocaleDateString()}
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelBtn} 
                onPress={() => { setShowContractForm(false); clearSignature(); }}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleCreateContractWithSignature}
                disabled={creatingContract}
              >
                <LinearGradient
                  colors={creatingContract ? [colors.textMuted, colors.textMuted] : [colors.primary, colors.primaryLight]}
                  style={styles.submitBtn}
                >
                  {creatingContract ? (
                    <Ionicons name="hourglass-outline" size={18} color="#fff" />
                  ) : (
                    <Ionicons name="document-text" size={18} color="#fff" />
                  )}
                  <Text style={styles.submitBtnText}>
                    {creatingContract ? 'Creating...' : 'Create & Send to DSF'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DTR Date Picker Modal */}
      <Modal
        visible={showDtrDatePicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDtrDatePicker(false)}
        statusBarTranslucent={true}
      >
        <View style={styles.dtrPickerModalOverlay}>
          <View style={styles.dtrPickerModalBox}>
            <View style={styles.pickerHeader}>
              <Ionicons name="calendar" size={24} color={colors.primary} />
              <Text style={styles.pickerTitle}>Select Date</Text>
              <TouchableOpacity onPress={() => setShowDtrDatePicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.pickerBody}>
              {Platform.OS === 'web' ? (
                <input
                  type="date"
                  value={toLocalDateString(selectedDtrDate)}
                  onChange={(e) => setSelectedDtrDate(new Date(e.target.value))}
                  style={{
                    width: '100%',
                    padding: 14,
                    fontSize: 16,
                    borderRadius: 10,
                    border: `2px solid ${colors.primary}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    cursor: 'pointer',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              ) : (
                <View style={styles.nativeDatePicker}>
                  <Text style={styles.selectedDateText}>
                    {selectedDtrDate.toLocaleDateString('en-US', { 
                      weekday: 'long',
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </Text>
                </View>
              )}
              
              {/* Quick date options */}
              <View style={styles.quickOptionsContainer}>
                <Text style={styles.quickOptionsLabel}>Quick Select:</Text>
                <View style={styles.quickOptionsRow}>
                  <TouchableOpacity 
                    style={styles.quickOptionBtn}
                    onPress={() => setSelectedDtrDate(new Date())}
                  >
                    <Text style={styles.quickOptionText}>Today</Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.quickOptionBtn}
                    onPress={() => {
                      const yesterday = new Date();
                      yesterday.setDate(yesterday.getDate() - 1);
                      setSelectedDtrDate(yesterday);
                    }}
                  >
                    <Text style={styles.quickOptionText}>Yesterday</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
            
            <View style={styles.pickerButtons}>
              <TouchableOpacity 
                style={styles.pickerCancelBtn} 
                onPress={() => setShowDtrDatePicker(false)}
              >
                <Text style={styles.pickerCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirmDtrDate}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.pickerConfirmBtn}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.pickerConfirmBtnText}>Confirm</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DTR Time In Picker Modal */}
      <Modal
        visible={showDtrTimeInPicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDtrTimeInPicker(false)}
        statusBarTranslucent={true}
      >
        <View style={styles.dtrPickerModalOverlay}>
          <View style={styles.dtrPickerModalBox}>
            <View style={styles.pickerHeader}>
              <Ionicons name="time" size={24} color={colors.success} />
              <Text style={styles.pickerTitle}>Time In</Text>
              <TouchableOpacity onPress={() => setShowDtrTimeInPicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.pickerBody}>
              {Platform.OS === 'web' ? (
                <input
                  type="time"
                  value={selectedTimeIn}
                  onChange={(e) => setSelectedTimeIn(e.target.value)}
                  style={{
                    width: '100%',
                    padding: 14,
                    fontSize: 20,
                    borderRadius: 10,
                    border: `2px solid ${colors.success}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    cursor: 'pointer',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              ) : (
                <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                  {timeOptions.map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeOption,
                        selectedTimeIn === time && styles.timeOptionSelected
                      ]}
                      onPress={() => setSelectedTimeIn(time)}
                    >
                      <Text style={[
                        styles.timeOptionText,
                        selectedTimeIn === time && styles.timeOptionTextSelected
                      ]}>
                        {formatTime12Hour(time)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              
              <View style={styles.selectedTimeDisplay}>
                <Ionicons name="log-in-outline" size={20} color={colors.success} />
                <Text style={styles.selectedTimeText}>
                  {selectedTimeIn ? formatTime12Hour(selectedTimeIn) : '--:--'}
                </Text>
              </View>
            </View>
            
            <View style={styles.pickerButtons}>
              <TouchableOpacity 
                style={styles.pickerCancelBtn} 
                onPress={() => setShowDtrTimeInPicker(false)}
              >
                <Text style={styles.pickerCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirmTimeIn}>
                <LinearGradient
                  colors={[colors.success, '#4CAF50']}
                  style={styles.pickerConfirmBtn}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.pickerConfirmBtnText}>Set Time In</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DTR Time Out Picker Modal */}
      <Modal
        visible={showDtrTimeOutPicker}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setShowDtrTimeOutPicker(false)}
        statusBarTranslucent={true}
      >
        <View style={styles.dtrPickerModalOverlay}>
          <View style={styles.dtrPickerModalBox}>
            <View style={styles.pickerHeader}>
              <Ionicons name="time" size={24} color={colors.error} />
              <Text style={styles.pickerTitle}>Time Out</Text>
              <TouchableOpacity onPress={() => setShowDtrTimeOutPicker(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.pickerBody}>
              {Platform.OS === 'web' ? (
                <input
                  type="time"
                  value={selectedTimeOut}
                  onChange={(e) => setSelectedTimeOut(e.target.value)}
                  style={{
                    width: '100%',
                    padding: 14,
                    fontSize: 20,
                    borderRadius: 10,
                    border: `2px solid ${colors.error}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    cursor: 'pointer',
                    textAlign: 'center',
                    boxSizing: 'border-box',
                    outline: 'none',
                  }}
                />
              ) : (
                <ScrollView style={styles.timePickerScroll} showsVerticalScrollIndicator={false}>
                  {timeOptions.map((time) => (
                    <TouchableOpacity
                      key={time}
                      style={[
                        styles.timeOption,
                        selectedTimeOut === time && styles.timeOptionSelectedOut
                      ]}
                      onPress={() => setSelectedTimeOut(time)}
                    >
                      <Text style={[
                        styles.timeOptionText,
                        selectedTimeOut === time && styles.timeOptionTextSelected
                      ]}>
                        {formatTime12Hour(time)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
              
              <View style={styles.selectedTimeDisplay}>
                <Ionicons name="log-out-outline" size={20} color={colors.error} />
                <Text style={[styles.selectedTimeText, { color: colors.error }]}>
                  {selectedTimeOut ? formatTime12Hour(selectedTimeOut) : '--:--'}
                </Text>
              </View>
            </View>
            
            <View style={styles.pickerButtons}>
              <TouchableOpacity 
                style={styles.pickerCancelBtn} 
                onPress={() => setShowDtrTimeOutPicker(false)}
              >
                <Text style={styles.pickerCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirmTimeOut}>
                <LinearGradient
                  colors={[colors.error, '#EF5350']}
                  style={styles.pickerConfirmBtn}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.pickerConfirmBtnText}>Set Time Out</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Contract Request Decision Modal */}
      <Modal
        visible={showContractRequestModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowContractRequestModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%', maxWidth: 600 }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons 
                  name={selectedContractRequest?.request_type === 'renewal' ? 'refresh' : selectedContractRequest?.request_type === 'transfer' ? 'swap-horizontal' : 'stop-circle'} 
                  size={24} 
                  color={selectedContractRequest ? getRequestTypeColor(selectedContractRequest.request_type) : colors.primary} 
                />
                <Text style={styles.modalTitle}>
                  {selectedContractRequest ? getRequestTypeLabel(selectedContractRequest.request_type) : 'Contract Request'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowContractRequestModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {selectedContractRequest && (
              <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
                {/* Student Information */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="person-outline" size={16} /> Student Information
                  </Text>
                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Name</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.student_name}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Student ID</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.student_number || 'N/A'}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Email</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.student_email}</Text>
                    </View>
                  </View>
                </View>

                {/* Current Contract Information */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="document-text-outline" size={16} /> Current Contract
                  </Text>
                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Position</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.job_title}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Department</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.department}</Text>
                    </View>
                    <View style={styles.infoItem}>
                      <Text style={styles.infoLabel}>Working Hours</Text>
                      <Text style={styles.infoValue}>{selectedContractRequest.working_hours} hrs/week</Text>
                    </View>
                  </View>
                </View>

                {/* Request Details */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="list-outline" size={16} /> Request Details
                  </Text>
                  
                  {selectedContractRequest.request_type === 'renewal' && (
                    <View style={styles.infoGrid}>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Requested Semester</Text>
                        <Text style={styles.infoValue}>{selectedContractRequest.renewal_semester}</Text>
                      </View>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>School Year</Text>
                        <Text style={styles.infoValue}>{selectedContractRequest.renewal_school_year}</Text>
                      </View>
                      {selectedContractRequest.preferred_schedule && (
                        <View style={[styles.infoItem, { flex: 1 }]}>
                          <Text style={styles.infoLabel}>Preferred Schedule</Text>
                          <Text style={styles.infoValue}>{selectedContractRequest.preferred_schedule}</Text>
                        </View>
                      )}
                      {selectedContractRequest.updated_information && (
                        <View style={[styles.infoItem, { flex: 1 }]}>
                          <Text style={styles.infoLabel}>Updated Information</Text>
                          <Text style={styles.infoValue}>{selectedContractRequest.updated_information}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  {selectedContractRequest.request_type === 'transfer' && (
                    <View style={styles.infoGrid}>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Current Department</Text>
                        <Text style={styles.infoValue}>{selectedContractRequest.current_department}</Text>
                      </View>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Desired Department</Text>
                        <Text style={[styles.infoValue, { color: colors.primary, fontWeight: '600' }]}>
                          {selectedContractRequest.desired_department}
                        </Text>
                      </View>
                      <View style={[styles.infoItem, { flex: 1 }]}>
                        <Text style={styles.infoLabel}>Reason for Transfer</Text>
                        <Text style={styles.infoValue}>{selectedContractRequest.transfer_reason}</Text>
                      </View>
                    </View>
                  )}

                  {selectedContractRequest.request_type === 'stop' && (
                    <View style={styles.infoGrid}>
                      <View style={styles.infoItem}>
                        <Text style={styles.infoLabel}>Effective Date</Text>
                        <Text style={[styles.infoValue, { color: colors.error }]}>
                          {new Date(selectedContractRequest.effective_date).toLocaleDateString()}
                        </Text>
                      </View>
                      <View style={[styles.infoItem, { flex: 1 }]}>
                        <Text style={styles.infoLabel}>Reason for Stopping</Text>
                        <Text style={styles.infoValue}>{selectedContractRequest.stop_reason}</Text>
                      </View>
                    </View>
                  )}
                </View>

                {/* Welfare Review Notes */}
                {selectedContractRequest.welfare_notes && (
                  <View style={[styles.modalSection, { backgroundColor: colors.backgroundLight, borderRadius: 10 }]}>
                    <Text style={styles.sectionLabel}>
                      <Ionicons name="chatbubble-ellipses" size={16} /> Welfare Notes
                    </Text>
                    <Text style={{ fontSize: 14, color: colors.text, lineHeight: 20 }}>
                      {selectedContractRequest.welfare_notes}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textMuted, marginTop: 8 }}>
                      By: {selectedContractRequest.welfare_reviewer_name} on {new Date(selectedContractRequest.welfare_reviewed_at).toLocaleDateString()}
                    </Text>
                  </View>
                )}

                {/* Decision Notes */}
                <View style={styles.modalSection}>
                  <Text style={styles.sectionLabel}>
                    <Ionicons name="create-outline" size={16} /> Your Decision Notes (Optional)
                  </Text>
                  <TextInput
                    style={[styles.input, { minHeight: 80 }]}
                    placeholder="Add any notes for this decision..."
                    placeholderTextColor={colors.textMuted}
                    value={contractRequestNotes}
                    onChangeText={setContractRequestNotes}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </ScrollView>
            )}

            {/* Action Buttons */}
            <View style={{ flexDirection: 'row', gap: 10, padding: 16 }}>
              <TouchableOpacity
                style={[styles.rejectButton, { flex: 1 }]}
                onPress={() => handleContractRequestDecision('reject')}
                disabled={processingContractRequest}
              >
                {processingContractRequest ? (
                  <Ionicons name="hourglass-outline" size={20} color="#fff" />
                ) : (
                  <>
                    <Ionicons name="close-circle" size={18} color="#fff" />
                    <Text style={styles.rejectButtonText}>Reject</Text>
                  </>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.approveButton, { flex: 2 }]}
                onPress={() => handleContractRequestDecision('approve')}
                disabled={processingContractRequest}
              >
                {processingContractRequest ? (
                  <Ionicons name="hourglass-outline" size={20} color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#fff" />
                    <Text style={styles.approveButtonText}>Approve</Text>
                  </>
                )}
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
    </View>
  );
};

export default WorkSupervisorDashboard;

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
    gap: 8,
  },
  activeTab: {
    backgroundColor: colors.backgroundLight,
  },
  tabText: {
    fontSize: 14,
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
  tabBadgeActive: {
    backgroundColor: colors.primary,
  },
  tabBadgeText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  tabBadgeTextActive: {
    color: '#fff',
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
  formCard: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
    marginBottom: 4,
  },
  formSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 15,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  inputHelper: {
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 8,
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
    height: 100,
    textAlignVertical: 'top',
  },
  textAreaLarge: {
    height: 130,
    textAlignVertical: 'top',
  },
  inputRowGroup: {
    flexDirection: 'row',
  },
  // Job Analysis Styles
  jobAnalysisSection: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 16,
    padding: 16,
    marginTop: 15,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
  },
  jobAnalysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  jobAnalysisTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
    flex: 1,
  },
  requiredBadge: {
    backgroundColor: colors.error,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    overflow: 'hidden',
  },
  jobAnalysisSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
    lineHeight: 18,
  },
  formButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  cancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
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
    color: '#fff',
    fontWeight: '600',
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
    paddingHorizontal: 20,
  },
  jobCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  jobCardTouchable: {
    padding: 16,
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
    justifyContent: 'space-between',
    gap: 20,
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
  tapToExpand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  tapToExpandText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  applicationsSection: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.backgroundLight,
    padding: 16,
  },
  applicationsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  applicationsSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  loadingApps: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingAppsText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  noAppsContainer: {
    alignItems: 'center',
    padding: 20,
  },
  noAppsText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
  },
  endorsedCountBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E8F5E9',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  endorsedCountText: {
    fontSize: 13,
    color: colors.success,
    fontWeight: '600',
  },
  applicationItem: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  endorsedApplicationItem: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  applicationItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appStudentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  appStudentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  appStudentName: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  appStudentEmail: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  appStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  appStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  endorsedActions: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  endorsementInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  endorsementInfoText: {
    fontSize: 13,
    color: colors.primary,
    fontStyle: 'italic',
  },
  endorsedButtonRow: {
    flexDirection: 'row',
    gap: 10,
  },
  viewLetterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.background,
  },
  viewLetterBtnText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  createContractSmallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  createContractSmallBtnText: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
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
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
  },
  modalForm: {
    maxHeight: 400,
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
  contractStudentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 15,
    gap: 12,
  },
  contractStudentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contractStudentName: {
    fontSize: 15,
    fontWeight: 'bold',
    color: colors.text,
  },
  contractJobTitle: {
    fontSize: 13,
    color: colors.primary,
  },
  letterModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 500,
    maxHeight: '85%',
  },
  letterModalTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  letterStudentInfo: {
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 12,
    marginBottom: 15,
  },
  letterStudentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  letterJobTitle: {
    fontSize: 13,
    color: colors.primary,
    marginTop: 2,
  },
  letterInfoRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  letterInfoLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
    width: 50,
  },
  letterInfoValue: {
    fontSize: 13,
    color: colors.text,
    flex: 1,
  },
  letterScrollView: {
    marginTop: 10,
    maxHeight: 300,
  },
  letterFullContent: {
    backgroundColor: '#FFFEF5',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  letterFullText: {
    fontSize: 15,
    color: colors.text,
    lineHeight: 24,
  },
  noLetterModalContent: {
    alignItems: 'center',
    padding: 30,
  },
  noLetterModalText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 15,
  },
  noLetterModalSubtext: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
  },
  letterModalButtons: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  closeLetterBtn: {
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
  },
  closeLetterBtnText: {
    color: colors.textSecondary,
    fontWeight: '600',
    fontSize: 14,
  },
  createContractModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  createContractModalBtnText: {
    color: colors.text,
    fontWeight: '600',
    fontSize: 14,
  },
  workingStudentCard: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: colors.background,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  workingStudentGradient: {
    padding: 16,
  },
  workingStudentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  workingStudentInfo: {
    flex: 1,
  },
  workingStudentName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  workingStudentEmail: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  workingStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 4,
  },
  workingStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  workingStudentDetails: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  workingDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  workingDetailText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
  },
  // Date Picker Styles
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  datePickerText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  datePickerModal: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 500,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  datePickerContent: {
    marginBottom: 20,
  },
  dateInput: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 16,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    textAlign: 'center',
  },
  quickDateButtons: {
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
  datePickerButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  clearDateBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  clearDateBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  confirmDateBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
  },
  confirmDateBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  // DTR Styles
  dtrFilterContainer: {
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrPeriodTypeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  dtrPeriodTypeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrPeriodTypeBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dtrPeriodTypeBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  dtrPeriodTypeBtnTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  dtrFilterRow: {
    flexDirection: 'row',
    gap: 15,
    flexWrap: 'wrap',
  },
  dtrFilterItem: {
    flex: 1,
    minWidth: 120,
  },
  dtrDateInput: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  dtrFilterApplyBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  dtrFilterApplyBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  dtrFilterLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 6,
  },
  dtrPickerWrapper: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  dtrPicker: {
    height: 42,
    color: colors.text,
  },
  dtrStudentCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrStudentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  dtrStudentInfo: {
    flex: 1,
  },
  dtrSummaryRow: {
    flexDirection: 'row',
    marginTop: 6,
    gap: 16,
  },
  dtrSummaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dtrSummaryText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  addDtrBtn: {
    padding: 4,
  },
  dtrRecordsSection: {
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  loadingDtr: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 10,
  },
  loadingDtrText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  dtrSummaryCard: {
    flexDirection: 'row',
    backgroundColor: colors.background,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrSummaryStatItem: {
    alignItems: 'center',
  },
  dtrSummaryStatNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
  },
  dtrSummaryStatLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dtrSummaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: colors.border,
  },
  noDtrRecords: {
    alignItems: 'center',
    padding: 20,
  },
  noDtrText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
  },
  dtrTable: {
    backgroundColor: colors.background,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrTableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  dtrHeaderCell: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'left',
  },
  dtrTableHeaderText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  dtrTableRow: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  dtrCellDate: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  dtrTimeCell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dtrCellTime: {
    fontSize: 12,
    fontWeight: '600',
  },
  dtrCellHours: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  dtrCellJobDone: {
    fontSize: 12,
  },
  dtrTableCell: {
    fontSize: 11,
    color: colors.text,
  },
  dtrEditableCell: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: 4,
    borderRadius: 4,
    backgroundColor: colors.backgroundLight,
  },
  dtrApproveBtn: {
    backgroundColor: colors.success,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 6,
  },
  dtrApproveBtnText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  dtrApprovedBadge: {
    backgroundColor: '#E8F5E9',
    padding: 4,
    borderRadius: 12,
  },
  dtrStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dtrStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dtrStatusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dtrStatusOption: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.backgroundLight,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrStatusOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dtrStatusOptionText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  dtrStatusOptionTextActive: {
    color: '#fff',
  },
  // DTR Picker Button Styles
  dtrPickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  dtrPickerText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  // Picker Modal Styles
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  pickerModalContent: {
    backgroundColor: colors.background,
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    maxHeight: '80%',
  },
  // DTR Picker Modal Styles - these appear on top of other modals
  dtrPickerModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  dtrPickerModalBox: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 20,
    width: '90%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 24,
    overflow: 'hidden',
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 10,
  },
  pickerTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  pickerBody: {
    marginBottom: 20,
  },
  nativeDatePicker: {
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  selectedDateText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  quickOptionsContainer: {
    marginTop: 20,
  },
  quickOptionsLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 10,
    fontWeight: '500',
  },
  quickOptionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickOptionBtn: {
    flex: 1,
    backgroundColor: colors.backgroundLight,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickOptionText: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
  },
  timePickerScroll: {
    maxHeight: 200,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    marginBottom: 15,
  },
  timeOption: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: 'center',
  },
  timeOptionSelected: {
    backgroundColor: colors.success + '20',
  },
  timeOptionSelectedOut: {
    backgroundColor: colors.error + '20',
  },
  timeOptionText: {
    fontSize: 16,
    color: colors.text,
  },
  timeOptionTextSelected: {
    fontWeight: 'bold',
    color: colors.primary,
  },
  selectedTimeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: colors.border,
  },
  selectedTimeText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.success,
  },
  pickerButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pickerCancelBtn: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickerCancelBtnText: {
    fontSize: 14,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  pickerConfirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  pickerConfirmBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '600',
  },
  // =====================================================
  // RFID SCANNING STYLES
  // =====================================================
  dtrModeToggle: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dtrModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  dtrModeButtonActive: {
    backgroundColor: colors.primary,
  },
  dtrModeButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.primary,
  },
  dtrModeButtonTextActive: {
    color: '#fff',
  },
  rfidContainer: {
    gap: 20,
  },
  rfidScannerCard: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 24,
    borderWidth: 2,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  rfidScannerHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  rfidScannerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.text,
    marginTop: 12,
  },
  rfidScannerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  rfidInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  rfidInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
    outlineWidth: 0,
  },
  rfidProcessing: {
    padding: 4,
  },
  rfidResultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    width: '100%',
    maxWidth: 400,
    gap: 16,
  },
  rfidResultInfo: {
    flex: 1,
  },
  rfidResultType: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  rfidResultName: {
    fontSize: 16,
    color: colors.text,
    fontWeight: '500',
    marginTop: 4,
  },
  rfidResultMessage: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rfidResultTime: {
    fontSize: 14,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  rfidTodaySection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rfidTodayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  rfidTodayTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    flex: 1,
  },
  rfidTodayDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  rfidEmptyState: {
    alignItems: 'center',
    padding: 30,
  },
  rfidEmptyText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
  },
  rfidEmptySubtext: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
  },
  rfidTodayTable: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  rfidTableHeader: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    padding: 12,
    gap: 4,
  },
  rfidTableHeaderText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  rfidTableRow: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 4,
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  rfidTableCell: {
    alignItems: 'center',
  },
  rfidTableStudentName: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  rfidTableCellText: {
    fontSize: 12,
    color: colors.text,
    textAlign: 'center',
  },
  rfidHistorySection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rfidHistoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  rfidHistoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  rfidHistoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderLeftWidth: 3,
    backgroundColor: colors.backgroundLight,
    borderRadius: 8,
    marginBottom: 8,
    gap: 10,
  },
  rfidHistoryInfo: {
    flex: 1,
  },
  rfidHistoryName: {
    fontSize: 13,
    fontWeight: '500',
    color: colors.text,
  },
  rfidHistoryType: {
    fontSize: 11,
    color: colors.textSecondary,
  },
  rfidHistoryTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  rfidManagementSection: {
    backgroundColor: colors.background,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rfidManagementHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  rfidManagementTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  rfidManagementSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  rfidStudentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: colors.backgroundLight,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  rfidStudentAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  rfidStudentInfo: {
    flex: 1,
  },
  rfidStudentName: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  rfidStudentJob: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rfidStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  rfidStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  rfidAssignContent: {
    alignItems: 'center',
    padding: 20,
  },
  rfidAssignIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  rfidAssignText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  rfidAssignButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    width: '100%',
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
  welfareNotesBox: {
    backgroundColor: colors.backgroundLight,
    padding: 10,
    borderRadius: 8,
    marginTop: 8,
  },
  welfareNotesLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  welfareNotesText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 18,
  },
  rejectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.error,
    gap: 6,
  },
  rejectButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  approveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: colors.success,
    gap: 6,
  },
  approveButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundLight,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 10,
    alignItems: 'flex-start',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  infoItem: {
    minWidth: 140,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: colors.text,
    fontWeight: '500',
  },
  // Student Profile Styles
  viewProfileHint: {
    fontSize: 11,
    color: colors.primary,
    marginTop: 2,
    fontStyle: 'italic',
  },
  viewProfileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  viewProfileButtonText: {
    flex: 1,
    fontSize: 14,
    color: colors.primary,
    fontWeight: '500',
  },
  profileSection: {
    backgroundColor: colors.background,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  profileAvatarLarge: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  profileNameLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  profileEmailText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  profileStudentId: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
    marginTop: 4,
  },
  profileSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  profileInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  profileInfoText: {
    fontSize: 14,
    color: colors.text,
    flex: 1,
  },
  profileBioText: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillTag: {
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  skillTagText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '500',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  historyJobTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
  },
  historyDepartment: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  historyDate: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  historyStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  historyStatusText: {
    fontSize: 12,
    fontWeight: '500',
  },
  contractHistoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  // New Contract Modal Styles
  createContractFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  createContractFullBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  dsfPendingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    gap: 8,
  },
  dsfPendingText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '500',
  },
  contractInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundLight,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  contractInfoLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  contractInfoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginTop: 2,
  },
  signatureSection: {
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signatureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  signatureSectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  signatureHelper: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  signatureCanvasContainer: {
    alignItems: 'center',
    marginTop: 8,
  },
  clearSignatureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFEBEE',
    gap: 6,
  },
  clearSignatureBtnText: {
    fontSize: 13,
    color: colors.error,
    fontWeight: '500',
  },
  signaturePlaceholder: {
    width: '100%',
    height: 120,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signaturePlaceholderSigned: {
    borderColor: colors.success,
    borderStyle: 'solid',
  },
  signaturePlaceholderText: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: 8,
  },
  signatureCheckboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    gap: 14,
  },
  signatureCheckbox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  signatureCheckboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  signatureCheckboxTextContainer: {
    flex: 1,
  },
  signatureCheckboxLabel: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  signatureCheckboxSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 18,
  },
  signatureActionBtn: {
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: colors.primary,
    borderRadius: 8,
  },
  signatureActionBtnText: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  signatureConfirmation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  signatureConfirmationText: {
    fontSize: 13,
    color: colors.success,
    fontWeight: '500',
  },
  // Delete Application Button
  deleteAppButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    padding: 4,
  },
  // Confirmation Modal Styles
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
