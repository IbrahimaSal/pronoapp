import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface SectionHeaderProps {
  label:        string;
  sublabel?:    string;
  accentColor?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  label, sublabel, accentColor = colors.cyan,
}) => (
  <View style={[styles.container, { borderLeftColor: accentColor }]}>
    <Text style={styles.label}>{label}</Text>
    {sublabel && <Text style={styles.sublabel}>{sublabel}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: { borderLeftWidth: 3, paddingLeft: spacing.sm, marginVertical: spacing.sm, gap: 2 },
  label:     { ...typography.h3, color: colors.t1 },
  sublabel:  { ...typography.caption, color: colors.t2 },
});
