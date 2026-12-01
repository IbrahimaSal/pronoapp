import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
} from 'react-native';
import { useCountdown } from '../../hooks/useCountdown';
import RecapCard from './RecapCard';
import { PlayerAutocomplete } from '../molecules/PlayerAutocomplete';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { ScoringRule } from './PredictionFormFactory';
import type { CompetitionPlayer } from '../../services/events.service';

interface BonusPredictions {
  firstScorer: { team: 'home' | 'away' | null; name: string };
  anytimeScorers: Array<{ team: 'home' | 'away' | null; name: string }>;
  redCard: { enabled: boolean; team: 'home' | 'away' | null };
  firstGoalWindow: string | null;
  penalty: boolean;
  ownGoal: boolean;
  btts: boolean;
  halftimeScore: { home: string; away: string };
}

interface Props {
  homeTeam: string;
  awayTeam: string;
  startsAt: string;
  baseRules: ScoringRule[];
  buteursEnabled: boolean;
  onSubmit: (prediction: Record<string, any>) => void;
  initialValues?: Record<string, any>;
  submitting?: boolean;
  players?: CompetitionPlayer[];
}

const GOAL_WINDOWS = ['0–15', '16–30', '31–45', '46–60', '61–75', '76+'];

const FootballPredictionForm: React.FC<Props> = ({
  homeTeam,
  awayTeam,
  startsAt,
  baseRules,
  buteursEnabled,
  onSubmit,
  initialValues,
  submitting,
  players = [],
}) => {
  const init = initialValues;
  const bp = init?.bonus_predictions;

  const [homeScore, setHomeScore] = useState<string>(
    init?.homeScore != null ? String(init.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState<string>(
    init?.awayScore != null ? String(init.awayScore) : '',
  );
  const [bonusVisible, setBonusVisible] = useState(bp != null);
  const [bonus, setBonus] = useState<BonusPredictions>({
    firstScorer: { team: bp?.firstScorer?.team ?? null, name: bp?.firstScorer?.name ?? '' },
    anytimeScorers: bp?.anytimeScorers ?? [{ team: null, name: '' }],
    redCard: { enabled: bp?.redCard?.enabled ?? false, team: bp?.redCard?.team ?? null },
    firstGoalWindow: bp?.firstGoalWindow ?? null,
    penalty: bp?.penalty ?? false,
    ownGoal: bp?.ownGoal ?? false,
    btts: bp?.btts ?? false,
    halftimeScore: {
      home: bp?.halftimeScore?.home != null ? String(bp.halftimeScore.home) : '',
      away: bp?.halftimeScore?.away != null ? String(bp.halftimeScore.away) : '',
    },
  });
  const [submitError, setSubmitError] = useState<string | null>(null);

  const countdown = useCountdown(startsAt);

  const parsedHome = homeScore !== '' ? parseInt(homeScore, 10) : null;
  const parsedAway = awayScore !== '' ? parseInt(awayScore, 10) : null;
  const isScoreless = parsedHome === 0 && parsedAway === 0;

  useEffect(() => {
    if (isScoreless) {
      setBonus((prev) => ({
        ...prev,
        firstScorer: { team: null, name: '' },
        anytimeScorers: prev.anytimeScorers.map(() => ({ team: null, name: '' })),
        firstGoalWindow: null,
      }));
      setBonusVisible(false);
      setSubmitError(null);
    }
  }, [isScoreless]);

  const maxBasePoints = baseRules
    .filter((r) => r.isEnabled && r.category === 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const maxBonusPoints = baseRules
    .filter((r) => r.isEnabled && r.category !== 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const canSubmit = homeScore !== '' && awayScore !== '' && !submitting;

  const validateAndSubmit = () => {
    if (!canSubmit) return;

    if (buteursEnabled && bonusVisible) {
      if (bonus.firstScorer.name && !bonus.firstScorer.team) {
        setSubmitError('Sélectionne une équipe pour le premier buteur');
        return;
      }
      if (bonus.redCard.enabled && !bonus.redCard.team) {
        setSubmitError('Sélectionne une équipe pour le carton rouge');
        return;
      }
    }

    setSubmitError(null);
    const payload: Record<string, any> = {
      homeScore: parsedHome!,
      awayScore: parsedAway!,
    };

    if (buteursEnabled && bonusVisible) {
      const bonusPayload: Record<string, any> = {
        firstScorer: bonus.firstScorer,
        anytimeScorers: bonus.anytimeScorers,
        redCard: bonus.redCard,
        firstGoalWindow: bonus.firstGoalWindow,
        penalty: bonus.penalty,
        ownGoal: bonus.ownGoal,
        btts: bonus.btts,
      };
      const htHome = parseInt(bonus.halftimeScore.home, 10);
      const htAway = parseInt(bonus.halftimeScore.away, 10);
      if (!isNaN(htHome) && !isNaN(htAway)) {
        bonusPayload.halftimeScore = { home: htHome, away: htAway };
      }
      payload.bonus_predictions = bonusPayload;
    }

    onSubmit(payload);
  };

  const setAnytimeScorer = (index: number, field: 'team' | 'name', value: any) => {
    setBonus((prev) => {
      const next = [...prev.anytimeScorers];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, anytimeScorers: next };
    });
  };

  const addAnytimeScorer = () => {
    if (bonus.anytimeScorers.length < 2) {
      setBonus((prev) => ({ ...prev, anytimeScorers: [...prev.anytimeScorers, { team: null, name: '' }] }));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>⚽ Score final</Text>

        <View style={styles.scoreRow}>
          <View style={styles.teamBlock}>
            <Text style={styles.teamName} numberOfLines={1}>{homeTeam}</Text>
            <TextInput
              style={styles.scoreInput}
              value={homeScore}
              onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) setHomeScore(v); }}
              keyboardType="numeric"
              placeholder="—"
              placeholderTextColor={colors.borderL}
              selectTextOnFocus
              maxLength={2}
            />
          </View>

          <Text style={styles.scoreSep}>–</Text>

          <View style={styles.teamBlock}>
            <Text style={styles.teamName} numberOfLines={1}>{awayTeam}</Text>
            <TextInput
              style={styles.scoreInput}
              value={awayScore}
              onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) setAwayScore(v); }}
              keyboardType="numeric"
              placeholder="—"
              placeholderTextColor={colors.borderL}
              selectTextOnFocus
              maxLength={2}
            />
          </View>
        </View>

        {maxBasePoints > 0 && (
          <View style={styles.potentialRow}>
            <Text style={styles.potentialText}>⚡ ~{maxBasePoints} pts potentiels max</Text>
          </View>
        )}

        {countdown != null && (
          <View style={styles.countdownRow}>
            <Text style={styles.countdownText}>⏱ Modifiable encore {countdown}</Text>
          </View>
        )}
      </View>

      {buteursEnabled && (
        <View style={[styles.section, isScoreless && styles.sectionDisabled]}>
          <TouchableOpacity
            style={styles.collapseHeader}
            onPress={() => !isScoreless && setBonusVisible((v) => !v)}
            activeOpacity={isScoreless ? 1 : 0.7}
          >
            <Text style={styles.sectionLabel}>🎯 Prédictions bonus</Text>
            {!isScoreless && <Text style={styles.collapseChevron}>{bonusVisible ? '▲' : '▼'}</Text>}
          </TouchableOpacity>
          {isScoreless && (
            <Text style={styles.collapsedHint}>Non disponible pour un score 0-0</Text>
          )}
          {!isScoreless && !bonusVisible && (
            <Text style={styles.collapsedHint}>Réduit — appuyez pour développer</Text>
          )}

          {!isScoreless && bonusVisible && (
            <View style={styles.bonusBody}>

              <Text style={styles.bonusGroupLabel}>Premier buteur</Text>
              <View style={styles.teamToggleRow}>
                {(['home', 'away'] as const).map((side) => (
                  <TouchableOpacity
                    key={side}
                    style={[styles.teamToggleBtn, bonus.firstScorer.team === side && styles.teamToggleBtnActive]}
                    onPress={() => setBonus((p) => ({ ...p, firstScorer: { ...p.firstScorer, team: side } }))}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.teamToggleTxt, bonus.firstScorer.team === side && styles.teamToggleTxtActive]}>
                      {side === 'home' ? homeTeam : awayTeam}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <PlayerAutocomplete
                value={bonus.firstScorer.name}
                onChange={(v) => setBonus((p) => ({ ...p, firstScorer: { ...p.firstScorer, name: v } }))}
                players={players}
                filterTeam={bonus.firstScorer.team === 'home' ? homeTeam : bonus.firstScorer.team === 'away' ? awayTeam : null}
                placeholder="Nom du joueur (optionnel)"
              />

              <Text style={styles.bonusGroupLabel}>Buteurs (anytime)</Text>
              {bonus.anytimeScorers.map((s, i) => (
                <View key={i} style={styles.anytimeRow}>
                  <View style={styles.teamToggleRow}>
                    {(['home', 'away'] as const).map((side) => (
                      <TouchableOpacity
                        key={side}
                        style={[styles.teamToggleBtn, s.team === side && styles.teamToggleBtnActive]}
                        onPress={() => setAnytimeScorer(i, 'team', side)}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.teamToggleTxt, s.team === side && styles.teamToggleTxtActive]}>
                          {side === 'home' ? homeTeam : awayTeam}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <PlayerAutocomplete
                    value={s.name}
                    onChange={(v) => setAnytimeScorer(i, 'name', v)}
                    players={players}
                    filterTeam={s.team === 'home' ? homeTeam : s.team === 'away' ? awayTeam : null}
                    placeholder={`Joueur ${i + 1} (optionnel)`}
                  />
                </View>
              ))}
              {bonus.anytimeScorers.length < 2 && (
                <TouchableOpacity style={styles.addBtn} onPress={addAnytimeScorer} activeOpacity={0.7}>
                  <Text style={styles.addBtnText}>+ Ajouter un buteur</Text>
                </TouchableOpacity>
              )}

              <Text style={styles.bonusGroupLabel}>Tranche horaire — 1er but</Text>
              <View style={styles.windowsRow}>
                {GOAL_WINDOWS.map((w) => (
                  <TouchableOpacity
                    key={w}
                    style={[styles.windowBtn, bonus.firstGoalWindow === w && styles.windowBtnActive]}
                    onPress={() => setBonus((p) => ({ ...p, firstGoalWindow: p.firstGoalWindow === w ? null : w }))}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.windowBtnTxt, bonus.firstGoalWindow === w && styles.windowBtnTxtActive]}>{w}'</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.bonusGroupLabel}>⏱ Score à la mi-temps</Text>
              <View style={styles.halftimeRow}>
                <TextInput
                  style={styles.halftimeInput}
                  value={bonus.halftimeScore.home}
                  onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) setBonus((p) => ({ ...p, halftimeScore: { ...p.halftimeScore, home: v } })); }}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor={colors.borderL}
                  selectTextOnFocus
                  maxLength={2}
                />
                <Text style={styles.halftimeSep}>–</Text>
                <TextInput
                  style={styles.halftimeInput}
                  value={bonus.halftimeScore.away}
                  onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) setBonus((p) => ({ ...p, halftimeScore: { ...p.halftimeScore, away: v } })); }}
                  keyboardType="numeric"
                  placeholder="—"
                  placeholderTextColor={colors.borderL}
                  selectTextOnFocus
                  maxLength={2}
                />
              </View>

              <View style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bonusGroupLabel}>🟥 Carton rouge</Text>
                  {bonus.redCard.enabled && (
                    <View style={styles.teamToggleRow}>
                      {(['home', 'away'] as const).map((side) => (
                        <TouchableOpacity
                          key={side}
                          style={[styles.teamToggleBtn, bonus.redCard.team === side && styles.teamToggleBtnActive]}
                          onPress={() => setBonus((p) => ({ ...p, redCard: { ...p.redCard, team: side } }))}
                          activeOpacity={0.7}
                        >
                          <Text style={[styles.teamToggleTxt, bonus.redCard.team === side && styles.teamToggleTxtActive]}>
                            {side === 'home' ? homeTeam : awayTeam}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
                <Switch
                  value={bonus.redCard.enabled}
                  onValueChange={(v) => setBonus((p) => ({ ...p, redCard: { ...p.redCard, enabled: v } }))}
                  trackColor={{ false: colors.borderL, true: colors.cyanDim }}
                  thumbColor={bonus.redCard.enabled ? colors.cyan : colors.t3}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.bonusGroupLabel}>Les deux équipes marquent</Text>
                <Switch
                  value={bonus.btts}
                  onValueChange={(v) => setBonus((p) => ({ ...p, btts: v }))}
                  trackColor={{ false: colors.borderL, true: colors.cyanDim }}
                  thumbColor={bonus.btts ? colors.cyan : colors.t3}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.bonusGroupLabel}>Penalty dans le match</Text>
                <Switch
                  value={bonus.penalty}
                  onValueChange={(v) => setBonus((p) => ({ ...p, penalty: v }))}
                  trackColor={{ false: colors.borderL, true: colors.cyanDim }}
                  thumbColor={bonus.penalty ? colors.cyan : colors.t3}
                />
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.bonusGroupLabel}>CSC (contre son camp)</Text>
                <Switch
                  value={bonus.ownGoal}
                  onValueChange={(v) => setBonus((p) => ({ ...p, ownGoal: v }))}
                  trackColor={{ false: colors.borderL, true: colors.cyanDim }}
                  thumbColor={bonus.ownGoal ? colors.cyan : colors.t3}
                />
              </View>
            </View>
          )}
        </View>
      )}

      {submitError !== null && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{submitError}</Text>
        </View>
      )}

      {maxBasePoints > 0 && (
        <RecapCard maxBasePoints={maxBasePoints} maxBonusPoints={buteursEnabled ? maxBonusPoints : undefined} />
      )}

      <TouchableOpacity
        style={[styles.submitBtn, !canSubmit && styles.submitBtnDisabled]}
        onPress={validateAndSubmit}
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
  scoreInput:          { width: 72, height: 72, backgroundColor: colors.s1, borderRadius: radius.lg, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 28, fontWeight: '900', textAlign: 'center' },
  scoreSep:            { fontSize: 28, color: colors.t3, fontWeight: '300', marginTop: spacing.xl },

  potentialRow:        { backgroundColor: colors.cyanDim, borderRadius: radius.md, padding: spacing.sm, alignItems: 'center', borderWidth: 1, borderColor: colors.cyanBorder },
  potentialText:       { ...typography.h3, color: colors.cyan },

  countdownRow:        { alignItems: 'center' },
  countdownText:       { ...typography.caption, color: colors.orange, fontWeight: '600', backgroundColor: colors.orangeDim, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.orangeBorder },

  collapseHeader:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  collapseChevron:     { ...typography.caption, color: colors.cyan },
  collapsedHint:       { ...typography.caption, color: colors.t3 },

  bonusBody:           { gap: 14 },
  bonusGroupLabel:     { ...typography.caption, color: colors.t2, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing.xs },

  teamToggleRow:       { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  teamToggleBtn:       { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, alignItems: 'center', backgroundColor: colors.s1 },
  teamToggleBtnActive: { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  teamToggleTxt:       { ...typography.caption, fontWeight: '700', color: colors.t3 },
  teamToggleTxtActive: { color: colors.cyan },

  nameInput:           { backgroundColor: colors.s1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, color: colors.t1, fontSize: 13, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },

  anytimeRow:          { gap: spacing.xs },
  addBtn:              { alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 1, borderColor: colors.cyanBorder, backgroundColor: colors.cyanDim },
  addBtnText:          { ...typography.caption, fontWeight: '700', color: colors.cyan },

  windowsRow:          { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  windowBtn:           { paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.borderL, backgroundColor: colors.s1 },
  windowBtnActive:     { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  windowBtnTxt:        { ...typography.caption, fontWeight: '700', color: colors.t3 },
  windowBtnTxtActive:  { color: colors.cyan },

  halftimeRow:         { flexDirection: 'row', alignItems: 'center', gap: spacing.md, justifyContent: 'center' },
  halftimeInput:       { width: 56, height: 52, backgroundColor: colors.s1, borderRadius: radius.md, borderWidth: 1, borderColor: colors.borderL, color: colors.t1, fontSize: 20, fontWeight: '900', textAlign: 'center' },
  halftimeSep:         { fontSize: 20, color: colors.t3, fontWeight: '300' },

  toggleRow:           { flexDirection: 'row', alignItems: 'center', gap: spacing.md },

  sectionDisabled:     { opacity: 0.45 },

  errorBanner:         { backgroundColor: colors.redDim, borderRadius: radius.md, padding: spacing.sm, borderWidth: 1, borderColor: colors.redBorder, alignItems: 'center' },
  errorText:           { ...typography.caption, color: colors.red, fontWeight: '700', textAlign: 'center' },

  submitBtn:           { backgroundColor: colors.cyan, borderRadius: radius.lg, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:   { opacity: 0.35 },
  submitBtnText:       { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default FootballPredictionForm;
