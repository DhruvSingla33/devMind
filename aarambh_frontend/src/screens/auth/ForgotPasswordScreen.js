import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import { AuthCard, AuthField, AuthFooterLink, AuthMessage } from '../../components/AuthCard';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';
import { spacing } from '../../theme/theme';
import { useTheme, useThemedStyles } from '../../theme/ThemeContext';

function useForgotPasswordLogic(navigation, mode) {
  const { requestOtp } = useAuth();
  const [target, setTarget] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    setError(null);
    const email = target.trim();
    // OTPs are delivered by email only, so the reset / set-up-password flow
    // accepts an email address — not a mobile number.
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Enter the email address associated with your account.');
      return;
    }
    setIsSubmitting(true);
    try {
      // Both "forgot password" and first-time "set up password" (old accounts
      // created via OTP with no password) use the same OTP verification: the
      // reset endpoint sets the password whether or not one already exists.
      await requestOtp(email, 'reset_password');
      navigation.navigate('ResetOtp', { target: email, mode });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { target, setTarget, isSubmitting, error, handleSubmit };
}

// Copy shown at the top of the entry screen, depending on how the user got here.
const COPY = {
  reset: {
    title: 'Forgot Password?',
    subtitle:
      "Don't worry! It happens. Enter the email address associated with your account and we'll send you a one-time code.",
  },
  setup: {
    title: 'Set up your password',
    subtitle:
      "Signed up with OTP? Enter your account email. We'll send a one-time code to verify it, then you can create a password.",
  },
};

function WebForgotPassword({ navigation, mode }) {
  const { target, setTarget, isSubmitting, error, handleSubmit } = useForgotPasswordLogic(navigation, mode);
  const copy = COPY[mode] || COPY.reset;

  return (
    <AuthCard
      title={copy.title}
      subtitle={copy.subtitle}
      onLogoPress={() => navigation.navigate('Models')}
      footer={
        <AuthFooterLink
          prompt="Remembered it?"
          actionLabel="Sign in"
          onPress={() => navigation.navigate('Login')}
        />
      }
    >
      <AuthField
        label="Email address"
        value={target}
        onChangeText={setTarget}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="you@example.com"
      />

      {error ? <AuthMessage>{error}</AuthMessage> : null}

      <Button title="Submit" onPress={handleSubmit} loading={isSubmitting} />
    </AuthCard>
  );
}

function NativeForgotPassword({ navigation, mode }) {
  const { typography } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { target, setTarget, isSubmitting, error, handleSubmit } = useForgotPasswordLogic(navigation, mode);
  const copy = COPY[mode] || COPY.reset;

  return (
    <ScreenContainer>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={typography.h2}>{copy.title}</Text>
        <Text style={[typography.bodyMuted, styles.subtitle]}>{copy.subtitle}</Text>

        <TextField
          label="Email address"
          value={target}
          onChangeText={setTarget}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Submit" onPress={handleSubmit} loading={isSubmitting} />
        <Button
          title="Back to log in"
          variant="ghost"
          onPress={() => navigation.navigate('Login')}
          style={styles.spaced}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

export default function ForgotPasswordScreen({ navigation, route }) {
  // 'setup' when an OTP-only account is creating its first password; otherwise
  // the normal "forgot password" reset. Both share the same OTP reset flow.
  const mode = route?.params?.mode === 'setup' ? 'setup' : 'reset';
  if (Platform.OS === 'web') {
    return <WebForgotPassword navigation={navigation} mode={mode} />;
  }
  return <NativeForgotPassword navigation={navigation} mode={mode} />;
}

const makeStyles = ({ colors }) => StyleSheet.create({
  content: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  subtitle: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  error: {
    color: colors.danger,
    marginBottom: spacing.md,
  },
  spaced: {
    marginTop: spacing.sm,
  },
});
