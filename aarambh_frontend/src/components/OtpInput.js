import React, { useRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { radius, spacing } from '../theme/theme';
import { useTheme, useThemedStyles } from '../theme/ThemeContext';

// A row of single-digit OTP boxes. `value` is the code string so far and
// `onChange` receives the updated string. Handles auto-advance, backspace to
// the previous box, and pasting the whole code into the first box.
export default function OtpInput({ value = '', onChange, length = 6, autoFocus = false }) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useTheme();
  const boxes = useRef([]);
  const chars = Array.from({ length }, (_, i) => value[i] || '');

  const setDigit = (i, raw) => {
    const digits = raw.replace(/\D/g, '');
    const next = chars.slice();

    // Pasted / autofilled multi-digit code: spread it across the boxes.
    if (digits.length > 1) {
      const arr = digits.slice(0, length).split('');
      for (let j = 0; j < length; j += 1) next[j] = arr[j] || '';
      onChange(next.join(''));
      boxes.current[Math.min(length - 1, digits.length)]?.focus();
      return;
    }

    next[i] = digits;
    onChange(next.join(''));
    if (digits && i < length - 1) boxes.current[i + 1]?.focus();
  };

  const onKey = (i, e) => {
    if (e.nativeEvent.key === 'Backspace' && !chars[i] && i > 0) {
      boxes.current[i - 1]?.focus();
    }
  };

  return (
    <View style={styles.row}>
      {chars.map((d, i) => (
        <TextInput
          key={i}
          ref={(r) => {
            boxes.current[i] = r;
          }}
          value={d}
          onChangeText={(v) => setDigit(i, v)}
          onKeyPress={(e) => onKey(i, e)}
          keyboardType="number-pad"
          maxLength={i === 0 ? length : 1}
          autoFocus={autoFocus && i === 0}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={`Digit ${i + 1}`}
          style={styles.box}
        />
      ))}
    </View>
  );
}

const makeStyles = ({ colors }) => StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  box: {
    flex: 1,
    minWidth: 0,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
  },
});
