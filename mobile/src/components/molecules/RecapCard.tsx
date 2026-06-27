import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { radius, spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface RecapRow {
  label:  string;
  value:  string;
  total?: boolean;
}

interface RecapCardProps {
  title?:  string;
  rows:    RecapRow[];
}

export const RecapCard: React.FC<RecapCardProps> = ({ title = 'Récapitulatif', rows }) => (
  <View style={styles.card}>
    <Text style={styles.title}>{title}</Text>
    {rows.map((row, i) => (
      <View key={i} style={[styles.row, row.total && styles.rowTotal]}>
        <Text style={[styles.label, row.total && styles.labelTotal]}>{row.label}</Text>
        <Text style={[styles.value, row.total && styles.valueTotal]}>{row.value}</Text>
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  card:       { backgroundColor: colors.s3, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title:      { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.xs },
  row:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowTotal:   { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  label:      { ...typography.body, color: colors.t2 },
  labelTotal: { color: colors.t1, fontWeight: '700' },
  value:      { ...typography.body, color: colors.t1, fontWeight: '700' },
  valueTotal: { ...typography.h2, color: colors.cyan },
});
