import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props {
  maxBasePoints: number;
}

const RecapCard: React.FC<Props> = ({ maxBasePoints }) => (
  <View style={styles.recapCard}>
    <Text style={styles.recapTitle}>📊 Récapitulatif</Text>
    <View style={styles.recapRow}>
      <Text style={styles.recapLabel}>Points de base max</Text>
      <Text style={styles.recapValue}>~{maxBasePoints} pts</Text>
    </View>
    <View style={styles.recapRow}>
      <Text style={styles.recapLabel}>×Multiplicateur (cote)</Text>
      <Text style={styles.recapValue}>×1.0</Text>
    </View>
    <View style={[styles.recapRow, styles.recapTotal]}>
      <Text style={styles.recapTotalLabel}>Total max estimé</Text>
      <Text style={styles.recapTotalValue}>~{maxBasePoints} pts</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  recapCard:       { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  recapTitle:      { fontSize: 13, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 },
  recapRow:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  recapLabel:      { fontSize: 13, color: '#64748B' },
  recapValue:      { fontSize: 13, fontWeight: '700', color: '#E2E8F0' },
  recapTotal:      { borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)', paddingTop: 10, marginTop: 4 },
  recapTotalLabel: { fontSize: 14, fontWeight: '800', color: '#E2E8F0' },
  recapTotalValue: { fontSize: 18, fontWeight: '900', color: '#22D3EE' },
});

export default RecapCard;
