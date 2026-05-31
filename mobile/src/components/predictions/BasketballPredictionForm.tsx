import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Vibration,
} from 'react-native';
import { useCountdown } from '../../hooks/useCountdown';
import RecapCard from './RecapCard';
import type { ScoringRule } from './PredictionFormFactory';

interface Props {
  homeTeam: string;
  awayTeam: string;
  startsAt: string;
  baseRules: ScoringRule[];
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
  submitting?: boolean;
}

const BasketballPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  startsAt,
  baseRules,
  onSubmit,
  initialValues,
  submitting,
}) => {
  const [homeScore, setHomeScore] = useState<string>(
    initialValues?.homeScore != null ? String(initialValues.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState<string>(
    initialValues?.awayScore != null ? String(initialValues.awayScore) : '',
  );
  const countdown = useCountdown(startsAt);

  const maxBasePoints = baseRules
    .filter((r) => r.isEnabled && r.category === 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const canSubmit = homeScore !== '' && awayScore !== '' && !submitting;

  const handleSubmit = () => {
    if (!canSubmit) return;
    Vibration.vibrate(50);
    onSubmit({
      homeScore: parseInt(homeScore, 10),
      awayScore: parseInt(awayScore, 10),
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

      {/* ── Section 1 : SCORE ── */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>🏀 Score final</Text>

        <View style={styles.scoreRow}>
          <View style={styles.teamBlock}>
            <Text style={styles.teamName} numberOfLines={1}>{homeTeam}</Text>
            <TextInput
              style={styles.scoreInput}
              value={homeScore}
              onChangeText={(v) => { if (/^\d{0,3}$/.test(v)) setHomeScore(v); }}
              keyboardType="numeric"
              placeholder="—"
              placeholderTextColor="#334155"
              selectTextOnFocus
              maxLength={3}
            />
          </View>

          <Text style={styles.scoreSep}>–</Text>

          <View style={styles.teamBlock}>
            <Text style={styles.teamName} numberOfLines={1}>{awayTeam}</Text>
            <TextInput
              style={styles.scoreInput}
              value={awayScore}
              onChangeText={(v) => { if (/^\d{0,3}$/.test(v)) setAwayScore(v); }}
              keyboardType="numeric"
              placeholder="—"
              placeholderTextColor="#334155"
              selectTextOnFocus
              maxLength={3}
            />
          </View>
        </View>

        {maxBasePoints > 0 && (
          <View style={styles.potentialRow}>
            <Text style={styles.potentialText}>⚡ ~{maxBasePoints} pts potentiels max</Text>
          </View>
        )}

        {countdown !== '' && (
          <View style={styles.countdownRow}>
            <Text style={styles.countdownText}>⏱ Modifiable encore {countdown}</Text>
          </View>
        )}
      </View>

      {/* ── Section 3 : RÉCAP ── */}
      {maxBasePoints > 0 && <RecapCard maxBasePoints={maxBasePoints} />}

      <TouchableOpacity
        style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
        onPress={handleSubmit}
        disabled={!canSubmit}
        activeOpacity={0.8}
      >
        <Text style={styles.submitBtnText}>
          {submitting ? 'Envoi…' : '✓ Confirmer mon prono'}
        </Text>
      </TouchableOpacity>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll:             { padding: 16, gap: 16, paddingBottom: 48 },
  section:            { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  sectionLabel:       { fontSize: 13, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 1 },
  scoreRow:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  teamBlock:          { flex: 1, alignItems: 'center', gap: 8 },
  teamName:           { fontSize: 13, fontWeight: '700', color: '#E2E8F0', textAlign: 'center' },
  scoreInput:         { width: 80, height: 72, backgroundColor: '#0F172A', borderRadius: 14, borderWidth: 2, borderColor: '#22D3EE', color: '#22D3EE', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  scoreSep:           { fontSize: 28, color: '#475569', fontWeight: '300', marginTop: 24 },
  potentialRow:       { backgroundColor: 'rgba(34,211,238,0.07)', borderRadius: 10, padding: 8, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(34,211,238,0.2)' },
  potentialText:      { fontSize: 13, fontWeight: '700', color: '#22D3EE' },
  countdownRow:       { alignItems: 'center' },
  countdownText:      { fontSize: 12, color: '#F59E0B', fontWeight: '600', backgroundColor: 'rgba(245,158,11,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(245,158,11,0.25)' },
  submitBtn:          { backgroundColor: '#22D3EE', borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:  { opacity: 0.35 },
  submitBtnText:      { fontSize: 16, fontWeight: '900', color: '#0F172A' },
});

export default BasketballPredictionForm;
