import { 
    View, 
    Text, 
    ScrollView, 
    StyleSheet, 
    TouchableOpacity,
    TextInput,
    Platform,
    ImageBackground,
    ActivityIndicator,
    Modal,
    Image
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useState, useEffect } from 'react'
import * as ImagePicker from 'expo-image-picker'
import { useUser } from '../../hooks/useUser'
import { scholarshipService, uploadFile, API_BASE_URL } from '../../lib/api'

const BackgroundImage = require('../../assets/ScholarConnect background.jpg')

// Religion options
const religionOptions = [
    'Roman Catholic',
    'Pentecostal',
    'Evangelical',
    'Baptist',
    'Adventist',
    'Islam',
    'Iglesia ni Cristo',
    'Buddha',
    'Others'
]

// Course options grouped by college
const courseOptions = [
    { label: '— CAH (College of Arts and Humanities) —', value: '', isHeader: true },
    { label: 'Development Communication', value: 'Development Communication' },
    { label: 'Language', value: 'Language' },
    { label: 'Fine Arts', value: 'Fine Arts' },
    { label: 'History', value: 'History' },
    { label: 'Music', value: 'Music' },
    { label: 'Psychology', value: 'Psychology' },
    
    { label: '— COB (College of Business) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Accountancy', value: 'Bachelor of Science in Accountancy' },
    { label: 'Bachelor of Science in Accounting Information System', value: 'Bachelor of Science in Accounting Information System' },
    { label: 'Bachelor of Science in Business Administration', value: 'Bachelor of Science in Business Administration' },
    { label: 'Bachelor of Science in Information Technology', value: 'Bachelor of Science in Information Technology' },
    { label: 'Associate in Computer Technology', value: 'Associate in Computer Technology' },
    { label: 'Bachelor of Science in Office Administration', value: 'Bachelor of Science in Office Administration' },
    
    { label: '— COD (College of Dentistry) —', value: '', isHeader: true },
    { label: 'Dentistry', value: 'Dentistry' },
    
    { label: '— CTE (College of Teacher Education) —', value: '', isHeader: true },
    { label: 'Bachelor of Elementary Education', value: 'Bachelor of Elementary Education' },
    { label: 'Bachelor of Early Childhood Education', value: 'Bachelor of Early Childhood Education' },
    { label: 'Bachelor of Special Needs Education', value: 'Bachelor of Special Needs Education' },
    { label: 'Bachelor of Secondary Education', value: 'Bachelor of Secondary Education' },
    { label: 'Bachelor of Physical Education', value: 'Bachelor of Physical Education' },
    
    { label: '— COH (College of Health) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Medical Laboratory Science', value: 'Bachelor of Science in Medical Laboratory Science' },
    { label: 'Bachelor of Science in Nutrition and Dietetics', value: 'Bachelor of Science in Nutrition and Dietetics' },
    
    { label: '— COM (College of Medicine) —', value: '', isHeader: true },
    { label: 'College of Medicine', value: 'College of Medicine' },
    
    { label: '— CON (College of Nursing) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Nursing', value: 'Bachelor of Science in Nursing' },
    
    { label: '— CST (College of Science and Technology) —', value: '', isHeader: true },
    { label: 'Bachelor of Science in Biology', value: 'Bachelor of Science in Biology' },
    { label: 'Bachelor of Science in Chemistry', value: 'Bachelor of Science in Chemistry' },
    { label: 'Associate in Chemical Technology', value: 'Associate in Chemical Technology' },
    { label: 'Bachelor of Science in Electronics Engineering', value: 'Bachelor of Science in Electronics Engineering' },
    { label: 'Associate in Engineering Technology', value: 'Associate in Engineering Technology' },
    { label: 'Bachelor of Library and Information Science', value: 'Bachelor of Library and Information Science' },
    { label: 'Associate in Library and Information Science', value: 'Associate in Library and Information Science' },
    { label: 'Bachelor of Science in Mathematics', value: 'Bachelor of Science in Mathematics' },
    
    { label: '— COT (College of Theology) —', value: '', isHeader: true },
    { label: 'Bachelor of Arts in Theology', value: 'Bachelor of Arts in Theology' },
]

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
    warning: '#ff9800',
    purple: '#6C63FF',
}

// New requirements structure with the updated flow
const requirements = [
    {
        id: 'work_hours',
        step: 1,
        title: 'Commitment to fulfill work-hour obligations',
        description: 'This must be approved by the Director of Student Finance (DSF)',
        type: 'dsf_approval',
        icon: 'time-outline',
    },
    {
        id: 'grades',
        step: 2,
        title: 'No INC grades at the end of each semester',
        description: 'Upload your printed grades from AOLIS/RAO',
        type: 'upload',
        uploadKey: 'grades',
        icon: 'school-outline',
    },
    {
        id: 'evaluation',
        step: 3,
        title: 'Minimum work evaluation result of "Satisfactory"',
        description: 'Upload your Work Evaluation Form',
        type: 'upload',
        uploadKey: 'evaluation',
        icon: 'star-outline',
    },
    {
        id: 'convocation',
        step: 4,
        title: 'At least "Satisfactory" in Student Convocation grade',
        description: 'Upload photo of your convocation grade',
        type: 'upload',
        uploadKey: 'convocation',
        icon: 'ribbon-outline',
    },
    {
        id: 'policy_adherence',
        step: 5,
        title: 'Adherence to university policies and standards',
        description: 'This must be approved by the Student Services Office (SSO)',
        type: 'sso_approval',
        icon: 'shield-checkmark-outline',
    },
    {
        id: 'psych_test',
        step: 6,
        title: 'Psychological Test Result',
        description: 'Upload your psychological test result',
        type: 'upload',
        uploadKey: 'psych_test',
        icon: 'brain-outline',
    },
]

