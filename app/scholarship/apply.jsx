import { 
    View, 
    Text, 
    ScrollView, 
    StyleSheet, 
    TouchableOpacity,
    Platform,
    ImageBackground,
    Dimensions
} from 'react-native'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

const { width } = Dimensions.get('window')
const BackgroundImage = require('../../assets/ScholarConnect background.jpg')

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

const applicationSteps = [
    {
        step: 1,
        title: 'Initial Selection',
        subtitle: 'New or Returning Student',
        description: 'Select whether you are a new applicant or a returning applicant to proceed with the appropriate application form.',
        icon: 'person-add',
        actionable: true,
    },
    {
        step: 2,
        title: 'Application Form',
        subtitle: 'Complete Your Application',
        description: 'Fill out the comprehensive application form with your personal information, educational background, skills, and required documents.',
        icon: 'document-text',
        actionable: true,
    },
    {
        step: 3,
        title: 'Application Review',
        subtitle: 'Student Welfare Office',
        description: 'Your application will be reviewed by the Student Welfare Office. They will verify your documents and mark your application as Verified, Incomplete, or Rejected.',
        icon: 'checkmark-done-circle',
        actionable: false,
    },
    {
        step: 4,
        title: 'Department Coordination',
        subtitle: 'Work Supervisor Endorsement',
        description: 'Student Welfare sends digital endorsement clearance to supervisors. Supervisors receive the list of approved returning scholars, verification of academic standing & convocation grade, and clearance documents. Supervisors cannot accept or assign any student unless endorsed through Student Welfare.',
        icon: 'people-circle',
        actionable: false,
    },
    {
        step: 5,
        title: 'Interview Scheduling',
        subtitle: 'Skills & Work Ethic Assessment',
        description: 'Qualified applicants are scheduled for an interview with the Student Welfare Supervisor and work supervisors to assess skills, motivation, work ethic, and goals in life.',
        icon: 'calendar',
        actionable: false,
    },
    {
        step: 6,
        title: 'Notification of Outcome',
        subtitle: 'Application Result',
        description: 'After the interview, applicants will be notified of the application outcome. Successful candidates will receive information regarding next steps, including assigned roles and responsibilities as work scholars.',
        icon: 'notifications',
        actionable: false,
    },
    {
        step: 7,
        title: 'Orientation Session',
        subtitle: 'Program Introduction',
        description: 'Accepted students must attend an orientation session on a predetermined date to understand expectations, responsibilities, and benefits associated with the Enhanced Work Scholarship Program. This session will be conducted with work supervisors, the Student Welfare Supervisor, and representatives from Finance and Operations.',
        icon: 'school',
        actionable: false,
    },
]

