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

interface SetScore {
  home: string;
  away: string;
}

const TennisPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  startsAt,
  baseRules,
  onSubmit,
  initialValues,
  submitting,
}) => {
  const initSets: SetScore[] = initialValues?.sets
    ? initialValues.sets.map((s: any) => ({ home: String(s.home), away: String(s.away) }))
    : [{ home: '', away: '' }];

  const [winner, setWinner] = useState<'home' | 'away' | null>(initialValues?.winner ?? null);
  const [sets, setSets] = useState<SetScore[]>(initSets);
  const countdown = useCountdown(startsAt);

  const maxBasePoints = baseRules
    .filter((r) => r.isEnabled && r.category === 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const canSubmit = winner !== null && !submitting;

  const handleSubmit = () => {
    if (!canSubmit) return;
    Vibration.vibrate(50);
    onSubmit({
      winner,
      sets: sets.map((s) => ({
        home: s.home !== '' ? parseInt(s.home, 10) : 0,
        away: s.away !== '' ? parseInt(s.away, 10) : 0,
      })),
    });
  };

  const updateSet = (index: number, side: 'home' | 'away', value: string) => {
    if (!/^\d{0,1}$/.test(value)) return;
    setSets((prev) => prev.map((s, i) => i === index ? { ...s, [side]: value } : s));
  };

  const addSet = () => {
    if (sets.length < 5) setSets((prev) => [...prev, { home: '', away: '' }]);
  };

  const removeSet = () => {
    if (sets.length > 1) setSets((prev) => prev.slice(0, -1));
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

      {/* ── Vainqueur ── */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>🎾 Vainqueur</Text>
        <View style={styles.winnerRow}>
          {(['home', 'away'] as const).map((side) => (
            <TouchableOpacity
              key={side}
              style={[styles.winnerBtn, winner === side && styles.winnerBtnActive]}
              onPress={() => setWinner(side)}
              activeOpacity={0.7}
            >
              <Text style={[styles.winnerBtnText, winner === side && styles.winnerBtnTextActive]}>
                {side === 'home' ? homeTeam : awayTeam}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {countdown !== '' && (
          <View style={styles.countdownRow}>
            <Text style={styles.countdownText}>⏱ Modifiable encore {countdown}</Text>
          </View>
        )}
      </View>

      {/* ── Sets ── */}
      <View style={styles.section}>
        <View style={styles.setsHeader}>
          <Text style={styles.sectionLabel}>Sets ({sets.length})</Text>
          <View style={styles.setsBtns}>
            <TouchableOpacity
              style={[styles.setBtn, sets.length >= 5 && styles.setBtnDisabled]}
              onPress={addSet}
              disabled={sets.length >= 5}
              activeOpacity={0.7}
            >
              <Text style={styles.setBtnText}>+ Ajouter un set</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.setBtn, sets.length <= 1 && styles.setBtnDisabled]}
              onPress={removeSet}
              disabled={sets.length <= 1}
              activeOpacity={0.7}
            >
              <Text style={styles.setBtnText}>− Supprimer</Text>
            </TouchableOpacity>
          </View>
        </View>

        {sets.map((set, idx) => (
          <View key={idx} style={styles.setCard}>
            <Text style={styles.setTitle}>Set {idx + 1}</Text>
            <View style={styles.setScoreRow}>
              <View style={styles.setTeamBlock}>
                <Text style={styles.setTeamName} numberOfLines={1}>{homeTeam}</Text>
                <TextInput
                  style={styles.setInput}
                  value={set.home}
                  onChangeText={(v) => updateSet(idx, 'home', v)}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor="#334155"
                  selectTextOnFocus
                  maxLength={1}
                />
              </View>
              <Text style={styles.setSep}>–</Text>
              <View style={styles.setTeamBlock}>
                <Text style={styles.setTeamName} numberOfLines={1}>{awayTeam}</Text>
                <TextInput
                  style={styles.setInput}
                  value={set.away}
                  onChangeText={(v) => updateSet(idx, 'away', v)}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor="#334155"
                  selectTextOnFocus
                  maxLength={1}
                />
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* ── RÉCAP ── */}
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
  scroll:              { padding: 16, gap: 16, paddingBottom: 48 },
  section:             { backgroundColor: '#1E293B', borderRadius: 16, padding: 16, gap: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  sectionLabel:        { fontSize: 13, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 1 },

  winnerRow:           { flexDirection: 'row', gap: 10 },
  winnerBtn:           { flex: 1, paddingVertical: 14, borderRadius: 12, borderWidth: 2, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', backgroundColor: '#0F172A' },
  winnerBtnActive:     { borderColor: '#22D3EE', backgroundColor: 'rgba(34,211,238,0.12)' },
  winnerBtnText:       { fontSize: 13, fontWeight: '700', color: '#64748B' },
  winnerBtnTextActive: { color: '#22D3EE' },

  countdownRow:        { alignItems: 'center' },
  countdownText:       { fontSize: 12, color: '#F59E0B', fontWeight: '600', backgroundColor: 'rgba(245,158,11,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(245,158,11,0.25)' },

  setsHeader:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  setsBtns:            { flexDirection: 'row', gap: 6 },
  setBtn:              { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)', backgroundColor: 'rgba(34,211,238,0.06)' },
  setBtnDisabled:      { opacity: 0.4 },
  setBtnText:          { fontSize: 11, fontWeight: '700', color: '#22D3EE' },

  setCard:             { backgroundColor: '#0F172A', borderRadius: 12, padding: 14, gap: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  setTitle:            { fontSize: 11, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },
  setScoreRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  setTeamBlock:        { flex: 1, alignItems: 'center', gap: 6 },
  setTeamName:         { fontSize: 11, fontWeight: '600', color: '#94A3B8', textAlign: 'center' },
  setInput:            { width: 56, height: 56, backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 2, borderColor: '#22D3EE', color: '#22D3EE', fontSize: 24, fontWeight: '900', textAlign: 'center' },
  setSep:              { fontSize: 22, color: '#475569', fontWeight: '300', marginTop: 20 },

  submitBtn:           { backgroundColor: '#22D3EE', borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:   { opacity: 0.35 },
  submitBtnText:       { fontSize: 16, fontWeight: '900', color: '#0F172A' },
});

export default TennisPredictionForm;
