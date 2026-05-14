import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Dimensions,
  Alert,
  ImageBackground,
  useWindowDimensions
} from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import { useState, useEffect } from "react";
import { useUser } from "../../hooks/useUser";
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
    warning: '#FF9800',
};

export default function Login() {
  const windowDimensions = useWindowDimensions();
  const isSmallScreen = windowDimensions.width < 480;
  const isMediumScreen = windowDimensions.width >= 480 && windowDimensions.width < 768;
  const isLargeScreen = windowDimensions.width >= 768;
  const isTablet = windowDimensions.width >= 768;
  
  const { registered } = useLocalSearchParams();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [pendingApproval, setPendingApproval] = useState(false);
  const [pendingInterview, setPendingInterview] = useState(false);
  const [interviewDate, setInterviewDate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(false);

  const { login } = useUser();

  useEffect(() => {
    if (registered === 'true') {
      setShowRegistrationSuccess(true);
    }
  }, [registered]);

  const handleSubmit = async () => {
    setError(null);
    setPendingApproval(false);
    setPendingInterview(false);
    setInterviewDate(null);
    
    if (!email || !password) {
      setError("Please enter both email and password");
      return;
    }
    
    setLoading(true);

    try {
      await login(email, password);
      // Navigation is handled by the login function in UserContext
      // It will redirect to the appropriate dashboard based on user role
    } catch (error) {
      console.error('Login error:', error);
      // Check if the error is due to pending interview
      if (error.message && (error.message.includes('Pending for Interview') || error.pendingInterview)) {
        setPendingInterview(true);
        if (error.interviewDate) {
          setInterviewDate(error.interviewDate);
        }
        setError(null);
      }
      // Check if the error is due to pending approval
      else if (error.message && error.message.includes('pending approval')) {
        setPendingApproval(true);
        setError(null);
      } else {
        setError(error.message || "Login failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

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
                  <Ionicons name="school-outline" size={isSmallScreen ? 28 : 36} color={colors.primary} />
                </View>
                <Text style={[styles.title, isSmallScreen && styles.titleMobile]}>ScholarConnect</Text>
              </View>
              <Text style={[styles.welcome, isSmallScreen && styles.welcomeMobile]}>Welcome Back</Text>
              <Text style={styles.subtitle}>Sign in to your account</Text>
            </View>

          {/* Login Form */}
          <View style={[
            styles.formContainer,
            isSmallScreen && styles.formContainerMobile
          ]}>
            <View style={styles.section}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email Address</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="mail-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="email@aup.edu.ph"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View style={styles.inputContainer}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    value={password}
                    onChangeText={setPassword}
                    editable={!loading}
                  />
                </View>
              </View>

              {/* Registration Success Message */}
              {showRegistrationSuccess && (
                <View style={styles.successContainer}>
                  <TouchableOpacity 
                    style={styles.successCloseBtn} 
                    onPress={() => setShowRegistrationSuccess(false)}
                  >
                    <Ionicons name="close" size={20} color={colors.textSecondary} />
                  </TouchableOpacity>
                  <View style={styles.successIconContainer}>
                    <Ionicons name="checkmark-circle" size={36} color="#28a745" />
                  </View>
                  <Text style={styles.successTitle}>Registration Submitted!</Text>
                  <Text style={styles.successText}>
                    Your account has been created successfully. Please wait for approval from the Student Welfare Office before you can login.
                  </Text>
                  <View style={styles.successNote}>
                    <Ionicons name="information-circle" size={18} color={colors.primary} />
                    <Text style={styles.successNoteText}>
                      You will receive a notification once your account has been verified.
                    </Text>
                  </View>
                </View>
              )}

              {/* Pending Approval Message */}
              {pendingApproval && (
                <View style={styles.pendingContainer}>
                  <View style={styles.pendingIconContainer}>
                    <Ionicons name="time-outline" size={32} color={colors.warning} />
                  </View>
                  <Text style={styles.pendingTitle}>Account Pending Approval</Text>
                  <Text style={styles.pendingText}>
                    Your registration is currently being reviewed by the Student Welfare Office.
                  </Text>
                  <Text style={styles.pendingSubtext}>
                    You will be notified once your account has been approved. Please check back later.
                  </Text>
                </View>
              )}

              {/* Pending Interview Message */}
              {pendingInterview && (
                <View style={styles.interviewContainer}>
                  <View style={styles.interviewIconContainer}>
                    <Ionicons name="calendar-outline" size={32} color={colors.primary} />
                  </View>
                  <Text style={styles.interviewTitle}>Pending for Interview</Text>
                  <Text style={styles.interviewText}>
                    Please check your email for the schedule of your interview.
                  </Text>
                  {interviewDate && (
                    <View style={styles.interviewDateBox}>
                      <Ionicons name="calendar" size={18} color={colors.primary} />
                      <Text style={styles.interviewDateText}>
                        Scheduled: {new Date(interviewDate).toLocaleDateString('en-US', { 
                          weekday: 'long', 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </Text>
                    </View>
                  )}
                  <Text style={styles.interviewSubtext}>
                    You will be able to login after completing your interview and receiving approval.
                  </Text>
                </View>
              )}

              {/* Error Message */}
              {error && !pendingApproval && (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Login Button */}
              <TouchableOpacity 
                style={[styles.loginButton, loading && styles.buttonDisabled]} 
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Ionicons name="sync" size={20} color="#fff" style={styles.buttonIcon} />
                    <Text style={styles.loginButtonText}>Signing In...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="log-in-outline" size={20} color="#fff" style={styles.buttonIcon} />
                    <Text style={styles.loginButtonText}>Sign In</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Registration Link */}
              <View style={styles.registerContainer}>
                <Text style={styles.registerText}>Don't have an account?</Text>
                <Link href="/(auth)/register" style={styles.registerLink}>
                  <Text style={styles.registerLinkText}>Create Account</Text>
                  <Ionicons name="arrow-forward" size={16} color={colors.accent} />
                </Link>
              </View>
            </View>

            {/* Quick Links */}
            <View style={styles.quickLinks}>
              <Link href="/(auth)/forgot-password" style={styles.quickLink}>
                <Text style={styles.quickLinkText}>Forgot Password?</Text>
              </Link>
              <Text style={styles.divider}>•</Text>
              <Link href="/" style={styles.quickLink}>
                <Text style={styles.quickLinkText}>Return Home</Text>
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
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 0,
    borderBottomColor: colors.border,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    marginBottom: 0,
  },
  headerMobile: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  headerTablet: {
    maxWidth: 500,
  },
  headerDesktop: {
    maxWidth: 500,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  logoContainerMobile: {
    flexDirection: 'column',
    marginBottom: 16,
  },
  logoIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.backgroundLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  logoIconMobile: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 0,
    marginBottom: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.primary,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  titleMobile: {
    fontSize: 26,
    textAlign: 'center',
  },
  welcome: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  welcomeMobile: {
    fontSize: 22,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    textAlign: 'center',
  },
  formContainer: {
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  formContainerMobile: {
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  section: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 30,
    marginBottom: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 0,
    borderColor: colors.border,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
    marginLeft: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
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
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    color: colors.error,
    marginLeft: 12,
    fontWeight: '500',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successContainer: {
    backgroundColor: '#E8F5E9',
    borderWidth: 1,
    borderColor: '#A5D6A7',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
    position: 'relative',
  },
  successCloseBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    padding: 4,
  },
  successIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#C8E6C9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2E7D32',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successText: {
    fontSize: 14,
    color: '#33691E',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    padding: 10,
    borderRadius: 8,
    gap: 8,
  },
  successNoteText: {
    flex: 1,
    fontSize: 12,
    color: colors.primary,
    lineHeight: 18,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  pendingContainer: {
    backgroundColor: '#FFF8E1',
    borderWidth: 1,
    borderColor: '#FFE082',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  pendingIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  pendingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E65100',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  pendingText: {
    fontSize: 14,
    color: '#795548',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  pendingSubtext: {
    fontSize: 13,
    color: '#8D6E63',
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  // Interview Pending Styles
  interviewContainer: {
    backgroundColor: '#E3F2FD',
    borderWidth: 1,
    borderColor: '#90CAF9',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    alignItems: 'center',
  },
  interviewIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#BBDEFB',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  interviewTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  interviewText: {
    fontSize: 14,
    color: '#1565C0',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  interviewDateBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 12,
    borderRadius: 10,
    gap: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#90CAF9',
  },
  interviewDateText: {
    fontSize: 13,
    color: colors.primary,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  interviewSubtext: {
    fontSize: 13,
    color: '#1976D2',
    textAlign: 'center',
    lineHeight: 18,
    fontStyle: 'italic',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 12,
    marginTop: 10,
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
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  registerText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginRight: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  registerLink: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  registerLinkText: {
    fontSize: 16,
    color: colors.accent,
    fontWeight: '600',
    marginRight: 4,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  quickLinks: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  quickLink: {
    paddingHorizontal: 12,
  },
  quickLinkText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  divider: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 8,
  },
});
