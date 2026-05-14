import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, ScrollView, TextInput, TouchableOpacity, Alert, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { userService } from '../lib/api';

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

const ProfileModal = ({ visible, onClose, userProfile, onProfileUpdate }) => {
    const [activeSection, setActiveSection] = useState('info'); // 'info' or 'password'
    const [loading, setLoading] = useState(false);
    
    // Profile fields
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [department, setDepartment] = useState('');
    
    // Password fields
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    useEffect(() => {
        if (userProfile && visible) {
            setFullName(userProfile.full_name || '');
            setEmail(userProfile.email || '');
            setPhoneNumber(userProfile.phone_number || '');
            setDepartment(userProfile.department || '');
        }
    }, [userProfile, visible]);

    const handleUpdateProfile = async () => {
        if (!fullName.trim()) {
            Alert.alert('Error', 'Full name is required');
            return;
        }

        setLoading(true);
        try {
            await userService.updateProfile({
                fullName: fullName.trim(),
                phoneNumber: phoneNumber.trim(),
                department: department.trim()
            });
            
            Alert.alert('Success', 'Profile updated successfully');
            if (onProfileUpdate) {
                onProfileUpdate({
                    ...userProfile,
                    full_name: fullName.trim(),
                    phone_number: phoneNumber.trim(),
                    department: department.trim()
                });
            }
        } catch (error) {
            Alert.alert('Error', error.message || 'Failed to update profile');
        } finally {
            setLoading(false);
        }
    };

    const handleChangePassword = async () => {
        if (!currentPassword) {
            Alert.alert('Error', 'Please enter your current password');
            return;
        }
        if (!newPassword) {
            Alert.alert('Error', 'Please enter a new password');
            return;
        }
        if (newPassword.length < 6) {
            Alert.alert('Error', 'New password must be at least 6 characters');
            return;
        }
        if (newPassword !== confirmPassword) {
            Alert.alert('Error', 'New passwords do not match');
            return;
        }

        setLoading(true);
        try {
            await userService.changePassword(currentPassword, newPassword);
            
            Alert.alert('Success', 'Password changed successfully');
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setActiveSection('info');
        } catch (error) {
            Alert.alert('Error', error.message || 'Failed to change password');
        } finally {
            setLoading(false);
        }
    };

    const getRoleDisplay = (role) => {
        const roleLabels = {
            'student': 'Student',
            'work_supervisor': 'Work Supervisor',
            'student_welfare': 'Student Welfare Officer',
            'finance_office': 'Finance Office',
            'dsf': 'Director of Student Finance',
            'admin': 'Administrator'
        };
        return roleLabels[role] || role;
    };

    const getRoleIcon = (role) => {
        const roleIcons = {
            'student': 'school',
            'work_supervisor': 'business',
            'student_welfare': 'shield-checkmark',
            'finance_office': 'cash',
            'dsf': 'school',
            'admin': 'settings'
        };
        return roleIcons[role] || 'person';
    };

    return (
        <Modal
            visible={visible}
            animationType="slide"
            transparent={true}
            onRequestClose={onClose}
        >
            <View style={styles.modalOverlay}>
                <View style={styles.modalContent}>
                    {/* Header */}
                    <View style={styles.modalHeader}>
                        <View style={styles.headerTitleRow}>
                            <Ionicons name="person-circle" size={28} color={colors.primary} />
                            <Text style={styles.modalTitle}>My Profile</Text>
                        </View>
                        <TouchableOpacity onPress={onClose}>
                            <Ionicons name="close" size={24} color={colors.text} />
                        </TouchableOpacity>
                    </View>

                    {/* Profile Header Info */}
                    <View style={styles.profileHeader}>
                        <LinearGradient
                            colors={[colors.primary, colors.primaryLight]}
                            style={styles.profileAvatar}
                        >
                            <Ionicons name={getRoleIcon(userProfile?.role)} size={40} color="#fff" />
                        </LinearGradient>
                        <Text style={styles.profileName}>{userProfile?.full_name || 'User'}</Text>
                        <View style={styles.roleBadge}>
                            <Ionicons name="ribbon" size={14} color={colors.primary} />
                            <Text style={styles.roleText}>{getRoleDisplay(userProfile?.role)}</Text>
                        </View>
                        <Text style={styles.profileEmail}>{userProfile?.email}</Text>
                    </View>

                    {/* Section Tabs */}
                    <View style={styles.sectionTabs}>
                        <TouchableOpacity
                            style={[styles.sectionTab, activeSection === 'info' && styles.sectionTabActive]}
                            onPress={() => setActiveSection('info')}
                        >
                            <Ionicons 
                                name="person-outline" 
                                size={18} 
                                color={activeSection === 'info' ? colors.primary : colors.textMuted} 
                            />
                            <Text style={[styles.sectionTabText, activeSection === 'info' && styles.sectionTabTextActive]}>
                                Personal Info
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.sectionTab, activeSection === 'password' && styles.sectionTabActive]}
                            onPress={() => setActiveSection('password')}
                        >
                            <Ionicons 
                                name="lock-closed-outline" 
                                size={18} 
                                color={activeSection === 'password' ? colors.primary : colors.textMuted} 
                            />
                            <Text style={[styles.sectionTabText, activeSection === 'password' && styles.sectionTabTextActive]}>
                                Change Password
                            </Text>
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
                        {/* Personal Info Section */}
                        {activeSection === 'info' && (
                            <View style={styles.formSection}>
                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Full Name</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="person-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={fullName}
                                            onChangeText={setFullName}
                                            placeholder="Enter your full name"
                                            placeholderTextColor={colors.textMuted}
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Email</Text>
                                    <View style={[styles.inputContainer, styles.inputDisabled]}>
                                        <Ionicons name="mail-outline" size={20} color={colors.textMuted} />
                                        <TextInput
                                            style={[styles.input, styles.inputDisabledText]}
                                            value={email}
                                            editable={false}
                                        />
                                        <Ionicons name="lock-closed" size={16} color={colors.textMuted} />
                                    </View>
                                    <Text style={styles.inputHint}>Email cannot be changed</Text>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Phone Number</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="call-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={phoneNumber}
                                            onChangeText={setPhoneNumber}
                                            placeholder="Enter phone number"
                                            placeholderTextColor={colors.textMuted}
                                            keyboardType="phone-pad"
                                        />
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Department</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="business-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={department}
                                            onChangeText={setDepartment}
                                            placeholder="Enter department"
                                            placeholderTextColor={colors.textMuted}
                                        />
                                    </View>
                                </View>

                                <TouchableOpacity 
                                    onPress={handleUpdateProfile}
                                    disabled={loading}
                                >
                                    <LinearGradient
                                        colors={loading ? [colors.textMuted, colors.textMuted] : [colors.primary, colors.primaryLight]}
                                        style={styles.saveButton}
                                    >
                                        <Ionicons name={loading ? "hourglass-outline" : "checkmark"} size={18} color="#fff" />
                                        <Text style={styles.saveButtonText}>
                                            {loading ? 'Saving...' : 'Save Changes'}
                                        </Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>
                        )}

                        {/* Password Section */}
                        {activeSection === 'password' && (
                            <View style={styles.formSection}>
                                <View style={styles.passwordNotice}>
                                    <Ionicons name="information-circle" size={20} color={colors.primary} />
                                    <Text style={styles.passwordNoticeText}>
                                        Enter your current password to verify your identity, then set a new password.
                                    </Text>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Current Password</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={currentPassword}
                                            onChangeText={setCurrentPassword}
                                            placeholder="Enter current password"
                                            placeholderTextColor={colors.textMuted}
                                            secureTextEntry={!showCurrentPassword}
                                        />
                                        <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)}>
                                            <Ionicons 
                                                name={showCurrentPassword ? "eye-off-outline" : "eye-outline"} 
                                                size={20} 
                                                color={colors.textSecondary} 
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>New Password</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="key-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={newPassword}
                                            onChangeText={setNewPassword}
                                            placeholder="Enter new password (min 6 chars)"
                                            placeholderTextColor={colors.textMuted}
                                            secureTextEntry={!showNewPassword}
                                        />
                                        <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)}>
                                            <Ionicons 
                                                name={showNewPassword ? "eye-off-outline" : "eye-outline"} 
                                                size={20} 
                                                color={colors.textSecondary} 
                                            />
                                        </TouchableOpacity>
                                    </View>
                                </View>

                                <View style={styles.inputGroup}>
                                    <Text style={styles.inputLabel}>Confirm New Password</Text>
                                    <View style={styles.inputContainer}>
                                        <Ionicons name="key-outline" size={20} color={colors.textSecondary} />
                                        <TextInput
                                            style={styles.input}
                                            value={confirmPassword}
                                            onChangeText={setConfirmPassword}
                                            placeholder="Re-enter new password"
                                            placeholderTextColor={colors.textMuted}
                                            secureTextEntry={!showNewPassword}
                                        />
                                    </View>
                                    {confirmPassword && newPassword !== confirmPassword && (
                                        <Text style={styles.errorHint}>Passwords do not match</Text>
                                    )}
                                </View>

                                <TouchableOpacity 
                                    onPress={handleChangePassword}
                                    disabled={loading}
                                >
                                    <LinearGradient
                                        colors={loading ? [colors.textMuted, colors.textMuted] : [colors.accent, colors.accentLight]}
                                        style={styles.saveButton}
                                    >
                                        <Ionicons name={loading ? "hourglass-outline" : "shield-checkmark"} size={18} color={colors.text} />
                                        <Text style={[styles.saveButtonText, { color: colors.text }]}>
                                            {loading ? 'Changing...' : 'Change Password'}
                                        </Text>
                                    </LinearGradient>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>

                    {/* Close Button */}
                    <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                        <Text style={styles.closeButtonText}>Close</Text>
                    </TouchableOpacity>
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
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
        padding: 0,
        width: '100%',
        maxWidth: 450,
        maxHeight: '90%',
        overflow: 'hidden',
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    headerTitleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
    },
    profileHeader: {
        alignItems: 'center',
        paddingVertical: 20,
        backgroundColor: colors.backgroundLight,
    },
    profileAvatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    profileName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: colors.text,
        marginBottom: 6,
    },
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.background,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        gap: 6,
        marginBottom: 6,
    },
    roleText: {
        fontSize: 13,
        color: colors.primary,
        fontWeight: '500',
    },
    profileEmail: {
        fontSize: 14,
        color: colors.textSecondary,
    },
    sectionTabs: {
        flexDirection: 'row',
        padding: 10,
        gap: 10,
        backgroundColor: colors.background,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    sectionTab: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        borderRadius: 12,
        gap: 8,
        backgroundColor: colors.backgroundLight,
    },
    sectionTabActive: {
        backgroundColor: colors.primary + '15',
    },
    sectionTabText: {
        fontSize: 13,
        color: colors.textMuted,
        fontWeight: '500',
    },
    sectionTabTextActive: {
        color: colors.primary,
        fontWeight: '600',
    },
    modalBody: {
        maxHeight: 350,
        padding: 20,
    },
    formSection: {
        gap: 15,
    },
    inputGroup: {
        marginBottom: 5,
    },
    inputLabel: {
        fontSize: 13,
        fontWeight: '600',
        color: colors.text,
        marginBottom: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.backgroundLight,
        borderRadius: 12,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 10,
    },
    inputDisabled: {
        backgroundColor: colors.border + '50',
    },
    input: {
        flex: 1,
        height: 48,
        fontSize: 14,
        color: colors.text,
    },
    inputDisabledText: {
        color: colors.textMuted,
    },
    inputHint: {
        fontSize: 11,
        color: colors.textMuted,
        marginTop: 4,
        marginLeft: 4,
    },
    errorHint: {
        fontSize: 11,
        color: colors.error,
        marginTop: 4,
        marginLeft: 4,
    },
    passwordNotice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: colors.backgroundLight,
        padding: 14,
        borderRadius: 12,
        gap: 10,
        marginBottom: 10,
    },
    passwordNoticeText: {
        flex: 1,
        fontSize: 13,
        color: colors.textSecondary,
        lineHeight: 18,
    },
    saveButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        borderRadius: 12,
        gap: 8,
        marginTop: 10,
    },
    saveButtonText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#fff',
    },
    closeButton: {
        padding: 16,
        alignItems: 'center',
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    closeButtonText: {
        fontSize: 15,
        color: colors.textSecondary,
        fontWeight: '500',
    },
});

export default ProfileModal;

