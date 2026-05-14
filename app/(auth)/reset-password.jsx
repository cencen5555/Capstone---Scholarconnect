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
  ImageBackground,
  useWindowDimensions,
  ActivityIndicator
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useState, useEffect } from "react";
import { Ionicons } from '@expo/vector-icons';
import { authService } from "../../lib/api";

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

export default function ResetPassword() {
  const windowDimensions = useWindowDimensions();
  const isSmallScreen = windowDimensions.width < 480;
  const { token } = useLocalSearchParams();
  
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Password strength indicators
  const passwordRequirements = [
    { label: 'At least 8 characters', met: newPassword.length >= 8 },
    { label: 'Contains uppercase letter', met: /[A-Z]/.test(newPassword) },
    { label: 'Contains lowercase letter', met: /[a-z]/.test(newPassword) },
    { label: 'Contains a number', met: /[0-9]/.test(newPassword) },
  ];

  const passwordStrength = passwordRequirements.filter(r => r.met).length;
  const passwordsMatch = newPassword === confirmPassword && confirmPassword.length > 0;

  // Verify token on mount
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setVerifying(false);
        setTokenValid(false);
        return;
      }

      try {
        const response = await authService.verifyResetToken(token);
        if (response.success) {
          setTokenValid(true);
          setUserEmail(response.email || '');
        } else {
          setTokenValid(false);
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        setTokenValid(false);
      } finally {
        setVerifying(false);
      }
    };

    verifyToken();
  }, [token]);

  const handleSubmit = async () => {
    setError(null);

    // Validate passwords
    if (!newPassword || !confirmPassword) {
      setError("Please fill in both password fields");
      return;
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await authService.resetPassword(token, newPassword, confirmPassword);
      
      if (response.success) {
        setSuccess(true);
      } else {
        setError(response.message || "Failed to reset password");
      }
    } catch (error) {
      console.error('Password reset error:', error);
      setError(error.message || "Failed to reset password. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Loading state - verifying token
  if (verifying) {
    return (
      <ImageBackground 
        source={BackgroundImage} 
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.centerContainer}>
            <View style={[styles.card, isSmallScreen && styles.cardMobile]}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={styles.loadingText}>Verifying your reset link...</Text>
            </View>
          </View>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  // Invalid or expired token
  if (!tokenValid) {
    return (
      <ImageBackground 
        source={BackgroundImage} 
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea}>
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={[styles.card, isSmallScreen && styles.cardMobile]}>
              {/* Error Icon */}
              <View style={styles.errorIconContainer}>
                <View style={styles.errorIcon}>
                  <Ionicons name="close-circle-outline" size={48} color={colors.error} />
                </View>
              </View>

              <Text style={styles.errorTitle}>Invalid or Expired Link</Text>
              
              <Text style={styles.errorMessage}>
                This password reset link is invalid or has expired. Reset links are only valid for 15 minutes and can only be used once.
              </Text>

              <View style={styles.infoBox}>
                <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
                <Text style={styles.infoText}>
                  For security, password reset links expire after 15 minutes.
                </Text>
              </View>

              {/* Request New Link Button */}
              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={() => router.replace('/(auth)/forgot-password')}
              >
                <Ionicons name="refresh-outline" size={20} color="#fff" style={styles.buttonIcon} />
                <Text style={styles.primaryButtonText}>Request New Link</Text>
              </TouchableOpacity>

              {/* Back to Login */}
              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={() => router.replace('/(auth)/login')}
              >
                <Text style={styles.secondaryButtonText}>Back to Login</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  // Success state - password reset complete
  if (success) {
    return (
      <ImageBackground 
        source={BackgroundImage} 
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <View style={styles.overlay} />
        <SafeAreaView style={styles.safeArea}>
          <ScrollView 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            <View style={[styles.card, isSmallScreen && styles.cardMobile]}>
              {/* Success Icon */}
              <View style={styles.successIconContainer}>
                <View style={styles.successIcon}>
                  <Ionicons name="checkmark-circle-outline" size={48} color={colors.success} />
                </View>
              </View>

              <Text style={styles.successTitle}>Password Reset Successfully!</Text>
              
              <Text style={styles.successMessage}>
                Your password has been changed. You can now log in with your new password.
              </Text>

              <View style={styles.infoBox}>
                <Ionicons name="shield-checkmark-outline" size={20} color={colors.success} />
                <Text style={styles.infoText}>
                  A confirmation email has been sent to your address.
                </Text>
              </View>

              {/* Go to Login Button */}
              <TouchableOpacity 
                style={styles.primaryButton} 
                onPress={() => router.replace('/(auth)/login')}
              >
                <Ionicons name="log-in-outline" size={20} color="#fff" style={styles.buttonIcon} />
                <Text style={styles.primaryButtonText}>Continue to Login</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </ImageBackground>
    );
  }

  // Password reset form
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
            {/* Header Card */}
            <View style={[styles.headerCard, isSmallScreen && styles.headerCardMobile]}>
              <View style={[styles.logoContainer, isSmallScreen && styles.logoContainerMobile]}>
                <View style={[styles.logoIcon, isSmallScreen && styles.logoIconMobile]}>
                  <Ionicons name="lock-open-outline" size={isSmallScreen ? 28 : 36} color={colors.primary} />
                </View>
                <Text style={[styles.title, isSmallScreen && styles.titleMobile]}>ScholarConnect</Text>
              </View>
              <Text style={[styles.welcome, isSmallScreen && styles.welcomeMobile]}>Create New Password</Text>
              {userEmail && (
                <Text style={styles.subtitle}>For account: {userEmail}</Text>
              )}
            </View>

            {/* Form Card */}
            <View style={[styles.formCard, isSmallScreen && styles.formCardMobile]}>
              {/* New Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>New Password</Text>
                <View style={[styles.inputContainer, error && !passwordsMatch && styles.inputError]}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter new password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showNewPassword}
                    value={newPassword}
                    onChangeText={(text) => {
                      setNewPassword(text);
                      setError(null);
                    }}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowNewPassword(!showNewPassword)}
                    style={styles.eyeButton}
                  >
                    <Ionicons 
                      name={showNewPassword ? "eye-off-outline" : "eye-outline"} 
                      size={20} 
                      color={colors.textMuted} 
                    />
                  </TouchableOpacity>
                </View>

                {/* Password Strength Indicator */}
                {newPassword.length > 0 && (
                  <View style={styles.strengthContainer}>
                    <View style={styles.strengthBar}>
                      <View 
                        style={[
                          styles.strengthFill, 
                          { 
                            width: `${(passwordStrength / 4) * 100}%`,
                            backgroundColor: passwordStrength <= 1 ? colors.error : 
                                           passwordStrength <= 2 ? colors.accent :
                                           passwordStrength <= 3 ? '#87CEEB' : colors.success
                          }
                        ]} 
                      />
                    </View>
                    <Text style={styles.strengthText}>
                      {passwordStrength <= 1 ? 'Weak' : 
                       passwordStrength <= 2 ? 'Fair' :
                       passwordStrength <= 3 ? 'Good' : 'Strong'}
                    </Text>
                  </View>
                )}

                {/* Password Requirements */}
                {newPassword.length > 0 && (
                  <View style={styles.requirementsContainer}>
                    {passwordRequirements.map((req, index) => (
                      <View key={index} style={styles.requirementRow}>
                        <Ionicons 
                          name={req.met ? "checkmark-circle" : "ellipse-outline"} 
                          size={14} 
                          color={req.met ? colors.success : colors.textMuted} 
                        />
                        <Text style={[styles.requirementText, req.met && styles.requirementMet]}>
                          {req.label}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Confirm Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <View style={[
                  styles.inputContainer, 
                  confirmPassword.length > 0 && !passwordsMatch && styles.inputError,
                  confirmPassword.length > 0 && passwordsMatch && styles.inputSuccess
                ]}>
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} style={styles.inputIcon} />
                  <TextInput
                    style={styles.input}
                    placeholder="Confirm new password"
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry={!showConfirmPassword}
                    value={confirmPassword}
                    onChangeText={(text) => {
                      setConfirmPassword(text);
                      setError(null);
                    }}
                    autoCapitalize="none"
                    editable={!loading}
                  />
                  <TouchableOpacity 
                    onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                    style={styles.eyeButton}
                  >
                    <Ionicons 
                      name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                      size={20} 
                      color={colors.textMuted} 
                    />
                  </TouchableOpacity>
                </View>
                {confirmPassword.length > 0 && (
                  <View style={styles.matchIndicator}>
                    <Ionicons 
                      name={passwordsMatch ? "checkmark-circle" : "close-circle"} 
                      size={14} 
                      color={passwordsMatch ? colors.success : colors.error} 
                    />
                    <Text style={[styles.matchText, { color: passwordsMatch ? colors.success : colors.error }]}>
                      {passwordsMatch ? "Passwords match" : "Passwords do not match"}
                    </Text>
                  </View>
                )}
              </View>

              {/* Error Message */}
              {error && (
                <View style={styles.errorContainer}>
                  <Ionicons name="alert-circle-outline" size={20} color={colors.error} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              {/* Submit Button */}
              <TouchableOpacity 
                style={[
                  styles.primaryButton, 
                  (loading || !passwordsMatch || passwordStrength < 1) && styles.buttonDisabled
                ]} 
                onPress={handleSubmit}
                disabled={loading || !passwordsMatch || passwordStrength < 1}
              >
                {loading ? (
                  <>
                    <ActivityIndicator size="small" color="#fff" style={styles.buttonIcon} />
                    <Text style={styles.primaryButtonText}>Resetting...</Text>
                  </>
                ) : (
                  <>
                    <Ionicons name="shield-checkmark-outline" size={20} color="#fff" style={styles.buttonIcon} />
                    <Text style={styles.primaryButtonText}>Reset Password</Text>
                  </>
                )}
              </TouchableOpacity>

              {/* Back to Login */}
              <TouchableOpacity 
                style={styles.backLinkContainer}
                onPress={() => router.replace('/(auth)/login')}
              >
                <Ionicons name="arrow-back" size={16} color={colors.textSecondary} />
                <Text style={styles.backLinkText}>Back to Login</Text>
              </TouchableOpacity>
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
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 40,
    paddingHorizontal: 16,
  },
  // Header Card Styles
  headerCard: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  headerCardMobile: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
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
    fontSize: 14,
    color: colors.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
    textAlign: 'center',
    backgroundColor: colors.backgroundLight,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  // Form Card Styles
  formCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    padding: 30,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  formCardMobile: {
    padding: 20,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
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
  inputError: {
    borderColor: colors.error,
  },
  inputSuccess: {
    borderColor: colors.success,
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
  eyeButton: {
    padding: 16,
  },
  // Password Strength
  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  strengthBar: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    marginRight: 10,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    minWidth: 50,
  },
  requirementsContainer: {
    marginTop: 12,
    paddingLeft: 4,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 12,
    color: colors.textMuted,
    marginLeft: 8,
  },
  requirementMet: {
    color: colors.success,
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    marginLeft: 4,
  },
  matchText: {
    fontSize: 12,
    marginLeft: 6,
    fontWeight: '500',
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
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    height: 56,
    borderRadius: 12,
    marginBottom: 16,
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
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  backLinkContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
  },
  backLinkText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginLeft: 8,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  // Success/Error Card Styles
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 40,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  cardMobile: {
    padding: 24,
    borderRadius: 12,
  },
  loadingText: {
    fontSize: 16,
    color: colors.textSecondary,
    marginTop: 16,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successIconContainer: {
    marginBottom: 24,
  },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.success,
  },
  successTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  successMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorIconContainer: {
    marginBottom: 24,
  },
  errorIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.error,
  },
  errorTitle: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  errorMessage: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.backgroundLight,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: colors.textSecondary,
    marginLeft: 12,
    lineHeight: 20,
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    color: colors.primary,
    fontWeight: '600',
    fontFamily: Platform.OS === 'ios' ? 'System' : 'Roboto',
  },
});

