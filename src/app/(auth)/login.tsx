import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  FadeInDown,
  FadeOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AttendancePalette } from '@/constants/theme';

const FONT_FAMILY = Platform.select({
  ios: 'system-ui',
  android: 'sans-serif',
  default: 'sans-serif',
});

const APP_VERSION = '1.0.0';
const EMPLOYEE_ID_PATTERN = /^EMP\d{3,10}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENTRANCE_SPRING = {
  damping: 18,
  stiffness: 180,
  mass: 0.8,
};

function getIdentifierError(value: string) {
  const identifier = value.trim();
  if (!identifier) return 'Please enter your Employee ID or email address.';
  if (EMPLOYEE_ID_PATTERN.test(identifier) || EMAIL_PATTERN.test(identifier)) return '';
  return 'Enter a valid email address or Employee ID.';
}

function getPasswordError(value: string) {
  if (!value) return 'Please enter your password.';
  const isValid =
    value.length >= 8 &&
    /[A-Z]/.test(value) &&
    /[a-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value);
  return isValid
    ? ''
    : 'Password must contain at least 8 characters, including uppercase, lowercase, number and special character.';
}

export default function LoginScreen() {
  const reduceMotion = useReducedMotion();
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'employeeId' | 'password' | null>(null);
  const [employeeIdError, setEmployeeIdError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [notice, setNotice] = useState('');

  const employeeIdInput = useRef<TextInput>(null);
  const passwordInput = useRef<TextInput>(null);

  const logoProgress = useSharedValue(reduceMotion ? 1 : 0);
  const logoOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const logoGlowProgress = useSharedValue(reduceMotion ? 1 : 0);
  const welcomeProgress = useSharedValue(reduceMotion ? 1 : 0);
  const welcomeOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const backProgress = useSharedValue(reduceMotion ? 1 : 0);
  const backOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const subtitleProgress = useSharedValue(reduceMotion ? 1 : 0);
  const employeeIdProgress = useSharedValue(reduceMotion ? 1 : 0);
  const passwordProgress = useSharedValue(reduceMotion ? 1 : 0);
  const optionsProgress = useSharedValue(reduceMotion ? 1 : 0);
  const buttonProgress = useSharedValue(reduceMotion ? 1 : 0);
  const buttonOpacity = useSharedValue(reduceMotion ? 1 : 0);
  const footerProgress = useSharedValue(reduceMotion ? 1 : 0);
  const buttonScale = useSharedValue(1);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const fade = (delay: number, duration: number) =>
      withDelay(
        delay,
        withTiming(1, {
          duration,
          easing: Easing.out(Easing.cubic),
        }),
      );
    const reveal = (delay: number) => fade(delay, 480);

    logoProgress.value = withSpring(1, ENTRANCE_SPRING);
    logoOpacity.value = fade(0, 360);
    logoGlowProgress.value = fade(50, 520);
    welcomeProgress.value = withDelay(80, withSpring(1, ENTRANCE_SPRING));
    welcomeOpacity.value = fade(80, 280);
    backProgress.value = withDelay(170, withSpring(1, ENTRANCE_SPRING));
    backOpacity.value = fade(170, 280);
    subtitleProgress.value = fade(550, 340);
    employeeIdProgress.value = reveal(890);
    passwordProgress.value = reveal(1000);
    optionsProgress.value = reveal(1100);
    buttonProgress.value = withDelay(1180, withSpring(1, ENTRANCE_SPRING));
    buttonOpacity.value = fade(1180, 300);
    footerProgress.value = reveal(1280);
  }, [
    backOpacity,
    backProgress,
    buttonProgress,
    buttonOpacity,
    employeeIdProgress,
    footerProgress,
    logoProgress,
    logoGlowProgress,
    logoOpacity,
    optionsProgress,
    passwordProgress,
    reduceMotion,
    subtitleProgress,
    welcomeOpacity,
    welcomeProgress,
  ]);

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: 0.84 + 0.16 * logoProgress.value }],
  }));
  const logoGlowStyle = useAnimatedStyle(() => ({
    opacity: 0.14 * logoGlowProgress.value,
    transform: [{ scale: 0.8 + 0.3 * logoGlowProgress.value }],
  }));
  const eyebrowStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
  }));
  const welcomeStyle = useAnimatedStyle(() => ({
    opacity: welcomeOpacity.value,
    transform: [
      { translateY: -72 * (1 - welcomeProgress.value) },
      { scale: 0.94 + 0.06 * welcomeProgress.value },
    ],
  }));
  const backStyle = useAnimatedStyle(() => ({
    opacity: backOpacity.value,
    transform: [
      { translateY: -72 * (1 - backProgress.value) },
      { scale: 0.94 + 0.06 * backProgress.value },
    ],
  }));
  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleProgress.value,
    transform: [{ translateY: 8 * (1 - subtitleProgress.value) }],
  }));
  const employeeIdStyle = useAnimatedStyle(() => ({
    opacity: employeeIdProgress.value,
    transform: [{ translateY: 12 * (1 - employeeIdProgress.value) }],
  }));
  const passwordStyle = useAnimatedStyle(() => ({
    opacity: passwordProgress.value,
    transform: [{ translateY: 12 * (1 - passwordProgress.value) }],
  }));
  const optionsStyle = useAnimatedStyle(() => ({
    opacity: optionsProgress.value,
    transform: [{ translateY: 10 * (1 - optionsProgress.value) }],
  }));
  const buttonStyle = useAnimatedStyle(() => ({
    opacity: buttonOpacity.value,
    transform: [{ scale: 0.96 + 0.04 * buttonProgress.value }],
  }));
  const buttonPressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));
  const footerStyle = useAnimatedStyle(() => ({
    opacity: footerProgress.value,
  }));

  const handleSignIn = () => {
    const normalizedIdentifier = employeeId.trim();
    const nextEmployeeIdError = getIdentifierError(normalizedIdentifier);
    const nextPasswordError = getPasswordError(password);

    setEmployeeId(normalizedIdentifier);
    setEmployeeIdError(nextEmployeeIdError);
    setPasswordError(nextPasswordError);
    setNotice('');

    if (nextEmployeeIdError || nextPasswordError) {
      if (nextEmployeeIdError) {
        employeeIdInput.current?.focus();
      } else {
        passwordInput.current?.focus();
      }
      return;
    }

    router.replace('/(employee)/dashboard');
  };

  const handleEmployeeIdChange = (value: string) => {
    setEmployeeId(value);
    setEmployeeIdError((currentError) =>
      currentError ? getIdentifierError(value) : currentError,
    );
    setNotice('');
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    setPasswordError((currentError) => (currentError ? getPasswordError(value) : currentError));
    setNotice('');
  };

  const handleButtonPressIn = () => {
    if (!reduceMotion) {
      buttonScale.value = withTiming(0.975, { duration: 110 });
    }
  };

  const handleButtonPressOut = () => {
    if (!reduceMotion) {
      buttonScale.value = withTiming(1, { duration: 150 });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.content}>
            <View style={styles.brandBlock}>
              <Animated.View style={[styles.logoGlow, logoGlowStyle]} />
              <Animated.View style={[styles.logoTile, logoStyle]}>
                <View style={styles.calendarCard}>
                  <View style={styles.calendarHeader} />
                  <View style={styles.calendarGrid}>
                    <View style={styles.calendarDot} />
                    <View style={styles.calendarLine} />
                    <View style={styles.calendarDot} />
                    <View style={[styles.calendarLine, styles.calendarLineShort]} />
                  </View>
                </View>
                <View style={styles.checkBadge}>
                  <Text style={styles.checkMark}>✓</Text>
                </View>
              </Animated.View>

              <View style={styles.headingBlock}>
                <Animated.Text style={[styles.eyebrow, eyebrowStyle]}>
                  ATTENDANCE MANAGEMENT
                </Animated.Text>
                <View
                  style={styles.heading}
                  accessible
                  accessibilityRole="text"
                  accessibilityLabel="Welcome Back">
                  <Animated.Text style={[styles.headingWord, welcomeStyle]}>
                    Welcome
                  </Animated.Text>
                  <Animated.Text style={[styles.headingWord, styles.headingWordBack, backStyle]}>
                    Back
                  </Animated.Text>
                </View>
                <Animated.Text style={[styles.subtitle, subtitleStyle]}>
                  Sign in to manage your attendance and work.
                </Animated.Text>
              </View>
            </View>

            <View style={styles.form}>
              <Animated.View style={employeeIdStyle}>
                <Text style={styles.fieldLabel}>Employee ID / Email</Text>
                <View
                  style={[
                    styles.inputShell,
                    focusedField === 'employeeId' && styles.inputShellFocused,
                    employeeIdError ? styles.inputShellError : null,
                  ]}>
                  <View style={styles.idIcon}>
                    <Text style={styles.idIconText}>ID</Text>
                  </View>
                  <TextInput
                    ref={employeeIdInput}
                    value={employeeId}
                    onChangeText={handleEmployeeIdChange}
                    onFocus={() => setFocusedField('employeeId')}
                    onBlur={() => setFocusedField(null)}
                    onSubmitEditing={() => passwordInput.current?.focus()}
                    placeholder="Enter your ID or work email"
                    placeholderTextColor={AttendancePalette.primaryText}
                    style={styles.textInput}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="username"
                    textContentType="username"
                    returnKeyType="next"
                    accessibilityLabel="Employee ID or email"
                    accessibilityHint="Enter your employee ID or work email address."
                  />
                </View>
                {employeeIdError ? (
                  <Animated.View
                    entering={reduceMotion ? undefined : FadeInDown.duration(180)}
                    exiting={reduceMotion ? undefined : FadeOutUp.duration(120)}
                    style={styles.errorRow}>
                    <View style={styles.errorIcon} accessible={false}>
                      <Text style={styles.errorIconText}>!</Text>
                    </View>
                    <Text style={styles.errorText} accessibilityRole="alert">
                      {employeeIdError}
                    </Text>
                  </Animated.View>
                ) : null}
              </Animated.View>

              <Animated.View style={passwordStyle}>
                <Text style={styles.fieldLabel}>Password</Text>
                <View
                  style={[
                    styles.inputShell,
                    focusedField === 'password' && styles.inputShellFocused,
                    passwordError ? styles.inputShellError : null,
                  ]}>
                  <View style={styles.lockIcon} accessible={false}>
                    <View style={styles.lockShackle} />
                    <View style={styles.lockBody}>
                      <View style={styles.lockKeyhole} />
                    </View>
                  </View>
                  <TextInput
                    ref={passwordInput}
                    value={password}
                    onChangeText={handlePasswordChange}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                    onSubmitEditing={handleSignIn}
                    placeholder="Enter your password"
                    placeholderTextColor={AttendancePalette.primaryText}
                    style={styles.textInput}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="current-password"
                    textContentType="password"
                    returnKeyType="go"
                    accessibilityLabel="Password"
                  />
                  <Pressable
                    onPress={() => setShowPassword((visible) => !visible)}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    style={styles.visibilityButton}
                    hitSlop={8}>
                    <Text style={styles.visibilityText}>{showPassword ? 'Hide' : 'Show'}</Text>
                  </Pressable>
                </View>
                {passwordError ? (
                  <Animated.View
                    entering={reduceMotion ? undefined : FadeInDown.duration(180)}
                    exiting={reduceMotion ? undefined : FadeOutUp.duration(120)}
                    style={styles.errorRow}>
                    <View style={styles.errorIcon} accessible={false}>
                      <Text style={styles.errorIconText}>!</Text>
                    </View>
                    <Text style={styles.errorText} accessibilityRole="alert">
                      {passwordError}
                    </Text>
                  </Animated.View>
                ) : null}
              </Animated.View>

              <Animated.View style={[styles.optionsRow, optionsStyle]}>
                <Pressable
                  onPress={() => setRememberMe((checked) => !checked)}
                  style={styles.rememberButton}
                  accessibilityRole="checkbox"
                  accessibilityLabel="Remember me"
                  accessibilityState={{ checked: rememberMe }}>
                  <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                    {rememberMe ? <Text style={styles.checkboxCheck}>✓</Text> : null}
                  </View>
                  <Text style={styles.rememberText}>Remember me</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setEmployeeIdError('');
                    setPasswordError('');
                    setNotice(
                      'Password reset is not available yet. Please contact your administrator.',
                    );
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot password">
                  <Text style={styles.forgotText}>Forgot Password?</Text>
                </Pressable>
              </Animated.View>

              {notice ? (
                <Text
                  style={styles.noticeText}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite">
                  {notice}
                </Text>
              ) : null}

              <Animated.View style={[styles.buttonEntrance, buttonStyle]}>
                <Animated.View style={buttonPressStyle}>
                  <Pressable
                    onPress={handleSignIn}
                    onPressIn={handleButtonPressIn}
                    onPressOut={handleButtonPressOut}
                    style={styles.signInButton}
                    accessibilityRole="button"
                    accessibilityLabel="Sign in">
                    <Text style={styles.signInText}>Sign In</Text>
                    <Text style={styles.signInArrow} accessible={false}>
                      →
                    </Text>
                  </Pressable>
                </Animated.View>
              </Animated.View>
            </View>

            <Animated.View style={[styles.footer, footerStyle]}>
              <View style={styles.footerRule} />
              <Text style={styles.footerText}>Attendance Management</Text>
              <Text style={styles.footerVersion}>VERSION {APP_VERSION}</Text>
            </Animated.View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AttendancePalette.ivory,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  content: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoGlow: {
    position: 'absolute',
    top: -20,
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: AttendancePalette.champagneGold,
  },
  logoTile: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: AttendancePalette.deepTeal,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 40,
    position: 'relative',
    zIndex: 1,
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  calendarCard: {
    width: 31,
    height: 34,
    borderRadius: 7,
    backgroundColor: AttendancePalette.whiteSurface,
    overflow: 'hidden',
  },
  calendarHeader: {
    height: 8,
    backgroundColor: AttendancePalette.softGold,
  },
  calendarGrid: {
    paddingHorizontal: 6,
    paddingTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  calendarDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: AttendancePalette.champagneGold,
  },
  calendarLine: {
    width: 9,
    height: 3,
    borderRadius: 2,
    backgroundColor: AttendancePalette.border,
  },
  calendarLineShort: {
    width: 6,
  },
  checkBadge: {
    position: 'absolute',
    right: 7,
    bottom: 7,
    width: 19,
    height: 19,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: AttendancePalette.champagneGold,
    borderWidth: 2,
    borderColor: AttendancePalette.darkTeal,
  },
  checkMark: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
  },
  headingBlock: {
    alignItems: 'center',
    width: '100%',
  },
  eyebrow: {
    color: AttendancePalette.deepTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.7,
    marginBottom: 9,
  },
  heading: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
  },
  headingWord: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 30,
    fontWeight: '700',
    letterSpacing: -0.35,
    lineHeight: 38,
    flexShrink: 0,
  },
  headingWordBack: {
    marginLeft: 7,
  },
  subtitle: {
    color: AttendancePalette.primaryText,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 7,
    maxWidth: 320,
    textAlign: 'center',
  },
  form: {
    width: '100%',
    gap: 16,
  },
  fieldLabel: {
    color: AttendancePalette.primaryText,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputShell: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: AttendancePalette.whiteSurface,
    borderWidth: 1,
    borderColor: AttendancePalette.border,
    borderRadius: 15,
    paddingHorizontal: 15,
  },
  inputShellFocused: {
    borderColor: AttendancePalette.deepTeal,
  },
  inputShellError: {
    borderColor: AttendancePalette.error,
  },
  idIcon: {
    width: 27,
    height: 27,
    borderRadius: 8,
    backgroundColor: AttendancePalette.softGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  idIconText: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '700',
  },
  lockIcon: {
    width: 19,
    height: 22,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginRight: 15,
  },
  lockShackle: {
    position: 'absolute',
    top: 0,
    width: 11,
    height: 11,
    borderWidth: 1.8,
    borderBottomWidth: 0,
    borderColor: AttendancePalette.secondaryText,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  lockBody: {
    width: 18,
    height: 13,
    borderRadius: 4,
    backgroundColor: AttendancePalette.ivory,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockKeyhole: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: AttendancePalette.secondaryText,
  },
  textInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    paddingVertical: 0,
    color: AttendancePalette.primaryText,
    fontFamily: FONT_FAMILY,
    fontSize: 15,
  },
  visibilityButton: {
    minWidth: 42,
    minHeight: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  visibilityText: {
    color: AttendancePalette.deepTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '600',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 6,
  },
  errorIcon: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    borderRadius: 7,
    backgroundColor: AttendancePalette.error,
  },
  errorIconText: {
    color: AttendancePalette.whiteSurface,
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
  },
  errorText: {
    flex: 1,
    color: AttendancePalette.error,
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 16,
  },
  optionsRow: {
    minHeight: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -2,
  },
  rememberButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  checkbox: {
    width: 19,
    height: 19,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: AttendancePalette.secondaryText,
    backgroundColor: AttendancePalette.whiteSurface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  checkboxChecked: {
    borderColor: AttendancePalette.deepTeal,
    backgroundColor: AttendancePalette.deepTeal,
  },
  checkboxCheck: {
    color: AttendancePalette.whiteSurface,
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: '700',
  },
  rememberText: {
    color: AttendancePalette.primaryText,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
  },
  forgotText: {
    color: AttendancePalette.deepTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 12,
    paddingLeft: 8,
  },
  noticeText: {
    color: AttendancePalette.darkTeal,
    backgroundColor: AttendancePalette.softGold,
    borderRadius: 10,
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: -6,
  },
  buttonEntrance: {
    width: '100%',
    marginTop: 2,
  },
  signInButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: AttendancePalette.deepTeal,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: AttendancePalette.darkTeal,
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.16,
    shadowRadius: 11,
    elevation: 4,
  },
  signInText: {
    color: AttendancePalette.whiteSurface,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  signInArrow: {
    position: 'absolute',
    right: 20,
    color: AttendancePalette.whiteSurface,
    fontFamily: FONT_FAMILY,
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '400',
  },
  footer: {
    alignItems: 'center',
    marginTop: 28,
  },
  footerRule: {
    width: 32,
    height: 2,
    borderRadius: 1,
    backgroundColor: AttendancePalette.champagneGold,
    marginBottom: 13,
  },
  footerText: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '600',
  },
  footerVersion: {
    color: AttendancePalette.darkTeal,
    fontFamily: FONT_FAMILY,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.1,
    marginTop: 5,
  },
});