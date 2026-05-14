import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Platform, SafeAreaView, ImageBackground } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

const BackgroundImage = require('../../assets/ScholarConnect background.jpg');

const colors = {
    primary: '#0066CC',
    primaryLight: '#3399FF',
    background: '#FFFFFF',
    backgroundLight: '#F0F7FF',
    text: '#1A365D',
    textSecondary: '#4A6FA5',
    textMuted: '#64748B',
    border: '#D4E5F7',
};

export default function TermsOfService() {
    const router = useRouter();

    return (
        <ImageBackground 
            source={BackgroundImage} 
            style={styles.backgroundImage}
            resizeMode="cover"
        >
            <View style={styles.overlay} />
            <SafeAreaView style={styles.safeArea}>
                <View style={styles.container}>
                    {/* Header */}
                    <View style={styles.header}>
                        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
                            <Ionicons name="arrow-back" size={24} color={colors.primary} />
                        </TouchableOpacity>
                        <View style={styles.headerContent}>
                            <Ionicons name="document-text" size={28} color={colors.primary} />
                            <Text style={styles.headerTitle}>Terms of Service</Text>
                        </View>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        <View style={styles.section}>
                            <Text style={styles.lastUpdated}>Last Updated: January 6, 2026</Text>
                            
                            <Text style={styles.intro}>
                                Welcome to ScholarConnect. By using our platform, you agree to these Terms of Service. Please read them carefully.
                            </Text>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>1. Acceptance of Terms</Text>
                                <Text style={styles.sectionText}>
                                    By accessing or using the ScholarConnect application, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using or accessing this application.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>2. User Accounts</Text>
                                <Text style={styles.sectionText}>
                                    • You must provide accurate, complete, and current information during registration.{'\n'}
                                    • You are responsible for maintaining the confidentiality of your account credentials.{'\n'}
                                    • You must notify us immediately of any unauthorized use of your account.{'\n'}
                                    • Student and Work Supervisor accounts require approval from the Student Welfare Office before activation.{'\n'}
                                    • You may not share your account with others or allow others to access the platform using your credentials.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>3. Student Work Scholarship Program</Text>
                                <Text style={styles.sectionText}>
                                    • ScholarConnect facilitates the connection between students and work opportunities within the university.{'\n'}
                                    • All work assignments are subject to university policies and guidelines.{'\n'}
                                    • Students must complete their assigned work hours as specified in their contracts.{'\n'}
                                    • Work supervisors are responsible for accurate recording of student work hours.{'\n'}
                                    • The Student Welfare Office has final authority on student endorsements and work assignments.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>4. User Responsibilities</Text>
                                <Text style={styles.sectionText}>
                                    As a user of ScholarConnect, you agree to:{'\n\n'}
                                    • Use the platform only for its intended purpose{'\n'}
                                    • Provide truthful and accurate information{'\n'}
                                    • Respect the rights of other users{'\n'}
                                    • Comply with all university policies and regulations{'\n'}
                                    • Not engage in any fraudulent or deceptive activities{'\n'}
                                    • Not attempt to gain unauthorized access to other accounts or systems
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>5. Endorsement Letters and Contracts</Text>
                                <Text style={styles.sectionText}>
                                    • Endorsement letters are official documents and must be used appropriately.{'\n'}
                                    • Work contracts are binding agreements between students, supervisors, and the university.{'\n'}
                                    • Any falsification of documents may result in disciplinary action and account termination.{'\n'}
                                    • The university reserves the right to revoke endorsements and contracts at any time.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>6. Daily Time Records (DTR)</Text>
                                <Text style={styles.sectionText}>
                                    • Work supervisors must accurately record student attendance and work hours.{'\n'}
                                    • Students should verify their DTR records regularly.{'\n'}
                                    • Discrepancies should be reported to the Student Welfare Office promptly.{'\n'}
                                    • Falsification of DTR records is a serious offense and may result in termination from the program.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>7. Intellectual Property</Text>
                                <Text style={styles.sectionText}>
                                    The ScholarConnect application, including its design, features, and content, is the property of the university. You may not reproduce, distribute, or create derivative works without explicit permission.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>8. Limitation of Liability</Text>
                                <Text style={styles.sectionText}>
                                    ScholarConnect and the university shall not be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of or inability to use the platform.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>9. Termination</Text>
                                <Text style={styles.sectionText}>
                                    We reserve the right to terminate or suspend your account at any time, without prior notice, for violations of these terms or university policies.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>10. Changes to Terms</Text>
                                <Text style={styles.sectionText}>
                                    We may update these Terms of Service from time to time. Continued use of the platform after changes constitutes acceptance of the new terms.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>11. Contact Information</Text>
                                <Text style={styles.sectionText}>
                                    For questions about these Terms of Service, please contact:{'\n\n'}
                                    Student Welfare Office{'\n'}
                                    Adventist University of the Philippines{'\n'}
                                    Email: welfare@aup.edu.ph
                                </Text>
                            </View>
                        </View>

                        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                            <Ionicons name="arrow-back" size={20} color="#fff" />
                            <Text style={styles.backBtnText}>Back to Registration</Text>
                        </TouchableOpacity>

                        <View style={{ height: 40 }} />
                    </ScrollView>
                </View>
            </SafeAreaView>
        </ImageBackground>
    );
}

const styles = StyleSheet.create({
    backgroundImage: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    safeArea: {
        flex: 1,
    },
    container: {
        flex: 1,
        maxWidth: 700,
        width: '100%',
        alignSelf: 'center',
        paddingHorizontal: 16,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 16,
        padding: 16,
        marginTop: 20,
        marginBottom: 16,
    },
    backButton: {
        padding: 8,
        marginRight: 12,
    },
    headerContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    headerTitle: {
        fontSize: 22,
        fontWeight: '700',
        color: colors.text,
    },
    content: {
        flex: 1,
    },
    section: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 16,
        padding: 24,
        borderWidth: 1,
        borderColor: colors.border,
    },
    lastUpdated: {
        fontSize: 12,
        color: colors.textMuted,
        marginBottom: 16,
    },
    intro: {
        fontSize: 15,
        color: colors.text,
        lineHeight: 24,
        marginBottom: 24,
        fontWeight: '500',
    },
    termSection: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.primary,
        marginBottom: 10,
    },
    sectionText: {
        fontSize: 14,
        color: colors.textSecondary,
        lineHeight: 22,
    },
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
        paddingVertical: 14,
        paddingHorizontal: 24,
        borderRadius: 12,
        marginTop: 20,
        gap: 10,
    },
    backBtnText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});

