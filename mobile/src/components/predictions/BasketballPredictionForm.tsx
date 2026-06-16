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
import { PlayerAutocomplete } from '../molecules/PlayerAutocomplete';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { ScoringRule } from './PredictionFormFactory';
import type { CompetitionPlayer } from '../../services/events.service';

interface Props {
  homeTeam: string;
  awayTeam: string;
  startsAt: string;
  baseRules: ScoringRule[];
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
  submitting?: boolean;
  players?: CompetitionPlayer[];
}

interface QuarterScore { home: string; away: string; }

const QUARTER_LABELS = ['Q1', 'Q2', 'Q3', 'Q4'];

const BasketballPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  startsAt,
  baseRules,
  onSubmit,
  initialValues,
  submitting,
  players = [],
}) => {
  const init = initialValues;

  const [homeScore, setHomeScore] = useState<string>(
    init?.homeScore != null ? String(init.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState<string>(
    init?.awayScore != null ? String(init.awayScore) : '',
  );
  const [bonusVisible, setBonusVisible] = useState(
    !!(init?.quarters || init?.topScorer),
  );
  const [quarters, setQuarters] = useState<QuarterScore[]>(
    init?.quarters
      ? (init.quarters as any[]).map((q) => ({ home: String(q.home ?? ''), away: String(q.away ?? '') }))
      : QUARTER_LABELS.map(() => ({ home: '', away: '' })),
  );
  const [topScorer, setTopScorer] = useState<{ team: 'home' | 'away' | null; name: string }>({
    team: init?.topScorer?.team ?? null,
    name: init?.topScorer?.name ?? '',
  });

  const countdown = useCountdown(startsAt);

  const maxBasePoints = baseRules
    .filter((r) => r.isEnabled && r.category === 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const maxBonusPoints = baseRules
    .filter((r) => r.isEnabled && r.category !== 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const parsedHome = homeScore !== '' ? parseInt(homeScore, 10) : null;
  const parsedAway = awayScore !== '' ? parseInt(awayScore, 10) : null;
  const isDraw = parsedHome !== null && parsedAway !== null && parsedHome === parsedAway;

  const canSubmit = homeScore !== '' && awayScore !== '' && !isDraw && !submitting;

  const updateQuarter = (idx: number, side: 'home' | 'away', v: string) => {
    if (!/^\d{0,3}$/.test(v)) return;
    setQuarters((prev) => prev.map((q, i) => i === idx ? { ...q, [side]: v } : q));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    const payload: Record<string, any> = {
      homeScore: parsedHome!,
      awayScore: parsedAway!,
    };
    if (bonusVisible) {
      const filledQuarters = quarters
        .map((q, i) => ({ period: i + 1, home: parseInt(q.home, 10), away: parseInt(q.away, 10) }))
        .filter((q) => !isNaN(q.home) && !isNaN(q.away));
      if (filledQuarters.length > 0) payload.quarters = filledQuarters;
      if (topScorer.team) payload.topScorer = { team: topScorer.team, name: topScorer.name };
    }
    onSubmit(payload);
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

      {/* Bonus : quarts + meneur */}
      <View style={styles.section}>
        <TouchableOpacity
          style={styles.collapseHeader}
          onPress={() => setBonusVisible((v) => !v)}
          activeOpacity={0.7}
        >
          <Text style={styles.sectionLabel}>🎯 Prédictions bonus</Text>
          <Text style={styles.collapseChevron}>{bonusVisible ? '▲' : '▼'}</Text>
        </TouchableOpacity>
        {!bonusVisible && (
          <Text style={styles.collapsedHint}>Quarts de temps + meneur de points (optionnel)</Text>
        )}

        {bonusVisible && (
          <View style={styles.bonusBody}>
            <Text style={styles.bonusGroupLabel}>Scores par quart</Text>
            {QUARTER_LABELS.map((label, idx) => (
              <View key={label} style={styles.quarterRow}>
                <Text style={styles.quarterLabel}>{label}</Text>
                <TextInput
                  style={styles.quarterInput}
                  value={quarters[idx].home}
                  onChangeText={(v) => updateQuarter(idx, 'home', v)}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor={colors.borderL}
                  selectTextOnFocus
                  maxLength={3}
                />
                <Text style={styles.quarterSep}>–</Text>
                <TextInput
                  style={styles.quarterInput}
                  value={quarters[idx].away}
                  onChangeText={(v) => updateQuarter(idx, 'away', v)}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor={colors.borderL}
                  selectTextOnFocus
                  maxLength={3}
                />
              </View>
            ))}

            <Text style={[styles.bonusGroupLabel, { marginTop: spacing.sm }]}>Meneur de points</Text>
            <View style={styles.teamToggleRow}>
              {(['home', 'away'] as const).map((side) => (
                <TouchableOpacity
                  key={side}
                  style={[styles.teamToggleBtn, topScorer.team === side && styles.teamToggleBtnActive]}
                  onPress={() => setTopScorer((p) => ({ ...p, team: p.team === side ? null : side }))}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.teamToggleTxt, topScorer.team === side && styles.teamToggleTxtActive]}>
                    {side === 'home' ? homeTeam : awayTeam}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <PlayerAutocomplete
              value={topScorer.name}
              onChange={(v) => setTopScorer((p) => ({ ...p, name: v }))}
              players={players}
              filterTeam={topScorer.team === 'home' ? homeTeam : topScorer.team === 'away' ? awayTeam : null}
              placeholder="Nom du joueur (optionnel)"
            />
          </View>
        )}
      </View>

      {maxBasePoints > 0 && (
        <RecapCard maxBasePoints={maxBasePoints} maxBonusPoints={maxBonusPoints > 0 ? maxBonusPoints : undefined} />
      )}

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
  scroll:              { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl * 2 },
  section:             { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  sectionLabel:        { ...typography.label, color: colors.cyan, textTransform: 'uppercase', letterSpacing: 1, fontSize: 13, fontWeight: '800' },

  scoreRow:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  teamBlock:           { flex: 1, alignItems: 'center', gap: spacing.sm },
  teamName:            { ...typography.h3, color: colors.t1, textAlign: 'center' },
  scoreInput:          { width: 80, height: 72, backgroundColor: colors.s1, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 26, fontWeight: '900', textAlign: 'center' },
  scoreSep:            { fontSize: 28, color: colors.t3, fontWeight: '300', marginTop: spacing.xl },

  potentialRow:        { backgroundColor: colors.cyanDim, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.cyanBorder },
  potentialText:       { ...typography.h3, color: colors.cyan },

  countdownRow:        { alignItems: 'center' },
  countdownText:       { ...typography.caption, color: colors.orange, fontWeight: '600', backgroundColor: colors.orangeDim, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.orangeBorder },

  collapseHeader:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  collapseChevron:     { ...typography.caption, color: colors.cyan },
  collapsedHint:       { ...typography.caption, color: colors.t3 },

  bonusBody:           { gap: spacing.md },
  bonusGroupLabel:     { ...typography.caption, color: colors.t2, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },

  quarterRow:          { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  quarterLabel:        { width: 28, ...typography.caption, color: colors.cyan, fontWeight: '800', textAlign: 'center' },
  quarterInput:        { flex: 1, height: 44, backgroundColor: colors.s1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, color: colors.t1, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  quarterSep:          { fontSize: 18, color: colors.t3, fontWeight: '300' },

  teamToggleRow:       { flexDirection: 'row', gap: spacing.sm },
  teamToggleBtn:       { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, alignItems: 'center', backgroundColor: colors.s1 },
  teamToggleBtnActive: { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  teamToggleTxt:       { ...typography.caption, fontWeight: '700', color: colors.t3 },
  teamToggleTxtActive: { color: colors.cyan },

  nameInput:           { backgroundColor: colors.s1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, color: colors.t1, fontSize: 13, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },

  errorBanner:         { backgroundColor: colors.redDim, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: colors.redBorder, alignItems: 'center' },
  errorText:           { ...typography.caption, color: colors.red, fontWeight: '700', textAlign: 'center' },

  submitBtn:           { backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:   { opacity: 0.35 },
  submitBtnText:       { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default BasketballPredictionForm;
