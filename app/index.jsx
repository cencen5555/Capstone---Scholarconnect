import { 
  StyleSheet, 
  Text, 
  View, 
  Image, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions,
  ActivityIndicator,
  ImageBackground 
} from 'react-native'
import { Link, useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useUser } from '../hooks/useUser'
import { useEffect } from 'react'

const { width } = Dimensions.get('window')
const Logo = require('../assets/ScholarConnect.jpeg')
const BackgroundImage = require('../assets/ScholarConnect background.jpg')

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
};

const Home = () => {
    const { user, authChecked, getDashboardRoute } = useUser()
    const router = useRouter()

    // Auto-redirect logged-in users to their dashboard
    useEffect(() => {
        if (authChecked && user) {
            const dashboardRoute = getDashboardRoute(user.role)
            console.log('User already logged in, redirecting to:', dashboardRoute)
            router.replace(dashboardRoute)
        }
    }, [user, authChecked])

    // Show loading while checking auth
    if (!authChecked) {
        return (
            <View style={styles.loadingContainer}>
                <Image source={Logo} style={styles.loadingLogo} />
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                <Text style={styles.loadingText}>Loading ScholarConnect...</Text>
            </View>
        )
    }

    // Show loading while redirecting
    if (user) {
        return (
            <View style={styles.loadingContainer}>
                <Image source={Logo} style={styles.loadingLogo} />
                <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 20 }} />
                <Text style={styles.loadingText}>Redirecting to your dashboard...</Text>
            </View>
        )
    }
    const features = [
        {
            icon: 'briefcase-outline',
            title: 'Job Postings',
            description: 'Find approved internship and part-time opportunities'
        },
        {
            icon: 'school-outline',
            title: 'Department Portal',
            description: 'Post jobs and manage applications efficiently'
        },
        {
            icon: 'shield-checkmark-outline',
            title: 'Welfare Approval',
            description: 'Ensuring safe and verified job opportunities'
        },
        {
            icon: 'chatbubble-outline',
            title: 'AI Assistant',
            description: 'Get personalized career guidance'
        }
    ]

    const stats = [
        { number: '50+', label: 'Active Jobs' },
        { number: '200+', label: 'Students Placed' },
        { number: '20+', label: 'Departments' },
        { number: '100%', label: 'Verified Jobs' }
    ]

    return (
        <ImageBackground 
            source={BackgroundImage} 
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            <View style={styles.overlay} />
            <ScrollView style={styles.container}>
                {/* Header */}
                <View style={styles.header}>
                <View style={styles.headerContent}>
                    <Image source={Logo} style={styles.logo} />
                    <Text style={styles.title}>ScholarConnect</Text>
                </View>
                <Text style={styles.tagline}>AUP Working Student Management System</Text>
            </View>

            {/* Hero Section */}
            <View style={styles.heroSection}>
                <Text style={styles.heroTitle}>Connecting Students with Opportunity</Text>
                <Text style={styles.heroSubtitle}>
                    A secure platform for students to find verified jobs and for departments to post opportunities
                </Text>
                <View style={styles.heroButtons}>
                    <Link href="/(auth)/login" asChild>
                        <TouchableOpacity style={styles.primaryButton}>
                            <Text style={styles.primaryButtonText}>Get Started</Text>
                            <Ionicons name="arrow-forward" size={20} color={colors.text} />
                        </TouchableOpacity>
                    </Link>
                    <Link href="/learn-more" asChild>
                        <TouchableOpacity style={styles.secondaryButton}>
                            <Text style={styles.secondaryButtonText}>Learn More</Text>
                        </TouchableOpacity>
                    </Link>
                </View>
            </View>

            {/* Work Scholarship Section */}
            <View style={styles.scholarshipSection}>
                <View style={styles.scholarshipIconContainer}>
                    <Ionicons name="school" size={48} color={colors.primary} />
                </View>
                <Text style={styles.scholarshipTitle}>Enhanced Work Scholarship Program</Text>
                <Text style={styles.scholarshipDescription}>
                    The Adventist University of the Philippines offers the Enhanced Work Scholarship Program to help deserving students pursue higher education while developing responsibility and practical skills. Through this program, students work part-time within the university in exchange for financial assistance covering tuition, accommodation, and daily necessities.
                </Text>
                <View style={styles.scholarshipHighlights}>
                    <View style={styles.highlightItem}>
                        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        <Text style={styles.highlightText}>Financial Assistance for Tuition & Board</Text>
                    </View>
                    <View style={styles.highlightItem}>
                        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        <Text style={styles.highlightText}>Gain Valuable Work Experience</Text>
                    </View>
                    <View style={styles.highlightItem}>
                        <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                        <Text style={styles.highlightText}>Develop Time Management Skills</Text>
                    </View>
                </View>
                <Link href="/scholarship/apply" asChild>
                    <TouchableOpacity style={styles.scholarshipButton}>
                        <Ionicons name="document-text" size={22} color="#fff" />
                        <Text style={styles.scholarshipButtonText}>Apply for Work Scholarship</Text>
                        <Ionicons name="arrow-forward" size={20} color="#fff" />
                    </TouchableOpacity>
                </Link>
            </View>

            {/* Stats Section */}
            <View style={styles.statsSection}>
                {stats.map((stat, index) => (
                    <View key={index} style={styles.statCard}>
                        <Text style={styles.statNumber}>{stat.number}</Text>
                        <Text style={styles.statLabel}>{stat.label}</Text>
                    </View>
                ))}
            </View>

            {/* Features Section */}
            <View style={styles.featuresSection} id="features">
                <Text style={styles.sectionTitle}>How It Works</Text>
                <Text style={styles.sectionSubtitle}>
                    A seamless workflow ensuring quality opportunities for students
                </Text>
                
                <View style={styles.featuresGrid}>
                    {features.map((feature, index) => (
                        <View key={index} style={styles.featureCard}>
                            <View style={styles.featureIconContainer}>
                                <Ionicons name={feature.icon} size={32} color={colors.primary} />
                            </View>
                            <Text style={styles.featureTitle}>{feature.title}</Text>
                            <Text style={styles.featureDescription}>{feature.description}</Text>
                        </View>
                    ))}
                </View>
            </View>

            {/* Workflow Section */}
            <View style={styles.workflowSection}>
                <Text style={styles.sectionTitle}>Our Process</Text>
                <View style={styles.workflowSteps}>
                    <View style={styles.workflowStep}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>1</Text>
                        </View>
                        <Text style={styles.stepTitle}>Department Posts Job</Text>
                        <Text style={styles.stepDescription}>Department heads submit job opportunities</Text>
                    </View>
                    
                    <View style={styles.workflowArrow}>
                        <Ionicons name="arrow-forward" size={24} color={colors.accent} />
                    </View>

                    <View style={styles.workflowStep}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>2</Text>
                        </View>
                        <Text style={styles.stepTitle}>Student Welfare Approves</Text>
                        <Text style={styles.stepDescription}>Jobs are verified and approved for safety</Text>
                    </View>

                    <View style={styles.workflowArrow}>
                        <Ionicons name="arrow-forward" size={24} color={colors.accent} />
                    </View>

                    <View style={styles.workflowStep}>
                        <View style={styles.stepNumber}>
                            <Text style={styles.stepNumberText}>3</Text>
                        </View>
                        <Text style={styles.stepTitle}>Students Apply</Text>
                        <Text style={styles.stepDescription}>Students find and apply to approved jobs</Text>
                    </View>
                </View>
            </View>

            {/* User Roles Section */}
            <View style={styles.rolesSection}>
                <Text style={styles.sectionTitle}>Get Started as</Text>
                <View style={styles.rolesGrid}>
                    <Link href="/student" asChild>
                        <TouchableOpacity style={styles.roleCard}>
                            <View style={styles.roleIconContainer}>
                                <Ionicons name="person-outline" size={40} color={colors.primary} />
                            </View>
                            <Text style={styles.roleTitle}>Student</Text>
                            <Text style={styles.roleDescription}>
                                Browse approved jobs and apply for opportunities
                            </Text>
                            <Text style={styles.roleLink}>Enter as Student →</Text>
                        </TouchableOpacity>
                    </Link>

                    <Link href="/(auth)/login" asChild>
                        <TouchableOpacity style={styles.roleCard}>
                            <View style={[styles.roleIconContainer, { backgroundColor: '#E8F5E9' }]}>
                                <Ionicons name="business-outline" size={40} color="#28a745" />
                            </View>
                            <Text style={styles.roleTitle}>Department</Text>
                            <Text style={styles.roleDescription}>
                                Post job opportunities and manage applications
                            </Text>
                            <Text style={[styles.roleLink, { color: '#28a745' }]}>Department Login →</Text>
                        </TouchableOpacity>
                    </Link>

                    <Link href="/(auth)/login" asChild>
                        <TouchableOpacity style={styles.roleCard}>
                            <View style={[styles.roleIconContainer, { backgroundColor: '#FFF8E1' }]}>
                                <Ionicons name="shield-checkmark-outline" size={40} color={colors.accent} />
                            </View>
                            <Text style={styles.roleTitle}>Welfare Office</Text>
                            <Text style={styles.roleDescription}>
                                Review and approve job postings for students
                            </Text>
                            <Text style={[styles.roleLink, { color: colors.accent }]}>Welfare Login →</Text>
                        </TouchableOpacity>
                    </Link>
                </View>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
                <View style={styles.footerContent}>
                    <View style={styles.footerLogo}>
                        <Image source={Logo} style={styles.footerLogoImage} />
                        <Text style={styles.footerTitle}>ScholarConnect</Text>
                    </View>
                    <Text style={styles.footerTagline}>
                        AUP Working Student Management System
                    </Text>
                    
                    <View style={styles.footerLinks}>
                        <Link href="/(auth)/login" style={styles.footerLink}>Login</Link>
                        <Link href="/register" style={styles.footerLink}>Register</Link>
                    </View>
                    
                    <Text style={styles.copyright}>
                        © 2026 ScholarConnect. All rights reserved.
                    </Text>
                </View>
            </View>
            </ScrollView>
        </ImageBackground>
    )
}

