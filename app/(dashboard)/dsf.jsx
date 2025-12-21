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

const DSFDashboard = () => {
  const { user, userProfile, logout } = useUser();
  const [activeTab, setActiveTab] = useState("pending");
  const [pendingContracts, setPendingContracts] = useState([]);
  const [approvedContracts, setApprovedContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState(null);
  const [showContractModal, setShowContractModal] = useState(false);
  const [allowedUnits, setAllowedUnits] = useState("");
  const [dsfNotes, setDsfNotes] = useState("");

  useEffect(() => {
    fetchDSFData();
  }, []);

  const fetchDSFData = async () => {
    try {
      setLoading(true);

      // Get contracts pending DSF approval
      const pendingResponse = await databaseService.getContractsPendingDSF();
      setPendingContracts(pendingResponse.contracts || []);

      // Get DSF approved contracts
      const approvedResponse = await databaseService.getDSFApprovedContracts();
      setApprovedContracts(approvedResponse.contracts || []);

    } catch (error) {
      console.error("Error fetching DSF data:", error);
      Alert.alert("Error", "Failed to load data");
    } finally {
      setLoading(false);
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
          
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={24} color="#fff" />
          </TouchableOpacity>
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
          { id: 'pending', label: 'Pending Contracts', icon: 'document-text-outline' },
          { id: 'approved', label: 'Approved', icon: 'checkmark-done-outline' },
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
});
