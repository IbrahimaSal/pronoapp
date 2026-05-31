import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Switch,
  Vibration,
} from 'react-native';
import { useCountdown } from '../../hooks/useCountdown';
import RecapCard from './RecapCard';
import type { ScoringRule } from './PredictionFormFactory';

interface BonusPredictions {
  firstScorer: { team: 'home' | 'away' | null; name: string };
  anytimeScorers: Array<{ team: 'home' | 'away' | null; name: string }>;
  redCard: { enabled: boolean; team: 'home' | 'away' | null };
  firstGoalWindow: string | null;
  penalty: boolean;
  ownGoal: boolean;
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
}) => {
  const init = initialValues;
  const [homeScore, setHomeScore] = useState<string>(
    init?.homeScore != null ? String(init.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState<string>(
    init?.awayScore != null ? String(init.awayScore) : '',
  );
  const [bonusVisible, setBonusVisible] = useState(false);
  const [bonus, setBonus] = useState<BonusPredictions>({
    firstScorer: { team: null, name: '' },
    anytimeScorers: [{ team: null, name: '' }],
    redCard: { enabled: false, team: null },
    firstGoalWindow: null,
    penalty: false,
    ownGoal: false,
  });

  const countdown = useCountdown(startsAt);

  const maxBasePoints = baseRules
    .filter((r) => r.isEnabled && r.category === 'BASE')
    .reduce((sum, r) => sum + r.defaultPoints, 0);

  const canSubmit = homeScore !== '' && awayScore !== '' && !submitting;

  const handleSubmit = () => {
    if (!canSubmit) return;
    Vibration.vibrate(50);
    const payload: Record<string, any> = {
      homeScore: parseInt(homeScore, 10),
      awayScore: parseInt(awayScore, 10),
    };
    if (buteursEnabled && bonusVisible) {
      payload.bonus_predictions = bonus;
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

      {/* ── Section 1 : SCORE ── */}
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
              placeholderTextColor="#334155"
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
              placeholderTextColor="#334155"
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

        {countdown !== '' && (
          <View style={styles.countdownRow}>
            <Text style={styles.countdownText}>⏱ Modifiable encore {countdown}</Text>
          </View>
        )}
      </View>

      {/* ── Section 2 : BONUS (football, si buteurs activés) ── */}
      {buteursEnabled && (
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
            <Text style={styles.collapsedHint}>Réduit — appuyez pour développer</Text>
          )}

          {bonusVisible && (
            <View style={styles.bonusBody}>

              {/* Premier buteur */}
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
              <TextInput
                style={styles.nameInput}
                value={bonus.firstScorer.name}
                onChangeText={(v) => setBonus((p) => ({ ...p, firstScorer: { ...p.firstScorer, name: v } }))}
                placeholder="Nom du joueur (optionnel)"
                placeholderTextColor="#334155"
              />

              {/* Buteurs anytime */}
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
                  <TextInput
                    style={styles.nameInput}
                    value={s.name}
                    onChangeText={(v) => setAnytimeScorer(i, 'name', v)}
                    placeholder={`Joueur ${i + 1} (optionnel)`}
                    placeholderTextColor="#334155"
                  />
                </View>
              ))}
              {bonus.anytimeScorers.length < 2 && (
                <TouchableOpacity style={styles.addBtn} onPress={addAnytimeScorer} activeOpacity={0.7}>
                  <Text style={styles.addBtnText}>+ Ajouter un buteur</Text>
                </TouchableOpacity>
              )}

              {/* Tranche horaire premier but */}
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

              {/* Carton rouge */}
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
                  trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                  thumbColor={bonus.redCard.enabled ? '#22D3EE' : '#64748B'}
                />
              </View>

              {/* Penalty */}
              <View style={styles.toggleRow}>
                <Text style={styles.bonusGroupLabel}>Penalty dans le match</Text>
                <Switch
                  value={bonus.penalty}
                  onValueChange={(v) => setBonus((p) => ({ ...p, penalty: v }))}
                  trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                  thumbColor={bonus.penalty ? '#22D3EE' : '#64748B'}
                />
              </View>

              {/* CSC */}
              <View style={styles.toggleRow}>
                <Text style={styles.bonusGroupLabel}>CSC (contre son camp)</Text>
                <Switch
                  value={bonus.ownGoal}
                  onValueChange={(v) => setBonus((p) => ({ ...p, ownGoal: v }))}
                  trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                  thumbColor={bonus.ownGoal ? '#22D3EE' : '#64748B'}
                />
              </View>
            </View>
          )}
        </View>
      )}

      {/* ── Section 3 : RÉCAP ── */}
      {maxBasePoints > 0 && <RecapCard maxBasePoints={maxBasePoints} />}

      {/* ── Submit ── */}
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
  scoreInput:         { width: 72, height: 72, backgroundColor: '#0F172A', borderRadius: 14, borderWidth: 2, borderColor: '#22D3EE', color: '#22D3EE', fontSize: 28, fontWeight: '900', textAlign: 'center' },
  scoreSep:           { fontSize: 28, color: '#475569', fontWeight: '300', marginTop: 24 },

  potentialRow:       { backgroundColor: 'rgba(34,211,238,0.07)', borderRadius: 10, padding: 8, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(34,211,238,0.2)' },
  potentialText:      { fontSize: 13, fontWeight: '700', color: '#22D3EE' },

  countdownRow:       { alignItems: 'center' },
  countdownText:      { fontSize: 12, color: '#F59E0B', fontWeight: '600', backgroundColor: 'rgba(245,158,11,0.1)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(245,158,11,0.25)' },

  collapseHeader:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  collapseChevron:    { fontSize: 11, color: '#22D3EE' },
  collapsedHint:      { fontSize: 11, color: '#475569' },

  bonusBody:          { gap: 14 },
  bonusGroupLabel:    { fontSize: 12, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },

  teamToggleRow:      { flexDirection: 'row', gap: 8, marginBottom: 6 },
  teamToggleBtn:      { flex: 1, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', backgroundColor: '#0F172A' },
  teamToggleBtnActive:{ borderColor: '#22D3EE', backgroundColor: 'rgba(34,211,238,0.12)' },
  teamToggleTxt:      { fontSize: 11, fontWeight: '700', color: '#64748B' },
  teamToggleTxtActive:{ color: '#22D3EE' },

  nameInput:          { backgroundColor: '#0F172A', borderRadius: 10, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', color: '#E2E8F0', fontSize: 13, paddingHorizontal: 12, paddingVertical: 10 },

  anytimeRow:         { gap: 6 },
  addBtn:             { alignItems: 'center', paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: 'rgba(34,211,238,0.2)', backgroundColor: 'rgba(34,211,238,0.05)' },
  addBtnText:         { fontSize: 12, fontWeight: '700', color: '#22D3EE' },

  windowsRow:         { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  windowBtn:          { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: '#0F172A' },
  windowBtnActive:    { borderColor: '#22D3EE', backgroundColor: 'rgba(34,211,238,0.12)' },
  windowBtnTxt:       { fontSize: 11, fontWeight: '700', color: '#64748B' },
  windowBtnTxtActive: { color: '#22D3EE' },

  toggleRow:          { flexDirection: 'row', alignItems: 'center', gap: 12 },

  submitBtn:          { backgroundColor: '#22D3EE', borderRadius: 16, paddingVertical: 18, alignItems: 'center' },
  submitBtnDisabled:  { opacity: 0.35 },
  submitBtnText:      { fontSize: 16, fontWeight: '900', color: '#0F172A' },
});

export default FootballPredictionForm;
