import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface EmptyStateProps {
  icon?:     string;
  title:     string;
  subtitle?: string;
  action?:   { label: string; onPress: () => void };
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, subtitle, action }) => (
  <View style={styles.container}>
    {icon && <Text style={styles.icon}>{icon}</Text>}
    <Text style={styles.title}>{title}</Text>
    {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
    {action && (
      <TouchableOpacity style={styles.button} onPress={action.onPress} activeOpacity={0.75}>
        <Text style={styles.buttonLabel}>{action.label}</Text>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  container:   { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.xl, gap: spacing.sm },
  icon:        { fontSize: 40, marginBottom: spacing.xs },
  title:       { ...typography.h3, color: colors.t1, textAlign: 'center' },
  subtitle:    { ...typography.body, color: colors.t2, textAlign: 'center' },
  button:      { marginTop: spacing.sm, backgroundColor: colors.cyanDim, borderRadius: radius.full, paddingVertical: spacing.sm, paddingHorizontal: spacing.lg, borderWidth: 1, borderColor: colors.cyan },
  buttonLabel: { ...typography.body, color: colors.cyan, fontWeight: '700' },
});
