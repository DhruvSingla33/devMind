import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../api/client';
import { useTheme } from '../theme/ThemeContext';
import { COUNTRIES, DEFAULT_COUNTRY_ISO, getCountry } from '../constants/countries';
import CountryPicker, { PhoneField } from './CountryPicker';
import {
  USER_TYPE_OPTIONS,
  YEAR_OPTIONS,
  shouldShowProfilePage,
  splitPhone,
  validateProfileForm,
} from './profileCompletionPolicy';

// Full-screen "Complete your profile" page. Shown to every signed-in student
// whose profile is missing any of: name, mobile number, what describes them,
// country, year of study (see profileCompletionPolicy). It covers the whole app
// until saved; the only other way out is Log out. Saved via PATCH /auth/me;
// the backend stamps profileCompletedAt and the admin panel shows the answers.
export default function CompleteProfileScreen() {
  const { user, isBootstrapping } = useAuth();
  if (!shouldShowProfilePage({ user, isBootstrapping })) return null;
  // Keyed by user so the form re-prefills if a different account signs in.
  return <CompleteProfileForm key={user._id || user.id || user.email} user={user} />;
}

function CompleteProfileForm({ user }) {
  const { updateProfile, logout } = useAuth();
  const { colors } = useTheme();

  const initialPhone = useMemo(() => splitPhone(user.phone, COUNTRIES, DEFAULT_COUNTRY_ISO), [user.phone]);
  const initialCountryIso = useMemo(
    () => COUNTRIES.find((c) => c.name.toLowerCase() === String(user.country || '').toLowerCase())?.iso || '',
    [user.country]
  );

  const [name, setName] = useState(user.name && user.name !== 'Google User' ? user.name : '');
  const [phoneIso, setPhoneIso] = useState(initialPhone.iso);
  const [mobile, setMobile] = useState(initialPhone.national);
  const [userType, setUserType] = useState(user.userType || '');
  const [countryIso, setCountryIso] = useState(initialCountryIso);
  const [yearOfStudy, setYearOfStudy] = useState(user.yearOfStudy || '');
  const [yearOpen, setYearOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  // Picking a phone country first? Suggest it as the home country too.
  useEffect(() => {
    if (!countryIso && phoneIso && phoneIso !== DEFAULT_COUNTRY_ISO) setCountryIso(phoneIso);
  }, [phoneIso]); // eslint-disable-line react-hooks/exhaustive-deps

  const form = {
    name,
    dial: getCountry(phoneIso).dial,
    mobile,
    userType,
    country: countryIso ? getCountry(countryIso).name : '',
    yearOfStudy,
  };
  const ready = !validateProfileForm(form).errors;

  const clearError = (key) => {
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
    if (serverError) setServerError(null);
  };

  const submit = async () => {
    const { payload, errors: found } = validateProfileForm(form);
    if (found) {
      setErrors(found);
      return;
    }
    setErrors({});
    setServerError(null);
    setSaving(true);
    try {
      // On success the user is complete, so this page unmounts.
      await updateProfile(payload);
    } catch (e) {
      setServerError(extractErrorMessage(e));
      setSaving(false);
    }
  };

  const c = colors;
  const yearLabel = YEAR_OPTIONS.find((o) => o.value === yearOfStudy)?.label;
  const ErrorText = ({ k }) =>
    errors[k] ? <Text style={[s.error, { color: c.danger || '#E63946' }]}>{errors[k]}</Text> : null;

  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <View style={[s.screen, { backgroundColor: c.background }]}>
        <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
          <View style={[s.card, { backgroundColor: c.surface, borderColor: c.border }]}>
            <Text style={[s.title, { color: c.textPrimary }]}>Complete your profile</Text>
            <Text style={[s.sub, { color: c.textMuted }]}>
              Help us personalise your medical learning experience.
            </Text>

            <Text style={[s.label, { color: c.textPrimary }]}>Full name</Text>
            <TextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                clearError('name');
              }}
              placeholder="Enter your full name"
              placeholderTextColor={c.textMuted}
              autoCapitalize="words"
              style={[s.input, { color: c.textPrimary, backgroundColor: c.surfaceAlt, borderColor: errors.name ? c.danger : c.border }]}
            />
            <ErrorText k="name" />

            <View style={{ height: 14 }} />
            <PhoneField
              label="Mobile number"
              countryIso={phoneIso}
              onChangeCountry={(iso) => {
                setPhoneIso(iso);
                clearError('phone');
              }}
              value={mobile}
              onChangeNumber={(v) => {
                setMobile(v);
                clearError('phone');
              }}
              placeholder="Mobile number"
            />
            <View style={{ marginTop: -10 }}>
              <ErrorText k="phone" />
            </View>

            <View style={[s.hr, { backgroundColor: c.border }]} />
            <Text style={[s.section, { color: c.textPrimary }]}>Academic details</Text>

            <Text style={[s.label, { color: c.textPrimary }]}>What best describes you?</Text>
            {USER_TYPE_OPTIONS.map((o) => {
              const on = userType === o.value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    setUserType(o.value);
                    clearError('userType');
                  }}
                  style={s.radioRow}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                >
                  <View style={[s.radio, { borderColor: on ? c.primary : c.textMuted }]}>
                    {on ? <View style={[s.radioDot, { backgroundColor: c.primary }]} /> : null}
                  </View>
                  <Text style={[s.radioText, { color: c.textPrimary }]}>{o.label}</Text>
                </Pressable>
              );
            })}
            <ErrorText k="userType" />

            <View style={{ height: 14 }} />
            <CountryPicker
              label="Country"
              value={countryIso}
              onChange={(iso) => {
                setCountryIso(iso);
                clearError('country');
              }}
              placeholder="Select your country"
              showDial={false}
            />
            <View style={{ marginTop: -10 }}>
              <ErrorText k="country" />
            </View>

            <View style={{ height: 6 }} />
            <Text style={[s.label, { color: c.textPrimary }]}>Year of study</Text>
            <Pressable
              onPress={() => setYearOpen(true)}
              style={[s.select, { backgroundColor: c.surfaceAlt, borderColor: errors.yearOfStudy ? c.danger : c.border }]}
              accessibilityLabel="Select year of study"
            >
              <Text style={{ color: yearLabel ? c.textPrimary : c.textMuted, fontSize: 15, flex: 1 }}>
                {yearLabel || 'Select year'}
              </Text>
              <Text style={{ color: c.textMuted }}>▾</Text>
            </Pressable>
            <ErrorText k="yearOfStudy" />

            {serverError ? (
              <Text style={[s.error, s.serverError, { color: c.danger || '#E63946' }]}>{serverError}</Text>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={saving}
              style={({ pressed }) => [
                s.primary,
                { backgroundColor: c.primary },
                !ready && { opacity: 0.45 },
                (pressed || saving) && ready && { opacity: 0.85 },
              ]}
              accessibilityRole="button"
            >
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryTxt}>Continue to website</Text>}
            </Pressable>
            <Text style={[s.note, { color: c.textMuted }]}>
              Your information is used to personalise your learning experience.
            </Text>

            <Pressable onPress={logout} disabled={saving} style={s.logout} hitSlop={8}>
              <Text style={{ color: c.textMuted, fontSize: 14 }}>
                Not you? <Text style={{ color: c.primary, fontWeight: '700' }}>Log out</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>

      {/* Year of study dropdown */}
      <Modal visible={yearOpen} transparent animationType="fade" onRequestClose={() => setYearOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setYearOpen(false)}>
          <Pressable style={[s.sheet, { backgroundColor: c.surface, borderColor: c.border }]} onPress={() => {}}>
            {YEAR_OPTIONS.map((o) => {
              const on = yearOfStudy === o.value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    setYearOfStudy(o.value);
                    clearError('yearOfStudy');
                    setYearOpen(false);
                  }}
                  style={({ pressed }) => [s.option, pressed && { backgroundColor: c.surfaceAlt }]}
                >
                  <Text style={{ color: on ? c.primary : c.textPrimary, fontSize: 16, fontWeight: on ? '700' : '400' }}>
                    {o.label}
                  </Text>
                  {on ? <Text style={{ color: c.primary }}>✓</Text> : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 16, paddingVertical: 32 },
  card: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: 20,
    padding: 20,
  },
  title: { fontSize: 26, fontWeight: '700', marginBottom: 6 },
  sub: { fontSize: 15, lineHeight: 21, marginBottom: 18 },
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15 },
  hr: { height: 1, marginVertical: 18 },
  section: { fontSize: 18, fontWeight: '700', marginBottom: 12 },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 11, height: 11, borderRadius: 6 },
  radioText: { fontSize: 16, flex: 1 },
  select: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  error: { fontSize: 13, marginTop: 4 },
  serverError: { marginTop: 14, textAlign: 'center' },
  primary: { marginTop: 22, borderRadius: 12, paddingVertical: 15, alignItems: 'center', justifyContent: 'center' },
  primaryTxt: { color: '#fff', fontSize: 16, fontWeight: '700' },
  note: { fontSize: 13, textAlign: 'center', marginTop: 12, lineHeight: 18 },
  logout: { marginTop: 16, alignItems: 'center' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8,8,12,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    ...Platform.select({ web: { backdropFilter: 'blur(2px)' }, default: {} }),
  },
  sheet: { width: '100%', maxWidth: 380, borderRadius: 18, borderWidth: 1, paddingVertical: 8, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 14 },
});