export default function ScholarshipApplyOverview() {
    const router = useRouter()

    const handleStartApplication = () => {
        router.push('/scholarship/step1')
    }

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
                {/* Header with Back Button */}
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
                            <Ionicons name="ribbon" size={48} color={colors.primary} />
                        </View>
                        <Text style={styles.mainTitle}>Work Scholarship Application</Text>
                        <Text style={styles.subtitle}>Adventist University of the Philippines</Text>
                        <Text style={styles.programName}>Enhanced Work Scholars Program</Text>
                        <View style={styles.divider} />
                    </View>

                    {/* Introduction */}
                    <View style={styles.introSection}>
                        <Text style={styles.introText}>
                            Welcome to the Work Scholarship Application Portal. Below you will find the complete application process. 
                            Please review each step carefully before proceeding with your application.
                        </Text>
                    </View>

                    {/* Application Steps */}
                    <View style={styles.stepsContainer}>
                        <Text style={styles.stepsTitle}>Application Process Steps</Text>
                        
                        {applicationSteps.map((item, index) => (
                            <View key={item.step} style={styles.stepCard}>
                                <View style={styles.stepHeader}>
                                    <View style={[
                                        styles.stepNumberContainer,
                                        item.actionable && styles.stepNumberActive
                                    ]}>
                                        <Text style={[
                                            styles.stepNumber,
                                            item.actionable && styles.stepNumberTextActive
                                        ]}>
                                            {item.step}
                                        </Text>
                                    </View>
                                    <View style={styles.stepIconContainer}>
                                        <Ionicons 
                                            name={item.icon} 
                                            size={28} 
                                            color={item.actionable ? colors.primary : colors.textMuted} 
                                        />
                                    </View>
                                </View>
                                
                                <View style={styles.stepContent}>
                                    <Text style={styles.stepTitle}>{item.title}</Text>
                                    <Text style={styles.stepSubtitle}>{item.subtitle}</Text>
                                    <Text style={styles.stepDescription}>{item.description}</Text>
                                    
                                    {!item.actionable && (
                                        <View style={styles.infoTag}>
                                            <Ionicons name="information-circle" size={16} color={colors.textSecondary} />
                                            <Text style={styles.infoTagText}>This step is handled by the university</Text>
                                        </View>
                                    )}
                                </View>
                                
                                {index < applicationSteps.length - 1 && (
                                    <View style={styles.stepConnector}>
                                        <View style={styles.connectorLine} />
                                    </View>
                                )}
                            </View>
                        ))}
                    </View>

                    {/* Important Notice */}
                    <View style={styles.noticeSection}>
                        <View style={styles.noticeHeader}>
                            <Ionicons name="alert-circle" size={24} color={colors.accent} />
                            <Text style={styles.noticeTitle}>Important Notice</Text>
                        </View>
                        <Text style={styles.noticeText}>
                            • All information provided must be accurate and complete.{'\n'}
                            • False statements may result in disqualification.{'\n'}
                            • Required documents must be uploaded in PDF or image format.{'\n'}
                            • Applications are reviewed on a first-come, first-served basis.
                        </Text>
                    </View>

                    {/* Call to Action */}
                    <View style={styles.ctaSection}>
                        <Text style={styles.ctaText}>Ready to begin your application?</Text>
                        <TouchableOpacity 
                            style={styles.ctaButton}
                            onPress={handleStartApplication}
                        >
                            <Ionicons name="rocket" size={22} color="#fff" />
                            <Text style={styles.ctaButtonText}>Start Application</Text>
                            <Ionicons name="arrow-forward" size={20} color="#fff" />
                        </TouchableOpacity>
                        <Text style={styles.ctaHint}>
                            You will be asked to select your applicant type in the next step
                        </Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>ScholarConnect</Text>
                    <Text style={styles.footerSubtext}>Enhanced Work Scholarship Program</Text>
                </View>
            </ScrollView>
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
    },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 25,
        alignSelf: 'flex-start',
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
    contentCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.97)',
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
        marginBottom: 30,
    },
    iconContainer: {
        width: 90,
        height: 90,
        borderRadius: 45,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 3,
        borderColor: colors.border,
    },
    mainTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 4,
    },
    programName: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 20,
    },
    divider: {
        width: 80,
        height: 4,
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
    introSection: {
        backgroundColor: colors.backgroundLight,
        padding: 20,
        borderRadius: 16,
        marginBottom: 30,
        borderLeftWidth: 4,
        borderLeftColor: colors.primary,
    },
    introText: {
        fontSize: 15,
        color: colors.text,
        lineHeight: 24,
    },
    stepsContainer: {
        marginBottom: 30,
    },
    stepsTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 25,
        textAlign: 'center',
    },
    stepCard: {
        marginBottom: 20,
        position: 'relative',
    },
    stepHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    stepNumberContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        borderWidth: 2,
        borderColor: colors.border,
    },
    stepNumberActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    stepNumber: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.textMuted,
    },
    stepNumberTextActive: {
        color: '#fff',
    },
    stepIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 12,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
    },
    stepContent: {
        backgroundColor: colors.background,
        padding: 20,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.border,
        marginLeft: 20,
    },
    stepTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 4,
    },
    stepSubtitle: {
        fontSize: 14,
        color: colors.primary,
        fontWeight: '600',
        marginBottom: 10,
    },
    stepDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 22,
    },
    infoTag: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 12,
        paddingTop: 12,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        gap: 6,
    },
    infoTagText: {
        fontSize: 12,
        color: colors.textSecondary,
        fontStyle: 'italic',
    },
    stepConnector: {
        position: 'absolute',
        left: 19,
        top: 45,
        bottom: -15,
    },
    connectorLine: {
        width: 2,
        height: '100%',
        backgroundColor: colors.border,
    },
    noticeSection: {
        backgroundColor: '#FFF8E1',
        padding: 20,
        borderRadius: 16,
        marginBottom: 30,
        borderWidth: 1,
        borderColor: colors.accent,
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
        color: '#B8860B',
    },
    noticeText: {
        fontSize: 14,
        color: colors.text,
        lineHeight: 24,
    },
    ctaSection: {
        alignItems: 'center',
        paddingTop: 10,
    },
    ctaText: {
        fontSize: 18,
        color: colors.textSecondary,
        marginBottom: 16,
    },
    ctaButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary,
        paddingHorizontal: 32,
        paddingVertical: 16,
        borderRadius: 30,
        gap: 12,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    ctaButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    ctaHint: {
        fontSize: 13,
        color: colors.textMuted,
        marginTop: 12,
        textAlign: 'center',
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
})