export default function ReturningApplicantForm() {
    const router = useRouter()
    const { user } = useUser()
    const [loading, setLoading] = useState(false)
    const [initialLoading, setInitialLoading] = useState(true)
    const [consentGiven, setConsentGiven] = useState(false)
    
    // Application progress state
    const [applicationProgress, setApplicationProgress] = useState(null)
    const [hasExistingApplication, setHasExistingApplication] = useState(false)
    
    // Form Data
    const [formData, setFormData] = useState({
        // Personal Information
        fullName: '',
        birthday: '',
        gender: '',
        contactNumber: '',
        email: user?.email || '',
        permanentAddress: '',
        religion: '',
        isBaptized: '',
        
        // Educational Information
        courseOfStudy: '',
        numberOfUnits: '',
        yearLevel: '',
        cumulativeGpa: '',
        
        // Work Experience
        previousDepartment: '',
        workSupervisor: '',
        workResponsibilities: '',
        willingToWorkHoliday: '',
        
        // Skills
        skills: '',
        
        // Requirements Section
        hasIncGrades: '',
        workEvaluationGrade: '',
        convocationGrade: '',
        hasMajorInfractions: '',
        psychTestDate: '',
    })

    // Upload states for requirement photos
    const [requirementUploads, setRequirementUploads] = useState({
        grades: null,
        evaluation: null,
        convocation: null,
    })
    const [uploadingRequirement, setUploadingRequirement] = useState(null)

    // Upload states
    const [uploads, setUploads] = useState({
        grades: null,
        evaluation: null,
        convocation: null,
        psych_test: null,
    })

    // Processing states
    const [processingAction, setProcessingAction] = useState(null)

    // Signature
    const [signatureConfirmed, setSignatureConfirmed] = useState(false)

    // Dropdown modal states
    const [showReligionModal, setShowReligionModal] = useState(false)
    const [showCourseModal, setShowCourseModal] = useState(false)
    const [otherReligion, setOtherReligion] = useState('')

    // Date picker states
    const [showDatePicker, setShowDatePicker] = useState(false)
    const [selectedDate, setSelectedDate] = useState(null)
    const [showPsychTestDatePicker, setShowPsychTestDatePicker] = useState(false)

    // Notification modal (replaces browser alerts)
    const [notification, setNotification] = useState({ visible: false, title: '', message: '', type: 'info' })

    const showNotification = (title, message, type = 'info', onDismiss) => {
        setNotification({ visible: true, title, message, type, onDismiss })
    }

    const hideNotification = () => {
        setNotification(prev => {
            if (prev.onDismiss) prev.onDismiss()
            return { ...prev, visible: false }
        })
    }

    // Check for existing application on load
    useEffect(() => {
        checkExistingApplication()
    }, [])

    const checkExistingApplication = async () => {
        try {
            const response = await scholarshipService.getReturningProgress()
            if (response.success && response.hasApplication) {
                setHasExistingApplication(true)
                setApplicationProgress(response.application)
            }
        } catch (error) {
            console.log('No existing application found:', error.message)
        } finally {
            setInitialLoading(false)
        }
    }

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const pickRequirementImage = async (requirementType) => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
            if (status !== 'granted') {
                showNotification('Permission needed', 'Please allow access to your photo library to upload documents.', 'error')
                return
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.8,
            })

            if (!result.canceled && result.assets[0]) {
                setUploadingRequirement(requirementType)
                const asset = result.assets[0]
                const fileName = (asset.uri.split('/').pop() || 'image.jpg').split('?')[0] || 'image.jpg'
                const fileType = asset.mimeType || 'image/jpeg'

                let filePath = asset.uri

                try {
                    if (Platform.OS === 'web') {
                        const response = await fetch(asset.uri)
                        const blob = await response.blob()
                        const file = new File([blob], fileName, { type: fileType })
                        const uploadResponse = await uploadFile(file, `requirement_${requirementType}`)
                        if (uploadResponse.success && uploadResponse.file?.url) {
                            filePath = uploadResponse.file.url
                        }
                    } else {
                        const uploadResponse = await uploadFile({
                            uri: asset.uri,
                            name: fileName,
                            type: fileType,
                        }, `requirement_${requirementType}`)
                        if (uploadResponse.success && uploadResponse.file?.url) {
                            filePath = uploadResponse.file.url
                        }
                    }
                } catch (uploadError) {
                    console.log('Upload error:', uploadError)
                }

                setRequirementUploads(prev => ({ ...prev, [requirementType]: filePath }))
                showNotification('Success', 'Photo uploaded successfully!', 'success')
            }
        } catch (error) {
            console.error('Image pick error:', error)
            showNotification('Upload Error', error.message || 'Failed to upload photo.', 'error')
        } finally {
            setUploadingRequirement(null)
        }
    }

    const validateForm = () => {
        const requiredFields = [
            'fullName', 'birthday', 'gender', 'contactNumber', 
            'email', 'permanentAddress', 'religion', 'courseOfStudy', 
            'numberOfUnits', 'yearLevel', 'cumulativeGpa',
            'previousDepartment', 'workSupervisor', 'workResponsibilities',
            'willingToWorkHoliday'
        ]
        
        for (const field of requiredFields) {
            if (!formData[field]?.trim()) {
                const fieldName = field.replace(/([A-Z])/g, ' $1').toLowerCase()
                showNotification('Missing Information', `Please fill in the ${fieldName} field.`, 'error')
                return false
            }
        }

        if (formData.religion === 'Others' && !otherReligion?.trim()) {
            showNotification('Missing Information', 'Please specify your religion.', 'error')
            return false
        }

        if (!consentGiven) {
            showNotification('Consent Required', 'Please read and accept the privacy notice and consent.', 'error')
            return false
        }

        if (!signatureConfirmed) {
            showNotification('Signature Required', 'Please confirm your electronic signature to submit the application.', 'error')
            return false
        }

        return true
    }

    const handleSubmit = async () => {
        if (!validateForm()) return

        setLoading(true)
        try {
            const applicationData = {
                applicantType: 'returning',
                ...formData,
                religion: formData.religion === 'Others' ? otherReligion : formData.religion,
                gradesUpload: requirementUploads.grades,
                evaluationUpload: requirementUploads.evaluation,
                convocationUpload: requirementUploads.convocation,
            }

            const response = await scholarshipService.submitApplication(applicationData)
            
            if (response.success) {
                setHasExistingApplication(true)
                await checkExistingApplication()
                showNotification(
                    'Application Started!',
                    'Your returning student application has been created. Now complete the requirements to proceed.',
                    'success',
                    () => router.replace('/(auth)/login')
                )
            }
        } catch (error) {
            console.error('Error submitting application:', error)
            const errorMessage = error.message || 'Failed to submit application. Please try again.'
            showNotification('Submission Error', errorMessage, 'error')
        } finally {
            setLoading(false)
        }
    }

    // Send DSF commitment request
    const handleSendDsfRequest = async () => {
        setProcessingAction('dsf')
        try {
            const response = await scholarshipService.sendDsfRequest()
            if (response.success) {
                showNotification('Success!', response.message, 'success')
                await checkExistingApplication()
            }
        } catch (error) {
            showNotification('Error', error.message, 'error')
        } finally {
            setProcessingAction(null)
        }
    }

    // Send SSO request
    const handleSendSsoRequest = async () => {
        setProcessingAction('sso')
        try {
            const response = await scholarshipService.sendSsoRequest()
            if (response.success) {
                showNotification('Success!', response.message, 'success')
                await checkExistingApplication()
            }
        } catch (error) {
            showNotification('Error', error.message, 'error')
        } finally {
            setProcessingAction(null)
        }
    }

    // Pick and upload image
    const pickImage = async (requirementType) => {
        try {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync()
            if (status !== 'granted') {
                showNotification('Permission needed', 'Please allow access to your photo library to upload documents.', 'error')
                return
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.8,
            })

            if (!result.canceled && result.assets[0]) {
                setProcessingAction(requirementType)
                
                // Create file object for upload
                const asset = result.assets[0]
                const fileName = asset.uri.split('/').pop()
                const fileType = asset.mimeType || 'image/jpeg'

                // For web, we'll use the URI directly; for native, upload the file
                let filePath = asset.uri

                if (Platform.OS !== 'web') {
                    // Upload file to server
                    try {
                        const uploadResponse = await uploadFile({
                            uri: asset.uri,
                            name: fileName,
                            type: fileType,
                        }, `returning_${requirementType}`)
                        
                        if (uploadResponse.success) {
                            filePath = uploadResponse.filePath
                        }
                    } catch (uploadError) {
                        console.log('Upload error:', uploadError)
                        // Use local URI as fallback
                    }
                }

                // Update the requirement with the file path
                const response = await scholarshipService.uploadRequirement(requirementType, filePath)
                
                if (response.success) {
                    setUploads(prev => ({ ...prev, [requirementType]: filePath }))
                    showNotification('Success!', response.message, 'success')
                    await checkExistingApplication()
                }
            }
        } catch (error) {
            console.error('Image pick error:', error)
            showNotification('Error', error.message, 'error')
        } finally {
            setProcessingAction(null)
        }
    }

    // Get requirement status
    const getRequirementStatus = (req) => {
        if (!applicationProgress) return 'locked'

        switch (req.type) {
            case 'dsf_approval':
                if (applicationProgress.dsf_commitment_status === 'approved') return 'approved'
                if (applicationProgress.dsf_commitment_status === 'rejected') return 'rejected'
                if (applicationProgress.dsf_sent_at) return 'pending'
                return 'action_needed'

            case 'sso_approval':
                // Check prerequisites first
                if (applicationProgress.dsf_commitment_status !== 'approved') return 'locked'
                if (!applicationProgress.grades_upload || !applicationProgress.evaluation_form_upload || !applicationProgress.convocation_grade_upload) return 'locked'
                
                if (applicationProgress.sso_approval_status === 'approved') return 'approved'
                if (applicationProgress.sso_approval_status === 'rejected') return 'rejected'
                if (applicationProgress.sso_sent_at) return 'pending'
                return 'action_needed'

            case 'upload':
                const uploadField = {
                    'grades': 'grades_upload',
                    'evaluation': 'evaluation_form_upload',
                    'convocation': 'convocation_grade_upload',
                    'psych_test': 'psych_test_upload',
                }[req.uploadKey]

                // Check prerequisites
                if (req.uploadKey === 'psych_test') {
                    if (applicationProgress.sso_approval_status !== 'approved') return 'locked'
                } else {
                    if (applicationProgress.dsf_commitment_status !== 'approved') return 'locked'
                }

                if (applicationProgress[uploadField]) return 'uploaded'
                return 'action_needed'

            default:
                return 'locked'
        }
    }

    // Render requirement item
    const RequirementItem = ({ req }) => {
        const status = getRequirementStatus(req)
        const isLocked = status === 'locked'
        const isPending = status === 'pending'
        const isApproved = status === 'approved' || status === 'uploaded'
        const isRejected = status === 'rejected'
        const needsAction = status === 'action_needed'

        const getStatusIcon = () => {
            if (isApproved) return { name: 'checkmark-circle', color: colors.success }
            if (isRejected) return { name: 'close-circle', color: colors.error }
            if (isPending) return { name: 'time', color: colors.warning }
            if (isLocked) return { name: 'lock-closed', color: colors.textMuted }
            return { name: 'arrow-forward-circle', color: colors.primary }
        }

        const statusIcon = getStatusIcon()

        return (
            <View style={[
                styles.requirementItem,
                isApproved && styles.requirementItemApproved,
                isRejected && styles.requirementItemRejected,
                isPending && styles.requirementItemPending,
                isLocked && styles.requirementItemLocked,
            ]}>
                <View style={styles.requirementHeader}>
                    <View style={[styles.stepBadge, isApproved && { backgroundColor: colors.success }]}>
                        <Text style={styles.stepNumber}>{req.step}</Text>
                    </View>
                    <View style={styles.requirementContent}>
                        <Text style={[styles.requirementTitle, isLocked && styles.requirementTitleLocked]}>
                            {req.title}
                        </Text>
                        <Text style={styles.requirementDescription}>{req.description}</Text>
                    </View>
                    <Ionicons name={statusIcon.name} size={24} color={statusIcon.color} />
                </View>

                {/* Action Button */}
                {needsAction && req.type === 'dsf_approval' && (
                    <TouchableOpacity 
                        style={styles.actionButton}
                        onPress={handleSendDsfRequest}
                        disabled={processingAction === 'dsf'}
                    >
                        {processingAction === 'dsf' ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Ionicons name="send" size={18} color="#fff" />
                                <Text style={styles.actionButtonText}>Send to DSF for Approval</Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}

                {needsAction && req.type === 'sso_approval' && (
                    <TouchableOpacity 
                        style={[styles.actionButton, { backgroundColor: colors.purple }]}
                        onPress={handleSendSsoRequest}
                        disabled={processingAction === 'sso'}
                    >
                        {processingAction === 'sso' ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Ionicons name="send" size={18} color="#fff" />
                                <Text style={styles.actionButtonText}>Send to SSO for Approval</Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}

                {needsAction && req.type === 'upload' && (
                    <TouchableOpacity 
                        style={[styles.actionButton, { backgroundColor: colors.success }]}
                        onPress={() => pickImage(req.uploadKey)}
                        disabled={processingAction === req.uploadKey}
                    >
                        {processingAction === req.uploadKey ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Ionicons name="cloud-upload" size={18} color="#fff" />
                                <Text style={styles.actionButtonText}>Upload Document</Text>
                            </>
                        )}
                    </TouchableOpacity>
                )}

                {/* Status Messages */}
                {isPending && req.type === 'dsf_approval' && (
                    <View style={styles.statusMessage}>
                        <Ionicons name="hourglass" size={16} color={colors.warning} />
                        <Text style={[styles.statusMessageText, { color: colors.warning }]}>
                            Waiting for DSF approval...
                        </Text>
                    </View>
                )}

                {isPending && req.type === 'sso_approval' && (
                    <View style={styles.statusMessage}>
                        <Ionicons name="hourglass" size={16} color={colors.warning} />
                        <Text style={[styles.statusMessageText, { color: colors.warning }]}>
                            Waiting for SSO approval...
                        </Text>
                    </View>
                )}

                {isRejected && (
                    <View style={[styles.statusMessage, { backgroundColor: colors.error + '10' }]}>
                        <Ionicons name="alert-circle" size={16} color={colors.error} />
                        <Text style={[styles.statusMessageText, { color: colors.error }]}>
                            {req.type === 'dsf_approval' 
                                ? applicationProgress?.dsf_commitment_notes || 'Rejected. Please contact DSF.'
                                : applicationProgress?.sso_notes || 'Rejected. Please contact SSO.'}
                        </Text>
                    </View>
                )}

                {status === 'uploaded' && (
                    <View style={[styles.statusMessage, { backgroundColor: colors.success + '10' }]}>
                        <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                        <Text style={[styles.statusMessageText, { color: colors.success }]}>
                            Document uploaded successfully
                        </Text>
                    </View>
                )}
            </View>
        )
    }

    // Get current step status message
    const getCurrentStepStatus = () => {
        if (!applicationProgress) return null

        // Check if submitted to welfare
        if (applicationProgress.status === 'under_review') {
            return {
                icon: 'checkmark-done-circle',
                color: colors.success,
                title: 'Submitted to Student Welfare',
                message: 'All requirements complete! Your application is under review.',
                step: 7
            }
        }

        // Step 1: DSF
        if (!applicationProgress.dsf_sent_at) {
            return {
                icon: 'arrow-forward-circle',
                color: colors.primary,
                title: 'Step 1: Send to DSF',
                message: 'Click the button below to send your work-hour commitment for DSF approval.',
                step: 1
            }
        }
        if (applicationProgress.dsf_commitment_status === 'pending') {
            return {
                icon: 'hourglass',
                color: colors.warning,
                title: 'Pending DSF Approval',
                message: 'Waiting for the Director of Student Finance to approve your work-hour commitment.',
                step: 1
            }
        }
        if (applicationProgress.dsf_commitment_status === 'rejected') {
            return {
                icon: 'close-circle',
                color: colors.error,
                title: 'DSF Commitment Rejected',
                message: applicationProgress.dsf_commitment_notes || 'Your commitment was rejected. Please contact DSF for more information.',
                step: 1
            }
        }

        // Steps 2-4: Upload documents
        if (!applicationProgress.grades_upload) {
            return {
                icon: 'cloud-upload',
                color: colors.primary,
                title: 'Step 2: Upload Grades',
                message: 'DSF approved! Now upload your academic grades from AOLIS/RAO.',
                step: 2
            }
        }
        if (!applicationProgress.evaluation_form_upload) {
            return {
                icon: 'cloud-upload',
                color: colors.primary,
                title: 'Step 3: Upload Evaluation Form',
                message: 'Upload your work evaluation form showing "Satisfactory" rating.',
                step: 3
            }
        }
        if (!applicationProgress.convocation_grade_upload) {
            return {
                icon: 'cloud-upload',
                color: colors.primary,
                title: 'Step 4: Upload Convocation Grade',
                message: 'Upload your Student Convocation grade.',
                step: 4
            }
        }

        // Step 5: SSO
        if (!applicationProgress.sso_sent_at) {
            return {
                icon: 'arrow-forward-circle',
                color: colors.purple,
                title: 'Step 5: Send to SSO',
                message: 'Documents uploaded! Send your application to Student Success Office for policy review.',
                step: 5
            }
        }
        if (applicationProgress.sso_approval_status === 'pending') {
            return {
                icon: 'hourglass',
                color: colors.warning,
                title: 'Pending SSO Approval',
                message: 'Waiting for Student Success Office to verify policy adherence.',
                step: 5
            }
        }
        if (applicationProgress.sso_approval_status === 'rejected') {
            return {
                icon: 'close-circle',
                color: colors.error,
                title: 'SSO Review Rejected',
                message: applicationProgress.sso_notes || 'Policy adherence not verified. Please contact SSO.',
                step: 5
            }
        }

        // Step 6: Psychological test
        if (!applicationProgress.psych_test_upload) {
            return {
                icon: 'cloud-upload',
                color: colors.primary,
                title: 'Step 6: Upload Psychological Test',
                message: 'SSO approved! Upload your psychological test result to complete the application.',
                step: 6
            }
        }

        return null
    }

    // Progress Tracker
    const ProgressTracker = () => {
        if (!applicationProgress) return null

        const getOverallProgress = () => {
            let completed = 0
            if (applicationProgress.dsf_commitment_status === 'approved') completed++
            if (applicationProgress.grades_upload) completed++
            if (applicationProgress.evaluation_form_upload) completed++
            if (applicationProgress.convocation_grade_upload) completed++
            if (applicationProgress.sso_approval_status === 'approved') completed++
            if (applicationProgress.psych_test_upload) completed++
            return completed
        }

        const progress = getOverallProgress()
        const progressPercentage = (progress / 6) * 100
        const currentStatus = getCurrentStepStatus()

        return (
            <View style={styles.progressTracker}>
                <View style={styles.progressHeader}>
                    <Text style={styles.progressTitle}>Application Progress</Text>
                    <Text style={styles.progressCount}>{progress}/6 Complete</Text>
                </View>
                <View style={styles.progressBarContainer}>
                    <View style={[styles.progressBar, { width: `${progressPercentage}%` }]} />
                </View>
                
                {/* Current Step Indicator */}
                {currentStatus && (
                    <View style={[
                        styles.currentStepIndicator,
                        { backgroundColor: currentStatus.color + '15', borderColor: currentStatus.color }
                    ]}>
                        <View style={[styles.currentStepIconContainer, { backgroundColor: currentStatus.color }]}>
                            <Ionicons name={currentStatus.icon} size={24} color="#fff" />
                        </View>
                        <View style={styles.currentStepContent}>
                            <Text style={[styles.currentStepTitle, { color: currentStatus.color }]}>
                                {currentStatus.title}
                            </Text>
                            <Text style={styles.currentStepMessage}>{currentStatus.message}</Text>
                        </View>
                    </View>
                )}

                {/* Step Timeline */}
                <View style={styles.timeline}>
                    {[
                        { step: 1, label: 'DSF Approval', icon: 'time-outline' },
                        { step: 2, label: 'Grades', icon: 'school-outline' },
                        { step: 3, label: 'Evaluation', icon: 'star-outline' },
                        { step: 4, label: 'Convocation', icon: 'ribbon-outline' },
                        { step: 5, label: 'SSO Approval', icon: 'shield-outline' },
                        { step: 6, label: 'Psych Test', icon: 'brain-outline' },
                    ].map((item, index) => {
                        const isComplete = (
                            (item.step === 1 && applicationProgress.dsf_commitment_status === 'approved') ||
                            (item.step === 2 && applicationProgress.grades_upload) ||
                            (item.step === 3 && applicationProgress.evaluation_form_upload) ||
                            (item.step === 4 && applicationProgress.convocation_grade_upload) ||
                            (item.step === 5 && applicationProgress.sso_approval_status === 'approved') ||
                            (item.step === 6 && applicationProgress.psych_test_upload)
                        )
                        const isCurrent = currentStatus?.step === item.step
                        const isPending = (
                            (item.step === 1 && applicationProgress.dsf_sent_at && applicationProgress.dsf_commitment_status === 'pending') ||
                            (item.step === 5 && applicationProgress.sso_sent_at && applicationProgress.sso_approval_status === 'pending')
                        )
                        
                        return (
                            <View key={item.step} style={styles.timelineItem}>
                                <View style={[
                                    styles.timelineDot,
                                    isComplete && styles.timelineDotComplete,
                                    isCurrent && styles.timelineDotCurrent,
                                    isPending && styles.timelineDotPending,
                                ]}>
                                    {isComplete ? (
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    ) : isPending ? (
                                        <Ionicons name="time" size={10} color="#fff" />
                                    ) : (
                                        <Text style={[
                                            styles.timelineDotText,
                                            (isCurrent || isPending) && { color: '#fff' }
                                        ]}>{item.step}</Text>
                                    )}
                                </View>
                                <Text style={[
                                    styles.timelineLabel,
                                    isComplete && styles.timelineLabelComplete,
                                    isCurrent && styles.timelineLabelCurrent,
                                ]} numberOfLines={1}>{item.label}</Text>
                                {index < 5 && <View style={[
                                    styles.timelineConnector,
                                    isComplete && styles.timelineConnectorComplete
                                ]} />}
                            </View>
                        )
                    })}
                </View>
            </View>
        )
    }

    if (initialLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>Loading application...</Text>
            </View>
        )
    }

    // Show requirements form if application exists
    if (hasExistingApplication && applicationProgress) {
        return (
            <ImageBackground 
                source={BackgroundImage} 
                style={styles.backgroundImage}
                resizeMode="cover"
            >
                <View style={styles.overlay} />
                <ScrollView 
                    style={styles.container}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity 
                            style={styles.backButton}
                            onPress={() => router.back()}
                        >
                            <Ionicons name="arrow-back" size={24} color={colors.primary} />
                            <Text style={styles.backButtonText}>Back</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Main Content Card */}
                    <View style={styles.contentCard}>
                        {/* Title Section */}
                        <View style={styles.titleSection}>
                            <View style={styles.iconContainer}>
                                <Ionicons name="clipboard-outline" size={48} color={colors.success} />
                            </View>
                            <Text style={styles.mainTitle}>RETURNING SCHOLAR REQUIREMENTS</Text>
                            <Text style={styles.subtitle}>
                                Complete each requirement step by step to renew your scholarship
                            </Text>
                        </View>

                        {/* Progress Tracker */}
                        <ProgressTracker />

                        {/* Requirements List */}
                        <View style={styles.requirementsSection}>
                            {requirements.map((req) => (
                                <RequirementItem key={req.id} req={req} />
                            ))}
                        </View>

                        {/* Help Section */}
                        <View style={styles.helpSection}>
                            <Ionicons name="help-circle" size={24} color={colors.primary} />
                            <View style={{ flex: 1 }}>
                                <Text style={styles.helpTitle}>Need Help?</Text>
                                <Text style={styles.helpText}>
                                    If you have questions about any requirement, please contact the Student Welfare Office.
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>ScholarConnect</Text>
                        <Text style={styles.footerSubtext}>Enhanced Work Scholarship Program</Text>
                    </View>
                </ScrollView>

                {/* Notification Modal */}
                <Modal visible={notification.visible} transparent animationType="fade">
                    <TouchableOpacity style={styles.notifOverlay} activeOpacity={1} onPress={hideNotification}>
                        <View style={[styles.notifModal, notification.type === 'error' && styles.notifModalError, notification.type === 'success' && styles.notifModalSuccess]}>
                            <View style={[styles.notifIconWrap, notification.type === 'error' && styles.notifIconError, notification.type === 'success' && styles.notifIconSuccess]}>
                                <Ionicons name={notification.type === 'error' ? 'close-circle' : notification.type === 'success' ? 'checkmark-circle' : 'information-circle'} size={40} color="#fff" />
                            </View>
                            <Text style={styles.notifTitle}>{notification.title}</Text>
                            <Text style={styles.notifMessage}>{notification.message}</Text>
                            <TouchableOpacity style={[styles.notifButton, notification.type === 'error' && styles.notifButtonError, notification.type === 'success' && styles.notifButtonSuccess]} onPress={hideNotification}>
                                <Text style={styles.notifButtonText}>OK</Text>
                            </TouchableOpacity>
                        </View>
                    </TouchableOpacity>
                </Modal>
            </ImageBackground>
        )
    }

    // Show initial application form
    return (
        <ImageBackground 
            source={BackgroundImage} 
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            <View style={styles.overlay} />
            <ScrollView 
                style={styles.container}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity 
                        style={styles.backButton}
                        onPress={() => router.back()}
                    >
                        <Ionicons name="arrow-back" size={24} color={colors.primary} />
                        <Text style={styles.backButtonText}>Back</Text>
                    </TouchableOpacity>
                    
                    <View style={styles.stepBadgeHeader}>
                        <Text style={styles.stepBadgeText}>Step 1: Basic Information</Text>
                    </View>
                </View>

                {/* Main Content Card */}
                <View style={styles.contentCard}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="refresh-circle" size={48} color={colors.success} />
                        </View>
                        <Text style={styles.universityName}>Adventist University of the Philippines</Text>
                        <Text style={styles.mainTitle}>WORK SCHOLAR APPLICATION FORM</Text>
                        <View style={[styles.applicantTypeBadge, { backgroundColor: '#E8F5E9' }]}>
                            <Ionicons name="refresh-circle" size={18} color={colors.success} />
                            <Text style={[styles.applicantTypeText, { color: colors.success }]}>RETURNING STUDENT</Text>
                        </View>
                        <View style={styles.divider} />
                    </View>

                    {/* Privacy Notice */}
                    <View style={styles.noticeSection}>
                        <View style={styles.noticeHeader}>
                            <Ionicons name="shield-checkmark" size={24} color={colors.primary} />
                            <Text style={styles.noticeTitle}>PRIVACY NOTICE</Text>
                        </View>
                        <Text style={styles.noticeText}>
                            The information collected in this application is used solely for assessing eligibility for the Enhanced Work Scholars Program at the Adventist University of the Philippines. Your personal identifiable information (PII) and other sensitive information will be securely stored and accessed only by authorized personnel in the Student Services Office involved in the selection process.
                        </Text>
                    </View>

                    {/* Consent Section */}
                    <View style={styles.consentSection}>
                        <View style={styles.noticeHeader}>
                            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
                            <Text style={styles.noticeTitle}>CONSENT</Text>
                        </View>
                        <Text style={styles.consentText}>
                            By signing and submitting this application form, you acknowledge that you have read and understood the Privacy Notice and you consent to the collection, use, and processing of your personal data as described.
                        </Text>
                        <TouchableOpacity 
                            style={styles.consentCheckbox}
                            onPress={() => setConsentGiven(!consentGiven)}
                        >
                            <View style={[styles.checkbox, consentGiven && styles.checkboxChecked]}>
                                {consentGiven && <Ionicons name="checkmark" size={16} color="#fff" />}
                            </View>
                            <Text style={styles.consentCheckboxText}>
                                I have read and agree to the Privacy Notice and Consent
                            </Text>
                        </TouchableOpacity>
                    </View>

                    {/* Personal Information Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="person" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>PERSONAL INFORMATION</Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Full Name <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={styles.textInput}
                                value={formData.fullName}
                                onChangeText={(text) => handleInputChange('fullName', text)}
                                placeholder="Enter your full name"
                                placeholderTextColor={colors.textMuted}
                            />
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Birthday <Text style={styles.required}>*</Text></Text>
                                <TouchableOpacity
                                    style={styles.datePickerButton}
                                    onPress={() => setShowDatePicker(true)}
                                >
                                    <Ionicons name="calendar" size={20} color={colors.primary} />
                                    <Text style={[
                                        styles.datePickerButtonText,
                                        !formData.birthday && { color: colors.textMuted }
                                    ]}>
                                        {formData.birthday || 'Select your birthday'}
                                    </Text>
                                </TouchableOpacity>
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Gender <Text style={styles.required}>*</Text></Text>
                                <View style={styles.radioGroup}>
                                    {['Male', 'Female'].map((option) => (
                                        <TouchableOpacity
                                            key={option}
                                            style={styles.radioOption}
                                            onPress={() => handleInputChange('gender', option)}
                                        >
                                            <View style={[styles.radio, formData.gender === option && styles.radioSelected]}>
                                                {formData.gender === option && <View style={styles.radioInner} />}
                                            </View>
                                            <Text style={styles.radioText}>{option}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Contact Number <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.contactNumber}
                                    onChangeText={(text) => handleInputChange('contactNumber', text)}
                                    placeholder="09XX XXX XXXX"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="phone-pad"
                                />
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Email Address <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.email}
                                    onChangeText={(text) => handleInputChange('email', text)}
                                    placeholder="email@example.com"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Permanent Address <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.textInput, styles.textArea]}
                                value={formData.permanentAddress}
                                onChangeText={(text) => handleInputChange('permanentAddress', text)}
                                placeholder="Enter your complete address"
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={3}
                            />
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Religion <Text style={styles.required}>*</Text></Text>
                                <TouchableOpacity
                                    style={styles.dropdownButton}
                                    onPress={() => setShowReligionModal(true)}
                                >
                                    <Text style={[
                                        styles.dropdownButtonText,
                                        !formData.religion && { color: colors.textMuted }
                                    ]}>
                                        {formData.religion || 'Select your religion'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>If SDA, are you baptized?</Text>
                                <View style={styles.radioGroup}>
                                    {['Yes', 'No'].map((option) => (
                                        <TouchableOpacity
                                            key={option}
                                            style={styles.radioOption}
                                            onPress={() => handleInputChange('isBaptized', option)}
                                        >
                                            <View style={[styles.radio, formData.isBaptized === option && styles.radioSelected]}>
                                                {formData.isBaptized === option && <View style={styles.radioInner} />}
                                            </View>
                                            <Text style={styles.radioText}>{option}</Text>
                                        </TouchableOpacity>
                                    ))}
                                </View>
                            </View>
                        </View>
                    </View>

                    {/* Educational Information Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="school" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>EDUCATIONAL INFORMATION</Text>
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 2 }]}>
                                <Text style={styles.inputLabel}>Course of Study <Text style={styles.required}>*</Text></Text>
                                <TouchableOpacity
                                    style={styles.dropdownButton}
                                    onPress={() => setShowCourseModal(true)}
                                >
                                    <Text style={[
                                        styles.dropdownButtonText,
                                        !formData.courseOfStudy && { color: colors.textMuted }
                                    ]} numberOfLines={1}>
                                        {formData.courseOfStudy || 'Select your course'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Units <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.numberOfUnits}
                                    onChangeText={(text) => handleInputChange('numberOfUnits', text)}
                                    placeholder="e.g., 21"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Year Level <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.yearLevel}
                                    onChangeText={(text) => handleInputChange('yearLevel', text)}
                                    placeholder="e.g., 2nd Year"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Cumulative GPA <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.cumulativeGpa}
                                    onChangeText={(text) => handleInputChange('cumulativeGpa', text)}
                                    placeholder="e.g., 3.50"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="decimal-pad"
                                />
                            </View>
                        </View>
                    </View>

                    {/* Work Experience Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="briefcase" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>WORK EXPERIENCE</Text>
                        </View>

                        <View style={styles.rowInputs}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Previous Department <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.previousDepartment}
                                    onChangeText={(text) => handleInputChange('previousDepartment', text)}
                                    placeholder="e.g., Library"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Work Supervisor <Text style={styles.required}>*</Text></Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.workSupervisor}
                                    onChangeText={(text) => handleInputChange('workSupervisor', text)}
                                    placeholder="Name of supervisor"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Nature of work / Responsibilities <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.textInput, styles.textArea]}
                                value={formData.workResponsibilities}
                                onChangeText={(text) => handleInputChange('workResponsibilities', text)}
                                placeholder="Describe your previous work responsibilities..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={4}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Are you willing to work during holiday? <Text style={styles.required}>*</Text></Text>
                            <View style={styles.radioGroup}>
                                {['Yes', 'No', 'It depends'].map((option) => (
                                    <TouchableOpacity
                                        key={option}
                                        style={styles.radioOption}
                                        onPress={() => handleInputChange('willingToWorkHoliday', option)}
                                    >
                                        <View style={[styles.radio, formData.willingToWorkHoliday === option && styles.radioSelected]}>
                                            {formData.willingToWorkHoliday === option && <View style={styles.radioInner} />}
                                        </View>
                                        <Text style={styles.radioText}>{option}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </View>

                    {/* Skills Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="construct" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>SKILLS AND QUALIFICATIONS</Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Please list skills related to the position</Text>
                            <TextInput
                                style={[styles.textInput, styles.textArea]}
                                value={formData.skills}
                                onChangeText={(text) => handleInputChange('skills', text)}
                                placeholder="List your relevant skills..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={4}
                            />
                        </View>
                    </View>

                    {/* Requirements Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="clipboard" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>REQUIREMENTS</Text>
                        </View>

                        {/* 1. Work-hour obligations */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>1.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>Work-hour obligations</Text>
                                <Text style={styles.requirementSubText}>Director of Student Finance (DSF)</Text>
                            </View>
                        </View>

                        {/* 2. Academic Obligations */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>2.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>Academic Obligations: No incomplete (INC) grades at the end of each semester</Text>
                                <Text style={styles.requirementSubText}>(Please submit printed grades from AOLIS/RAO)</Text>
                                <View style={styles.checkboxRow}>
                                    <TouchableOpacity
                                        style={styles.checkboxOption}
                                        onPress={() => handleInputChange('hasIncGrades', 'With INC')}
                                    >
                                        <View style={[styles.checkbox, formData.hasIncGrades === 'With INC' && styles.checkboxChecked]}>
                                            {formData.hasIncGrades === 'With INC' && <Ionicons name="checkmark" size={14} color="#fff" />}
                                        </View>
                                        <Text style={styles.checkboxText}>With INC</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={styles.checkboxOption}
                                        onPress={() => handleInputChange('hasIncGrades', 'Without INC')}
                                    >
                                        <View style={[styles.checkbox, formData.hasIncGrades === 'Without INC' && styles.checkboxChecked]}>
                                            {formData.hasIncGrades === 'Without INC' && <Ionicons name="checkmark" size={14} color="#fff" />}
                                        </View>
                                        <Text style={styles.checkboxText}>Without INC</Text>
                                    </TouchableOpacity>
                                </View>
                                
                                {/* Upload Grades Photo */}
                                {formData.hasIncGrades && (
                                    <View style={styles.uploadSection}>
                                        <TouchableOpacity
                                            style={[
                                                styles.uploadButton,
                                                requirementUploads.grades && styles.uploadButtonSuccess
                                            ]}
                                            onPress={() => pickRequirementImage('grades')}
                                            disabled={uploadingRequirement === 'grades'}
                                        >
                                            {uploadingRequirement === 'grades' ? (
                                                <ActivityIndicator color={colors.primary} size="small" />
                                            ) : (
                                                <>
                                                    <Ionicons 
                                                        name={requirementUploads.grades ? "checkmark-circle" : "cloud-upload"} 
                                                        size={20} 
                                                        color={requirementUploads.grades ? colors.success : colors.primary} 
                                                    />
                                                    <Text style={[
                                                        styles.uploadButtonText,
                                                        requirementUploads.grades && { color: colors.success }
                                                    ]}>
                                                        {requirementUploads.grades ? 'Grades Photo Uploaded' : 'Upload Grades Photo'}
                                                    </Text>
                                                </>
                                            )}
                                        </TouchableOpacity>
                                        {requirementUploads.grades && (
                                            <Image 
                                                source={{ uri: requirementUploads.grades }} 
                                                style={styles.uploadPreview}
                                            />
                                        )}
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* 3. Work Evaluation */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>3.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>Minimum Work Evaluation of at least "Satisfactory"</Text>
                                <Text style={styles.requirementSubText}>(Please attached your Evaluation Form)</Text>
                                <View style={styles.requirementInputRow}>
                                    <Text style={styles.requirementInputLabel}>Work Evaluation Grade:</Text>
                                    <TextInput
                                        style={styles.requirementTextInput}
                                        value={formData.workEvaluationGrade}
                                        onChangeText={(text) => handleInputChange('workEvaluationGrade', text)}
                                        placeholder="Enter grade"
                                        placeholderTextColor={colors.textMuted}
                                    />
                                </View>
                                
                                {/* Upload Evaluation Form Photo */}
                                {formData.workEvaluationGrade && (
                                    <View style={styles.uploadSection}>
                                        <TouchableOpacity
                                            style={[
                                                styles.uploadButton,
                                                requirementUploads.evaluation && styles.uploadButtonSuccess
                                            ]}
                                            onPress={() => pickRequirementImage('evaluation')}
                                            disabled={uploadingRequirement === 'evaluation'}
                                        >
                                            {uploadingRequirement === 'evaluation' ? (
                                                <ActivityIndicator color={colors.primary} size="small" />
                                            ) : (
                                                <>
                                                    <Ionicons 
                                                        name={requirementUploads.evaluation ? "checkmark-circle" : "cloud-upload"} 
                                                        size={20} 
                                                        color={requirementUploads.evaluation ? colors.success : colors.primary} 
                                                    />
                                                    <Text style={[
                                                        styles.uploadButtonText,
                                                        requirementUploads.evaluation && { color: colors.success }
                                                    ]}>
                                                        {requirementUploads.evaluation ? 'Evaluation Form Uploaded' : 'Upload Evaluation Form Photo'}
                                                    </Text>
                                                </>
                                            )}
                                        </TouchableOpacity>
                                        {requirementUploads.evaluation && (
                                            <Image 
                                                source={{ uri: requirementUploads.evaluation }} 
                                                style={styles.uploadPreview}
                                            />
                                        )}
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* 4. Student Convocation */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>4.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>At least a "Satisfactory" grade in Student Convocation</Text>
                                <View style={styles.requirementInputRow}>
                                    <Text style={styles.requirementInputLabel}>Student Convocation Grade:</Text>
                                    <TextInput
                                        style={styles.requirementTextInput}
                                        value={formData.convocationGrade}
                                        onChangeText={(text) => handleInputChange('convocationGrade', text)}
                                        placeholder="Enter grade"
                                        placeholderTextColor={colors.textMuted}
                                    />
                                </View>
                                
                                {/* Upload Convocation Grade Photo */}
                                {formData.convocationGrade && (
                                    <View style={styles.uploadSection}>
                                        <TouchableOpacity
                                            style={[
                                                styles.uploadButton,
                                                requirementUploads.convocation && styles.uploadButtonSuccess
                                            ]}
                                            onPress={() => pickRequirementImage('convocation')}
                                            disabled={uploadingRequirement === 'convocation'}
                                        >
                                            {uploadingRequirement === 'convocation' ? (
                                                <ActivityIndicator color={colors.primary} size="small" />
                                            ) : (
                                                <>
                                                    <Ionicons 
                                                        name={requirementUploads.convocation ? "checkmark-circle" : "cloud-upload"} 
                                                        size={20} 
                                                        color={requirementUploads.convocation ? colors.success : colors.primary} 
                                                    />
                                                    <Text style={[
                                                        styles.uploadButtonText,
                                                        requirementUploads.convocation && { color: colors.success }
                                                    ]}>
                                                        {requirementUploads.convocation ? 'Convocation Grade Uploaded' : 'Upload Convocation Grade Photo'}
                                                    </Text>
                                                </>
                                            )}
                                        </TouchableOpacity>
                                        {requirementUploads.convocation && (
                                            <Image 
                                                source={{ uri: requirementUploads.convocation }} 
                                                style={styles.uploadPreview}
                                            />
                                        )}
                                    </View>
                                )}
                            </View>
                        </View>

                        {/* 5. Policy Adherence */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>5.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>Adherence to university policies and standards</Text>
                                <Text style={styles.requirementSubText}>Student Success Office</Text>
                                <View style={styles.checkboxRow}>
                                    <TouchableOpacity
                                        style={styles.checkboxOption}
                                        onPress={() => handleInputChange('hasMajorInfractions', 'With record')}
                                    >
                                        <View style={[styles.checkbox, formData.hasMajorInfractions === 'With record' && styles.checkboxChecked]}>
                                            {formData.hasMajorInfractions === 'With record' && <Ionicons name="checkmark" size={14} color="#fff" />}
                                        </View>
                                        <Text style={styles.checkboxText}>With record of major or critical infractions</Text>
                                    </TouchableOpacity>
                                </View>
                                <View style={styles.checkboxRow}>
                                    <TouchableOpacity
                                        style={styles.checkboxOption}
                                        onPress={() => handleInputChange('hasMajorInfractions', 'Without record')}
                                    >
                                        <View style={[styles.checkbox, formData.hasMajorInfractions === 'Without record' && styles.checkboxChecked]}>
                                            {formData.hasMajorInfractions === 'Without record' && <Ionicons name="checkmark" size={14} color="#fff" />}
                                        </View>
                                        <Text style={styles.checkboxText}>Without record of major or critical infractions</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* 6. Psychological Test */}
                        <View style={styles.requirementRow}>
                            <Text style={styles.requirementNumber}>6.</Text>
                            <View style={styles.requirementTextContainer}>
                                <Text style={styles.requirementMainText}>Psychological Test Result</Text>
                                <View style={styles.requirementInputRow}>
                                    <Text style={styles.requirementInputLabel}>Date taken:</Text>
                                    <TouchableOpacity
                                        style={styles.psychTestDateButton}
                                        onPress={() => setShowPsychTestDatePicker(true)}
                                    >
                                        <Ionicons name="calendar" size={18} color={colors.primary} />
                                        <Text style={[
                                            styles.psychTestDateText,
                                            !formData.psychTestDate && { color: colors.textMuted }
                                        ]}>
                                            {formData.psychTestDate || 'Select date'}
                                        </Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        </View>

                        {/* Note Section */}
                        <View style={styles.noteSection}>
                            <Text style={styles.noteTitle}>NOTE:</Text>
                            <Text style={styles.noteText}>
                                If you were not able to fully meet one or two requirements, but you still intend to continue your studies under the Work Scholarship Program, you are encouraged to send an email or appeal to the Scholarship Committee at <Text style={styles.noteEmail}>studentwelfareoffice@aup.edu.ph</Text>.
                            </Text>
                        </View>
                    </View>

                    {/* Declaration Section */}
                    <View style={styles.declarationSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="document-lock" size={22} color={colors.accent} />
                            <Text style={styles.sectionTitle}>DECLARATION</Text>
                        </View>
                        <Text style={styles.declarationText}>
                            I declare that the information provided in this application is accurate and complete to the best of my knowledge. I understand that any false statements may result in disqualification from the Enhanced Work Scholarship Program.
                        </Text>
                        
                        <TouchableOpacity 
                            style={styles.signatureBox}
                            onPress={() => setSignatureConfirmed(!signatureConfirmed)}
                        >
                            <View style={[styles.checkbox, signatureConfirmed && styles.checkboxChecked]}>
                                {signatureConfirmed && <Ionicons name="checkmark" size={16} color="#fff" />}
                            </View>
                            <View style={styles.signatureContent}>
                                <Text style={styles.signatureLabel}>Electronic Signature Confirmation</Text>
                                <Text style={styles.signatureHint}>
                                    By checking this box, I confirm that I am {formData.fullName || '[Your Name]'} and this serves as my electronic signature.
                                </Text>
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Submit Button */}
                    <TouchableOpacity 
                        style={[styles.submitButton, loading && styles.submitButtonDisabled]}
                        onPress={handleSubmit}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <>
                                <Ionicons name="arrow-forward" size={22} color="#fff" />
                                <Text style={styles.submitButtonText}>Continue to Requirements</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>ScholarConnect</Text>
                    <Text style={styles.footerSubtext}>Enhanced Work Scholarship Program</Text>
                </View>
            </ScrollView>

            {/* Religion Selection Modal */}
            <Modal
                visible={showReligionModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowReligionModal(false)}
            >
                <TouchableOpacity 
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowReligionModal(false)}
                >
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Religion</Text>
                            <TouchableOpacity onPress={() => setShowReligionModal(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.modalScrollView}>
                            {religionOptions.map((religion) => (
                                <TouchableOpacity
                                    key={religion}
                                    style={[
                                        styles.modalOption,
                                        formData.religion === religion && styles.modalOptionSelected
                                    ]}
                                    onPress={() => {
                                        handleInputChange('religion', religion)
                                        setShowReligionModal(false)
                                    }}
                                >
                                    <Text style={[
                                        styles.modalOptionText,
                                        formData.religion === religion && styles.modalOptionTextSelected
                                    ]}>
                                        {religion}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Course Selection Modal */}
            <Modal
                visible={showCourseModal}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowCourseModal(false)}
            >
                <TouchableOpacity 
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={() => setShowCourseModal(false)}
                >
                    <View style={[styles.modalContent, { maxHeight: '80%' }]}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Select Course</Text>
                            <TouchableOpacity onPress={() => setShowCourseModal(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <ScrollView style={styles.modalScrollView}>
                            {courseOptions.map((course, index) => (
                                course.isHeader ? (
                                    <View key={index} style={styles.courseHeader}>
                                        <Text style={styles.courseHeaderText}>{course.label}</Text>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        key={index}
                                        style={[
                                            styles.modalOption,
                                            formData.courseOfStudy === course.value && styles.modalOptionSelected
                                        ]}
                                        onPress={() => {
                                            handleInputChange('courseOfStudy', course.value)
                                            setShowCourseModal(false)
                                        }}
                                    >
                                        <Text style={[
                                            styles.modalOptionText,
                                            formData.courseOfStudy === course.value && styles.modalOptionTextSelected
                                        ]}>
                                            {course.label}
                                        </Text>
                                    </TouchableOpacity>
                                )
                            ))}
                        </ScrollView>
                    </View>
                </TouchableOpacity>
            </Modal>

            {/* Date Picker Modal */}
            <Modal
                visible={showDatePicker}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowDatePicker(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { maxWidth: 400 }]}>
                        <View style={styles.modalHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <Ionicons name="calendar" size={24} color={colors.primary} />
                                <Text style={styles.modalTitle}>Select Birthday</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.datePickerContainer}>
                            {Platform.OS === 'web' ? (
                                <input
                                    type="date"
                                    value={selectedDate ? selectedDate.toISOString().split('T')[0] : ''}
                                    onChange={(e) => {
                                        const date = new Date(e.target.value)
                                        setSelectedDate(date)
                                        const formattedDate = `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`
                                        handleInputChange('birthday', formattedDate)
                                    }}
                                    style={{
                                        width: '100%',
                                        padding: 16,
                                        fontSize: 18,
                                        borderRadius: 12,
                                        border: `2px solid ${colors.primary}`,
                                        backgroundColor: colors.backgroundLight,
                                        color: colors.text,
                                        outline: 'none',
                                    }}
                                    max={new Date().toISOString().split('T')[0]}
                                />
                            ) : (
                                <View style={{ width: '100%' }}>
                                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 12, textAlign: 'center' }}>
                                        Enter your birthday in MM/DD/YYYY format
                                    </Text>
                                    <TextInput
                                        style={[styles.textInput, { textAlign: 'center', fontSize: 18 }]}
                                        value={formData.birthday}
                                        onChangeText={(text) => handleInputChange('birthday', text)}
                                        placeholder="MM/DD/YYYY"
                                        placeholderTextColor={colors.textMuted}
                                        keyboardType="numbers-and-punctuation"
                                    />
                                </View>
                            )}
                        </View>
                        <TouchableOpacity
                            style={styles.datePickerConfirmButton}
                            onPress={() => setShowDatePicker(false)}
                        >
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.datePickerConfirmText}>Confirm</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Psych Test Date Picker Modal */}
            <Modal
                visible={showPsychTestDatePicker}
                transparent={true}
                animationType="fade"
                onRequestClose={() => setShowPsychTestDatePicker(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={[styles.modalContent, { maxWidth: 400 }]}>
                        <View style={styles.modalHeader}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                                <Ionicons name="calendar" size={24} color={colors.primary} />
                                <Text style={styles.modalTitle}>Psychological Test Date</Text>
                            </View>
                            <TouchableOpacity onPress={() => setShowPsychTestDatePicker(false)}>
                                <Ionicons name="close" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.datePickerContainer}>
                            {Platform.OS === 'web' ? (
                                <input
                                    type="date"
                                    value={formData.psychTestDate ? (() => {
                                        const parts = formData.psychTestDate.split('/')
                                        if (parts.length === 3) {
                                            return `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`
                                        }
                                        return ''
                                    })() : ''}
                                    onChange={(e) => {
                                        const date = new Date(e.target.value)
                                        const formattedDate = `${String(date.getMonth() + 1).padStart(2, '0')}/${String(date.getDate()).padStart(2, '0')}/${date.getFullYear()}`
                                        handleInputChange('psychTestDate', formattedDate)
                                    }}
                                    style={{
                                        width: '100%',
                                        padding: 16,
                                        fontSize: 18,
                                        borderRadius: 12,
                                        border: `2px solid ${colors.primary}`,
                                        backgroundColor: colors.backgroundLight,
                                        color: colors.text,
                                        outline: 'none',
                                    }}
                                    max={new Date().toISOString().split('T')[0]}
                                />
                            ) : (
                                <View style={{ width: '100%' }}>
                                    <Text style={{ fontSize: 14, color: colors.textSecondary, marginBottom: 12, textAlign: 'center' }}>
                                        Enter the date in MM/DD/YYYY format
                                    </Text>
                                    <TextInput
                                        style={[styles.textInput, { textAlign: 'center', fontSize: 18 }]}
                                        value={formData.psychTestDate}
                                        onChangeText={(text) => handleInputChange('psychTestDate', text)}
                                        placeholder="MM/DD/YYYY"
                                        placeholderTextColor={colors.textMuted}
                                        keyboardType="numbers-and-punctuation"
                                    />
                                </View>
                            )}
                        </View>
                        <TouchableOpacity
                            style={styles.datePickerConfirmButton}
                            onPress={() => setShowPsychTestDatePicker(false)}
                        >
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.datePickerConfirmText}>Confirm</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

            {/* Notification Modal */}
            <Modal visible={notification.visible} transparent animationType="fade">
                <TouchableOpacity style={styles.notifOverlay} activeOpacity={1} onPress={hideNotification}>
                    <View style={[styles.notifModal, notification.type === 'error' && styles.notifModalError, notification.type === 'success' && styles.notifModalSuccess]}>
                        <View style={[styles.notifIconWrap, notification.type === 'error' && styles.notifIconError, notification.type === 'success' && styles.notifIconSuccess]}>
                            <Ionicons name={notification.type === 'error' ? 'close-circle' : notification.type === 'success' ? 'checkmark-circle' : 'information-circle'} size={40} color="#fff" />
                        </View>
                        <Text style={styles.notifTitle}>{notification.title}</Text>
                        <Text style={styles.notifMessage}>{notification.message}</Text>
                        <TouchableOpacity style={[styles.notifButton, notification.type === 'error' && styles.notifButtonError, notification.type === 'success' && styles.notifButtonSuccess]} onPress={hideNotification}>
                            <Text style={styles.notifButtonText}>OK</Text>
                        </TouchableOpacity>
                    </View>
                </TouchableOpacity>
            </Modal>
        </ImageBackground>
    )
}

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.55)',
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 40,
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
        paddingTop: Platform.OS === 'ios' ? 60 : 40,
        paddingHorizontal: 20,
        marginBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 25,
        gap: 8,
    },
    backButtonText: {
        color: colors.primary,
        fontSize: 16,
        fontWeight: '600',
    },
    stepBadgeHeader: {
        backgroundColor: colors.accent,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
    },
    stepBadgeText: {
        color: colors.text,
        fontSize: 14,
        fontWeight: 'bold',
    },
    contentCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.98)',
        marginHorizontal: 20,
        borderRadius: 24,
        padding: 30,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 20,
        elevation: 10,
    },
    titleSection: {
        alignItems: 'center',
        marginBottom: 25,
    },
    iconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#E8F5E9',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        borderWidth: 3,
        borderColor: colors.success,
    },
    universityName: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 8,
    },
    mainTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 12,
    },
    subtitle: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
    },
    applicantTypeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 8,
        marginBottom: 15,
    },
    applicantTypeText: {
        fontSize: 14,
        fontWeight: 'bold',
    },
    divider: {
        width: 80,
        height: 4,
        backgroundColor: colors.success,
        borderRadius: 2,
    },
    progressTracker: {
        backgroundColor: colors.backgroundLight,
        padding: 20,
        borderRadius: 16,
        marginBottom: 24,
    },
    progressHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    progressTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text,
    },
    progressCount: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    progressBarContainer: {
        height: 8,
        backgroundColor: colors.border,
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        backgroundColor: colors.success,
        borderRadius: 4,
    },
    progressCompleteMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 16,
        padding: 12,
        backgroundColor: colors.success + '15',
        borderRadius: 12,
        gap: 10,
    },
    progressCompleteText: {
        flex: 1,
        fontSize: 14,
        color: colors.success,
        fontWeight: '500',
    },
    currentStepIndicator: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginTop: 16,
        padding: 16,
        borderRadius: 16,
        borderWidth: 2,
        gap: 12,
    },
    currentStepIconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    currentStepContent: {
        flex: 1,
    },
    currentStepTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    currentStepMessage: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    timeline: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginTop: 20,
        paddingHorizontal: 4,
    },
    timelineItem: {
        alignItems: 'center',
        flex: 1,
        position: 'relative',
    },
    timelineDot: {
        width: 24,
        height: 24,
        borderRadius: 12,
        backgroundColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 6,
        zIndex: 1,
    },
    timelineDotComplete: {
        backgroundColor: colors.success,
    },
    timelineDotCurrent: {
        backgroundColor: colors.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
    },
    timelineDotPending: {
        backgroundColor: colors.warning,
    },
    timelineDotText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: colors.textMuted,
    },
    timelineLabel: {
        fontSize: 9,
        color: colors.textMuted,
        textAlign: 'center',
        maxWidth: 50,
    },
    timelineLabelComplete: {
        color: colors.success,
        fontWeight: '600',
    },
    timelineLabelCurrent: {
        color: colors.primary,
        fontWeight: '600',
    },
    timelineConnector: {
        position: 'absolute',
        top: 12,
        left: '60%',
        right: '-40%',
        height: 2,
        backgroundColor: colors.border,
        zIndex: 0,
    },
    timelineConnectorComplete: {
        backgroundColor: colors.success,
    },
    requirementsSection: {
        marginBottom: 20,
    },
    requirementItem: {
        backgroundColor: colors.background,
        borderRadius: 16,
        padding: 16,
        marginBottom: 16,
        borderWidth: 2,
        borderColor: colors.border,
    },
    requirementItemApproved: {
        borderColor: colors.success,
        backgroundColor: colors.success + '08',
    },
    requirementItemRejected: {
        borderColor: colors.error,
        backgroundColor: colors.error + '08',
    },
    requirementItemPending: {
        borderColor: colors.warning,
        backgroundColor: colors.warning + '08',
    },
    requirementItemLocked: {
        opacity: 0.5,
    },
    requirementHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
    },
    stepBadge: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepNumber: {
        color: '#fff',
        fontSize: 14,
        fontWeight: 'bold',
    },
    requirementContent: {
        flex: 1,
    },
    requirementTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 4,
    },
    requirementTitleLocked: {
        color: colors.textMuted,
    },
    requirementDescription: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 12,
        marginTop: 16,
        gap: 8,
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    statusMessage: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        padding: 10,
        backgroundColor: colors.warning + '10',
        borderRadius: 8,
        gap: 8,
    },
    statusMessageText: {
        flex: 1,
        fontSize: 13,
        fontWeight: '500',
    },
    helpSection: {
        flexDirection: 'row',
        backgroundColor: colors.backgroundLight,
        padding: 16,
        borderRadius: 12,
        gap: 12,
    },
    helpTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 4,
    },
    helpText: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    noticeSection: {
        backgroundColor: colors.backgroundLight,
        padding: 20,
        borderRadius: 16,
        marginBottom: 20,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
    },
    noticeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
        gap: 10,
    },
    noticeTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
    },
    noticeText: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 22,
    },
    consentSection: {
        backgroundColor: '#E8F5E9',
        padding: 20,
        borderRadius: 16,
        marginBottom: 25,
        borderLeftWidth: 4,
        borderLeftColor: colors.success,
    },
    consentText: {
        fontSize: 13,
        color: colors.text,
        lineHeight: 22,
        marginBottom: 15,
    },
    consentCheckbox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
    },
    checkboxChecked: {
        backgroundColor: colors.success,
        borderColor: colors.success,
    },
    consentCheckboxText: {
        flex: 1,
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
    },
    formSection: {
        marginBottom: 25,
        padding: 20,
        backgroundColor: colors.background,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
    },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        gap: 10,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
    },
    inputGroup: {
        marginBottom: 16,
    },
    inputLabel: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
        marginBottom: 8,
    },
    required: {
        color: colors.error,
    },
    textInput: {
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        borderWidth: 1,
        borderColor: colors.border,
        color: colors.text,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    rowInputs: {
        flexDirection: 'row',
        gap: 15,
    },
    radioGroup: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 15,
        marginTop: 8,
    },
    radioOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    radio: {
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 2,
        borderColor: colors.border,
        justifyContent: 'center',
        alignItems: 'center',
    },
    radioSelected: {
        borderColor: colors.primary,
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: colors.primary,
    },
    radioText: {
        fontSize: 14,
        color: colors.text,
    },
    dropdownButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: colors.border,
    },
    dropdownButtonText: {
        fontSize: 15,
        color: colors.text,
        flex: 1,
    },
    datePickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 10,
    },
    datePickerButtonText: {
        flex: 1,
        fontSize: 15,
        color: colors.text,
    },
    declarationSection: {
        backgroundColor: colors.backgroundLight,
        padding: 20,
        borderRadius: 16,
        marginBottom: 25,
    },
    declarationText: {
        fontSize: 14,
        color: colors.text,
        lineHeight: 22,
        marginBottom: 20,
    },
    signatureBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 12,
        padding: 16,
        backgroundColor: colors.background,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    signatureContent: {
        flex: 1,
    },
    signatureLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 4,
    },
    signatureHint: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 20,
    },
    submitButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.success,
        paddingVertical: 16,
        borderRadius: 30,
        gap: 12,
    },
    submitButtonDisabled: {
        backgroundColor: colors.textMuted,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    footer: {
        alignItems: 'center',
        paddingVertical: 30,
        marginTop: 20,
    },
    footerText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 4,
    },
    footerSubtext: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    modalContent: {
        backgroundColor: colors.background,
        borderRadius: 16,
        width: '100%',
        maxWidth: 500,
        maxHeight: '70%',
        overflow: 'hidden',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        backgroundColor: colors.backgroundLight,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
    },
    modalScrollView: {
        maxHeight: 400,
    },
    modalOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    modalOptionSelected: {
        backgroundColor: colors.backgroundLight,
    },
    modalOptionText: {
        fontSize: 15,
        color: colors.text,
    },
    modalOptionTextSelected: {
        color: colors.primary,
        fontWeight: '600',
    },
    courseHeader: {
        backgroundColor: colors.primary + '10',
        paddingHorizontal: 16,
        paddingVertical: 10,
    },
    courseHeaderText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: colors.primary,
    },
    requirementRow: {
        flexDirection: 'row',
        marginBottom: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    requirementNumber: {
        fontSize: 14,
        fontWeight: 'bold',
        color: colors.text,
        width: 24,
        marginTop: 2,
    },
    requirementTextContainer: {
        flex: 1,
    },
    requirementMainText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text,
        lineHeight: 22,
        marginBottom: 4,
    },
    requirementSubText: {
        fontSize: 13,
        color: colors.textSecondary,
        fontStyle: 'italic',
        marginBottom: 12,
    },
    checkboxRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: 8,
        gap: 8,
    },
    checkboxOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: colors.backgroundLight,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.border,
    },
    checkboxText: {
        fontSize: 14,
        color: colors.text,
    },
    requirementInputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        gap: 12,
        flexWrap: 'wrap',
    },
    requirementInputLabel: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
    },
    requirementTextInput: {
        flex: 1,
        minWidth: 150,
        backgroundColor: colors.backgroundLight,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        fontSize: 14,
        borderWidth: 1,
        borderColor: colors.border,
        color: colors.text,
    },
    noteSection: {
        backgroundColor: colors.accent + '15',
        padding: 16,
        borderRadius: 12,
        marginTop: 10,
        borderLeftWidth: 4,
        borderLeftColor: colors.accent,
    },
    noteTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
    },
    noteText: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 20,
        fontStyle: 'italic',
    },
    noteEmail: {
        color: colors.primary,
        fontStyle: 'normal',
        fontWeight: '600',
    },
    psychTestDateButton: {
        flex: 1,
        minWidth: 150,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 12,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 8,
    },
    psychTestDateText: {
        fontSize: 14,
        color: colors.text,
    },
    uploadSection: {
        marginTop: 12,
        gap: 10,
    },
    uploadButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.backgroundLight,
        borderWidth: 2,
        borderColor: colors.primary,
        borderStyle: 'dashed',
        borderRadius: 12,
        paddingVertical: 14,
        paddingHorizontal: 20,
        gap: 10,
    },
    uploadButtonSuccess: {
        borderColor: colors.success,
        borderStyle: 'solid',
        backgroundColor: colors.success + '10',
    },
    uploadButtonText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    uploadPreview: {
        width: '100%',
        height: 150,
        borderRadius: 10,
        resizeMode: 'contain',
        backgroundColor: colors.backgroundLight,
        borderWidth: 1,
        borderColor: colors.border,
    },
    datePickerContainer: {
        padding: 20,
        alignItems: 'center',
    },
    datePickerConfirmButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 12,
        marginHorizontal: 16,
        marginBottom: 16,
        gap: 8,
    },
    datePickerConfirmText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    notifOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    notifModal: {
        backgroundColor: colors.background,
        borderRadius: 20,
        padding: 28,
        minWidth: 280,
        maxWidth: 400,
        alignItems: 'center',
        borderWidth: 2,
        borderColor: colors.primary,
    },
    notifModalError: {
        borderColor: colors.error,
    },
    notifModalSuccess: {
        borderColor: colors.success,
    },
    notifIconWrap: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
    },
    notifIconError: {
        backgroundColor: colors.error,
    },
    notifIconSuccess: {
        backgroundColor: colors.success,
    },
    notifTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 12,
        textAlign: 'center',
    },
    notifMessage: {
        fontSize: 15,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 24,
    },
    notifButton: {
        backgroundColor: colors.primary,
        paddingHorizontal: 32,
        paddingVertical: 14,
        borderRadius: 12,
    },
    notifButtonError: {
        backgroundColor: colors.error,
    },
    notifButtonSuccess: {
        backgroundColor: colors.success,
    },
    notifButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
})
