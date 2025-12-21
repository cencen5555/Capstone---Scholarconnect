import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { Picker } from '@react-native-picker/picker';
import { useRouter } from "expo-router";
import { databaseService, userService } from "../../lib/api";
import { useUser } from "../../hooks/useUser";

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
  const { user, logout } = useUser();
  const [activeTab, setActiveTab] = useState("applicants");
  const [applicants, setApplicants] = useState([]);
  const [endorsedStudents, setEndorsedStudents] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Endorsement Modal States
  const [showEndorsementModal, setShowEndorsementModal] = useState(false);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [supervisorName, setSupervisorName] = useState("");
  const [studentName, setStudentName] = useState("");
  const [degreeProgram, setDegreeProgram] = useState("");
  const [departmentName, setDepartmentName] = useState("");
  const [welfareOfficerName, setWelfareOfficerName] = useState("");
  const [startingMonth, setStartingMonth] = useState("");
  const [submitting, setSubmitting] = useState(false);
  
  // View Existing Endorsement Modal States
  const [showViewEndorsementModal, setShowViewEndorsementModal] = useState(false);
  const [existingEndorsement, setExistingEndorsement] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [applicantsRes, approvedJobsRes] = await Promise.all([
        databaseService.getPendingApplications(),
        databaseService.getApprovedJobs()
      ]);

      setApplicants(applicantsRes.documents || applicantsRes.applications || []);
      setApprovedJobs(approvedJobsRes.documents || approvedJobsRes.jobs || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentsAndDepartments = async () => {
    try {
      const [studentsRes, deptStatsRes] = await Promise.all([
        userService.getAllStudents(),
        userService.getDepartmentStats()
      ]);
      setAllStudents(studentsRes.documents || []);
      setDepartmentStats(deptStatsRes || []);
    } catch (error) {
      console.error("Error fetching students/departments:", error);
    }
  };

  const openEndorsementModal = (applicant) => {
    setSelectedApplicant(applicant);
    setSupervisorName("");
    setStudentName("");
    setDegreeProgram("");
    setDepartmentName("");
    setWelfareOfficerName("");
    setStartingMonth("");
    setShowEndorsementModal(true);
  };

  const closeEndorsementModal = () => {
    setShowEndorsementModal(false);
    setSelectedApplicant(null);
    setSupervisorName("");
    setStudentName("");
    setDegreeProgram("");
    setDepartmentName("");
    setWelfareOfficerName("");
    setStartingMonth("");
  };

  const handleSubmitEndorsement = async () => {
    if (!supervisorName.trim() || !studentName.trim() || !degreeProgram.trim() || 
        !departmentName.trim() || !welfareOfficerName.trim() || !startingMonth) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    try {
      setSubmitting(true);
      
      const endorsementData = {
        applicationId: selectedApplicant.id,
        supervisorName: supervisorName.trim(),
        studentName: studentName.trim(),
        degreeProgram: degreeProgram.trim(),
        departmentName: departmentName.trim(),
        welfareOfficerName: welfareOfficerName.trim(),
        startingMonth: startingMonth
      };
      
      const response = await databaseService.createEndorsementLetter(endorsementData);
      
      if (response.exists) {
        closeEndorsementModal();
        setSubmitting(false);
        setExistingEndorsement(response.endorsement);
        setShowViewEndorsementModal(true);
        return;
      }
      
      closeEndorsementModal();
      setSubmitting(false);
      
      Alert.alert(
        "Success", 
        `Endorsement letter for ${studentName} has been created and forwarded to the Work Supervisor.`,
        [{ text: "OK" }]
      );
      
      await fetchData();
      
    } catch (error) {
      console.error("Error creating endorsement:", error);
      setSubmitting(false);
      Alert.alert("Error", error.message || "Failed to create endorsement letter");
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
                {user?.name || user?.email?.split('@')[0]}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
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
          { id: 'applicants', label: 'Interview', icon: 'people-outline', count: applicants.length },
          { id: 'approved-jobs', label: 'Active Jobs', icon: 'briefcase-outline', count: approvedJobs.length },
          { id: 'all-students', label: 'Students', icon: 'school-outline' },
          { id: 'departments', label: 'Depts', icon: 'business-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => {
              setActiveTab(tab.id);
              if (tab.id === 'all-students' || tab.id === 'departments') {
                fetchStudentsAndDepartments();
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
            {/* Applicants Tab - Interview and Endorse */}
            {activeTab === "applicants" && (
              <View>
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.infoText}>
                    Review student applications, conduct interviews, and endorse eligible students to Work Supervisors.
                  </Text>
                </View>
                
                {applicants.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="checkmark-done-circle-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No pending applications</Text>
                    <Text style={styles.emptySubtext}>All applications have been reviewed</Text>
                  </View>
                ) : (
                  applicants.map((app) => (
                    <View key={app.id} style={styles.card}>
                      <View style={styles.cardGradient}>
                        <View style={styles.applicantHeader}>
                          <View style={styles.applicantAvatar}>
                            <Ionicons name="person" size={24} color={colors.primary} />
                          </View>
                          <View style={styles.applicantInfo}>
                            <Text style={styles.applicantName}>{app.student_name || app.studentName}</Text>
                            <Text style={styles.applicantEmail}>{app.student_email || app.studentEmail}</Text>
                          </View>
                          <View style={styles.pendingBadge}>
                            <Ionicons name="hourglass-outline" size={12} color={colors.warning} />
                            <Text style={styles.pendingText}>Interview</Text>
                          </View>
                        </View>
                        
                        <View style={styles.applicationDetails}>
                          <Text style={styles.appliedFor}>
                            Applied for: <Text style={styles.jobHighlight}>{app.job_title || app.jobTitle}</Text>
                          </Text>
                          <Text style={styles.appliedDate}>
                            Applied: {new Date(app.applied_at || app.appliedDate).toLocaleDateString()}
                          </Text>
                          {app.department && (
                            <Text style={styles.appliedDept}>Department: {app.department}</Text>
                          )}
                        </View>
                        
                        <View style={styles.actionButtons}>
                          <TouchableOpacity 
                            style={styles.rejectButton}
                            onPress={() => handleRejectApplicant(app.id)}
                          >
                            <Ionicons name="close" size={18} color={colors.error} />
                            <Text style={styles.rejectButtonText}>Not Eligible</Text>
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => openEndorsementModal(app)}>
                            <LinearGradient
                              colors={[colors.accent, colors.accentLight]}
                              style={styles.approveButton}
                            >
                              <Ionicons name="mail" size={18} color={colors.text} />
                              <Text style={styles.approveButtonText}>Endorse</Text>
                            </LinearGradient>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  ))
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
                      {departmentStats.reduce((sum, d) => sum + (d.working_students || 0), 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>Working</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryNumber}>{departmentStats.length}</Text>
                    <Text style={styles.summaryLabel}>Departments</Text>
                  </View>
                  <View style={styles.summaryDivider} />
                  <View style={styles.summaryItem}>
                    <Text style={styles.summaryNumber}>
                      {departmentStats.reduce((sum, d) => sum + (d.approved_jobs || 0), 0)}
                    </Text>
                    <Text style={styles.summaryLabel}>Active Jobs</Text>
                  </View>
                </LinearGradient>

                {departmentStats.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="business-outline" size={48} color={colors.textMuted} />
                    <Text style={styles.emptyText}>No department data</Text>
                    <Text style={styles.emptySubtext}>Data will appear when jobs are posted</Text>
                  </View>
                ) : (
                  departmentStats.map((dept, index) => (
                    <View key={index} style={styles.deptCard}>
                      <View style={styles.deptHeader}>
                        <View style={styles.deptIcon}>
                          <Ionicons name="business" size={20} color={colors.primary} />
                        </View>
                        <Text style={styles.deptName}>{dept.department}</Text>
                        <View style={[styles.deptBadge, {
                          backgroundColor: dept.working_students > 0 ? '#E8F5E9' : '#FFF8E1'
                        }]}>
                          <Text style={[styles.deptBadgeText, {
                            color: dept.working_students > 0 ? colors.success : colors.warning
                          }]}>
                            {dept.working_students || 0} Working
                          </Text>
                        </View>
                      </View>
                      
                      <View style={styles.deptStats}>
                        <View style={styles.deptStatItem}>
                          <Text style={styles.deptStatNumber}>{dept.total_jobs || 0}</Text>
                          <Text style={styles.deptStatLabel}>Total</Text>
                        </View>
                        <View style={styles.deptStatItem}>
                          <Text style={[styles.deptStatNumber, { color: colors.success }]}>
                            {dept.approved_jobs || 0}
                          </Text>
                          <Text style={styles.deptStatLabel}>Approved</Text>
                        </View>
                        <View style={styles.deptStatItem}>
                          <Text style={[styles.deptStatNumber, { color: colors.warning }]}>
                            {dept.pending_applications || 0}
                          </Text>
                          <Text style={styles.deptStatLabel}>Pending</Text>
                        </View>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          </>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Endorsement Letter Modal */}
      <Modal
        visible={showEndorsementModal}
        animationType="slide"
        transparent={true}
        onRequestClose={closeEndorsementModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Endorsement Letter</Text>
              <TouchableOpacity onPress={closeEndorsementModal}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selectedApplicant && (
              <Text style={styles.modalSubtitle}>
                For: {selectedApplicant.student_name || selectedApplicant.studentName} - {selectedApplicant.job_title || selectedApplicant.jobTitle}
              </Text>
            )}

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              {/* Letter Preview */}
              <View style={styles.letterPreview}>
                <Text style={styles.letterText}>
                  Dear <Text style={styles.letterBlank}>{supervisorName || "___________________"}</Text>,
                </Text>
                <Text style={styles.letterText}>
                  {"\n"}I am endorsing <Text style={styles.letterBlank}>{studentName || "______________________________"}</Text>, a student taking Bachelor of <Text style={styles.letterBlank}>{degreeProgram || "___________________"}</Text> this semester. She/He has passed all necessary requirements from the Work Scholarship Program and is ready to report to your department starting in <Text style={styles.letterBlank}>{startingMonth || "(select month)"}</Text>.
                </Text>
                <Text style={styles.letterText}>
                  {"\n"}I trust that she/he will contribute positively to the <Text style={styles.letterBlank}>{departmentName || "________________________"}</Text> Department under your supervision. You may give her/him a contract to sign.
                </Text>
                <Text style={styles.letterText}>
                  {"\n"}Should there be any concern or guidance needed during the training period or deployment, please feel free to coordinate with me.
                </Text>
                <Text style={styles.letterText}>
                  {"\n"}Thank you for supporting our Work Scholarship Program.
                </Text>
                <Text style={styles.letterText}>
                  {"\n"}Sincerely,
                  {"\n\n"}<Text style={styles.letterBlank}>{welfareOfficerName || "___________________"}</Text>
                  {"\n"}Student Welfare Officer
                </Text>
              </View>

              {/* Form Fields */}
              <View style={styles.formDivider}>
                <Text style={styles.formDividerText}>Fill in the details below</Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Supervisor Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter supervisor's name"
                  placeholderTextColor={colors.textMuted}
                  value={supervisorName}
                  onChangeText={setSupervisorName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Student Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter student's full name"
                  placeholderTextColor={colors.textMuted}
                  value={studentName}
                  onChangeText={setStudentName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Degree Program *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Science in Computer Science"
                  placeholderTextColor={colors.textMuted}
                  value={degreeProgram}
                  onChangeText={setDegreeProgram}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Department Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter department name"
                  placeholderTextColor={colors.textMuted}
                  value={departmentName}
                  onChangeText={setDepartmentName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Starting Month *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={startingMonth}
                    onValueChange={(value) => setStartingMonth(value)}
                    style={styles.picker}
                  >
                    <Picker.Item label="Select month" value="" />
                    <Picker.Item label="January" value="January" />
                    <Picker.Item label="February" value="February" />
                    <Picker.Item label="March" value="March" />
                    <Picker.Item label="April" value="April" />
                    <Picker.Item label="May" value="May" />
                    <Picker.Item label="June" value="June" />
                    <Picker.Item label="July" value="July" />
                    <Picker.Item label="August" value="August" />
                    <Picker.Item label="September" value="September" />
                    <Picker.Item label="October" value="October" />
                    <Picker.Item label="November" value="November" />
                    <Picker.Item label="December" value="December" />
                  </Picker>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Student Welfare Officer Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your name"
                  placeholderTextColor={colors.textMuted}
                  value={welfareOfficerName}
                  onChangeText={setWelfareOfficerName}
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={closeEndorsementModal}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleSubmitEndorsement} disabled={submitting}>
                <LinearGradient
                  colors={submitting ? [colors.textMuted, colors.textMuted] : [colors.accent, colors.accentLight]}
                  style={styles.submitBtn}
                >
                  <Ionicons name={submitting ? "hourglass" : "send"} size={18} color={submitting ? '#fff' : colors.text} />
                  <Text style={[styles.submitBtnText, submitting && { color: '#fff' }]}>
                    {submitting ? "Submitting..." : "Submit Endorsement"}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* View Existing Endorsement Modal */}
      <Modal
        visible={showViewEndorsementModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowViewEndorsementModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name="document-text" size={24} color={colors.primary} />
                <Text style={styles.modalTitle}>Existing Endorsement</Text>
              </View>
              <TouchableOpacity onPress={() => setShowViewEndorsementModal(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            {existingEndorsement && (
              <>
                <View style={styles.existingEndorsementInfo}>
                  <Ionicons name="information-circle" size={20} color={colors.primary} />
                  <Text style={styles.existingEndorsementInfoText}>
                    This student has already been endorsed
                  </Text>
                </View>

                <View style={styles.endorsementDetails}>
                  <View style={styles.endorsementDetailRow}>
                    <Text style={styles.endorsementDetailLabel}>Student:</Text>
                    <Text style={styles.endorsementDetailValue}>{existingEndorsement.student_name}</Text>
                  </View>
                  <View style={styles.endorsementDetailRow}>
                    <Text style={styles.endorsementDetailLabel}>Supervisor:</Text>
                    <Text style={styles.endorsementDetailValue}>{existingEndorsement.supervisor_name}</Text>
                  </View>
                  <View style={styles.endorsementDetailRow}>
                    <Text style={styles.endorsementDetailLabel}>Department:</Text>
                    <Text style={styles.endorsementDetailValue}>{existingEndorsement.department_name}</Text>
                  </View>
                  <View style={styles.endorsementDetailRow}>
                    <Text style={styles.endorsementDetailLabel}>Starting:</Text>
                    <Text style={styles.endorsementDetailValue}>{existingEndorsement.starting_month}</Text>
                  </View>
                  <View style={styles.endorsementDetailRow}>
                    <Text style={styles.endorsementDetailLabel}>Created:</Text>
                    <Text style={styles.endorsementDetailValue}>
                      {new Date(existingEndorsement.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                </View>

                <ScrollView style={styles.existingLetterScroll}>
                  <View style={styles.existingLetterContent}>
                    <Text style={styles.existingLetterTitle}>Letter Content</Text>
                    <Text style={styles.existingLetterText}>
                      {existingEndorsement.letter_content}
                    </Text>
                  </View>
                </ScrollView>
              </>
            )}

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.cancelBtn, { flex: 1 }]} 
                onPress={() => {
                  setShowViewEndorsementModal(false);
                  setExistingEndorsement(null);
                }}
              >
                <Text style={styles.cancelBtnText}>Close</Text>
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
  letterPreview: {
    backgroundColor: '#FFFEF5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 15,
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
    alignItems: 'center',
    marginBottom: 15,
  },
  formDividerText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
    backgroundColor: colors.background,
    paddingHorizontal: 10,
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
});
