import React, {useState, useRef, useMemo} from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import useAuthStore from '../store/useAuthStore';
import {generateUniqueHandle} from '../utils/generateHandle';
import {
  checkPasswordStrength,
  getPasswordPolicyError,
} from '../utils/passwordStrength';
import {isValidEmail} from '../utils/validateEmail';

type LoginScreenProps = {
  navigation: NativeStackNavigationProp<RootStackParamList, 'Login'>;
};

type AuthMode = 'login' | 'signup';

export default function LoginScreen({navigation}: LoginScreenProps) {
  const insets = useSafeAreaInsets();
  const login = useAuthStore(s => s.login);
  const signup = useAuthStore(s => s.signup);

  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [confirmTouched, setConfirmTouched] = useState(false);

  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const strengthBarWidth = useRef(new Animated.Value(0)).current;

  const isLogin = authMode === 'login';

  const passwordStrength = useMemo(
    () => checkPasswordStrength(password),
    [password],
  );

  const emailError = useMemo(() => {
    if (!emailTouched || email.length === 0) return null;
    return isValidEmail(email) ? null : 'Please enter a valid email address.';
  }, [email, emailTouched]);

  const confirmError = useMemo(() => {
    if (!confirmTouched || confirmPassword.length === 0) return null;
    return password === confirmPassword ? null : 'Passwords do not match.';
  }, [password, confirmPassword, confirmTouched]);

  const canSubmitSignup =
    fullName.trim().length > 0 &&
    isValidEmail(email) &&
    passwordStrength.level === 'strong' &&
    password === confirmPassword &&
    confirmPassword.length > 0;

  React.useEffect(() => {
    Animated.timing(strengthBarWidth, {
      toValue: passwordStrength.score,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [passwordStrength.score, strengthBarWidth]);

  function switchAuthMode() {
    setError(null);
    setEmailTouched(false);
    setConfirmTouched(false);
    setConfirmPassword('');
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    setTimeout(() => {
      setAuthMode(prev => (prev === 'login' ? 'signup' : 'login'));
    }, 120);
  }

  async function handleLogin() {
    setError(null);
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigation.replace('Main');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : String(err);
      if (raw.toLowerCase().includes('invalid')) {
        setError('Invalid email or password.');
      } else if (raw.toLowerCase().includes('email not confirmed')) {
        setError('Please confirm your email before logging in.');
      } else {
        setError(raw || 'Login failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCreateAccount() {
    setError(null);

    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    const policyError = getPasswordPolicyError(password);
    if (policyError) {
      setError(policyError);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const handle = await generateUniqueHandle(fullName.trim());
      await signup(fullName.trim(), email.trim(), password, handle);
      navigation.replace('Main');
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : String(err);
      if (
        raw.toLowerCase().includes('already registered') ||
        raw.toLowerCase().includes('already been registered')
      ) {
        setError('An account with this email already exists.');
      } else if (raw.toLowerCase().includes('rate limit')) {
        setError('Too many attempts. Please wait a moment and try again.');
      } else {
        setError(raw || 'Sign up failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit() {
    if (isLogin) {
      handleLogin();
    } else {
      handleCreateAccount();
    }
  }

  function handleComingSoon(provider: string) {
    Alert.alert(
      'Coming Soon',
      `${provider} sign-in will be available in a future update.`,
    );
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    if (!emailTouched && value.length > 0) {
      setEmailTouched(true);
    }
  }

  function handleConfirmPasswordChange(value: string) {
    setConfirmPassword(value);
    if (!confirmTouched && value.length > 0) {
      setConfirmTouched(true);
    }
  }

  return (
    <View style={[styles.screen, {paddingTop: insets.top}]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {paddingBottom: insets.bottom + 32},
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoEmoji}>🗺️</Text>
            </View>
            <Text style={styles.appName}>Travide</Text>
            <Text style={styles.tagline}>
              {isLogin
                ? 'Welcome back. Your next journey awaits.'
                : 'Start exploring the world with AI.'}
            </Text>
          </View>

          {/* Auth Card */}
          <Animated.View style={[styles.card, {opacity: fadeAnim}]}>
            <Text style={styles.cardTitle}>
              {isLogin ? 'Log In' : 'Create Account'}
            </Text>

            {/* Full Name — signup only */}
            {!isLogin && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Full Name</Text>
                <View style={styles.inputWrapper}>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Jane Doe"
                    placeholderTextColor={C.placeholder}
                    value={fullName}
                    onChangeText={setFullName}
                    autoCapitalize="words"
                    autoCorrect={false}
                    returnKeyType="next"
                    onSubmitEditing={() => emailRef.current?.focus()}
                  />
                </View>
              </View>
            )}

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <View
                style={[
                  styles.inputWrapper,
                  emailError ? styles.inputWrapperError : null,
                ]}>
                <TextInput
                  ref={emailRef}
                  style={styles.textInput}
                  placeholder="you@example.com"
                  placeholderTextColor={C.placeholder}
                  value={email}
                  onChangeText={handleEmailChange}
                  onBlur={() => setEmailTouched(true)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="next"
                  onSubmitEditing={() => passwordRef.current?.focus()}
                />
              </View>
              {emailError && (
                <Text style={styles.fieldError}>{emailError}</Text>
              )}
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  ref={passwordRef}
                  style={[styles.textInput, styles.textInputWithToggle]}
                  placeholder="••••••••"
                  placeholderTextColor={C.placeholder}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!passwordVisible}
                  returnKeyType={isLogin ? 'go' : 'next'}
                  onSubmitEditing={() => {
                    if (isLogin) {
                      handleSubmit();
                    } else {
                      confirmRef.current?.focus();
                    }
                  }}
                />
                <TouchableOpacity
                  onPress={() => setPasswordVisible(v => !v)}
                  hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                  style={styles.eyeButton}>
                  <Text style={styles.eyeToggle}>
                    {passwordVisible ? '🙈' : '👁️'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Password Strength Meter — signup only */}
              {!isLogin && password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthBarTrack}>
                    <Animated.View
                      style={[
                        styles.strengthBarFill,
                        {
                          backgroundColor: passwordStrength.color,
                          width: strengthBarWidth.interpolate({
                            inputRange: [0, 1],
                            outputRange: ['0%', '100%'],
                          }),
                        },
                      ]}
                    />
                  </View>
                  <Text
                    style={[
                      styles.strengthLabel,
                      {color: passwordStrength.color},
                    ]}>
                    {passwordStrength.label}
                  </Text>
                </View>
              )}

              {/* Criteria checklist — signup only, shown until strong */}
              {!isLogin &&
                password.length > 0 &&
                passwordStrength.level !== 'strong' && (
                  <View style={styles.criteriaList}>
                    {renderCriterion(
                      '8+ characters',
                      passwordStrength.criteria.minLength,
                    )}
                    {renderCriterion(
                      'Uppercase letter',
                      passwordStrength.criteria.hasUppercase,
                    )}
                    {renderCriterion(
                      'Lowercase letter',
                      passwordStrength.criteria.hasLowercase,
                    )}
                    {renderCriterion(
                      'Number',
                      passwordStrength.criteria.hasNumber,
                    )}
                    {renderCriterion(
                      'Special character',
                      passwordStrength.criteria.hasSpecial,
                    )}
                  </View>
                )}
            </View>

            {/* Confirm Password — signup only */}
            {!isLogin && (
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Confirm Password</Text>
                <View
                  style={[
                    styles.inputWrapper,
                    confirmError ? styles.inputWrapperError : null,
                  ]}>
                  <TextInput
                    ref={confirmRef}
                    style={[styles.textInput, styles.textInputWithToggle]}
                    placeholder="••••••••"
                    placeholderTextColor={C.placeholder}
                    value={confirmPassword}
                    onChangeText={handleConfirmPasswordChange}
                    onBlur={() => setConfirmTouched(true)}
                    secureTextEntry={!confirmPasswordVisible}
                    returnKeyType="go"
                    onSubmitEditing={handleSubmit}
                  />
                  <TouchableOpacity
                    onPress={() => setConfirmPasswordVisible(v => !v)}
                    hitSlop={{top: 8, bottom: 8, left: 8, right: 8}}
                    style={styles.eyeButton}>
                    <Text style={styles.eyeToggle}>
                      {confirmPasswordVisible ? '🙈' : '👁️'}
                    </Text>
                  </TouchableOpacity>
                </View>
                {confirmError && (
                  <Text style={styles.fieldError}>{confirmError}</Text>
                )}
              </View>
            )}

            {/* Error */}
            {error && (
              <View style={styles.errorContainer}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Primary Submit */}
            <TouchableOpacity
              style={[
                styles.primaryButton,
                (submitting || (!isLogin && !canSubmitSignup)) &&
                  styles.primaryButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={submitting || (!isLogin && !canSubmitSignup)}
              activeOpacity={0.85}>
              {submitting ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color="#FFFFFF" size="small" />
                  <Text style={styles.primaryButtonText}>
                    {isLogin ? '  Logging in…' : '  Creating account…'}
                  </Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>
                  {isLogin ? 'Log In' : 'Create Account'}
                </Text>
              )}
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Buttons */}
            <TouchableOpacity
              style={styles.socialButton}
              onPress={() => handleComingSoon('Apple')}
              activeOpacity={0.8}>
              <Text style={styles.appleIcon}></Text>
              <Text style={styles.socialButtonText}>Continue with Apple</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.socialButton, styles.googleButton]}
              onPress={() => handleComingSoon('Google')}
              activeOpacity={0.8}>
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.socialButtonText}>Continue with Google</Text>
            </TouchableOpacity>
          </Animated.View>

          {/* Toggle */}
          <TouchableOpacity
            style={styles.toggleContainer}
            onPress={switchAuthMode}
            activeOpacity={0.7}>
            <Text style={styles.toggleText}>
              {isLogin
                ? "Don't have an account? "
                : 'Already have an account? '}
            </Text>
            <Text style={styles.toggleTextAccent}>
              {isLogin ? 'Create account' : 'Log in'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function renderCriterion(label: string, met: boolean) {
  return (
    <View style={styles.criterionRow} key={label}>
      <Text style={[styles.criterionDot, met && styles.criterionDotMet]}>
        {met ? '✓' : '○'}
      </Text>
      <Text style={[styles.criterionText, met && styles.criterionTextMet]}>
        {label}
      </Text>
    </View>
  );
}

const C = {
  bg: '#F2F2F7',
  card: '#FFFFFF',
  cardBorder: '#E8E8ED',
  inputBg: '#F6F6F9',
  inputBorder: '#DCDCE2',
  inputBorderFocus: '#007AFF',
  accent: '#007AFF',
  textPrimary: '#1C1C1E',
  textSecondary: '#6C6C70',
  placeholder: '#AEAEB2',
  muted: '#AEAEB2',
  error: '#FF3B30',
  errorBg: 'rgba(255, 59, 48, 0.06)',
  errorBorder: 'rgba(255, 59, 48, 0.25)',
  socialBorder: '#DCDCE2',
  strengthTrack: '#E8E8ED',
  criterionMuted: '#AEAEB2',
  criterionMet: '#34C759',
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: C.bg,
  },
  flex: {flex: 1},
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
  },

  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoContainer: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 122, 255, 0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  logoEmoji: {
    fontSize: 34,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: C.textPrimary,
    letterSpacing: -0.6,
  },
  tagline: {
    fontSize: 15,
    color: C.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 21,
  },

  card: {
    backgroundColor: C.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.cardBorder,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 6,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: C.textPrimary,
    marginBottom: 22,
  },

  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: C.textSecondary,
    marginBottom: 7,
    letterSpacing: 0.1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.inputBorder,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 50,
  },
  inputWrapperError: {
    borderColor: C.errorBorder,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: C.textPrimary,
    paddingVertical: 0,
  },
  textInputWithToggle: {
    paddingRight: 4,
  },
  eyeButton: {
    paddingLeft: 8,
  },
  eyeToggle: {
    fontSize: 18,
  },
  fieldError: {
    color: C.error,
    fontSize: 12,
    fontWeight: '500',
    marginTop: 5,
    marginLeft: 2,
  },

  strengthContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 10,
  },
  strengthBarTrack: {
    flex: 1,
    height: 4,
    backgroundColor: C.strengthTrack,
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: 12,
    fontWeight: '600',
    width: 52,
    textAlign: 'right',
  },

  criteriaList: {
    marginTop: 10,
    gap: 3,
  },
  criterionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  criterionDot: {
    fontSize: 12,
    color: C.criterionMuted,
    width: 18,
  },
  criterionDotMet: {
    color: C.criterionMet,
  },
  criterionText: {
    fontSize: 12,
    color: C.criterionMuted,
  },
  criterionTextMet: {
    color: C.criterionMet,
  },

  errorContainer: {
    backgroundColor: C.errorBg,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  errorText: {
    color: C.error,
    fontSize: 13,
    fontWeight: '500',
  },

  primaryButton: {
    backgroundColor: C.accent,
    borderRadius: 12,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    shadowColor: C.accent,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryButtonDisabled: {
    opacity: 0.4,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.cardBorder,
  },
  dividerText: {
    color: C.muted,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1,
    marginHorizontal: 14,
  },

  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.socialBorder,
    borderRadius: 12,
    height: 50,
    marginBottom: 10,
  },
  googleButton: {
    marginBottom: 0,
  },
  appleIcon: {
    fontSize: 20,
    color: C.textPrimary,
    marginRight: 10,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: '700',
    color: C.textPrimary,
    marginRight: 10,
  },
  socialButtonText: {
    color: C.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },

  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    paddingVertical: 8,
  },
  toggleText: {
    color: C.muted,
    fontSize: 14,
  },
  toggleTextAccent: {
    color: C.accent,
    fontSize: 14,
    fontWeight: '600',
  },
});
