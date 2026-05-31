import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useCountdown } from '../../hooks/useCountdown';
import RecapCard from './RecapCard';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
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
              <Text style={styles.setBtnText}>+ Ajouter</Text>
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
                  placeholderTextColor={colors.borderL}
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
                  placeholderTextColor={colors.borderL}
                  selectTextOnFocus
                  maxLength={1}
                />
              </View>
            </View>
          </View>
        ))}
      </View>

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
  scroll:              { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 },
  section:             { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  sectionLabel:        { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, fontSize: 13, fontWeight: '800' },

  winnerRow:           { flexDirection: 'row', gap: spacing.sm },
  winnerBtn:           { flex: 1, paddingVertical: 14, borderRadius: radius.md, borderWidth: 2, borderColor: colors.borderL, alignItems: 'center', backgroundColor: colors.s1 },
  winnerBtnActive:     { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  winnerBtnText:       { ...typography.h3, color: colors.t3 },
  winnerBtnTextActive: { color: colors.cyan },

  countdownRow:        { alignItems: 'center' },
  countdownText:       { ...typography.caption, color: colors.orange, fontWeight: '600', backgroundColor: colors.orangeDim, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.orangeBorder },

  setsHeader:          { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
  setsBtns:            { flexDirection: 'row', gap: spacing.xs },
  setBtn:              { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.cyanBorder, backgroundColor: colors.cyanDim },
  setBtnDisabled:      { opacity: 0.4 },
  setBtnText:          { ...typography.caption, fontWeight: '700', color: colors.cyan },

  setCard:             { backgroundColor: colors.s1, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, borderWidth: 1, borderColor: colors.border },
  setTitle:            { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },
  setScoreRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  setTeamBlock:        { flex: 1, alignItems: 'center', gap: spacing.xs },
  setTeamName:         { ...typography.caption, color: colors.t2, textAlign: 'center' },
  setInput:            { width: 56, height: 56, backgroundColor: colors.s3, borderRadius: radius.md, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  setSep:              { fontSize: 22, color: colors.t3, fontWeight: '300', marginTop: spacing.xl },

  submitBtn:           { backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:   { opacity: 0.35 },
  submitBtnText:       { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default TennisPredictionForm;
