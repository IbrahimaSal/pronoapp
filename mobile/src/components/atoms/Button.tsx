import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
}) => (
  <TouchableOpacity
    style={[styles.base, styles[variant], (disabled || loading) && styles.disabled]}
    onPress={onPress}
    disabled={disabled || loading}
    activeOpacity={0.75}
  >
    {loading
      ? <ActivityIndicator size="small" color={variant === 'primary' ? colors.bg : colors.cyan} />
      : <Text style={[styles.label, styles[`${variant}Label` as keyof typeof styles]]}>{label}</Text>
    }
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  base: {
    paddingVertical: 10, paddingHorizontal: 20,
    borderRadius: radius.full,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', minHeight: 40,
  },
  primary:         { backgroundColor: colors.cyan },
  secondary:       { borderWidth: 1, borderColor: colors.borderL },
  danger:          { backgroundColor: colors.redDim, borderWidth: 1, borderColor: colors.redBorder },
  ghost:           { backgroundColor: colors.transparent },
  disabled:        { opacity: 0.45 },
  label:           { ...typography.label },
  primaryLabel:    { color: colors.bg },
  secondaryLabel:  { color: colors.t1 },
  dangerLabel:     { color: colors.red },
  ghostLabel:      { color: colors.t2, textDecorationLine: 'underline' },
});
