import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { radius, spacing } from '../theme/theme';
import { useTheme, useThemedStyles } from '../theme/ThemeContext';
import { useBreakpoint } from '../theme/responsive';
import { COUNTRIES, getCountry } from '../constants/countries';

// Searchable country list in a modal. Shared by the standalone CountryPicker
// field and the combined PhoneField below.
function CountryModal({ visible, selectedIso, onSelect, onClose }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const { width } = useBreakpoint();
  // On phones / narrow windows the picker takes the whole screen instead of a
  // floating centered sheet (same 620 breakpoint the auth pages use).
  const fullScreen = (width ?? 0) < 620;
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    const qDigits = q.replace(/[^\d]/g, '');
    return COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(q) || (qDigits && country.dial.includes(qDigits))
    );
  }, [query]);

  const close = () => {
    setQuery('');
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={[styles.backdrop, fullScreen && styles.backdropFull]} onPress={close}>
        <Pressable style={[styles.sheet, fullScreen && styles.sheetFull]} onPress={() => {}}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Select country</Text>
            <Pressable onPress={close} hitSlop={10}>
              <Text style={styles.close}>✕</Text>
            </Pressable>
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search country or code"
            placeholderTextColor={colors.textMuted}
            autoFocus
            style={styles.search}
          />
          <ScrollView
            style={[styles.list, fullScreen && styles.listFull]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
          >
            {results.map((country) => {
              const isSel = country.iso === selectedIso;
              return (
                <Pressable
                  key={country.iso}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() => {
                    setQuery('');
                    onSelect(country.iso);
                  }}
                >
                  <Text style={styles.rowFlag}>{country.flag}</Text>
                  <Text style={[styles.rowName, isSel && styles.rowSelected]} numberOfLines={1}>
                    {country.name}
                  </Text>
                  <Text style={[styles.rowDial, isSel && styles.rowSelected]}>+{country.dial}</Text>
                </Pressable>
              );
            })}
            {results.length === 0 ? (
              <Text style={styles.empty}>No match. Try a different name or code.</Text>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// A single combined "Mobile number" field: a country-code prefix (flag + dial,
// tap to change) and the national-number input share one bordered box — the
// familiar "+91 | number" layout, instead of a separate country dropdown.
// `value` is the national number (digits only); `onChangeNumber` gets digits.
export function PhoneField({
  label = 'Mobile number',
  countryIso,
  onChangeCountry,
  value,
  onChangeNumber,
  placeholder = 'Mobile number',
  maxLength = 14,
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = getCountry(countryIso);

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={styles.phoneRow}>
        <Pressable style={styles.prefix} onPress={() => setOpen(true)} accessibilityLabel="Change country code">
          <Text style={styles.prefixFlag}>{selected.flag}</Text>
          <Text style={styles.prefixDial}>+{selected.dial}</Text>
          <Text style={styles.prefixChevron}>▾</Text>
        </Pressable>
        <View style={styles.phoneDivider} />
        <TextInput
          value={value}
          onChangeText={(v) => onChangeNumber(v.replace(/\D/g, ''))}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
          maxLength={maxLength}
          style={styles.phoneInput}
        />
      </View>

      <CountryModal
        visible={open}
        selectedIso={countryIso}
        onClose={() => setOpen(false)}
        onSelect={(iso) => {
          onChangeCountry(iso);
          setOpen(false);
        }}
      />
    </View>
  );
}

// Standalone full-width country field (flag + name + dial), kept for any screen
// that wants to pick a country on its own. With `placeholder`, an empty value
// shows that text instead of defaulting to the first country; `showDial={false}`
// hides the "(+91)" part when the field is about where you live, not a phone.
export default function CountryPicker({ label = 'Country', value, onChange, placeholder, showDial = true }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const selected = getCountry(value);
  const empty = !value && !!placeholder;

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable style={styles.field} onPress={() => setOpen(true)}>
        {empty ? (
          <Text style={[styles.value, { color: colors.textMuted }]}>{placeholder}</Text>
        ) : (
          <Text style={styles.value}>
            {selected.flag}  {selected.name}{showDial ? `  (+${selected.dial})` : ''}
          </Text>
        )}
        <Text style={styles.chevron}>▾</Text>
      </Pressable>

      <CountryModal
        visible={open}
        selectedIso={value}
        onClose={() => setOpen(false)}
        onSelect={(iso) => {
          onChange(iso);
          setOpen(false);
        }}
      />
    </View>
  );
}

const makeStyles = ({ colors, typography }) => StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  // Standalone picker field
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  value: {
    fontSize: 15,
    color: colors.textPrimary,
    flex: 1,
  },
  chevron: {
    color: colors.textMuted,
    fontSize: 14,
    marginLeft: spacing.sm,
  },
  // Combined phone field
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  prefix: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  prefixFlag: {
    fontSize: 18,
  },
  prefixDial: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  prefixChevron: {
    fontSize: 12,
    color: colors.textMuted,
  },
  phoneDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
  },
  phoneInput: {
    flex: 1,
    fontSize: 15,
    color: colors.textPrimary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  // Modal
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  // Full-screen variant (phones / narrow web): the picker fills the window.
  backdropFull: {
    padding: 0,
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    backgroundColor: colors.surface,
  },
  sheet: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '80%',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  sheetFull: {
    flex: 1,
    maxWidth: '100%',
    maxHeight: '100%',
    borderRadius: 0,
    borderWidth: 0,
    paddingTop: spacing.sm,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  sheetTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  close: {
    fontSize: 18,
    color: colors.textMuted,
  },
  search: {
    fontSize: 15,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  list: {
    flexGrow: 0,
  },
  listFull: {
    flex: 1,
    flexGrow: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  rowPressed: {
    backgroundColor: colors.surfaceAlt,
  },
  rowFlag: {
    fontSize: 20,
    width: 28,
  },
  rowName: {
    fontSize: 15,
    color: colors.textPrimary,
    flex: 1,
  },
  rowDial: {
    fontSize: 15,
    color: colors.textMuted,
  },
  rowSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  empty: {
    ...typography.bodyMuted,
    textAlign: 'center',
    padding: spacing.lg,
  },
});
