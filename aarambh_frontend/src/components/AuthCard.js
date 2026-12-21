import React, { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { radius, shadow, spacing } from '../theme/theme';
import { useTheme, useThemedStyles } from '../theme/ThemeContext';
import { useBreakpoint } from '../theme/responsive';
import { SvgXml } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

// Same heartbeat brand mark as the Models home nav (ModelsHomeScreen.js), so the
// auth pages match the new design instead of the old "A" logo. The gradient
// tile is a LinearGradient View rather than an SVG <linearGradient>: on web an
// SVG url(#id) gradient can fail to paint when the screen is reached by
// in-app navigation (it only showed after a hard refresh).
const BRAND_PATH_SVG = `<svg viewBox="0 0 40 40"><path d="M6 23 H13 L16 15 L20 30 L24 10 L27 23 H34" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// The floating-card auth layout used by the web variant of Login/Signup/etc.
// Uses the app's shared theme tokens (colors.js) so it follows the same
// light/dark toggle as the rest of the app — it used to hardcode a
// permanent dark palette here, which is why it never picked up light mode.

export function AuthCard({ title, subtitle, children, footer, onLogoPress }) {
  const styles = useThemedStyles(makeStyles);
  const navigation = useNavigation();
  const { width } = useBreakpoint();
  // On phones / narrow windows the floating card reads as a cramped box, so we
  // let it fill the screen edge-to-edge instead (same 620 breakpoint the models
  // flow uses). Desktop keeps the centered card.
  const fullScreen = (width ?? 0) < 620;
  const logo = (
    <LinearGradient
      colors={['#ff7a1a', '#ff4f6d']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ alignSelf: 'center', width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }}
    >
      <SvgXml xml={BRAND_PATH_SVG} width={52} height={52} />
    </LinearGradient>
  );

  const goBack = () => {
    if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate('Models');
  };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.page, fullScreen && styles.pageFull]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.card, fullScreen && styles.cardFull]}>
        <Pressable
          onPress={goBack}
          hitSlop={10}
          style={styles.back}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.backIcon}>‹</Text>
        </Pressable>
        {onLogoPress ? (
          <Pressable onPress={onLogoPress} hitSlop={8} style={styles.logoPressable}>
            {logo}
          </Pressable>
        ) : (
          logo
        )}
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}

        <View style={styles.body}>{children}</View>

        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </ScrollView>
  );
}

export function AuthField({ label, secureEntry, style, ...inputProps }) {
  const { colors } = useTheme();
  const fieldStyles = useThemedStyles(makeFieldStyles);
  const [isHidden, setIsHidden] = useState(!!secureEntry);

  return (
    <View style={[fieldStyles.wrapper, style]}>
      {label ? <Text style={fieldStyles.label}>{label}</Text> : null}
      <View style={fieldStyles.inputRow}>
        <TextInput
          placeholderTextColor={colors.textMuted}
          style={fieldStyles.input}
          secureTextEntry={secureEntry ? isHidden : false}
          {...inputProps}
        />
        {secureEntry ? (
          <Pressable
            onPress={() => setIsHidden((prev) => !prev)}
            hitSlop={8}
            style={fieldStyles.toggle}
          >
            <Text style={fieldStyles.toggleIcon}>{isHidden ? '👁' : '🙈'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function AuthSelect({ label, value, options, onSelect, placeholder = 'Select', style }) {
  const fieldStyles = useThemedStyles(makeFieldStyles);
  const selectStyles = useThemedStyles(makeSelectStyles);
  const [isOpen, setIsOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <View style={[fieldStyles.wrapper, style, isOpen && selectStyles.wrapperOpen]}>
      {label ? <Text style={fieldStyles.label}>{label}</Text> : null}
      <View style={selectStyles.anchor}>
        <Pressable style={selectStyles.field} onPress={() => setIsOpen((prev) => !prev)}>
          <Text style={selected ? selectStyles.value : selectStyles.placeholder}>
            {selected ? selected.label : placeholder}
          </Text>
          <Text style={[selectStyles.chevron, isOpen && selectStyles.chevronOpen]}>▾</Text>
        </Pressable>

        {isOpen ? (
          <View style={selectStyles.panel}>
            {options.map((option) => (
              <Pressable
                key={option.value}
                style={({ pressed }) => [selectStyles.option, pressed && selectStyles.optionPressed]}
                onPress={() => {
                  onSelect(option.value);
                  setIsOpen(false);
                }}
              >
                <Text
                  style={option.value === value ? selectStyles.optionTextSelected : selectStyles.optionText}
                >
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

export function AuthDivider({ label = 'or' }) {
  const dividerStyles = useThemedStyles(makeDividerStyles);
  return (
    <View style={dividerStyles.row}>
      <View style={dividerStyles.line} />
      <Text style={dividerStyles.label}>{label}</Text>
      <View style={dividerStyles.line} />
    </View>
  );
}

export function GoogleButton({ title = 'Continue with Google', onPress, loading, disabled }) {
  const { colors } = useTheme();
  const googleStyles = useThemedStyles(makeGoogleStyles);
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        googleStyles.button,
        isDisabled && googleStyles.disabled,
        pressed && !isDisabled && googleStyles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.textPrimary} />
      ) : (
        <>
          <Text style={googleStyles.g}>G</Text>
          <Text style={googleStyles.text}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function AuthFooterLink({ prompt, actionLabel, onPress }) {
  const footerStyles = useThemedStyles(makeFooterStyles);
  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Text style={footerStyles.text}>
        {prompt} <Text style={footerStyles.link}>{actionLabel}</Text>
      </Text>
    </Pressable>
  );
}

// Error/info line under auth forms. A component (not a style helper) so it
// reads the live palette and repaints on theme change.
export function AuthMessage({ type = 'error', children }) {
  const { colors } = useTheme();
  const color = type === 'info' ? colors.textMuted : colors.danger;
  return <Text style={{ color, marginBottom: spacing.md, textAlign: 'center' }}>{children}</Text>;
}

const makeStyles = ({ colors, isDark }) => {
  // colors.background is a light *grey* (#F3F4F7, by design — it's the shared
  // page canvas everywhere else, kept a shade off colors.surface so cards lift
  // off it). That reads fine on Home where lots of colored content sits on it,
  // but on this mostly-empty auth backdrop it just reads as "grey", not white.
  // Auth pages default to pure white instead; dark mode is untouched.
  const pageBackground = isDark ? colors.background : colors.white;

  return StyleSheet.create({
    scroll: {
      flex: 1,
      backgroundColor: pageBackground,
    },
    page: {
      flexGrow: 1,
      width: '100%',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.xxl,
      paddingHorizontal: spacing.md,
    },
    // Full-screen variant: no outer padding, content starts at the top and the
    // card stretches to fill the viewport.
    pageFull: {
      paddingVertical: 0,
      paddingHorizontal: 0,
      justifyContent: 'flex-start',
      alignItems: 'stretch',
    },
    card: {
      width: '100%',
      maxWidth: 440,
      backgroundColor: colors.surface,
      borderRadius: radius.xl,
      borderWidth: 1,
      borderColor: colors.border,
      paddingTop: spacing.xl,
      paddingHorizontal: spacing.xl,
      overflow: 'hidden',
      ...shadow.card,
    },
    // Full-screen variant: fill width + height, drop the card chrome so it
    // reads as a full page rather than a floating box.
    cardFull: {
      maxWidth: '100%',
      flexGrow: 1,
      borderWidth: 0,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      paddingTop: spacing.xxl,
    },
    back: {
      position: 'absolute',
      top: spacing.md,
      left: spacing.md,
      zIndex: 5,
      width: 36,
      height: 36,
      alignItems: 'center',
      justifyContent: 'center',
      ...Platform.select({ web: { cursor: 'pointer' }, default: {} }),
    },
    backIcon: {
      fontSize: 30,
      lineHeight: 30,
      color: colors.textPrimary,
    },
    logoPressable: {
      alignSelf: 'center',
      ...Platform.select({ web: { cursor: 'pointer' }, default: {} }),
    },
    title: {
      fontSize: 24,
      fontWeight: '700',
      color: colors.textPrimary,
      textAlign: 'center',
      marginTop: spacing.md,
    },
    subtitle: {
      fontSize: 14,
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: spacing.xs,
      paddingHorizontal: spacing.sm,
    },
    body: {
      paddingTop: spacing.lg,
      paddingBottom: spacing.xl,
    },
    footer: {
      marginHorizontal: -spacing.xl,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingVertical: spacing.md,
      alignItems: 'center',
    },
  });
};

const makeFieldStyles = ({ colors }) => StyleSheet.create({
  wrapper: {
    marginBottom: spacing.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  inputRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    fontSize: 15,
    color: colors.textPrimary,
  },
  toggle: {
    position: 'absolute',
    right: spacing.sm,
  },
  toggleIcon: {
    fontSize: 16,
  },
});

const makeSelectStyles = ({ colors }) => StyleSheet.create({
  wrapperOpen: {
    zIndex: 20,
  },
  anchor: {
    position: 'relative',
  },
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
  },
  placeholder: {
    fontSize: 15,
    color: colors.textMuted,
  },
  chevron: {
    color: colors.textMuted,
    fontSize: 14,
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  panel: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    marginTop: spacing.xs,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    overflow: 'hidden',
    zIndex: 20,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
  },
  option: {
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
  },
  optionPressed: {
    backgroundColor: colors.surfaceAlt,
  },
  optionText: {
    fontSize: 15,
    color: colors.textPrimary,
  },
  optionTextSelected: {
    fontSize: 15,
    color: colors.primary,
    fontWeight: '700',
  },
});

const makeDividerStyles = ({ colors }) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  label: {
    color: colors.textMuted,
    fontSize: 13,
    marginHorizontal: spacing.sm,
  },
});

const makeGoogleStyles = ({ colors }) => StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 4,
    marginBottom: spacing.md,
  },
  disabled: {
    opacity: 0.6,
  },
  pressed: {
    opacity: 0.8,
  },
  g: {
    fontSize: 16,
    fontWeight: '800',
    color: '#4285F4',
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});

const makeFooterStyles = ({ colors }) => StyleSheet.create({
  text: {
    fontSize: 14,
    color: colors.textMuted,
  },
  link: {
    color: colors.primary,
    fontWeight: '700',
  },
});
