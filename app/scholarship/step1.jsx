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

export default function Step1Selection() {
    const router = useRouter()

    const handleNewApplicant = () => {
        router.push('/scholarship/new-applicant')
    }

    const handleReturningApplicant = () => {
        router.push('/scholarship/returning-applicant')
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
                    
                    <View style={styles.stepIndicator}>
                        <View style={styles.stepBadge}>
                            <Text style={styles.stepBadgeText}>Step 1 of 7</Text>
                        </View>
                    </View>
                </View>

                {/* Main Content Card */}
                <View style={styles.contentCard}>
                    {/* Title Section */}
                    <View style={styles.titleSection}>
                        <View style={styles.iconContainer}>
                            <Ionicons name="person-add" size={48} color={colors.primary} />
                        </View>
                        <Text style={styles.mainTitle}>Initial Selection</Text>
                        <Text style={styles.subtitle}>Work Scholarship Application</Text>
                        <View style={styles.divider} />
                    </View>

                    {/* Question Section */}
                    <View style={styles.questionSection}>
                        <Text style={styles.questionText}>
                            Are you a New Applicant or a Returning Applicant?
                        </Text>
                        <Text style={styles.questionHint}>
                            Please select the option that best describes your application status
                        </Text>
                    </View>

                    {/* Selection Cards */}
                    <View style={styles.selectionContainer}>
                        {/* New Applicant Card */}
                        <TouchableOpacity 
                            style={styles.selectionCard}
                            onPress={handleNewApplicant}
                            activeOpacity={0.8}
                        >
                            <View style={styles.cardIconContainer}>
                                <Ionicons name="person-add" size={44} color={colors.primary} />
                            </View>
                            <Text style={styles.cardTitle}>New Applicant</Text>
                            <Text style={styles.cardDescription}>
                                I am applying for the Work Scholarship Program for the first time.
                            </Text>
                            <View style={styles.cardFeatures}>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>Complete application form</Text>
                                </View>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>Upload required documents</Text>
                                </View>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>Medical evaluation required</Text>
                                </View>
                            </View>
                            <View style={styles.cardArrow}>
                                <Text style={styles.selectText}>Select</Text>
                                <Ionicons name="arrow-forward-circle" size={24} color={colors.primary} />
                            </View>
                        </TouchableOpacity>

                        {/* Returning Applicant Card */}
                        <TouchableOpacity 
                            style={styles.selectionCard}
                            onPress={handleReturningApplicant}
                            activeOpacity={0.8}
                        >
                            <View style={[styles.cardIconContainer, { backgroundColor: '#E8F5E9' }]}>
                                <Ionicons name="refresh-circle" size={44} color={colors.success} />
                            </View>
                            <Text style={styles.cardTitle}>Returning Applicant</Text>
                            <Text style={styles.cardDescription}>
                                I was previously a Work Scholar and wish to continue the program.
                            </Text>
                            <View style={styles.cardFeatures}>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>Update personal information</Text>
                                </View>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>Previous work history review</Text>
                                </View>
                                <View style={styles.featureItem}>
                                    <Ionicons name="checkmark" size={16} color={colors.success} />
                                    <Text style={styles.featureText}>DSF commitment approval</Text>
                                </View>
                            </View>
                            <View style={styles.cardArrow}>
                                <Text style={[styles.selectText, { color: colors.success }]}>Select</Text>
                                <Ionicons name="arrow-forward-circle" size={24} color={colors.success} />
                            </View>
                        </TouchableOpacity>
                    </View>

                    {/* Help Section */}
                    <View style={styles.helpSection}>
                        <Ionicons name="help-circle" size={24} color={colors.textSecondary} />
                        <View style={styles.helpContent}>
                            <Text style={styles.helpTitle}>Not sure which to choose?</Text>
                            <Text style={styles.helpText}>
                                • Choose <Text style={styles.boldText}>New Applicant</Text> if this is your first time applying for the Work Scholarship Program.{'\n'}
                                • Choose <Text style={styles.boldText}>Returning Applicant</Text> if you have previously been enrolled in the Work Scholarship Program at AUP.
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
    stepIndicator: {
        alignItems: 'flex-end',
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
        marginBottom: 20,
    },
    divider: {
        width: 80,
        height: 4,
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
    questionSection: {
        alignItems: 'center',
        marginBottom: 30,
    },
    questionText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 10,
    },
    questionHint: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    selectionContainer: {
        flexDirection: width > 768 ? 'row' : 'column',
        gap: 20,
        marginBottom: 30,
    },
    selectionCard: {
        flex: 1,
        backgroundColor: colors.background,
        borderRadius: 20,
        padding: 24,
        borderWidth: 2,
        borderColor: colors.border,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 3,
    },
    cardIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        alignSelf: 'center',
        marginBottom: 16,
    },
    cardTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 8,
    },
    cardDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 22,
    },
    cardFeatures: {
        gap: 10,
        marginBottom: 20,
    },
    featureItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    featureText: {
        fontSize: 13,
        color: colors.text,
    },
    cardArrow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    selectText: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.primary,
    },
    helpSection: {
        flexDirection: 'row',
        backgroundColor: colors.backgroundLight,
        padding: 20,
        borderRadius: 16,
        gap: 15,
        alignItems: 'flex-start',
    },
    helpContent: {
        flex: 1,
    },
    helpTitle: {
        fontSize: 15,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 8,
    },
    helpText: {
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 22,
    },
    boldText: {
        fontWeight: 'bold',
        color: colors.text,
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

