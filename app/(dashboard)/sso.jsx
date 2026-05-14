import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView, 
    TouchableOpacity, 
    ActivityIndicator,
    RefreshControl,
    Modal,
    TextInput,
    Platform,
    Alert
} from 'react-native'
import { useState, useEffect, useCallback } from 'react'
import { Ionicons } from '@expo/vector-icons'
import { useUser } from '../../hooks/useUser'
import { ssoService } from '../../lib/api'

// Color Theme
const colors = {
    primary: '#0066CC',
    primaryLight: '#3399FF',
    primaryDark: '#004C99',
    accent: '#FFB800',
    accentLight: '#FFD54F',
    background: '#FFFFFF',
    backgroundLight: '#F0F7FF',
    backgroundDark: '#1A365D',
    text: '#1A365D',
    textSecondary: '#4A6FA5',
    textMuted: '#64748B',
    border: '#D4E5F7',
    success: '#28a745',
    error: '#dc3545',
    warning: '#ff9800',
    purple: '#6C63FF',
}

export default function SSODashboard() {
    const { user, logout } = useUser()
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)
    const [pendingApplications, setPendingApplications] = useState([])
    const [allApplications, setAllApplications] = useState([])
    const [statistics, setStatistics] = useState({})
    const [activeTab, setActiveTab] = useState('pending')
    const [selectedApplication, setSelectedApplication] = useState(null)
    const [showDetailModal, setShowDetailModal] = useState(false)
    const [approvalNotes, setApprovalNotes] = useState('')
    const [processingAction, setProcessingAction] = useState(false)

    const fetchData = async () => {
        try {
            const [pendingRes, allRes, statsRes] = await Promise.allSettled([
                ssoService.getPendingApplications(),
                ssoService.getAllApplications(),
                ssoService.getStatistics()
            ])

            if (pendingRes.status === 'fulfilled') {
                setPendingApplications(pendingRes.value.applications || [])
            }
            if (allRes.status === 'fulfilled') {
                setAllApplications(allRes.value.applications || [])
            }
            if (statsRes.status === 'fulfilled') {
                setStatistics(statsRes.value.statistics || {})
            }
        } catch (error) {
            console.error('Error fetching SSO data:', error)
        } finally {
            setLoading(false)
            setRefreshing(false)
        }
    }

    useEffect(() => {
        fetchData()
    }, [])

    const onRefresh = useCallback(() => {
        setRefreshing(true)
        fetchData()
    }, [])

    const handleApproval = async (action) => {
        if (!selectedApplication) return

        if (!approvalNotes.trim() && action === 'reject') {
            if (Platform.OS === 'web') {
                window.alert('Please provide a reason for rejection.')
            } else {
                Alert.alert('Required', 'Please provide a reason for rejection.')
            }
            return
        }

        setProcessingAction(true)
        try {
            const result = await ssoService.processApproval(
                selectedApplication.id,
                action,
                approvalNotes.trim() || null
            )

            if (result.success) {
                if (Platform.OS === 'web') {
                    window.alert(action === 'approve' 
                        ? 'Policy adherence approved successfully!' 
                        : 'Policy adherence rejected.')
                } else {
                    Alert.alert('Success', action === 'approve' 
                        ? 'Policy adherence approved successfully!' 
                        : 'Policy adherence rejected.')
                }
                setShowDetailModal(false)
                setSelectedApplication(null)
                setApprovalNotes('')
                fetchData()
            }
        } catch (error) {
            console.error('Error processing approval:', error)
            if (Platform.OS === 'web') {
                window.alert('Error: ' + error.message)
            } else {
                Alert.alert('Error', error.message)
            }
        } finally {
            setProcessingAction(false)
        }
    }

    const openApplicationDetail = (application) => {
        setSelectedApplication(application)
        setApprovalNotes('')
        setShowDetailModal(true)
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'approved': return colors.success
            case 'rejected': return colors.error
            default: return colors.warning
        }
    }

    const getStatusIcon = (status) => {
        switch (status) {
            case 'approved': return 'checkmark-circle'
            case 'rejected': return 'close-circle'
            default: return 'time'
        }
    }

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading SSO Dashboard...</Text>
            </View>
        )
    }

    const currentList = activeTab === 'pending' ? pendingApplications : allApplications

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerSubtitle}>Student Success Office</Text>
                    <Text style={styles.headerTitle}>Policy Adherence Review</Text>
                </View>
                <View style={styles.headerRight}>
                    <TouchableOpacity style={styles.headerButton} onPress={onRefresh}>
                        <Ionicons name="refresh" size={22} color="#fff" />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.headerButton} onPress={logout}>
                        <Ionicons name="log-out-outline" size={22} color="#fff" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Statistics Cards */}
            <View style={styles.statsContainer}>
                <View style={[styles.statCard, { backgroundColor: colors.warning + '20' }]}>
                    <Ionicons name="time" size={28} color={colors.warning} />
                    <Text style={[styles.statNumber, { color: colors.warning }]}>
                        {statistics.pending_approval || 0}
                    </Text>
                    <Text style={styles.statLabel}>Pending</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.success + '20' }]}>
                    <Ionicons name="checkmark-circle" size={28} color={colors.success} />
                    <Text style={[styles.statNumber, { color: colors.success }]}>
                        {statistics.approved || 0}
                    </Text>
                    <Text style={styles.statLabel}>Approved</Text>
                </View>
                <View style={[styles.statCard, { backgroundColor: colors.error + '20' }]}>
                    <Ionicons name="close-circle" size={28} color={colors.error} />
                    <Text style={[styles.statNumber, { color: colors.error }]}>
                        {statistics.rejected || 0}
                    </Text>
                    <Text style={styles.statLabel}>Rejected</Text>
                </View>
            </View>

            {/* Tab Bar */}
            <View style={styles.tabBar}>
                <TouchableOpacity 
                    style={[styles.tab, activeTab === 'pending' && styles.activeTab]}
                    onPress={() => setActiveTab('pending')}
                >
                    <Ionicons 
                        name="hourglass-outline" 
                        size={18} 
                        color={activeTab === 'pending' ? colors.primary : colors.textMuted} 
                    />
                    <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
                        Pending Review
                    </Text>
                    {pendingApplications.length > 0 && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{pendingApplications.length}</Text>
                        </View>
                    )}
                </TouchableOpacity>
                <TouchableOpacity 
                    style={[styles.tab, activeTab === 'all' && styles.activeTab]}
                    onPress={() => setActiveTab('all')}
                >
                    <Ionicons 
                        name="list" 
                        size={18} 
                        color={activeTab === 'all' ? colors.primary : colors.textMuted} 
                    />
                    <Text style={[styles.tabText, activeTab === 'all' && styles.activeTabText]}>
                        All Applications
                    </Text>
                </TouchableOpacity>
            </View>

            {/* Applications List */}
            <ScrollView 
                style={styles.content}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
            >
                {currentList.length === 0 ? (
                    <View style={styles.emptyState}>
                        <Ionicons 
                            name={activeTab === 'pending' ? 'checkmark-done-circle' : 'document-text-outline'} 
                            size={64} 
                            color={colors.textMuted} 
                        />
                        <Text style={styles.emptyTitle}>
                            {activeTab === 'pending' ? 'No Pending Reviews' : 'No Applications'}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            {activeTab === 'pending' 
                                ? 'All policy adherence reviews are complete!' 
                                : 'No returning student applications found.'}
                        </Text>
                    </View>
                ) : (
                    currentList.map((app) => (
                        <TouchableOpacity 
                            key={app.id} 
                            style={styles.applicationCard}
                            onPress={() => openApplicationDetail(app)}
                        >
                            <View style={styles.applicationHeader}>
                                <View style={styles.applicationInfo}>
                                    <Text style={styles.applicationName}>{app.full_name}</Text>
                                    <Text style={styles.applicationEmail}>{app.email}</Text>
                                </View>
                                <View style={[
                                    styles.statusBadge,
                                    { backgroundColor: getStatusColor(app.sso_approval_status) + '20' }
                                ]}>
                                    <Ionicons 
                                        name={getStatusIcon(app.sso_approval_status)} 
                                        size={14} 
                                        color={getStatusColor(app.sso_approval_status)} 
                                    />
                                    <Text style={[
                                        styles.statusText,
                                        { color: getStatusColor(app.sso_approval_status) }
                                    ]}>
                                        {app.sso_approval_status.charAt(0).toUpperCase() + app.sso_approval_status.slice(1)}
                                    </Text>
                                </View>
                            </View>
                            <View style={styles.applicationDetails}>
                                <View style={styles.detailItem}>
                                    <Ionicons name="school-outline" size={14} color={colors.textMuted} />
                                    <Text style={styles.detailText}>{app.course_of_study}</Text>
                                </View>
                                <View style={styles.detailItem}>
                                    <Ionicons name="briefcase-outline" size={14} color={colors.textMuted} />
                                    <Text style={styles.detailText}>{app.previous_department || 'N/A'}</Text>
                                </View>
                                {app.sso_sent_at && (
                                    <View style={styles.detailItem}>
                                        <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
                                        <Text style={styles.detailText}>
                                            Sent: {new Date(app.sso_sent_at).toLocaleDateString()}
                                        </Text>
                                    </View>
                                )}
                            </View>
                            <View style={styles.cardArrow}>
                                <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                            </View>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>

            {/* Application Detail Modal */}
            <Modal
                visible={showDetailModal}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowDetailModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <View>
                                <Text style={styles.modalTitle}>Policy Adherence Review</Text>
                                <Text style={styles.modalSubtitle}>Requirement #5: University Policies</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowDetailModal(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalBody}>
                            {selectedApplication && (
                                <>
                                    {/* Student Info */}
                                    <View style={styles.infoSection}>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Student Name</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.full_name}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Email</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.email}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Course</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.course_of_study}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Year Level</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.year_level || 'N/A'}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Previous Department</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.previous_department || 'N/A'}</Text>
                                        </View>
                                        <View style={styles.infoRow}>
                                            <Text style={styles.infoLabel}>Work Supervisor</Text>
                                            <Text style={styles.infoValue}>{selectedApplication.work_supervisor || 'N/A'}</Text>
                                        </View>
                                    </View>

                                    {/* Requirements Status */}
                                    <View style={styles.requirementsSection}>
                                        <Text style={styles.sectionTitle}>Requirements Progress</Text>
                                        <View style={styles.requirementItem}>
                                            <Ionicons 
                                                name={selectedApplication.dsf_commitment_status === 'approved' ? 'checkmark-circle' : 'time'} 
                                                size={20} 
                                                color={selectedApplication.dsf_commitment_status === 'approved' ? colors.success : colors.warning} 
                                            />
                                            <Text style={styles.requirementText}>DSF Work-hour Commitment</Text>
                                            <View style={[
                                                styles.miniStatusBadge,
                                                { backgroundColor: selectedApplication.dsf_commitment_status === 'approved' ? colors.success : colors.warning }
                                            ]}>
                                                <Text style={styles.miniStatusText}>
                                                    {selectedApplication.dsf_commitment_status.charAt(0).toUpperCase() + selectedApplication.dsf_commitment_status.slice(1)}
                                                </Text>
                                            </View>
                                        </View>
                                        <View style={styles.requirementItem}>
                                            <Ionicons 
                                                name={selectedApplication.grades_upload ? 'checkmark-circle' : 'close-circle'} 
                                                size={20} 
                                                color={selectedApplication.grades_upload ? colors.success : colors.error} 
                                            />
                                            <Text style={styles.requirementText}>Academic Grades Uploaded</Text>
                                        </View>
                                        <View style={styles.requirementItem}>
                                            <Ionicons 
                                                name={selectedApplication.evaluation_form_upload ? 'checkmark-circle' : 'close-circle'} 
                                                size={20} 
                                                color={selectedApplication.evaluation_form_upload ? colors.success : colors.error} 
                                            />
                                            <Text style={styles.requirementText}>Work Evaluation Uploaded</Text>
                                        </View>
                                        <View style={styles.requirementItem}>
                                            <Ionicons 
                                                name={selectedApplication.convocation_grade_upload ? 'checkmark-circle' : 'close-circle'} 
                                                size={20} 
                                                color={selectedApplication.convocation_grade_upload ? colors.success : colors.error} 
                                            />
                                            <Text style={styles.requirementText}>Convocation Grade Uploaded</Text>
                                        </View>
                                    </View>

                                    {/* Review Notice */}
                                    <View style={styles.reviewNotice}>
                                        <Ionicons name="information-circle" size={24} color={colors.primary} />
                                        <View style={{ flex: 1 }}>
                                            <Text style={styles.reviewNoticeTitle}>Policy Adherence Check</Text>
                                            <Text style={styles.reviewNoticeText}>
                                                Please verify that this student has adhered to all university policies and standards. 
                                                This includes checking disciplinary records and ensuring compliance with AUP rules.
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Notes Input */}
                                    {selectedApplication.sso_approval_status === 'pending' && (
                                        <View style={styles.notesSection}>
                                            <Text style={styles.notesLabel}>Review Notes (required for rejection)</Text>
                                            <TextInput
                                                style={styles.notesInput}
                                                value={approvalNotes}
                                                onChangeText={setApprovalNotes}
                                                placeholder="Enter any notes about this review..."
                                                placeholderTextColor={colors.textMuted}
                                                multiline
                                                numberOfLines={4}
                                            />
                                        </View>
                                    )}

                                    {/* Previous SSO Notes */}
                                    {selectedApplication.sso_notes && (
                                        <View style={styles.previousNotes}>
                                            <Text style={styles.previousNotesLabel}>SSO Review Notes:</Text>
                                            <Text style={styles.previousNotesText}>{selectedApplication.sso_notes}</Text>
                                        </View>
                                    )}
                                </>
                            )}
                        </ScrollView>

                        {/* Action Buttons */}
                        {selectedApplication?.sso_approval_status === 'pending' && (
                            <View style={styles.modalActions}>
                                <TouchableOpacity 
                                    style={[styles.actionButton, styles.rejectButton]}
                                    onPress={() => handleApproval('reject')}
                                    disabled={processingAction}
                                >
                                    {processingAction ? (
                                        <ActivityIndicator color="#fff" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name="close-circle" size={20} color="#fff" />
                                            <Text style={styles.actionButtonText}>Reject</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                                <TouchableOpacity 
                                    style={[styles.actionButton, styles.approveButton]}
                                    onPress={() => handleApproval('approve')}
                                    disabled={processingAction}
                                >
                                    {processingAction ? (
                                        <ActivityIndicator color="#fff" size="small" />
                                    ) : (
                                        <>
                                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                                            <Text style={styles.actionButtonText}>Approve</Text>
                                        </>
                                    )}
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.backgroundLight,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: colors.textSecondary,
    },
    header: {
        backgroundColor: colors.purple,
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingBottom: 20,
        paddingHorizontal: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    headerSubtitle: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
        marginBottom: 4,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
    },
    headerRight: {
        flexDirection: 'row',
        gap: 12,
    },
    headerButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    statsContainer: {
        flexDirection: 'row',
        padding: 16,
        gap: 12,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    statCard: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        marginVertical: 8,
    },
    statLabel: {
        fontSize: 12,
        color: colors.textMuted,
    },
    tabBar: {
        flexDirection: 'row',
        backgroundColor: colors.background,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 20,
        gap: 8,
    },
    activeTab: {
        backgroundColor: colors.primary + '15',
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
    badge: {
        backgroundColor: colors.error,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 10,
        minWidth: 20,
        alignItems: 'center',
    },
    badgeText: {
        color: '#fff',
        fontSize: 12,
        fontWeight: 'bold',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: colors.text,
        marginTop: 16,
    },
    emptySubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 8,
        textAlign: 'center',
    },
    applicationCard: {
        backgroundColor: colors.background,
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    applicationHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    applicationInfo: {
        flex: 1,
    },
    applicationName: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    applicationEmail: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 2,
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    statusText: {
        fontSize: 12,
        fontWeight: '600',
    },
    applicationDetails: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    detailItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    detailText: {
        fontSize: 12,
        color: colors.textMuted,
    },
    cardArrow: {
        position: 'absolute',
        right: 16,
        top: '50%',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: colors.background,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        maxHeight: '90%',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
    },
    modalSubtitle: {
        fontSize: 14,
        color: colors.textMuted,
        marginTop: 4,
    },
    modalBody: {
        padding: 20,
    },
    infoSection: {
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    infoLabel: {
        fontSize: 14,
        color: colors.textMuted,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.text,
        flex: 1,
        textAlign: 'right',
    },
    requirementsSection: {
        marginBottom: 16,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 12,
    },
    requirementItem: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        gap: 10,
    },
    requirementText: {
        flex: 1,
        fontSize: 14,
        color: colors.text,
    },
    miniStatusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    miniStatusText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '600',
    },
    reviewNotice: {
        flexDirection: 'row',
        backgroundColor: colors.primary + '10',
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
        gap: 12,
    },
    reviewNoticeTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
        marginBottom: 4,
    },
    reviewNoticeText: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    notesSection: {
        marginBottom: 16,
    },
    notesLabel: {
        fontSize: 14,
        fontWeight: '500',
        color: colors.text,
        marginBottom: 8,
    },
    notesInput: {
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        padding: 16,
        fontSize: 14,
        color: colors.text,
        borderWidth: 1,
        borderColor: colors.border,
        minHeight: 100,
        textAlignVertical: 'top',
    },
    previousNotes: {
        backgroundColor: colors.backgroundLight,
        padding: 16,
        borderRadius: 12,
        marginBottom: 16,
    },
    previousNotesLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.textMuted,
        marginBottom: 4,
    },
    previousNotesText: {
        fontSize: 14,
        color: colors.text,
    },
    modalActions: {
        flexDirection: 'row',
        padding: 20,
        gap: 12,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
    },
    approveButton: {
        backgroundColor: colors.success,
    },
    rejectButton: {
        backgroundColor: colors.error,
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
})

