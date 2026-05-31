import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';

interface Props {
  maxBasePoints: number;
}

const RecapCard: React.FC<Props> = ({ maxBasePoints }) => (
  <View style={styles.card}>
    <Text style={styles.title}>📊 Récapitulatif</Text>
    <View style={styles.row}>
      <Text style={styles.label}>Points de base max</Text>
      <Text style={styles.value}>~{maxBasePoints} pts</Text>
    </View>
    <View style={styles.row}>
      <Text style={styles.label}>×Multiplicateur (cote)</Text>
      <Text style={styles.value}>×1.0</Text>
    </View>
    <View style={[styles.row, styles.totalRow]}>
      <Text style={styles.totalLabel}>Total max estimé</Text>
      <Text style={styles.totalValue}>~{maxBasePoints} pts</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  card:       { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  title:      { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, marginBottom: spacing.xs, fontSize: 13, fontWeight: '800' },
  row:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label:      { ...typography.h3, color: colors.t3 },
  value:      { ...typography.h3, color: colors.t1, fontWeight: '700' },
  totalRow:   { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, marginTop: spacing.xs },
  totalLabel: { ...typography.body, color: colors.t1, fontWeight: '800' },
  totalValue: { fontSize: 18, fontWeight: '900', color: colors.cyan },
});

export default RecapCard;
