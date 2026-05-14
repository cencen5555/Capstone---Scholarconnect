import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, KeyboardAvoidingView, Platform, Alert, Dimensions, SafeAreaView, ImageBackground, useWindowDimensions} from "react-native";
import { Link, router } from "expo-router";
import React, { useState } from "react";
import { useUser } from '../../hooks/useUser'
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';

const BackgroundImage = require('../../assets/ScholarConnect background.jpg');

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
    error: '#dc3545',
    success: '#28a745',
};

export default function Register() {
  const windowDimensions = useWindowDimensions();
  const isSmallScreen = windowDimensions.width < 480;
  const isMediumScreen = windowDimensions.width >= 480 && windowDimensions.width < 768;
  const isLargeScreen = windowDimensions.width >= 768;
  const isTablet = windowDimensions.width >= 768;
  
  // Role Selection
  const [role, setRole] = useState("work_supervisor");
  
  // Account Information
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  // Academic Information (for students)
  const [studentId, setStudentId] = useState("");
  const [major, setMajor] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState("1");
  const [gpa, setGpa] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  
  // Department Information (for department head / welfare)
  const [department, setDepartment] = useState("");
  
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  
  const { user, register } = useUser();

  const validateForm = () => {
    setError(null);

    // Check common required fields
    if (!email || !fullName || !password || !confirmPassword) {
      setError("Please fill in all required fields");
      return false;
    }

    // Role-specific validation
    if (role === 'student') {
      if (!studentId || !major || !gpa || !phoneNumber) {
        setError("Please fill in all student information fields");
        return false;
      }
      
      // Validate GPA (0.0 to 4.0)
      const gpaValue = parseFloat(gpa);
      if (isNaN(gpaValue) || gpaValue < 0 || gpaValue > 4.0) {
        setError("GPA must be a number between 0.0 and 4.0");
        return false;
      }

      // Validate phone number (basic validation)
      const phoneRegex = /^[0-9]{10,15}$/;
      if (!phoneRegex.test(phoneNumber.replace(/\D/g, ''))) {
        setError("Please enter a valid phone number (10-15 digits)");
        return false;
      }
    } else {
      // Department head or Student welfare
      if (!department) {
        setError("Please select your department");
        return false;
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email address");
      return false;
    }

    // Check if password meets requirements
    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return false;
    }

    // Check if passwords match
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      // Prepare user data based on role
      let userData = {
        email,
        fullName,
        role
      };

      if (role === 'student') {
        userData = {
          ...userData,
          studentId,
          major,
          yearOfStudy,
          gpa: parseFloat(gpa),
          phoneNumber
        };
      } else {
        userData = {
          ...userData,
          department
        };
      }

      const result = await register(email, password, role, userData);
      
      const roleLabels = {
        student: "Student",
        work_supervisor: "Work Supervisor",
        student_welfare: "Student Welfare Officer"
      };
      
      // Check if registration requires approval
      const requiresApproval = role === 'student' || role === 'work_supervisor';
      
      if (requiresApproval) {
        // Redirect to login page with success parameter
        router.replace("/(auth)/login?registered=true");
      } else {
        // Show success message for auto-approved roles
      Alert.alert(
        "🎉 Registration Successful!",
        `Your ${roleLabels[role]} account has been created successfully.`
      );
      // Redirect to login page immediately
      router.replace("/(auth)/login");
      }
      
    } catch (error) {
      console.error("Registration error:", error);
      setError(error.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const yearOptions = [
    { label: "1st Year", value: "1" },
    { label: "2nd Year", value: "2" },
    { label: "3rd Year", value: "3" },
    { label: "4th Year", value: "4" },
    { label: "5th Year +", value: "5+" },
  ];

  const majorOptions = [
    "College of Business",
    "College of Nursing",
    "College of Science, Engineering, and Technology",
    "College of Medicine",
    "College of Dentistry",
    "College of Theology",
    "College of Theacher Education",
    "College of Art's and Humanities",
    "College of Health"
  ];

  const departmentOptions = [
    "Acacia",
    "Academy",
    "Accounting Office",
    "Accreditation Office",
    "Alumni Center",
    "Asset Management",
    "Biology",
    "CDAH",
    "Cattleya",
    "CGS",
    "Chemistry",
    "Chrysatemum",
    "CAH",
    "COB",
    "COD",
    "COE",
    "COH",
    "COM",
    "CON",
    "CST",
    "COT",
    "Copy Center",
    "Dama",
    "Development Communication",
    "Eastern Hall",
    "Electronics",
    "Elementary",
    "Env'l Care & Grounds Services",
    "Farm",
    "Fine Arts",
    "Food Outlet-Kubo",
    "Food Service",
    "Graduate Housing",
    "Guidance Office",
    "Health Foods",
    "Health Service",
    "History",
    "Ilang-Ilang",
    "ICTS / ICT ISS",
    "Information Technology",
    "Languages",
    "Laundry",
    "Library",
    "Library Science",
    "Mahogany",
    "Maintenance",
    "Math",
    "MLS",
    "Molave A",
    "Molave B",
    "Molave C",
    "Motor Pool",
    "Music",
    "NSTP",
    "Nutrition",
    "PE",
    "President's Office",
    "Psychology",
    "Public Safety and Security",
    "Purchasing",
    "Records and Admission",
    "Recreational Complex",
    "Research Center",
    "Sampaguita",
    "University Store",
    "VPA",
    "VPF Office",
    "VPSS",
    "Waling-Waling",
    "Water Station",
    "Student Welfare Office"
  ];

  const roleOptions = [
    { value: "work_supervisor", label: "Work Supervisor", icon: "business-outline", color: colors.success }
  ];

  return (
    <ImageBackground 
      source={BackgroundImage} 
      style={styles.backgroundImage}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
        >
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Header */}
            <View style={[
              styles.header,
              isSmallScreen && styles.headerMobile,
              isMediumScreen && styles.headerTablet,
              isLargeScreen && styles.headerDesktop
            ]}>
              <View style={[styles.logoContainer, isSmallScreen && styles.logoContainerMobile]}>
                <View style={[styles.logoIcon, isSmallScreen && styles.logoIconMobile]}>
                  <Ionicons name="school-outline" size={isSmallScreen ? 28 : 32} color={colors.primary} />
                </View>
                <Text style={[styles.headerTitle, isSmallScreen && styles.headerTitleMobile]}>ScholarConnect</Text>
              </View>
              <Text style={[styles.headerSubtitle, isSmallScreen && styles.headerSubtitleMobile]}>
                {role === 'student' ? 'Student Registration' : 
                 role === 'work_supervisor' ? 'Work Supervisor Registration' : 
                 'Student Welfare Registration'}
              </Text>
            </View>

          {/* Main Form Container */}
          <View style={[
            styles.formContainer,
            isSmallScreen && styles.formContainerMobile
          ]}>
            {/* Role Selection Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="people-outline" size={isSmallScreen ? 20 : 24} color={colors.primary} />
                <Text style={[styles.sectionTitle, isSmallScreen && styles.sectionTitleMobile]}>I am registering as a</Text>
              </View>
              
              <View style={[
                styles.roleContainer,
                isSmallScreen && styles.roleContainerMobile
              ]}>
                {roleOptions.map((option) => (
                  <TouchableOpacity
                    key={option.value}
                    style={[
                      styles.roleOption,
                      isSmallScreen && styles.roleOptionMobile,
                      role === option.value && { borderColor: option.color, backgroundColor: option.color + '10' }
                    ]}
                    onPress={() => setRole(option.value)}
                  >
                    <View style={[
                      styles.roleIconContainer,
                      isSmallScreen && styles.roleIconContainerMobile,
                      { backgroundColor: role === option.value ? option.color : colors.backgroundLight }
                    ]}>
                      <Ionicons 
                        name={option.icon} 
                        size={isSmallScreen ? 20 : 24} 
                        color={role === option.value ? '#fff' : colors.textSecondary} 
                      />
                    </View>
                    <Text style={[
                      styles.roleLabel,
                      isSmallScreen && styles.roleLabelMobile,
                      role === option.value && { color: option.color, fontWeight: '600' }
                    ]}>
                      {option.label}
                    </Text>
                    {role === option.value && (
                      <Ionicons name="checkmark-circle" size={isSmallScreen ? 16 : 20} color={option.color} style={styles.roleCheck} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Account Information Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Ionicons name="person-circle-outline" size={24} color={colors.primary} />
                <Text style={styles.sectionTitle}>Account Information</Text>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>University Email</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="email@aup.edu.ph"
                    placeholderTextColor={colors.textMuted}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="person-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="last name, first name"
                    placeholderTextColor={colors.textMuted}
                    value={fullName}
                    onChangeText={setFullName}
                    autoCapitalize="words"
                  />
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Minimum 6 characters"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                  />
                </View>
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Re-enter your password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                  />
                </View>
              </View>
            </View>

            {/* Student Information Section - Only for students */}
            {role === 'student' && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="book-outline" size={24} color={colors.primary} />
                  <Text style={styles.sectionTitle}>Academic Information</Text>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Student ID</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="card-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., 2024-00123"
                      placeholderTextColor={colors.textMuted}
                      value={studentId}
                      onChangeText={setStudentId}
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>College/Major</Text>
                  <View style={styles.pickerContainer}>
                    <Ionicons name="bookmark-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <Picker
                      selectedValue={major}
                      onValueChange={(itemValue) => setMajor(itemValue)}
                      style={styles.picker}
                      dropdownIconColor={colors.textSecondary}
                    >
                      <Picker.Item label="Select your college" value="" />
                      {majorOptions.map((option, index) => (
                        <Picker.Item key={index} label={option} value={option} />
                      ))}
                    </Picker>
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Year of Study</Text>
                  <View style={styles.pickerContainer}>
                    <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <Picker
                      selectedValue={yearOfStudy}
                      onValueChange={(itemValue) => setYearOfStudy(itemValue)}
                      style={styles.picker}
                      dropdownIconColor={colors.textSecondary}
                    >
                      {yearOptions.map((option, index) => (
                        <Picker.Item key={index} label={option.label} value={option.value} />
                      ))}
                    </Picker>
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>GPA</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="stats-chart-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="0.0 - 4.0"
                      placeholderTextColor={colors.textMuted}
                      value={gpa}
                      onChangeText={setGpa}
                      keyboardType="decimal-pad"
                    />
                  </View>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Phone Number</Text>
                  <View style={styles.inputContainer}>
                    <Ionicons name="call-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="(123) 456-7890"
                      placeholderTextColor={colors.textMuted}
                      value={phoneNumber}
                      onChangeText={setPhoneNumber}
                      keyboardType="phone-pad"
                    />
                  </View>
                </View>
              </View>
            )}

            {/* Department Information Section - For Work Supervisor and Student Welfare */}
            {(role === 'work_supervisor' || role === 'student_welfare') && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="business-outline" size={24} color={role === 'work_supervisor' ? colors.success : colors.accent} />
                  <Text style={styles.sectionTitle}>
                    {role === 'work_supervisor' ? 'Department Information' : 'Office Information'}
                  </Text>
                </View>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Department</Text>
                  <View style={styles.pickerContainer}>
                    <Ionicons name="briefcase-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                    <Picker
                      selectedValue={department}
                      onValueChange={(itemValue) => setDepartment(itemValue)}
                      style={styles.picker}
                      dropdownIconColor={colors.textSecondary}
                    >
                      <Picker.Item label="Select your department" value="" />
                      {departmentOptions.map((option, index) => (
                        <Picker.Item key={index} label={option} value={option} />
                      ))}
                    </Picker>
                  </View>
                </View>
                
                <View style={styles.infoBox}>
                  <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                  <Text style={styles.infoText}>
                    {role === 'work_supervisor' 
                      ? 'As a Work Supervisor, you will be able to request job postings and manage working students in your department.'
                      : 'As Student Welfare staff, you will interview students and endorse qualified applicants.'}
                  </Text>
                </View>
              </View>
            )}

            {/* Error Message */}
            {error && (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Approval Notice for Students and Work Supervisors */}
            {(role === 'student' || role === 'work_supervisor') && (
              <View style={styles.approvalNotice}>
                <Ionicons name="shield-checkmark-outline" size={20} color={colors.accent} />
                <Text style={styles.approvalNoticeText}>
                  Your registration will be reviewed and approved by the Student Welfare Office before you can login.
                </Text>
              </View>
            )}

            {/* Register Button */}
            <TouchableOpacity 
              style={[
                styles.registerButton, 
                loading && styles.buttonDisabled,
                role === 'work_supervisor' && { backgroundColor: colors.success },
                role === 'student_welfare' && { backgroundColor: colors.accent }
              ]} 
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Ionicons name="sync" size={20} color="#fff" style={styles.buttonIcon} />
                  <Text style={styles.registerButtonText}>Creating Account...</Text>
                </>
              ) : (
                <>
                  <Ionicons 
                    name={role === 'student' ? 'school-outline' : role === 'work_supervisor' ? 'business-outline' : 'shield-checkmark-outline'} 
                    size={20} 
                    color="#fff" 
                    style={styles.buttonIcon} 
                  />
                  <Text style={styles.registerButtonText}>
                    {role === 'student' 
                      ? 'Submit Registration' 
                      : role === 'work_supervisor' 
                        ? 'Submit Registration' 
                        : 'Create Welfare Account'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Login Link */}
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Already have an account?</Text>
              <Link href="/(auth)/login" style={styles.loginLink}>
                <Text style={styles.loginLinkText}>Sign In</Text>
                <Ionicons name="arrow-forward" size={16} color={colors.primary} />
              </Link>
            </View>

            {/* Privacy Notice */}
            <View style={styles.privacyContainer}>
              <Text style={styles.privacyText}>By registering, you agree to our </Text>
              <Link href="/(auth)/terms" style={styles.privacyLink}>
                <Text style={styles.privacyLinkText}>Terms of Service</Text>
              </Link>
              <Text style={styles.privacyText}> and </Text>
              <Link href="/(auth)/privacy" style={styles.privacyLink}>
                <Text style={styles.privacyLinkText}>Privacy Policy</Text>
              </Link>
            </View>
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    backgroundColor: 'transparent',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 0,
    borderBottomColor: colors.border,
    borderRadius: 16,
    maxWidth: 550,
    width: '100%',
    alignSelf: 'center',
    marginTop: 20,
  },
  headerMobile: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  headerTablet: {
    maxWidth: 550,
  },
  headerDesktop: {
    maxWidth: 550,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  logoContainerMobile: {
    flexDirection: 'column',
    marginBottom: 8,
  },
  logoIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  logoIconMobile: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: 0,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.primary,
  },
  headerTitleMobile: {
    fontSize: 24,
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  headerSubtitleMobile: {
    fontSize: 14,
  },
  formContainer: {
    maxWidth: 550,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 0,
    paddingVertical: 20,
  },
  formContainerMobile: {
    paddingHorizontal: 0,
    paddingVertical: 16,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 24,
    marginBottom: 24,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 2,
    borderBottomColor: colors.backgroundLight,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.text,
    marginLeft: 12,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    overflow: 'hidden',
  },
  inputIcon: {
    marginLeft: 16,
  },
  input: {
    flex: 1,
    height: 56,
    paddingHorizontal: 16,
    fontSize: 16,
    color: colors.text,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  pickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.backgroundLight,
    overflow: 'hidden',
  },
  picker: {
    flex: 1,
    height: 56,
    color: colors.text,
    fontSize: 16,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: colors.error,
    marginLeft: 12,
    fontWeight: '500',
  },
  registerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 12,
    marginBottom: 24,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    backgroundColor: colors.textMuted,
    shadowColor: colors.textMuted,
  },
  buttonIcon: {
    marginRight: 12,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  loginText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginRight: 8,
  },
  loginLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    marginRight: 4,
  },
  privacyContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
  },
  privacyText: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  privacyLink: {
    textDecorationLine: 'none',
  },
  privacyLinkText: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
  },
  // Role Selection Styles
  roleContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  roleOption: {
    flex: 1,
    minWidth: 150,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  roleIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  roleLabel: {
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  roleCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: colors.text,
    lineHeight: 20,
  },
  approvalNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFF8E1',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  approvalNoticeText: {
    flex: 1,
    marginLeft: 12,
    fontSize: 14,
    color: '#795548',
    lineHeight: 20,
    fontWeight: '500',
  },
  // Mobile-specific styles
  sectionTitleMobile: {
    fontSize: 16,
  },
  roleContainerMobile: {
    flexDirection: 'column',
  },
  roleOptionMobile: {
    minWidth: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  roleIconContainerMobile: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    marginBottom: 0,
  },
  roleLabelMobile: {
    fontSize: 14,
    flex: 1,
    textAlign: 'left',
  },
});
