import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export type InputVariant = 'text' | 'search' | 'numeric';

interface InputProps extends Omit<TextInputProps, 'style'> {
  variant?: InputVariant;
  error?: string;
  label?: string;
}

export const Input: React.FC<InputProps> = ({
  variant = 'text',
  error,
  label,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[styles.input, focused && styles.focused, error && styles.errored]}
        placeholderTextColor={colors.t3}
        keyboardType={variant === 'numeric' ? 'number-pad' : 'default'}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...rest}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper:   { gap: spacing.xs },
  label:     { ...typography.label, color: colors.t2 },
  input: {
    backgroundColor: colors.s3,
    borderWidth: 1, borderColor: colors.borderL,
    borderRadius: radius.md,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    color: colors.t1,
    ...typography.body,
  },
  focused:   { borderColor: colors.cyan },
  errored:   { borderColor: colors.red },
  errorText: { ...typography.caption, color: colors.red },
});
