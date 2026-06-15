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

  const parsedHome = homeScore !== '' ? parseInt(homeScore, 10) : null;
  const parsedAway = awayScore !== '' ? parseInt(awayScore, 10) : null;
  const isDraw = parsedHome !== null && parsedAway !== null && parsedHome === parsedAway;

  const canSubmit = homeScore !== '' && awayScore !== '' && !isDraw && !submitting;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({
      homeScore: parsedHome!,
      awayScore: parsedAway!,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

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
              placeholderTextColor={colors.borderL}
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
              placeholderTextColor={colors.borderL}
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

      {maxBasePoints > 0 && <RecapCard maxBasePoints={maxBasePoints} />}

      {isDraw && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>Le basket ne peut pas se terminer à égalité</Text>
        </View>
      )}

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
  scroll:           { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 },
  section:          { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  sectionLabel:     { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, fontSize: 13, fontWeight: '800' },

  scoreRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  teamBlock:        { flex: 1, alignItems: 'center', gap: spacing.sm },
  teamName:         { ...typography.h3, color: colors.t1, textAlign: 'center' },
  scoreInput:       { width: 80, height: 72, backgroundColor: colors.s1, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  scoreSep:         { fontSize: 28, color: colors.t3, fontWeight: '300', marginTop: spacing.xl },

  potentialRow:     { backgroundColor: colors.cyanDim, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.cyanBorder },
  potentialText:    { ...typography.h3, color: colors.cyan },

  countdownRow:     { alignItems: 'center' },
  countdownText:    { ...typography.caption, color: colors.orange, fontWeight: '600', backgroundColor: colors.orangeDim, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.orangeBorder },

  errorBanner:      { backgroundColor: colors.redDim, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: colors.redBorder, alignItems: 'center' },
  errorText:        { ...typography.caption, color: colors.red, fontWeight: '700', textAlign: 'center' },

  submitBtn:        { backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:{ opacity: 0.35 },
  submitBtnText:    { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default BasketballPredictionForm;
