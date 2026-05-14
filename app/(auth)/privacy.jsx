import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, ImageBackground } from 'react-native';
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

export default function PrivacyPolicy() {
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
                            <Ionicons name="shield-checkmark" size={28} color={colors.primary} />
                            <Text style={styles.headerTitle}>Privacy Policy</Text>
                        </View>
                    </View>

                    <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                        <View style={styles.section}>
                            <Text style={styles.lastUpdated}>Last Updated: January 6, 2026</Text>
                            
                            <Text style={styles.intro}>
                                ScholarConnect is committed to protecting your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our application.
                            </Text>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>1. Information We Collect</Text>
                                <Text style={styles.sectionText}>
                                    <Text style={styles.bold}>Personal Information:{'\n'}</Text>
                                    • Full name{'\n'}
                                    • Email address (university email){'\n'}
                                    • Student ID number{'\n'}
                                    • Phone number{'\n'}
                                    • College/Major{'\n'}
                                    • Year of study{'\n'}
                                    • GPA{'\n'}
                                    • Department (for work supervisors){'\n\n'}
                                    
                                    <Text style={styles.bold}>Usage Information:{'\n'}</Text>
                                    • Login timestamps{'\n'}
                                    • Application submissions{'\n'}
                                    • Work hour records{'\n'}
                                    • Interview schedules{'\n'}
                                    • Contract and endorsement records
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>2. How We Use Your Information</Text>
                                <Text style={styles.sectionText}>
                                    We use the information we collect to:{'\n\n'}
                                    • Process your registration and account setup{'\n'}
                                    • Verify your identity as a student or staff member{'\n'}
                                    • Match students with appropriate work opportunities{'\n'}
                                    • Generate endorsement letters and contracts{'\n'}
                                    • Track and record work hours (DTR){'\n'}
                                    • Communicate important updates and notifications{'\n'}
                                    • Generate reports for the Student Welfare Office{'\n'}
                                    • Improve our services and user experience{'\n'}
                                    • Comply with university policies and regulations
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>3. Information Sharing and Disclosure</Text>
                                <Text style={styles.sectionText}>
                                    Your information may be shared with:{'\n\n'}
                                    • <Text style={styles.bold}>Student Welfare Office:</Text> For registration approval, endorsements, and program management{'\n\n'}
                                    • <Text style={styles.bold}>Work Supervisors:</Text> Relevant information for work assignments and DTR management{'\n\n'}
                                    • <Text style={styles.bold}>Finance Office:</Text> Work hours data for scholarship/payment processing{'\n\n'}
                                    • <Text style={styles.bold}>Director of Student Finance:</Text> For unit load approval and academic load management{'\n\n'}
                                    We do not sell or rent your personal information to third parties.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>4. Data Security</Text>
                                <Text style={styles.sectionText}>
                                    We implement appropriate security measures to protect your personal information:{'\n\n'}
                                    • Encrypted data transmission using HTTPS{'\n'}
                                    • Secure password hashing{'\n'}
                                    • Role-based access control{'\n'}
                                    • Regular security audits{'\n'}
                                    • Secure database storage{'\n\n'}
                                    However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>5. Data Retention</Text>
                                <Text style={styles.sectionText}>
                                    We retain your personal information for as long as:{'\n\n'}
                                    • Your account remains active{'\n'}
                                    • Necessary to fulfill the purposes outlined in this policy{'\n'}
                                    • Required by university policies{'\n'}
                                    • Required by applicable laws and regulations{'\n\n'}
                                    Work records may be retained for historical and reporting purposes even after account deactivation.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>6. Your Rights</Text>
                                <Text style={styles.sectionText}>
                                    You have the right to:{'\n\n'}
                                    • <Text style={styles.bold}>Access:</Text> Request a copy of your personal data{'\n\n'}
                                    • <Text style={styles.bold}>Correction:</Text> Request correction of inaccurate information{'\n\n'}
                                    • <Text style={styles.bold}>Deletion:</Text> Request deletion of your account (subject to university record-keeping requirements){'\n\n'}
                                    • <Text style={styles.bold}>Portability:</Text> Request transfer of your data{'\n\n'}
                                    To exercise these rights, contact the Student Welfare Office.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>7. Cookies and Tracking</Text>
                                <Text style={styles.sectionText}>
                                    ScholarConnect uses local storage to:{'\n\n'}
                                    • Maintain your login session{'\n'}
                                    • Remember your preferences{'\n'}
                                    • Improve application performance{'\n\n'}
                                    We do not use third-party tracking or advertising cookies.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>8. Children's Privacy</Text>
                                <Text style={styles.sectionText}>
                                    ScholarConnect is intended for use by university students and staff. We do not knowingly collect information from children under 18 years of age without parental consent.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>9. Changes to This Policy</Text>
                                <Text style={styles.sectionText}>
                                    We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page and updating the "Last Updated" date. Your continued use of the application after changes constitutes acceptance of the updated policy.
                                </Text>
                            </View>

                            <View style={styles.termSection}>
                                <Text style={styles.sectionTitle}>10. Contact Us</Text>
                                <Text style={styles.sectionText}>
                                    If you have questions or concerns about this Privacy Policy or our data practices, please contact:{'\n\n'}
                                    <Text style={styles.bold}>Student Welfare Office</Text>{'\n'}
                                    Adventist University of the Philippines{'\n'}
                                    Email: welfare@aup.edu.ph{'\n'}
                                    Phone: (046) 414-4902
                                </Text>
                            </View>

                            <View style={styles.highlightBox}>
                                <Ionicons name="information-circle" size={24} color={colors.primary} />
                                <Text style={styles.highlightText}>
                                    By using ScholarConnect, you acknowledge that you have read and understood this Privacy Policy and agree to the collection and use of your information as described herein.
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
    bold: {
        fontWeight: '700',
        color: colors.text,
    },
    highlightBox: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: colors.backgroundLight,
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 12,
    },
    highlightText: {
        flex: 1,
        fontSize: 13,
        color: colors.text,
        lineHeight: 20,
        fontWeight: '500',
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

