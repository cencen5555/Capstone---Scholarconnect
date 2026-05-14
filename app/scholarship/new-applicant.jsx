import { 
    View, 
    Text, 
    ScrollView, 
    StyleSheet, 
    TouchableOpacity,
    TextInput,
    Platform,
    ImageBackground,
    Alert,
    ActivityIndicator,
    Modal
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useState, useRef } from 'react'
// DateTimePicker is only used on native platforms - web uses HTML input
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
}

export default function NewApplicantForm() {
    const router = useRouter()
    const { user } = useUser()
    const [loading, setLoading] = useState(false)
    const [consentGiven, setConsentGiven] = useState(false)

    // Notification modal (replaces browser alerts for better UI)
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
        courseToTake: '',
        numberOfUnits: '',
        
        // Work Experience
        workExperience: '',
        
        // Skills
        skills: '',
        
        // Financial Information
        receivingOtherAid: '',
        otherAidDetails: '',
        whyApplying: '',
    })

    // File Uploads
    const [files, setFiles] = useState({
        certificateOfIndigency: null,
        recommendationLetter: null,
        medicalEvaluation: null,
        psychologicalTest: null,
    })

    // Signature
    const [signatureConfirmed, setSignatureConfirmed] = useState(false)

    // Account Password
    const [password, setPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    // Dropdown modal states
    const [showReligionModal, setShowReligionModal] = useState(false)
    const [showCourseModal, setShowCourseModal] = useState(false)
    const [otherReligion, setOtherReligion] = useState('')

    // Date picker states
    const [showDatePicker, setShowDatePicker] = useState(false)
    const [selectedDate, setSelectedDate] = useState(null)

    // File input refs for web
    const fileInputRefs = {
        certificateOfIndigency: useRef(null),
        recommendationLetter: useRef(null),
        medicalEvaluation: useRef(null),
        psychologicalTest: useRef(null),
    }

    const handleInputChange = (field, value) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const pickDocument = (fileType) => {
        if (Platform.OS === 'web') {
            // For web, trigger the hidden file input
            if (fileInputRefs[fileType]?.current) {
                fileInputRefs[fileType].current.click()
            }
        } else {
            showNotification(
                'File Upload',
                'Please use the web version to upload documents, or contact Student Welfare Office directly.',
                'info'
            )
        }
    }

    const handleFileChange = (fileType, event) => {
        const file = event.target.files?.[0]
        if (file) {
            setFiles(prev => ({ 
                ...prev, 
                [fileType]: { 
                    name: file.name, 
                    size: file.size, 
                    type: file.type,
                    file: file 
                } 
            }))
        }
    }

    const removeFile = (fileType) => {
        setFiles(prev => ({ ...prev, [fileType]: null }))
        // Reset the file input
        if (fileInputRefs[fileType]?.current) {
            fileInputRefs[fileType].current.value = ''
        }
    }

    const validateForm = () => {
        const requiredFields = [
            'fullName', 'birthday', 'gender', 'contactNumber', 
            'email', 'permanentAddress', 'religion', 'courseToTake', 
            'numberOfUnits', 'whyApplying'
        ]
        
        for (const field of requiredFields) {
            if (!formData[field]?.trim()) {
                showNotification('Missing Information', `Please fill in the ${field.replace(/([A-Z])/g, ' $1').toLowerCase()} field.`, 'error')
                return false
            }
        }

        // If religion is "Others", make sure they specified their religion
        if (formData.religion === 'Others' && !otherReligion?.trim()) {
            showNotification('Missing Information', 'Please specify your religion.', 'error')
            return false
        }

        // Check file uploads
        const requiredFiles = ['certificateOfIndigency', 'recommendationLetter', 'medicalEvaluation', 'psychologicalTest']
        for (const file of requiredFiles) {
            if (!files[file]) {
                showNotification('Missing Document', `Please upload the ${file.replace(/([A-Z])/g, ' $1').toLowerCase()}.`, 'error')
                return false
            }
        }

        if (!consentGiven) {
            showNotification('Consent Required', 'Please read and accept the privacy notice and consent.', 'error')
            return false
        }

        if (!signatureConfirmed) {
            showNotification('Signature Required', 'Please confirm your electronic signature to submit the application.', 'error')
            return false
        }

        // Validate password
        if (!password || password.length < 6) {
            showNotification('Password Required', 'Please create a password with at least 6 characters.', 'error')
            return false
        }

        if (password !== confirmPassword) {
            showNotification('Password Mismatch', 'Passwords do not match. Please try again.', 'error')
            return false
        }

        return true
    }

    const handleSubmit = async () => {
        if (!validateForm()) return

        setLoading(true)
        try {
            // Upload files first
            const uploadedFiles = {}
            const fileTypes = ['certificateOfIndigency', 'recommendationLetter', 'medicalEvaluation', 'psychologicalTest']
            
            for (const fileType of fileTypes) {
                if (files[fileType]?.file) {
                    try {
                        const uploadResult = await uploadFile(files[fileType].file, fileType)
                        if (uploadResult.success) {
                            uploadedFiles[fileType] = uploadResult.file.url
                        }
                    } catch (uploadError) {
                        console.error(`Error uploading ${fileType}:`, uploadError)
                        // Store filename as fallback
                        uploadedFiles[fileType] = files[fileType].name
                    }
                }
            }

            // Create application data with uploaded file URLs
            const applicationData = {
                applicantType: 'new',
                ...formData,
                // If religion is "Others", use the custom religion text
                religion: formData.religion === 'Others' ? otherReligion : formData.religion,
                password: password,
                files: {
                    certificateOfIndigency: uploadedFiles.certificateOfIndigency || files.certificateOfIndigency?.name,
                    recommendationLetter: uploadedFiles.recommendationLetter || files.recommendationLetter?.name,
                    medicalEvaluation: uploadedFiles.medicalEvaluation || files.medicalEvaluation?.name,
                    psychologicalTest: uploadedFiles.psychologicalTest || files.psychologicalTest?.name,
                }
            }

            // Submit application
            const response = await scholarshipService.submitApplication(applicationData)
            
            if (response.success) {
                showNotification(
                    'Application Submitted!',
                    'Your Work Scholarship application has been submitted successfully. Your account has been created. Please wait for the Student Welfare Office to review and approve your application before you can login.',
                    'success',
                    () => router.replace('/(auth)/login?registered=true')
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

    const FileUploadBox = ({ label, fileType, required = true }) => (
        <View style={styles.uploadBox}>
            <Text style={styles.uploadLabel}>
                {label} {required && <Text style={styles.required}>*</Text>}
            </Text>
            {/* Hidden file input for web */}
            {Platform.OS === 'web' && (
                <input
                    type="file"
                    ref={fileInputRefs[fileType]}
                    style={{ display: 'none' }}
                    accept=".pdf,image/*"
                    onChange={(e) => handleFileChange(fileType, e)}
                />
            )}
            {files[fileType] ? (
                <View style={styles.uploadedFile}>
                    <Ionicons name="document-attach" size={24} color={colors.success} />
                    <Text style={styles.uploadedFileName} numberOfLines={1}>
                        {files[fileType].name}
                    </Text>
                    <TouchableOpacity onPress={() => removeFile(fileType)}>
                        <Ionicons name="close-circle" size={24} color={colors.error} />
                    </TouchableOpacity>
                </View>
            ) : (
                <TouchableOpacity 
                    style={styles.uploadButton}
                    onPress={() => pickDocument(fileType)}
                >
                    <Ionicons name="cloud-upload" size={28} color={colors.primary} />
                    <Text style={styles.uploadButtonText}>Choose File</Text>
                    <Text style={styles.uploadHint}>PDF or Image</Text>
                </TouchableOpacity>
            )}
        </View>
    )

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
                    
                    <View style={styles.stepBadge}>
                        <Text style={styles.stepBadgeText}>Step 2 of 7</Text>
                    </View>
                </View>

                {/* Main Content Card */}
                <View style={styles.contentCard}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="document-text" size={48} color={colors.primary} />
                        </View>
                        <Text style={styles.universityName}>Adventist University of the Philippines</Text>
                        <Text style={styles.mainTitle}>WORK SCHOLAR APPLICATION FORM</Text>
                        <View style={styles.applicantTypeBadge}>
                            <Ionicons name="person-add" size={18} color={colors.primary} />
                            <Text style={styles.applicantTypeText}>NEW STUDENT</Text>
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
                            The information collected in this application is used solely for assessing eligibility for the Enhanced Work Scholars Program at the Adventist University of the Philippines. Your personal identifiable information (PII) and other sensitive information will be securely stored and accessed only by authorized personnel in the Student Services Office involved in the selection process. We will not share your information with third parties without your consent unless required by law, and it will be retained only as long as necessary for the stated purpose.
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
                                    <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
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
                            <Text style={styles.inputLabel}>Permanent Address / Current Address <Text style={styles.required}>*</Text></Text>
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
                                {formData.religion === 'Others' && (
                                    <TextInput
                                        style={[styles.textInput, { marginTop: 10 }]}
                                        value={otherReligion}
                                        onChangeText={setOtherReligion}
                                        placeholder="Please specify your religion"
                                        placeholderTextColor={colors.textMuted}
                                    />
                                )}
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
                                <Text style={styles.inputLabel}>Course you plan to take <Text style={styles.required}>*</Text></Text>
                                <TouchableOpacity
                                    style={styles.dropdownButton}
                                    onPress={() => setShowCourseModal(true)}
                                >
                                    <Text style={[
                                        styles.dropdownButtonText,
                                        !formData.courseToTake && { color: colors.textMuted }
                                    ]} numberOfLines={1}>
                                        {formData.courseToTake || 'Select your course'}
                                    </Text>
                                    <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
                                </TouchableOpacity>
                            </View>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.inputLabel}>Number of units <Text style={styles.required}>*</Text></Text>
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
                    </View>

                    {/* Work Experience Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="briefcase" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>DO YOU HAVE ANY WORK EXPERIENCE?</Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Nature of work / Responsibilities</Text>
                            <TextInput
                                style={[styles.textInput, styles.textArea]}
                                value={formData.workExperience}
                                onChangeText={(text) => handleInputChange('workExperience', text)}
                                placeholder="Describe your previous work experience and responsibilities..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={4}
                            />
                        </View>
                    </View>

                    {/* Skills Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="construct" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>SKILLS AND QUALIFICATIONS</Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Please list skills related to the position you are applying for</Text>
                            <TextInput
                                style={[styles.textInput, styles.textArea]}
                                value={formData.skills}
                                onChangeText={(text) => handleInputChange('skills', text)}
                                placeholder="List your relevant skills (e.g., computer literacy, communication, time management)..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={4}
                            />
                        </View>
                    </View>

                    {/* Financial Information Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="wallet" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>FINANCIAL INFORMATION</Text>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>
                                Are you currently receiving any other financial aid or scholarship?
                            </Text>
                            <View style={styles.radioGroupHorizontal}>
                                {['Yes', 'No'].map((option) => (
                                    <TouchableOpacity
                                        key={option}
                                        style={styles.radioOption}
                                        onPress={() => handleInputChange('receivingOtherAid', option)}
                                    >
                                        <View style={[styles.radio, formData.receivingOtherAid === option && styles.radioSelected]}>
                                            {formData.receivingOtherAid === option && <View style={styles.radioInner} />}
                                        </View>
                                        <Text style={styles.radioText}>{option}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>

                        {formData.receivingOtherAid === 'Yes' && (
                            <View style={styles.inputGroup}>
                                <Text style={styles.inputLabel}>If yes, please specify</Text>
                                <TextInput
                                    style={styles.textInput}
                                    value={formData.otherAidDetails}
                                    onChangeText={(text) => handleInputChange('otherAidDetails', text)}
                                    placeholder="Name of scholarship/financial aid"
                                    placeholderTextColor={colors.textMuted}
                                />
                            </View>
                        )}

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Why are you applying for the work scholarship? <Text style={styles.required}>*</Text></Text>
                            <TextInput
                                style={[styles.textInput, styles.textAreaLarge]}
                                value={formData.whyApplying}
                                onChangeText={(text) => handleInputChange('whyApplying', text)}
                                placeholder="Explain your reasons for applying..."
                                placeholderTextColor={colors.textMuted}
                                multiline
                                numberOfLines={5}
                            />
                        </View>
                    </View>

                    {/* Document Uploads Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="cloud-upload" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>REQUIRED DOCUMENTS</Text>
                        </View>
                        <Text style={styles.uploadInstructions}>
                            Please upload the following documents in PDF or image format. All documents are required for application processing.
                        </Text>

                        <FileUploadBox 
                            label="Certificate of Indigency" 
                            fileType="certificateOfIndigency" 
                        />
                        <FileUploadBox 
                            label="Recommendation Letter (Church Board or Pastor)" 
                            fileType="recommendationLetter" 
                        />
                        <FileUploadBox 
                            label="Medical Evaluation (CBC, Urinalysis, Fecalysis, Chest X-ray with HS interpretation)" 
                            fileType="medicalEvaluation" 
                        />
                        <FileUploadBox 
                            label="Psychological Test Result Confirmation" 
                            fileType="psychologicalTest" 
                        />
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

                    {/* Account Password Section */}
                    <View style={styles.formSection}>
                        <View style={styles.sectionHeader}>
                            <Ionicons name="lock-closed" size={22} color={colors.primary} />
                            <Text style={styles.sectionTitle}>CREATE YOUR ACCOUNT PASSWORD</Text>
                        </View>
                        <Text style={styles.passwordInstructions}>
                            Create a password for your ScholarConnect account. You will use this to login after your application is approved.
                        </Text>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Password <Text style={styles.required}>*</Text></Text>
                            <View style={styles.passwordInputContainer}>
                                <TextInput
                                    style={styles.passwordInput}
                                    value={password}
                                    onChangeText={setPassword}
                                    placeholder="Minimum 6 characters"
                                    placeholderTextColor={colors.textMuted}
                                    secureTextEntry={!showPassword}
                                />
                                <TouchableOpacity 
                                    style={styles.eyeButton}
                                    onPress={() => setShowPassword(!showPassword)}
                                >
                                    <Ionicons 
                                        name={showPassword ? "eye-off" : "eye"} 
                                        size={22} 
                                        color={colors.textSecondary} 
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.inputLabel}>Confirm Password <Text style={styles.required}>*</Text></Text>
                            <View style={styles.passwordInputContainer}>
                                <TextInput
                                    style={styles.passwordInput}
                                    value={confirmPassword}
                                    onChangeText={setConfirmPassword}
                                    placeholder="Re-enter your password"
                                    placeholderTextColor={colors.textMuted}
                                    secureTextEntry={!showConfirmPassword}
                                />
                                <TouchableOpacity 
                                    style={styles.eyeButton}
                                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    <Ionicons 
                                        name={showConfirmPassword ? "eye-off" : "eye"} 
                                        size={22} 
                                        color={colors.textSecondary} 
                                    />
                                </TouchableOpacity>
                            </View>
                        </View>

                        {(password && confirmPassword && password !== confirmPassword) ? (
                            <View style={styles.passwordMismatch}>
                                <Ionicons name="alert-circle" size={16} color={colors.error} />
                                <Text style={styles.passwordMismatchText}>Passwords do not match</Text>
                            </View>
                        ) : null}

                        {(password && password.length >= 6 && confirmPassword === password) ? (
                            <View style={styles.passwordMatch}>
                                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                                <Text style={styles.passwordMatchText}>Passwords match</Text>
                            </View>
                        ) : null}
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
                                <Ionicons name="send" size={22} color="#fff" />
                                <Text style={styles.submitButtonText}>Submit Application</Text>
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
                                        if (religion !== 'Others') {
                                            setOtherReligion('')
                                        }
                                        setShowReligionModal(false)
                                    }}
                                >
                                    <Text style={[
                                        styles.modalOptionText,
                                        formData.religion === religion && styles.modalOptionTextSelected
                                    ]}>
                                        {religion}
                                    </Text>
                                    {formData.religion === religion && (
                                        <Ionicons name="checkmark" size={20} color={colors.primary} />
                                    )}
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
                                            formData.courseToTake === course.value && styles.modalOptionSelected
                                        ]}
                                        onPress={() => {
                                            handleInputChange('courseToTake', course.value)
                                            setShowCourseModal(false)
                                        }}
                                    >
                                        <Text style={[
                                            styles.modalOptionText,
                                            formData.courseToTake === course.value && styles.modalOptionTextSelected
                                        ]}>
                                            {course.label}
                                        </Text>
                                        {formData.courseToTake === course.value && (
                                            <Ionicons name="checkmark" size={20} color={colors.primary} />
                                        )}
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
                onRequestClose={() => {}} // Prevent closing with back button until date is selected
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
                            style={[
                                styles.datePickerConfirmButton,
                                !formData.birthday && { backgroundColor: colors.textMuted }
                            ]}
                            onPress={() => {
                                if (formData.birthday) {
                                    setShowDatePicker(false)
                                } else {
                                    showNotification('Birthday Required', 'Please select your birthday before confirming.', 'error')
                                }
                            }}
                            disabled={!formData.birthday}
                        >
                            <Ionicons name="checkmark-circle" size={20} color="#fff" />
                            <Text style={styles.datePickerConfirmText}>Confirm</Text>
                        </TouchableOpacity>
                        {!formData.birthday && (
                            <Text style={{ fontSize: 12, color: colors.error, textAlign: 'center', marginTop: 8 }}>
                                Please select a date to continue
                            </Text>
                        )}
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
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    backButtonText: {
        color: colors.primary,
        fontSize: 16,
        fontWeight: '600',
    },
    stepBadge: {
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
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
        borderWidth: 3,
        borderColor: colors.border,
    },
    universityName: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 8,
        fontWeight: '500',
    },
    mainTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 12,
    },
    applicantTypeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        gap: 8,
        marginBottom: 15,
    },
    applicantTypeText: {
        color: colors.primary,
        fontSize: 14,
        fontWeight: 'bold',
    },
    divider: {
        width: 80,
        height: 4,
        backgroundColor: colors.accent,
        borderRadius: 2,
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
        textAlign: 'justify',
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
    textAreaLarge: {
        height: 120,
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
    radioGroupHorizontal: {
        flexDirection: 'row',
        gap: 30,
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
        backgroundColor: colors.background,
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
    uploadInstructions: {
        fontSize: 13,
        color: colors.textSecondary,
        marginBottom: 20,
        lineHeight: 20,
    },
    uploadBox: {
        marginBottom: 16,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 12,
        overflow: 'hidden',
    },
    uploadLabel: {
        fontSize: 14,
        color: colors.text,
        fontWeight: '500',
        padding: 12,
        backgroundColor: colors.backgroundLight,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    uploadButton: {
        padding: 20,
        alignItems: 'center',
        gap: 8,
    },
    uploadButtonText: {
        fontSize: 15,
        color: colors.primary,
        fontWeight: '600',
    },
    uploadHint: {
        fontSize: 12,
        color: colors.textMuted,
    },
    uploadedFile: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        gap: 12,
    },
    uploadedFileName: {
        flex: 1,
        fontSize: 14,
        color: colors.text,
    },
    declarationSection: {
        backgroundColor: '#FFF8E1',
        padding: 20,
        borderRadius: 16,
        marginBottom: 25,
        borderWidth: 1,
        borderColor: colors.accent,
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
        backgroundColor: colors.primary,
        paddingVertical: 16,
        borderRadius: 30,
        gap: 12,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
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
    passwordInstructions: {
        fontSize: 14,
        color: colors.textSecondary,
        marginBottom: 20,
        lineHeight: 22,
    },
    passwordInputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    passwordInput: {
        flex: 1,
        paddingHorizontal: 16,
        paddingVertical: 14,
        fontSize: 15,
        color: colors.text,
    },
    eyeButton: {
        padding: 14,
    },
    passwordMismatch: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        backgroundColor: '#FFEBEE',
        borderRadius: 8,
        marginTop: 4,
    },
    passwordMismatchText: {
        fontSize: 13,
        color: colors.error,
        fontWeight: '500',
    },
    passwordMatch: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
        backgroundColor: '#E8F5E9',
        borderRadius: 8,
        marginTop: 4,
    },
    passwordMatchText: {
        fontSize: 13,
        color: colors.success,
        fontWeight: '500',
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
        flex: 1,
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
    // Date Picker Styles
    datePickerButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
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
        marginBottom: 20,
    },
    notifButton: {
        backgroundColor: colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: 12,
    },
    notifButtonError: {
        backgroundColor: colors.error,
    },
    notifButtonSuccess: {
        backgroundColor: colors.success,
    },
    notifButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
})

