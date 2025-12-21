import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Platform, Dimensions, Modal, TextInput } from "react-native";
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

const FinanceOfficeDashboard = () => {
  const { user, userProfile, logout } = useUser();
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingJobs, setPendingJobs] = useState([]);
  const [approvedJobs, setApprovedJobs] = useState([]);
  const [hoursRequests, setHoursRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showJobModal, setShowJobModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  useEffect(() => {
    fetchFinanceData();
  }, []);

  const fetchFinanceData = async () => {
    try {
      setLoading(true);

      const pendingResponse = await databaseService.getJobsPendingFinance();
      setPendingJobs(pendingResponse.jobs || []);

      const approvedResponse = await databaseService.getFinanceApprovedJobs();
      setApprovedJobs(approvedResponse.jobs || []);

      const hoursResponse = await databaseService.getPendingHoursRequests();
      setHoursRequests(hoursResponse.requests || []);

    } catch (error) {
      console.error("Error fetching finance data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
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

      const result = await databaseService.financeApproveJob(jobId, {
        status: decision,
        rejectionReason: decision === 'rejected' ? rejectionReason : null
      });

      setShowJobModal(false);
      setSelectedJob(null);
      setRejectionReason("");
      await fetchFinanceData();
      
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
          
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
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
          <View style={styles.statCard}>
            <Ionicons name="time" size={22} color="#fff" />
            <Text style={styles.statNumber}>{hoursRequests.length}</Text>
            <Text style={styles.statLabel}>Hours Requests</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        {[
          { id: 'pending', label: 'Pending Jobs', icon: 'briefcase-outline' },
          { id: 'approved', label: 'Approved', icon: 'checkmark-circle-outline' },
          { id: 'hours', label: 'Hours Requests', icon: 'time-outline' },
        ].map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[styles.tab, activeTab === tab.id && styles.activeTab]}
            onPress={() => setActiveTab(tab.id)}
          >
            <Ionicons 
              name={tab.icon} 
              size={20} 
              color={activeTab === tab.id ? colors.primary : colors.textMuted} 
            />
            <Text style={[styles.tabText, activeTab === tab.id && styles.activeTabText]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Pending Jobs Tab */}
        {activeTab === "pending" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Job Requests from Work Supervisors</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Review and approve job postings</Text>

            {loading ? (
              <View style={styles.emptyState}>
                <Ionicons name="hourglass-outline" size={48} color={colors.primary} />
                <Text style={styles.emptyText}>Loading...</Text>
              </View>
            ) : pendingJobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="checkmark-done-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No pending job requests</Text>
                <Text style={styles.emptySubtext}>All caught up!</Text>
              </View>
            ) : (
              pendingJobs.map((job) => (
                <TouchableOpacity key={job.id} onPress={() => openJobModal(job)}>
                  <View style={styles.jobCard}>
                    <View style={styles.jobCardHeader}>
                      <View style={styles.jobInfo}>
                        <Text style={styles.jobTitle}>{job.title}</Text>
                        <Text style={styles.jobType}>{job.type}</Text>
                      </View>
                      <View style={styles.pendingBadge}>
                        <Ionicons name="time" size={14} color={colors.warning} />
                        <Text style={styles.pendingText}>Pending</Text>
                      </View>
                    </View>
                    
                    <Text style={styles.jobDescription} numberOfLines={2}>{job.description}</Text>
                    
                    <View style={styles.jobFooter}>
                      <View style={styles.jobMeta}>
                        <Ionicons name="business-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.jobMetaText}>{job.department}</Text>
                      </View>
                      <View style={styles.jobMeta}>
                        <Ionicons name="person-outline" size={16} color={colors.textSecondary} />
                        <Text style={styles.jobMetaText}>{job.submitted_by_name || job.submitted_by}</Text>
                      </View>
                    </View>

                    <View style={styles.actionButtons}>
                      <TouchableOpacity 
                        style={styles.reviewButton}
                        onPress={() => openJobModal(job)}
                      >
                        <Ionicons name="eye-outline" size={18} color={colors.primary} />
                        <Text style={styles.reviewButtonText}>Review</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Approved Jobs Tab */}
        {activeTab === "approved" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="checkmark-circle-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Finance Approved Jobs</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Jobs awaiting or passed Student Welfare approval</Text>

            {approvedJobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No approved jobs yet</Text>
                <Text style={styles.emptySubtext}>Approved jobs will appear here</Text>
              </View>
            ) : (
              approvedJobs.map((job) => (
                <View key={job.id} style={styles.jobCard}>
                  <View style={styles.jobCardHeader}>
                    <View style={styles.jobInfo}>
                      <Text style={styles.jobTitle}>{job.title}</Text>
                      <Text style={styles.jobType}>{job.type}</Text>
                    </View>
                    <View style={[styles.statusBadge, {
                      backgroundColor: job.status === 'approved' ? '#E8F5E9' : colors.backgroundLight
                    }]}>
                      <Ionicons 
                        name={job.status === 'approved' ? 'checkmark-done' : 'checkmark'} 
                        size={14} 
                        color={job.status === 'approved' ? colors.success : colors.primary} 
                      />
                      <Text style={[styles.statusText, {
                        color: job.status === 'approved' ? colors.success : colors.primary
                      }]}>
                        {job.status === 'approved' ? 'Live' : 'Finance OK'}
                      </Text>
                    </View>
                  </View>
                  
                  <Text style={styles.jobDescription} numberOfLines={2}>{job.description}</Text>
                  
                  <View style={styles.jobFooter}>
                    <View style={styles.jobMeta}>
                      <Ionicons name="business-outline" size={16} color={colors.textSecondary} />
                      <Text style={styles.jobMetaText}>{job.department}</Text>
                    </View>
                    <View style={styles.jobMeta}>
                      <Ionicons name="people-outline" size={16} color={colors.textSecondary} />
                      <Text style={styles.jobMetaText}>{job.applicants || 0} applicants</Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Hours Requests Tab */}
        {activeTab === "hours" && (
          <View>
            <View style={styles.sectionHeader}>
              <Ionicons name="time-outline" size={24} color={colors.primary} />
              <Text style={styles.sectionTitle}>Additional Hours Requests</Text>
            </View>
            <Text style={styles.sectionSubtitle}>Review requests for additional working hours</Text>

            {hoursRequests.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="time-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyText}>No hours requests</Text>
                <Text style={styles.emptySubtext}>Requests from Work Supervisors will appear here</Text>
              </View>
            ) : (
              hoursRequests.map((request) => (
                <View key={request.id} style={styles.requestCard}>
                  <View style={styles.requestHeader}>
                    <View style={styles.studentAvatar}>
                      <Ionicons name="person" size={24} color={colors.primary} />
                    </View>
                    <View style={styles.requestInfo}>
                      <Text style={styles.requestStudent}>{request.student_name}</Text>
                      <Text style={styles.requestJob}>{request.job_title}</Text>
                      <Text style={styles.requestSupervisor}>
                        Requested by: {request.supervisor_name}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.hoursInfo}>
                    <View style={styles.hoursBox}>
                      <Text style={styles.hoursLabel}>Current</Text>
                      <Text style={styles.hoursValue}>{request.current_hours} hrs/week</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={20} color={colors.accent} />
                    <View style={styles.hoursBox}>
                      <Text style={styles.hoursLabel}>Requested</Text>
                      <Text style={styles.hoursValue}>+{request.additional_hours} hrs</Text>
                    </View>
                  </View>
                  
                  <View style={styles.reasonBox}>
                    <Text style={styles.reasonLabel}>Reason:</Text>
                    <Text style={styles.reasonText}>{request.reason}</Text>
                  </View>

                  <View style={styles.actionButtonsRow}>
                    <TouchableOpacity 
                      style={styles.rejectButton}
                      onPress={() => handleHoursDecision(request.id, 'rejected')}
                    >
                      <Ionicons name="close" size={18} color={colors.error} />
                      <Text style={styles.rejectButtonText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleHoursDecision(request.id, 'approved')}>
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
              ))
            )}
          </View>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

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

                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Description</Text>
                  <Text style={styles.modalValue}>{selectedJob.description}</Text>
                </View>

                {selectedJob.requirements && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Requirements</Text>
                    <Text style={styles.modalValue}>{selectedJob.requirements}</Text>
                  </View>
                )}

                {selectedJob.deadline && (
                  <View style={styles.modalSection}>
                    <Text style={styles.modalLabel}>Deadline</Text>
                    <Text style={styles.modalValue}>{selectedJob.deadline}</Text>
                  </View>
                )}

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
});