export default Home

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
    },
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: colors.background,
    },
    loadingLogo: {
        width: 100,
        height: 100,
        resizeMode: 'contain',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: colors.textSecondary,
    },
    header: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    logo: {
        width: 60,
        height: 60,
        marginRight: 15,
        resizeMode: 'contain',
    },
    title: {
        fontWeight: 'bold',
        fontSize: 28,
        color: colors.primary,
    },
    tagline: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 5,
    },
    heroSection: {
        backgroundColor: colors.primary,
        padding: 40,
        alignItems: 'center',
    },
    heroTitle: {
        fontSize: 32,
        fontWeight: 'bold',
        color: '#FFFFFF',
        textAlign: 'center',
        marginBottom: 15,
    },
    heroSubtitle: {
        fontSize: 18,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 24,
    },
    heroButtons: {
        flexDirection: 'row',
        gap: 15,
    },
    // Work Scholarship Section Styles
    scholarshipSection: {
        backgroundColor: colors.background,
        padding: 40,
        alignItems: 'center',
        borderTopWidth: 4,
        borderTopColor: colors.accent,
    },
    scholarshipIconContainer: {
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
    scholarshipTitle: {
        fontSize: 26,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 15,
    },
    scholarshipDescription: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 26,
        marginBottom: 25,
        maxWidth: 800,
        paddingHorizontal: 20,
    },
    scholarshipHighlights: {
        marginBottom: 30,
        gap: 12,
    },
    highlightItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    highlightText: {
        fontSize: 15,
        color: colors.text,
        fontWeight: '500',
    },
    scholarshipButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primary,
        paddingHorizontal: 30,
        paddingVertical: 16,
        borderRadius: 30,
        gap: 12,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    scholarshipButtonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: 'bold',
    },
    primaryButton: {
        backgroundColor: colors.accent,
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 30,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    primaryButtonText: {
        color: colors.text,
        fontWeight: 'bold',
        fontSize: 16,
    },
    secondaryButton: {
        borderWidth: 2,
        borderColor: '#FFFFFF',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 30,
    },
    secondaryButtonText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
        fontSize: 16,
    },
    statsSection: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        padding: 20,
        backgroundColor: colors.backgroundLight,
    },
    statCard: {
        alignItems: 'center',
        padding: 20,
        minWidth: width * 0.4,
        backgroundColor: colors.background,
        margin: 5,
        borderRadius: 12,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    statNumber: {
        fontSize: 36,
        fontWeight: 'bold',
        color: colors.primary,
        marginBottom: 5,
    },
    statLabel: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
    },
    featuresSection: {
        padding: 40,
        backgroundColor: colors.background,
    },
    sectionTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: colors.text,
        textAlign: 'center',
        marginBottom: 10,
    },
    sectionSubtitle: {
        fontSize: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 40,
        lineHeight: 22,
    },
    featuresGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 20,
    },
    featureCard: {
        backgroundColor: colors.background,
        padding: 25,
        borderRadius: 15,
        width: width * 0.4,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: colors.border,
    },
    featureIconContainer: {
        width: 70,
        height: 70,
        borderRadius: 35,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    featureTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 10,
        textAlign: 'center',
    },
    featureDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    workflowSection: {
        padding: 40,
        backgroundColor: colors.backgroundLight,
    },
    workflowSteps: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 30,
        flexWrap: 'wrap',
    },
    workflowStep: {
        alignItems: 'center',
        padding: 20,
        width: width * 0.25,
        backgroundColor: colors.background,
        borderRadius: 16,
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    stepNumber: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: colors.primary,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    stepNumberText: {
        color: '#FFFFFF',
        fontSize: 20,
        fontWeight: 'bold',
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 10,
        textAlign: 'center',
    },
    stepDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        lineHeight: 20,
    },
    workflowArrow: {
        paddingHorizontal: 10,
    },
    rolesSection: {
        padding: 40,
        backgroundColor: colors.background,
    },
    rolesGrid: {
        flexDirection: 'row',
        justifyContent: 'center',
        flexWrap: 'wrap',
        gap: 20,
        marginTop: 30,
    },
    roleCard: {
        backgroundColor: colors.background,
        padding: 30,
        borderRadius: 15,
        width: width * 0.28,
        alignItems: 'center',
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: colors.border,
    },
    roleIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.backgroundLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 15,
    },
    roleTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
        marginTop: 10,
        marginBottom: 10,
    },
    roleDescription: {
        fontSize: 14,
        color: colors.textSecondary,
        textAlign: 'center',
        marginBottom: 20,
        lineHeight: 20,
    },
    roleLink: {
        color: colors.primary,
        fontWeight: 'bold',
        fontSize: 14,
    },
    footer: {
        backgroundColor: colors.primary,
        padding: 40,
        alignItems: 'center',
    },
    footerContent: {
        alignItems: 'center',
        maxWidth: 800,
        width: '100%',
    },
    footerLogo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
    },
    footerLogoImage: {
        width: 40,
        height: 40,
        marginRight: 15,
        resizeMode: 'contain',
    },
    footerTitle: {
        fontWeight: 'bold',
        fontSize: 24,
        color: '#FFFFFF',
    },
    footerTagline: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        marginBottom: 30,
    },
    footerLinks: {
        flexDirection: 'row',
        gap: 30,
        marginBottom: 30,
    },
    footerLink: {
        color: colors.accent,
        fontSize: 16,
        textDecorationLine: 'underline',
    },
    copyright: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
        textAlign: 'center',
    },
})
