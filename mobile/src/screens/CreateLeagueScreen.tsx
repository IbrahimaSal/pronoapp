import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Pressable,
  Alert,
  ActivityIndicator,
  ScrollView,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import type { AvailableCompetition, LeagueRuleView, LeagueRuleOverride, ScoringPreset } from '../types/league.types';

// ─── Preset definitions ───────────────────────────────────────────────────────

type PresetOverride = { key: string; points?: number; isActive?: boolean };

const PRESET_OVERRIDES: Record<ScoringPreset, PresetOverride[]> = {
  STANDARD: [],
  COMPETITIF: [
    { key: 'football_correct_winner', points: 40 },
    { key: 'football_exact_score', points: 80 },
    { key: 'football_correct_goal_diff', points: 30 },
    { key: 'basketball_correct_winner', points: 40 },
    { key: 'basketball_exact_score', points: 90 },
    { key: 'basketball_near_score_3', points: 25 },
    { key: 'tennis_correct_winner', points: 40 },
    { key: 'tennis_exact_set_score', points: 70 },
    { key: 'meta_early_bird_72h', points: 10 },
    { key: 'meta_early_bird_24h', points: 5 },
    { key: 'meta_early_bird_1h', points: 2 },
    { key: 'meta_full_matchday', points: 15 },
    { key: 'meta_streak_3', isActive: false },
    { key: 'penalty_no_prediction', points: -10, isActive: true },
    { key: 'penalty_exact_opposite', points: -20 },
    { key: 'penalty_wrong_5_goals', points: -15 },
  ],
  FUN: [
    { key: 'football_btts', points: 25 },
    { key: 'football_comeback', points: 70 },
    { key: 'football_own_goal', points: 50 },
    { key: 'meta_early_bird_72h', points: 30 },
    { key: 'meta_streak_3', points: 25 },
    { key: 'meta_streak_5', points: 50 },
    { key: 'meta_full_matchday', points: 40 },
    { key: 'meta_upset_predicted', points: 60 },
    { key: 'meta_jackpot', points: 150 },
    { key: 'penalty_exact_opposite', points: -5 },
    { key: 'penalty_wrong_5_goals', points: -5 },
    { key: 'penalty_no_prediction', isActive: false },
  ],
  CUSTOM: [],
};

const PRESET_META: Record<ScoringPreset, { label: string; description: string; icon: string }> = {
  STANDARD: { label: 'Standard', description: 'Valeurs globales par défaut', icon: '⚖️' },
  COMPETITIF: { label: 'Compétitif', description: 'Score exact valorisé, peu de bonus, malus activés', icon: '🏆' },
  FUN: { label: 'Fun', description: 'Bonus amplifiés, malus réduits', icon: '🎉' },
  CUSTOM: { label: 'Personnalisé', description: '', icon: '✏️' },
};

type CategoryTab = 'BASE' | 'BONUS_MATCH' | 'MULTIPLIER' | 'PENALTY';
const TAB_LABELS: Record<CategoryTab, string> = { BASE: 'BASE', BONUS_MATCH: 'BONUS', MULTIPLIER: 'MULTI', PENALTY: 'MALUS' };
const SPORT_ICONS: Record<string, string> = { football: '⚽', basketball: '🏀', tennis: '🎾' };

// ─── Component ────────────────────────────────────────────────────────────────

const CreateLeagueScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  // Step state
  const [step, setStep] = useState<1 | 2>(1);

  // Step 1 state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'PRIVATE' | 'PUBLIC'>('PRIVATE');
  const [maxMembers, setMaxMembers] = useState('');
  const [competitions, setCompetitions] = useState<AvailableCompetition[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loadingComps, setLoadingComps] = useState(true);
  const [selectedSport, setSelectedSport] = useState<string | null>(null);

  // Step 2 state
  const [selectedPreset, setSelectedPreset] = useState<ScoringPreset>('STANDARD');
  const [globalRules, setGlobalRules] = useState<LeagueRuleView[]>([]);
  const [loadingRules, setLoadingRules] = useState(false);
  const [pendingOverrides, setPendingOverrides] = useState<Map<string, { points?: number | null; isActive?: boolean | null }>>(new Map());
  const [customizerVisible, setCustomizerVisible] = useState(false);
  const [customizerTab, setCustomizerTab] = useState<CategoryTab>('BASE');

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    leaguesService.getAvailableCompetitions()
      .then((data) => {
        setCompetitions(data);
        if (data.length > 0) setSelectedSport(data[0].sportSlug);
      })
      .catch(() => {})
      .finally(() => setLoadingComps(false));
  }, []);

  useEffect(() => {
    if (step === 2 && globalRules.length === 0) {
      setLoadingRules(true);
      leaguesService.getGlobalRules()
        .then(setGlobalRules)
        .catch(() => Alert.alert('Erreur', 'Impossible de charger les règles de scoring'))
        .finally(() => setLoadingRules(false));
    }
  }, [step]);

  const sports = [...new Set(competitions.map((c) => c.sportSlug))];
  const filtered = competitions.filter((c) => c.sportSlug === selectedSport);

  const toggleComp = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  // ─── Preset application ────────────────────────────────────────────────────

  const applyPreset = (preset: ScoringPreset, rules: LeagueRuleView[]) => {
    const keyToId = new Map(rules.map((r) => [r.key, r.ruleId]));
    const overrides = new Map<string, { points?: number | null; isActive?: boolean | null }>();
    for (const o of PRESET_OVERRIDES[preset]) {
      const ruleId = keyToId.get(o.key);
      if (!ruleId) continue;
      overrides.set(ruleId, { points: o.points ?? null, isActive: o.isActive ?? null });
    }
    return overrides;
  };

  const handlePresetSelect = (preset: ScoringPreset) => {
    setSelectedPreset(preset);
    if (globalRules.length > 0) setPendingOverrides(applyPreset(preset, globalRules));
  };

  const openCustomizer = () => {
    setCustomizerVisible(true);
  };

  const setPointsOverride = (ruleId: string, value: string) => {
    const num = parseInt(value, 10);
    setPendingOverrides((prev) => {
      const next = new Map(prev);
      const existing = next.get(ruleId) ?? {};
      next.set(ruleId, { ...existing, points: isNaN(num) ? null : num });
      return next;
    });
  };

  const toggleActive = (ruleId: string, currentEffective: boolean, isEnabledGlobally: boolean) => {
    if (!isEnabledGlobally) return;
    setPendingOverrides((prev) => {
      const next = new Map(prev);
      const existing = next.get(ruleId) ?? {};
      next.set(ruleId, { ...existing, isActive: !currentEffective });
      return next;
    });
  };

  const getEditActive = (rule: LeagueRuleView): boolean => {
    const p = pendingOverrides.get(rule.ruleId);
    if (p?.isActive !== undefined) return p.isActive ?? rule.effectiveIsActive;
    return rule.effectiveIsActive;
  };

  const getEditPoints = (rule: LeagueRuleView): string => {
    const p = pendingOverrides.get(rule.ruleId);
    if (p?.points !== undefined && p.points !== null) return String(p.points);
    return String(rule.effectivePoints);
  };

  const confirmCustomizer = () => {
    setSelectedPreset('CUSTOM');
    setCustomizerVisible(false);
  };

  // ─── Step navigation ───────────────────────────────────────────────────────

  const goToStep2 = () => {
    if (!name.trim()) {
      Alert.alert('Erreur', 'Le nom est requis');
      return;
    }
    setStep(2);
  };

  // ─── Create ────────────────────────────────────────────────────────────────

  const handleCreate = async () => {
    setSubmitting(true);
    try {
      const rules: LeagueRuleOverride[] = [];
      for (const [ruleId, override] of pendingOverrides) {
        if (override.points !== null || override.isActive !== null) {
          rules.push({ ruleId, points: override.points, isActive: override.isActive });
        }
      }

      const league = await leaguesService.createLeague({
        name: name.trim(),
        description: description.trim() || undefined,
        type,
        maxMembers: maxMembers ? parseInt(maxMembers, 10) : undefined,
        competitionIds: selectedIds.size > 0 ? Array.from(selectedIds) : undefined,
        scoringPreset: selectedPreset,
        rules: rules.length > 0 ? rules : undefined,
      });

      Alert.alert('League créée !', `Code d'invitation: ${league.inviteCode}`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error: any) {
      Alert.alert('Erreur', error?.message ?? 'Impossible de créer la league');
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => { if (step === 2) setStep(1); else navigation.goBack(); }} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Créer une league</Text>
            <Text style={styles.headerStep}>Étape {step} / 2</Text>
          </View>
        </View>

        {/* Step indicator */}
        <View style={styles.stepBar}>
          <View style={[styles.stepDot, styles.stepDotActive]} />
          <View style={styles.stepLine} />
          <View style={[styles.stepDot, step === 2 && styles.stepDotActive]} />
        </View>

        {step === 1 ? (
          <ScrollView contentContainerStyle={styles.form}>
            <View style={styles.field}>
              <Text style={styles.label}>Nom *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Ex: Les Experts"
                placeholderTextColor="rgba(255,255,255,0.3)"
                maxLength={100}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Décrivez votre league..."
                placeholderTextColor="rgba(255,255,255,0.3)"
                multiline
                maxLength={500}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Type</Text>
              <View style={styles.typeRow}>
                {(['PRIVATE', 'PUBLIC'] as const).map((t) => (
                  <Pressable
                    key={t}
                    style={[styles.typeButton, type === t && styles.typeButtonActive]}
                    onPress={() => setType(t)}
                  >
                    <Text style={[styles.typeButtonText, type === t && styles.typeButtonTextActive]}>
                      {t === 'PRIVATE' ? 'Privée' : 'Publique'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Membres max (optionnel)</Text>
              <TextInput
                style={styles.input}
                value={maxMembers}
                onChangeText={setMaxMembers}
                placeholder="Illimité"
                placeholderTextColor="rgba(255,255,255,0.3)"
                keyboardType="number-pad"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Compétitions suivies</Text>
              <Text style={styles.sublabel}>Sélectionnez les compétitions à suivre</Text>
              {loadingComps ? (
                <ActivityIndicator color="#22D3EE" style={{ marginTop: 12 }} />
              ) : (
                <>
                  <View style={styles.sportTabs}>
                    {sports.map((sport) => (
                      <Pressable
                        key={sport}
                        style={[styles.sportTab, selectedSport === sport && styles.sportTabActive]}
                        onPress={() => setSelectedSport(sport)}
                      >
                        <Text style={styles.sportTabIcon}>{SPORT_ICONS[sport] ?? '🏅'}</Text>
                        <Text style={[styles.sportTabText, selectedSport === sport && styles.sportTabTextActive]}>
                          {sport.charAt(0).toUpperCase() + sport.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                  {filtered.map((comp) => {
                    const selected = selectedIds.has(comp.id);
                    return (
                      <Pressable
                        key={comp.id}
                        style={[styles.compItem, selected && styles.compItemSelected]}
                        onPress={() => toggleComp(comp.id)}
                      >
                        <View style={[styles.checkbox, selected && styles.checkboxActive]}>
                          {selected && <Text style={styles.checkmark}>✓</Text>}
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.compName}>{comp.name}</Text>
                          {comp.country && <Text style={styles.compCountry}>{comp.country}</Text>}
                        </View>
                      </Pressable>
                    );
                  })}
                  {selectedIds.size > 0 && (
                    <View style={styles.selectedCount}>
                      <Text style={styles.selectedCountText}>
                        {selectedIds.size} compétition{selectedIds.size > 1 ? 's' : ''} sélectionnée{selectedIds.size > 1 ? 's' : ''}
                      </Text>
                    </View>
                  )}
                </>
              )}
            </View>

            <Pressable style={styles.submitButton} onPress={goToStep2}>
              <Text style={styles.submitText}>Suivant → Scoring</Text>
            </Pressable>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={styles.form}>
            <Text style={styles.sectionTitle}>Règles de scoring</Text>
            <Text style={styles.sectionSubtitle}>
              Choisissez un preset. Les règles seront figées après le premier pronostic.
            </Text>

            {(['STANDARD', 'COMPETITIF', 'FUN'] as ScoringPreset[]).map((preset) => {
              const meta = PRESET_META[preset];
              const active = selectedPreset === preset || (selectedPreset === 'CUSTOM' && preset === 'CUSTOM');
              return (
                <TouchableOpacity
                  key={preset}
                  style={[styles.presetCard, selectedPreset === preset && styles.presetCardActive]}
                  onPress={() => handlePresetSelect(preset)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.presetIcon}>{meta.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.presetLabel, selectedPreset === preset && styles.presetLabelActive]}>
                      {meta.label}
                    </Text>
                    <Text style={styles.presetDesc}>{meta.description}</Text>
                  </View>
                  {selectedPreset === preset && <Text style={styles.presetCheck}>✓</Text>}
                </TouchableOpacity>
              );
            })}

            {selectedPreset === 'CUSTOM' && (
              <View style={[styles.presetCard, styles.presetCardActive]}>
                <Text style={styles.presetIcon}>{PRESET_META.CUSTOM.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.presetLabel, styles.presetLabelActive]}>Personnalisé</Text>
                  <Text style={styles.presetDesc}>{pendingOverrides.size} règle{pendingOverrides.size > 1 ? 's' : ''} modifiée{pendingOverrides.size > 1 ? 's' : ''}</Text>
                </View>
                <Text style={styles.presetCheck}>✓</Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.customizerButton}
              onPress={openCustomizer}
              activeOpacity={0.7}
              disabled={loadingRules}
            >
              {loadingRules
                ? <ActivityIndicator color="#22D3EE" size="small" />
                : <Text style={styles.customizerButtonText}>⚙️ Personnaliser les règles</Text>
              }
            </TouchableOpacity>

            <Pressable
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleCreate}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#FFFFFF" />
                : <Text style={styles.submitText}>Créer la league</Text>
              }
            </Pressable>
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Rules Customizer Modal */}
      <Modal visible={customizerVisible} animationType="slide" transparent onRequestClose={() => setCustomizerVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Personnaliser les règles</Text>
              <TouchableOpacity onPress={() => setCustomizerVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalTabBar}>
              {(Object.keys(TAB_LABELS) as CategoryTab[]).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.modalTab, customizerTab === tab && styles.modalTabActive]}
                  onPress={() => setCustomizerTab(tab)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalTabText, customizerTab === tab && styles.modalTabTextActive]}>
                    {TAB_LABELS[tab]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <ScrollView style={styles.modalScroll}>
              {(() => {
                const tabRules = globalRules.filter((r) => r.category === customizerTab);
                const tabSports = [...new Set(tabRules.map((r) => r.sportSlug ?? 'global'))];
                return tabSports.map((sport) => (
                  <View key={sport}>
                    <Text style={styles.modalSportLabel}>
                      {SPORT_ICONS[sport] ?? '🌐'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                    </Text>
                    {tabRules.filter((r) => (r.sportSlug ?? 'global') === sport).map((rule) => {
                      const ea = getEditActive(rule);
                      const ep = getEditPoints(rule);
                      const disabled = !rule.isEnabledGlobally;
                      return (
                        <View key={rule.ruleId} style={[styles.editCard, !ea && styles.editCardInactive]}>
                          <View style={styles.ruleHeader}>
                            <TouchableOpacity
                              onPress={() => toggleActive(rule.ruleId, ea, rule.isEnabledGlobally)}
                              activeOpacity={disabled ? 1 : 0.7}
                              style={[styles.toggleBox, disabled && styles.toggleBoxDisabled]}
                            >
                              <Text style={styles.toggleText}>{ea ? '✅' : '❌'}</Text>
                            </TouchableOpacity>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.ruleLabel, !ea && styles.ruleLabelInactive]}>{rule.label}</Text>
                              <Text style={styles.ruleDefault}>Défaut : {rule.defaultPoints} pts</Text>
                              {disabled && <Text style={styles.disabledHint}>Désactivée globalement</Text>}
                            </View>
                            <View style={styles.pointsBox}>
                              <TextInput
                                style={[styles.pointsInput, !ea && styles.pointsInactive]}
                                value={ep}
                                onChangeText={(v) => setPointsOverride(rule.ruleId, v)}
                                keyboardType="numeric"
                                editable={ea && !disabled}
                                selectTextOnFocus
                              />
                              <Text style={styles.ptsLabel}>pts</Text>
                            </View>
                          </View>
                          <Text style={styles.rangeLine}>[{rule.minPoints}–{rule.maxPoints}]</Text>
                        </View>
                      );
                    })}
                  </View>
                ));
              })()}
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.saveButton} onPress={confirmCustomizer} activeOpacity={0.8}>
                <Text style={styles.saveButtonText}>Confirmer la personnalisation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  headerStep: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  stepBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 24, marginBottom: 12 },
  stepDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.2)' },
  stepDotActive: { backgroundColor: '#22D3EE' },
  stepLine: { flex: 1, height: 2, backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: 8 },
  form: { padding: 16, gap: 20, paddingBottom: 40 },
  field: { gap: 8 },
  label: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.8)' },
  sublabel: { fontSize: 12, color: 'rgba(255,255,255,0.4)' },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  sectionSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', lineHeight: 18, marginTop: -8 },
  input: {
    backgroundColor: '#1E293B', borderRadius: 12, padding: 16,
    fontSize: 16, color: '#FFFFFF', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', gap: 12 },
  typeButton: {
    flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  typeButtonActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  typeButtonText: { fontSize: 16, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  typeButtonTextActive: { color: '#22D3EE' },
  sportTabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  sportTab: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  sportTabActive: { backgroundColor: 'rgba(34,211,238,0.2)', borderColor: '#22D3EE' },
  sportTabIcon: { fontSize: 15 },
  sportTabText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.5)' },
  sportTabTextActive: { color: '#22D3EE' },
  compItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12,
    borderRadius: 10, marginBottom: 4, backgroundColor: 'rgba(255,255,255,0.04)',
  },
  compItemSelected: { backgroundColor: 'rgba(34,211,238,0.1)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  compName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  compCountry: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)', justifyContent: 'center', alignItems: 'center',
  },
  checkboxActive: { borderColor: '#22D3EE', backgroundColor: '#22D3EE' },
  checkmark: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  selectedCount: {
    marginTop: 4, paddingVertical: 8, paddingHorizontal: 12,
    backgroundColor: 'rgba(34,211,238,0.15)', borderRadius: 8, alignSelf: 'flex-start',
  },
  selectedCountText: { fontSize: 13, fontWeight: '700', color: '#22D3EE' },
  // Preset cards
  presetCard: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16,
    backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 14,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  presetCardActive: { borderColor: '#22D3EE', backgroundColor: 'rgba(34,211,238,0.08)' },
  presetIcon: { fontSize: 28 },
  presetLabel: { fontSize: 16, fontWeight: '800', color: 'rgba(255,255,255,0.7)' },
  presetLabelActive: { color: '#22D3EE' },
  presetDesc: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  presetCheck: { fontSize: 18, color: '#22D3EE', fontWeight: '900' },
  customizerButton: {
    borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)', borderRadius: 12,
    paddingVertical: 12, alignItems: 'center', backgroundColor: 'rgba(34,211,238,0.05)',
  },
  customizerButtonText: { fontSize: 14, fontWeight: '700', color: '#22D3EE' },
  submitButton: {
    backgroundColor: '#22D3EE', paddingVertical: 16, borderRadius: 16,
    alignItems: 'center', marginTop: 4,
  },
  submitButtonDisabled: { opacity: 0.5 },
  submitText: { fontSize: 16, fontWeight: '900', color: '#0F172A' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: '#1E293B', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '88%', flex: 0 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  modalTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  modalClose: { fontSize: 18, color: 'rgba(255,255,255,0.5)', padding: 4 },
  modalTabBar: { flexDirection: 'row', marginHorizontal: 16, marginVertical: 8, backgroundColor: 'rgba(15,23,42,0.8)', borderRadius: 12, padding: 4, gap: 2 },
  modalTab: { flex: 1, paddingVertical: 7, alignItems: 'center', borderRadius: 9 },
  modalTabActive: { backgroundColor: '#22D3EE' },
  modalTabText: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.5)' },
  modalTabTextActive: { color: '#0F172A' },
  modalScroll: { paddingHorizontal: 16 },
  modalSportLabel: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 12, marginBottom: 6 },
  modalFooter: { padding: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  saveButton: { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveButtonText: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  // Edit card (shared with LeagueRulesScreen)
  ruleHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleText: { fontSize: 18 },
  toggleBox: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  toggleBoxDisabled: { opacity: 0.4 },
  ruleLabel: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  ruleLabelInactive: { color: 'rgba(255,255,255,0.4)' },
  ruleDefault: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2 },
  disabledHint: { fontSize: 10, color: '#EF4444', marginTop: 2 },
  pointsBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pointsInput: { width: 52, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF', fontWeight: '800', fontSize: 16, textAlign: 'center', paddingVertical: 6 },
  pointsInactive: { opacity: 0.4 },
  ptsLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '700' },
  editCard: { backgroundColor: 'rgba(15,23,42,0.9)', borderRadius: 12, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  editCardInactive: { opacity: 0.5 },
  rangeLine: { fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 6, textAlign: 'right' },
});

export default CreateLeagueScreen;
