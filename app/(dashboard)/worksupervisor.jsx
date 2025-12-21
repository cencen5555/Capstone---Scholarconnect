import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Platform, Dimensions, Modal } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { databaseService } from "../../lib/api";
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

const WorkSupervisorDashboard = () => {
  const { user, userProfile, logout } = useUser();
  const [activeTab, setActiveTab] = useState("jobs");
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
  
  // Contract form states
  const [contractJobDescription, setContractJobDescription] = useState("");
  const [contractTasks, setContractTasks] = useState("");
  const [requiredWorkAmount, setRequiredWorkAmount] = useState("");
  
  const [postedJobs, setPostedJobs] = useState([]);
  const [endorsedApplications, setEndorsedApplications] = useState([]);
  const [endorsementLetters, setEndorsementLetters] = useState({});
  const [workingStudents, setWorkingStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Job detail view states
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobApplications, setJobApplications] = useState([]);
  const [loadingApplications, setLoadingApplications] = useState(false);

  useEffect(() => {
    fetchSupervisorData();
  }, []);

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
      
    } catch (error) {
      console.error("Error fetching supervisor data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitJob = async () => {
    if (!jobTitle.trim() || !jobDescription.trim()) {
      Alert.alert("Error", "Please fill in all required fields");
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
        createdBy: user?.id
      };

      await databaseService.createJob(jobData);
      setJobTitle("");
      setJobDescription("");
      setRequirements("");
      setDeadline("");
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
    setShowContractForm(true);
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
          
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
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
          { id: 'jobs', label: 'Jobs & Applications', icon: 'briefcase-outline', count: endorsedApplications.length > 0 ? endorsedApplications.length : null },
          { id: 'working', label: 'Working', icon: 'people-outline', count: workingStudents.length > 0 ? workingStudents.length : null },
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
                  <Text style={styles.inputLabel}>Description *</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Describe the role and responsibilities..."
                    placeholderTextColor={colors.textMuted}
                    value={jobDescription}
                    onChangeText={setJobDescription}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Requirements</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="e.g. Computer skills, Communication"
                    placeholderTextColor={colors.textMuted}
                    value={requirements}
                    onChangeText={setRequirements}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Deadline</Text>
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
                      <Text style={styles.submitBtnText}>Submit</Text>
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
                        {jobApplications.filter(a => (a.status === 'endorsed' || a.endorsement_letter_content) && a.status !== 'approved').length > 0 && (
                          <View style={styles.endorsedCountBanner}>
                            <Ionicons name="checkmark-done" size={16} color={colors.success} />
                            <Text style={styles.endorsedCountText}>
                              {jobApplications.filter(a => (a.status === 'endorsed' || a.endorsement_letter_content) && a.status !== 'approved').length} endorsed student(s) ready for contract
                            </Text>
                          </View>
                        )}
                        {jobApplications.map((app) => {
                          // Check if application has endorsement - either by status or by having endorsement letter content
                          const hasEndorsement = app.status === 'endorsed' || app.endorsement_letter_content;
                          const isApproved = app.status === 'approved';
                          const isRejected = app.status === 'rejected';
                          
                          return (
                          <View key={app.id} style={[
                            styles.applicationItem,
                            hasEndorsement && !isApproved && styles.endorsedApplicationItem
                          ]}>
                            <View style={styles.applicationItemHeader}>
                              <View style={styles.appStudentInfo}>
                                <View style={styles.appStudentAvatar}>
                                  <Ionicons name="person" size={18} color={hasEndorsement ? colors.primary : colors.textSecondary} />
                                </View>
                                <View>
                                  <Text style={styles.appStudentName}>{app.student_name}</Text>
                                  <Text style={styles.appStudentEmail}>{app.student_email}</Text>
                                </View>
                              </View>
                              <View style={[styles.appStatusBadge, {
                                backgroundColor: hasEndorsement && !isApproved ? '#E8F5E9' : 
                                  isApproved ? colors.backgroundLight : 
                                  isRejected ? '#FFEBEE' : 
                                  app.status === 'pending' || app.status === 'interviewed' || !app.status ? '#FFF8E1' : '#F5F5F5'
                              }]}>
                                <Text style={[styles.appStatusText, {
                                  color: hasEndorsement && !isApproved ? colors.success : 
                                    isApproved ? colors.primary : 
                                    isRejected ? colors.error : 
                                    app.status === 'pending' || app.status === 'interviewed' || !app.status ? colors.warning : colors.textMuted
                                }]}>
                                  {hasEndorsement && !isApproved ? '✓ Endorsed - Ready for Contract' : 
                                   isApproved ? 'Contract Created' :
                                   isRejected ? 'Rejected' : 
                                   app.status === 'interviewed' ? 'Interviewed (Awaiting Endorsement)' :
                                   'Pending Student Welfare'}
                                </Text>
                              </View>
                            </View>
                            
                            {/* Show endorsement actions if has endorsement letter (regardless of status field) */}
                            {hasEndorsement && !isApproved && (
                              <View style={styles.endorsedActions}>
                                {app.endorsement_letter_content && (
                                  <View style={styles.endorsementInfo}>
                                    <Ionicons name="mail" size={14} color={colors.primary} />
                                    <Text style={styles.endorsementInfoText}>
                                      Endorsed by {app.endorsement_welfare_officer_name || 'Student Welfare'}
                                    </Text>
                                  </View>
                                )}
                                <View style={styles.endorsedButtonRow}>
                                  <TouchableOpacity 
                                    style={styles.viewLetterBtn}
                                    onPress={() => openLetterModal(app)}
                                  >
                                    <Ionicons name="document-text-outline" size={16} color={colors.primary} />
                                    <Text style={styles.viewLetterBtnText}>View Letter</Text>
                                  </TouchableOpacity>
                                  <TouchableOpacity onPress={() => openContractForm(app)}>
                                    <LinearGradient
                                      colors={[colors.accent, colors.accentLight]}
                                      style={styles.createContractSmallBtn}
                                    >
                                      <Ionicons name="create-outline" size={16} color={colors.text} />
                                      <Text style={styles.createContractSmallBtnText}>Create Contract</Text>
                                    </LinearGradient>
                                  </TouchableOpacity>
                                </View>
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
                  Students will appear here after you create contracts for endorsed students.
                </Text>
              </View>
            ) : (
              workingStudents.map((student) => (
                <View key={student.id} style={styles.workingStudentCard}>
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
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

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
                    padding: 16,
                    fontSize: 18,
                    borderRadius: 12,
                    border: `2px solid ${colors.border}`,
                    backgroundColor: colors.backgroundLight,
                    color: colors.text,
                    cursor: 'pointer',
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

      {/* Contract Creation Modal */}
      <Modal
        visible={showContractForm}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowContractForm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Work Contract</Text>
              <TouchableOpacity onPress={() => setShowContractForm(false)}>
                <Ionicons name="close" size={24} color={colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedApplication && (
              <View style={styles.contractStudentInfo}>
                <View style={styles.contractStudentAvatar}>
                  <Ionicons name="person" size={20} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.contractStudentName}>{selectedApplication.student_name}</Text>
                  <Text style={styles.contractJobTitle}>{selectedApplication.job_title}</Text>
                </View>
              </View>
            )}

            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Job Description *</Text>
                <Text style={styles.inputHelper}>Describe what this job entails</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g. The student will assist in the department's daily operations..."
                  placeholderTextColor={colors.textMuted}
                  value={contractJobDescription}
                  onChangeText={setContractJobDescription}
                  multiline
                  numberOfLines={4}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tasks & Duties *</Text>
                <Text style={styles.inputHelper}>List what the student will do</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="e.g.
• Answer phone calls and emails
• Organize and file documents"
                  placeholderTextColor={colors.textMuted}
                  value={contractTasks}
                  onChangeText={setContractTasks}
                  multiline
                  numberOfLines={5}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Required Work Hours (per week) *</Text>
                <Text style={styles.inputHelper}>How many hours should the student work weekly</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 20"
                  placeholderTextColor={colors.textMuted}
                  value={requiredWorkAmount}
                  onChangeText={setRequiredWorkAmount}
                  keyboardType="numeric"
                />
              </View>
            </ScrollView>

            <View style={styles.modalButtons}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowContractForm(false)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCreateContract}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryLight]}
                  style={styles.submitBtn}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.submitBtnText}>Create Contract</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
});
