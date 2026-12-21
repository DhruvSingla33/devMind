import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import TextField from '../../components/TextField';
import { PhoneField } from '../../components/CountryPicker';
import OtpInput from '../../components/OtpInput';
import Button from '../../components/Button';
import {
  AuthCard,
  AuthField,
  AuthDivider,
  GoogleButton,
  AuthFooterLink,
  AuthMessage,
} from '../../components/AuthCard';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';
import { notify } from '../../utils/alert';
import { radius, spacing } from '../../theme/theme';
import { useTheme, useThemedStyles } from '../../theme/ThemeContext';
import { hexToRgba } from '../../utils/color';
import { DEFAULT_COUNTRY_ISO, getCountry } from '../../constants/countries';

// Signup is a single screen that reveals progressively:
//   form  → name + mobile + email, then "Send verification code"
//   otp   → 6-digit code, then "Verify code"
//   password → password + confirm (only after the email is verified), "Create account"
function useSignupLogic() {
  const { requestSignupOtp, verifySignupOtp, completeSignup, requestGoogleSignIn } = useAuth();
  const [name, setName] = useState('');
  const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY_ISO);
  const [mobile, setMobile] = useState('');
  const [email, setEmailRaw] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [phase, setPhase] = useState('form'); // 'form' | 'otp' | 'password'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);

  // Changing the email invalidates any code already sent, so rewind to the
  // start of the flow.
  const setEmail = (value) => {
    setEmailRaw(value);
    if (phase !== 'form') {
      setPhase('form');
      setOtpCode('');
      setInfo(null);
    }
  };

  // Validate the contact details (everything except the password) and return
  // them, or null after setting an error.
  const buildContact = () => {
    const digits = mobile.replace(/\D/g, '');
    if (!name.trim() || !digits || !email.trim()) {
      setError('Please fill in your name, mobile number and email.');
      return null;
    }
    if (digits.length < 4 || digits.length > 14) {
      setError('Enter a valid mobile number.');
      return null;
    }
    return {
      name: name.trim(),
      email: email.trim(),
      phone: `+${getCountry(countryIso).dial}${digits}`,
    };
  };

  const handleSendOtp = async () => {
    setError(null);
    setInfo(null);
    const contact = buildContact();
    if (!contact) return;
    setIsSubmitting(true);
    try {
      await requestSignupOtp(contact);
      setPhase('otp');
      setInfo(`We’ve sent a 6-digit code to ${contact.email}.`);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    if (otpCode.length < 6) {
      setError('Enter the 6-digit code we emailed you.');
      return;
    }
    setIsSubmitting(true);
    try {
      await verifySignupOtp(email.trim(), otpCode);
      setPhase('password');
      setInfo('Email verified. Set a password to finish.');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreate = async () => {
    setError(null);
    const contact = buildContact();
    if (!contact) return;
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      // On success the session is set and the app swaps to the signed-in stack.
      await completeSignup({ ...contact, password, otpCode });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    const contact = buildContact();
    if (!contact) return;
    try {
      await requestSignupOtp(contact);
      setInfo('A new code has been sent.');
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleGoogleSignup = async () => {
    setIsGoogleSubmitting(true);
    try {
      const result = await requestGoogleSignIn();
      if (result?.type === 'error') {
        setError('Google sign-in was cancelled or failed.');
      }
    } catch (err) {
      notify('Google Sign-In', err.message);
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return {
    name,
    setName,
    countryIso,
    setCountryIso,
    mobile,
    setMobile,
    email,
    setEmail,
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    otpCode,
    setOtpCode,
    phase,
    isSubmitting,
    isGoogleSubmitting,
    error,
    info,
    handleSendOtp,
    handleVerifyOtp,
    handleCreate,
    handleResend,
    handleGoogleSignup,
  };
}

// The phase-dependent sections (OTP boxes / password fields) and the primary
// button, shared by the web and native layouts. `Field` is the text-input
// component for the platform (AuthField on web, TextField on native).
function SignupSteps({ logic, Field, styles, secureProp }) {
  const secure = { [secureProp]: true };
  const {
    password,
    setPassword,
    confirmPassword,
    setConfirmPassword,
    otpCode,
    setOtpCode,
    phase,
    isSubmitting,
    handleSendOtp,
    handleVerifyOtp,
    handleCreate,
    handleResend,
  } = logic;

  return (
    <>
      {phase === 'otp' ? (
        <View style={styles.otpBlock}>
          <Text style={styles.sectionLabel}>Verification code</Text>
          <OtpInput value={otpCode} onChange={setOtpCode} autoFocus />
        </View>
      ) : null}

      {phase === 'password' ? (
        <>
          <Field
            label="Password"
            value={password}
            onChangeText={setPassword}
            {...secure}
            placeholder="At least 6 characters"
          />
          <Field
            label="Confirm password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            {...secure}
            placeholder="Re-enter your password"
          />
        </>
      ) : null}

      {phase === 'form' ? (
        <Button title="Send verification code" onPress={handleSendOtp} loading={isSubmitting} />
      ) : null}
      {phase === 'otp' ? (
        <>
          <Button title="Verify code" onPress={handleVerifyOtp} loading={isSubmitting} />
          <Button title="Resend code" variant="ghost" onPress={handleResend} style={styles.spaced} />
        </>
      ) : null}
      {phase === 'password' ? (
        <Button title="Create account" onPress={handleCreate} loading={isSubmitting} />
      ) : null}
    </>
  );
}

function WebSignup({ navigation, intent }) {
  const styles = useThemedStyles(makeStyles);
  const logic = useSignupLogic();
  const {
    name,
    setName,
    countryIso,
    setCountryIso,
    mobile,
    setMobile,
    email,
    setEmail,
    isGoogleSubmitting,
    error,
    info,
    handleGoogleSignup,
  } = logic;

  return (
    <AuthCard
      title="Create your account"
      subtitle="Start practicing high-probability NCERT questions today."
      onLogoPress={() => navigation.navigate('Models')}
      footer={
        <AuthFooterLink
          prompt="Already have an account?"
          actionLabel="Sign in"
          onPress={() => navigation.navigate('Login')}
        />
      }
    >
      {intent === 'trial' ? <TrialHighlight styles={styles} /> : null}
      {intent === 'pro' ? <ProHighlight styles={styles} /> : null}
      <GoogleButton onPress={handleGoogleSignup} loading={isGoogleSubmitting} />
      <AuthDivider />

      <AuthField label="Full name" value={name} onChangeText={setName} placeholder="Jane Doe" />
      <PhoneField
        countryIso={countryIso}
        onChangeCountry={setCountryIso}
        value={mobile}
        onChangeNumber={setMobile}
      />
      <AuthField
        label="Email address"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="Enter your email address"
      />

      {info ? <AuthMessage type="info">{info}</AuthMessage> : null}
      {error ? <AuthMessage>{error}</AuthMessage> : null}

      <SignupSteps logic={logic} Field={AuthField} styles={styles} secureProp="secureEntry" />

      <Text style={styles.webTerms}>
        By signing up, you agree to our Terms & Conditions and Privacy Policy.
      </Text>
    </AuthCard>
  );
}

function NativeSignup({ navigation, intent }) {
  const { typography } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const logic = useSignupLogic();
  const {
    name,
    setName,
    countryIso,
    setCountryIso,
    mobile,
    setMobile,
    email,
    setEmail,
    isGoogleSubmitting,
    error,
    info,
    handleGoogleSignup,
  } = logic;

  return (
    <ScreenContainer>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={typography.h2}>Create your account</Text>
        <Text style={[typography.bodyMuted, styles.subtitle]}>
          Start practicing high-probability NCERT questions today.
        </Text>

        {intent === 'trial' ? <TrialHighlight styles={styles} /> : null}
        {intent === 'pro' ? <ProHighlight styles={styles} /> : null}

        <TextField label="Full name" value={name} onChangeText={setName} placeholder="Jane Doe" />
        <PhoneField
          countryIso={countryIso}
          onChangeCountry={setCountryIso}
          value={mobile}
          onChangeNumber={setMobile}
        />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
        />

        {info ? <Text style={styles.info}>{info}</Text> : null}
        {error ? <Text style={styles.error}>{error}</Text> : null}

        <SignupSteps logic={logic} Field={TextField} styles={styles} secureProp="secureTextEntry" />

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <Button
          title="Continue with Google"
          variant="light"
          onPress={handleGoogleSignup}
          loading={isGoogleSubmitting}
        />

        <Text style={styles.terms}>
          By signing up, you agree to our Terms & Conditions and Privacy Policy.
        </Text>

        <Button
          title="Already have an account? Log in"
          variant="ghost"
          onPress={() => navigation.navigate('Login')}
          style={styles.spaced}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

// Shown at the top of the form when the user arrived here to start their free
// trial (the paywall's "Start free trial", the top marquee, or the Free plan
// button) — a highlight that reassures them signup is all it takes.
function TrialHighlight({ styles }) {
  return (
    <View style={styles.trialBanner}>
      <Text style={styles.trialBannerIcon}>🎁</Text>
      <Text style={styles.trialBannerText}>A simple signup to start your 1-day free trial</Text>
    </View>
  );
}

// Shown when the visitor was sent here mid-checkout (intent 'pro'): one quick
// signup and they land straight back on the payment sheet (coupon kept).
function ProHighlight({ styles }) {
  return (
    <View style={styles.trialBanner}>
      <Text style={styles.trialBannerIcon}>🔒</Text>
      <Text style={styles.trialBannerText}>Do a simple signup to proceed to payment</Text>
    </View>
  );
}

export default function SignupScreen({ navigation, route }) {
  const intent = route?.params?.intent;
  if (Platform.OS === 'web') {
    return <WebSignup navigation={navigation} intent={intent} />;
  }
  return <NativeSignup navigation={navigation} intent={intent} />;
}

const makeStyles = ({ colors, typography }) => StyleSheet.create({
  content: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  trialBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: hexToRgba(colors.primary, 0.1),
    borderWidth: 1,
    borderColor: hexToRgba(colors.primary, 0.3),
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  trialBannerIcon: {
    fontSize: 20,
  },
  trialBannerText: {
    flex: 1,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  otpBlock: {
    marginBottom: spacing.md,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  info: {
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.md,
  },
  spaced: {
    marginTop: spacing.sm,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textMuted,
    marginHorizontal: spacing.sm,
  },
  terms: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  webTerms: {
    fontSize: 12,
    color: '#9A9AA4',
    textAlign: 'center',
    marginTop: spacing.md,
  },
});
