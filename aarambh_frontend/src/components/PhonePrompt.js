import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { DEFAULT_COUNTRY_ISO, getCountry } from '../constants/countries';
import { PhoneField } from './CountryPicker';
import { formatPhoneForSave, shouldShowPhonePrompt, userKeyOf } from './phonePromptPolicy';

// Asks for a mobile number after Google Sign-In when the account has none
// (Google only gives us name/email). When it shows is decided by
// shouldShowPhonePrompt; see phonePromptPolicy.js and its tests. Saved via
// PATCH /auth/me, which validates the format and rejects a number already used
// by another account. Once saved, user.phone is set, so it never shows again,
// including on later Google sign-ins. "Skip for now" hides it until the app is
// reopened or the user signs in again.
export default function PhonePrompt() {
  const { user, isBootstrapping, signInMethod, updateProfile } = useAuth();
  const { colors } = useTheme();
  const [countryIso, setCountryIso] = useState(DEFAULT_COUNTRY_ISO);
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [skippedFor, setSkippedFor] = useState(null);

  // A skip lasts only for this sign-in: forget it on logout.
  useEffect(() => {
    if (!user) setSkippedFor(null);
  }, [user]);

  const userKey = userKeyOf(user);
  if (!shouldShowPhonePrompt({ user, isBootstrapping, signInMethod, skippedFor })) return null;

  const save = async () => {
    setError(null);
    const { phone, error: invalid } = formatPhoneForSave(getCountry(countryIso).dial, mobile);
    if (invalid) {
      setError(invalid);
      return;
    }
    setSaving(true);
    try {
      // On success the user now has a phone, so `visible` turns false.
      await updateProfile({ phone });
      setMobile('');
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setSkippedFor(userKey)}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>Add your mobile number</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>
            So we can reach you about your account, plan and payments.
          </Text>

          <PhoneField
            countryIso={countryIso}
            onChangeCountry={setCountryIso}
            value={mobile}
            onChangeNumber={(v) => {
              setMobile(v);
              if (error) setError(null);
            }}
          />

          {error ? <Text style={[styles.error, { color: colors.danger || '#E63946' }]}>{error}</Text> : null}

          <Pressable
            onPress={save}
            disabled={saving}
            style={({ pressed }) => [
              styles.primary,
              { backgroundColor: colors.primary },
              (pressed || saving) && { opacity: 0.85 },
            ]}
          >
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryTxt}>Save</Text>}
          </Pressable>
          <Pressable onPress={() => setSkippedFor(userKey)} disabled={saving} style={styles.skip} hitSlop={8}>
            <Text style={[styles.skipTxt, { color: colors.textMuted }]}>Skip for now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(8,8,12,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    ...Platform.select({ web: { backdropFilter: 'blur(3px)' }, default: {} }),
  },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  sub: { fontSize: 14, lineHeight: 20, marginBottom: 16 },
  error: { fontSize: 13, marginTop: 4, marginBottom: 4 },
  primary: { marginTop: 12, borderRadius: 12, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  primaryTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
  skip: { marginTop: 12, alignItems: 'center' },
  skipTxt: { fontSize: 14, fontWeight: '600' },
});
