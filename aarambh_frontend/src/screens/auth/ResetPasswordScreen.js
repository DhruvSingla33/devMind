import React, { useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text } from 'react-native';
import ScreenContainer from '../../components/ScreenContainer';
import TextField from '../../components/TextField';
import Button from '../../components/Button';
import { AuthCard, AuthField, AuthMessage } from '../../components/AuthCard';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../api/client';
import { notify } from '../../utils/alert';
import { spacing } from '../../theme/theme';
import { useTheme, useThemedStyles } from '../../theme/ThemeContext';

// Headings and success copy differ for a first-time password setup (old
// OTP-only accounts) vs a normal forgot-password reset.
const COPY = {
  reset: {
    title: 'Reset Password',
    subtitle: 'Set a new password for your account.',
    done: 'Your password has been reset. Please log in with your new password.',
  },
  setup: {
    title: 'Create your password',
    subtitle: 'Set a password so you can log in with your email and password.',
    done: 'Your password has been set. Please log in with your email and password.',
  },
};

function useResetPasswordLogic(navigation, target, otpCode, mode) {
  const { resetPassword } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async () => {
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      await resetPassword(target, otpCode, newPassword);
      const copy = COPY[mode] || COPY.reset;
      notify(copy.title, copy.done);
      navigation.navigate('Login');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return { newPassword, setNewPassword, confirmPassword, setConfirmPassword, isSubmitting, error, handleSubmit };
}

function WebResetPassword({ navigation, target, otpCode, mode }) {
  const {
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isSubmitting,
    error,
    handleSubmit,
  } = useResetPasswordLogic(navigation, target, otpCode, mode);
  const copy = COPY[mode] || COPY.reset;

  return (
    <AuthCard title={copy.title} subtitle={copy.subtitle}>
      <AuthField label="New password" value={newPassword} onChangeText={setNewPassword} secureEntry placeholder="At least 6 characters" />
      <AuthField
        label="Confirm new password"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureEntry
        placeholder="Re-enter new password"
      />

      {error ? <AuthMessage>{error}</AuthMessage> : null}

      <Button title={isSubmitting ? 'Submitting...' : 'Submit'} onPress={handleSubmit} loading={isSubmitting} />
    </AuthCard>
  );
}

function NativeResetPassword({ navigation, target, otpCode, mode }) {
  const { typography } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const {
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isSubmitting,
    error,
    handleSubmit,
  } = useResetPasswordLogic(navigation, target, otpCode, mode);
  const copy = COPY[mode] || COPY.reset;

  return (
    <ScreenContainer>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <Text style={typography.h2}>{copy.title}</Text>
        <Text style={[typography.bodyMuted, styles.subtitle]}>{copy.subtitle}</Text>

        <TextField
          label="New password"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          placeholder="At least 6 characters"
        />
        <TextField
          label="Confirm new password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          placeholder="Re-enter new password"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button
          title={isSubmitting ? 'Submitting...' : 'Submit'}
          onPress={handleSubmit}
          loading={isSubmitting}
        />
      </ScrollView>
    </ScreenContainer>
  );
}

export default function ResetPasswordScreen({ navigation, route }) {
  const target = route.params?.target ?? '';
  const otpCode = route.params?.otpCode ?? '';
  const mode = route.params?.mode === 'setup' ? 'setup' : 'reset';
  if (Platform.OS === 'web') {
    return <WebResetPassword navigation={navigation} target={target} otpCode={otpCode} mode={mode} />;
  }
  return <NativeResetPassword navigation={navigation} target={target} otpCode={otpCode} mode={mode} />;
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
});
