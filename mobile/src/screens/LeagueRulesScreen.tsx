import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import type { LeagueRuleView, LeagueRuleOverride, ScoringPreset } from '../types/league.types';

type CategoryTab = 'BASE' | 'BONUS_MATCH' | 'MULTIPLIER' | 'PENALTY';

const TAB_LABELS: Record<CategoryTab, string> = {
  BASE: 'BASE',
  BONUS_MATCH: 'BONUS',
  MULTIPLIER: 'MULTI',
  PENALTY: 'MALUS',
};

const SPORT_ICONS: Record<string, string> = {
  football: '⚽',
  basketball: '🏀',
  tennis: '🎾',
};

const PRESET_LABELS: Record<string, string> = {
  STANDARD: 'Standard',
  COMPETITIF: 'Compétitif',
  FUN: 'Fun',
  CUSTOM: 'Personnalisé',
};

const LeagueRulesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { leagueId, leagueName, isAdmin, scoringPreset } = route.params as {
    leagueId: string;
    leagueName: string;
    isAdmin: boolean;
    scoringPreset?: string;
  };

  const [rules, setRules] = useState<LeagueRuleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<CategoryTab>('BASE');

  const [editVisible, setEditVisible] = useState(false);
  const [pendingOverrides, setPendingOverrides] = useState<Map<string, { points?: number | null; isActive?: boolean | null }>>(new Map());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await leaguesService.getLeagueRules(leagueId);
      setRules(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les règles');
    } finally {
      setLoading(false);
    }
  }, [leagueId]);

  useEffect(() => { load(); }, [load]);

  const tabRules = rules.filter((r) => r.category === activeTab);
  const sports = [...new Set(tabRules.map((r) => r.sportSlug ?? 'global'))];
  const rulesBySport = sports.reduce<Record<string, LeagueRuleView[]>>((acc, s) => {
    acc[s] = tabRules.filter((r) => (r.sportSlug ?? 'global') === s);
    return acc;
  }, {});

  // ─── Edit sheet logic ─────────────────────────────────────────────────────

  const openEdit = () => {
    const initial = new Map<string, { points?: number | null; isActive?: boolean | null }>();
    rules.forEach((r) => {
      if (r.overridePoints !== null || r.overrideIsActive !== null) {
        initial.set(r.ruleId, { points: r.overridePoints, isActive: r.overrideIsActive });
      }
    });
    setPendingOverrides(initial);
    setEditVisible(true);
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
    const pending = pendingOverrides.get(rule.ruleId);
    if (pending?.isActive !== undefined) return pending.isActive ?? rule.effectiveIsActive;
    return rule.effectiveIsActive;
  };

  const getEditPoints = (rule: LeagueRuleView): string => {
    const pending = pendingOverrides.get(rule.ruleId);
    if (pending?.points !== undefined && pending.points !== null) return String(pending.points);
    return String(rule.effectivePoints);
  };

  const saveEdit = async () => {
    if (pendingOverrides.size === 0) { setEditVisible(false); return; }

    const overrides: LeagueRuleOverride[] = [];
    for (const [ruleId, override] of pendingOverrides) {
      const rule = rules.find((r) => r.ruleId === ruleId);
      if (!rule) continue;
      const pts = override.points !== undefined ? override.points : null;
      if (pts !== null && (pts < rule.minPoints || pts > rule.maxPoints)) {
        Alert.alert('Valeur invalide', `"${rule.label}" : [${rule.minPoints}–${rule.maxPoints}]`);
        return;
      }
      overrides.push({ ruleId, points: override.points, isActive: override.isActive });
    }

    setSaving(true);
    try {
      const updated = await leaguesService.updateLeagueRules(leagueId, overrides);
      setRules(updated);
      setEditVisible(false);
      setPendingOverrides(new Map());
    } catch (e: any) {
      if (e?.statusCode === 403) {
        Alert.alert('Règles verrouillées', 'Un membre a déjà soumis un pronostic. Les règles ne peuvent plus être modifiées.');
      } else {
        Alert.alert('Erreur', 'Impossible de sauvegarder');
      }
    } finally {
      setSaving(false);
    }
  };

  const preset = scoringPreset ? (PRESET_LABELS[scoringPreset] ?? scoringPreset) : null;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>Règles de scoring</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>{leagueName}</Text>
          </View>
          {isAdmin && (
            <TouchableOpacity style={styles.editBtn} onPress={openEdit} activeOpacity={0.7}>
              <Text style={styles.editBtnText}>✏️ Modifier</Text>
            </TouchableOpacity>
          )}
        </View>

        {preset && (
          <View style={styles.presetBadge}>
            <Text style={styles.presetText}>Preset : {preset}</Text>
          </View>
        )}

        <View style={styles.tabBar}>
          {(Object.keys(TAB_LABELS) as CategoryTab[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tab, activeTab === tab && styles.tabActive]}
              onPress={() => setActiveTab(tab)}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                {TAB_LABELS[tab]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#22D3EE" />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.scrollContent}>
            {Object.entries(rulesBySport).map(([sport, sportRules]) => (
              <View key={sport}>
                <Text style={styles.sportLabel}>
                  {SPORT_ICONS[sport] ?? '🌐'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                </Text>
                {sportRules.map((rule) => {
                  const isCustomised = rule.overridePoints !== null || rule.overrideIsActive !== null;
                  const disabled = !rule.isEnabledGlobally;
                  return (
                    <View key={rule.ruleId} style={[styles.ruleCard, !rule.effectiveIsActive && styles.ruleCardInactive]}>
                      <View style={styles.ruleHeader}>
                        <Text style={styles.toggleText}>{rule.effectiveIsActive ? '✅' : '❌'}</Text>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.ruleLabel, !rule.effectiveIsActive && styles.ruleLabelInactive]}>
                            {rule.label}
                            {isCustomised && <Text style={styles.customBadge}> ✎</Text>}
                          </Text>
                          <Text style={styles.ruleDefault}>Défaut : {rule.defaultPoints} pts</Text>
                          {disabled && <Text style={styles.disabledHint}>Désactivée globalement</Text>}
                        </View>
                        <View style={styles.pointsBox}>
                          <Text style={[styles.pointsValue, !rule.effectiveIsActive && styles.pointsInactive]}>
                            {rule.effectivePoints}
                          </Text>
                          <Text style={styles.ptsLabel}>pts</Text>
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
            {tabRules.length === 0 && (
              <View style={styles.emptyTab}>
                <Text style={styles.emptyText}>Aucune règle dans cette catégorie</Text>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>

      {/* Edit sheet */}
      <Modal visible={editVisible} animationType="slide" transparent onRequestClose={() => setEditVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Modifier les règles</Text>
              <TouchableOpacity onPress={() => setEditVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.modalTabBar}>
              {(Object.keys(TAB_LABELS) as CategoryTab[]).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.modalTab, activeTab === tab && styles.modalTabActive]}
                  onPress={() => setActiveTab(tab)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalTabText, activeTab === tab && styles.modalTabTextActive]}>
                    {TAB_LABELS[tab]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <ScrollView style={styles.modalScroll}>
              {(() => {
                const sheetRules = rules.filter((r) => r.category === activeTab);
                const sheetSports = [...new Set(sheetRules.map((r) => r.sportSlug ?? 'global'))];
                return sheetSports.map((sport) => (
                  <View key={sport}>
                    <Text style={styles.modalSportLabel}>
                      {SPORT_ICONS[sport] ?? '🌐'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                    </Text>
                    {sheetRules.filter((r) => (r.sportSlug ?? 'global') === sport).map((rule) => {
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
              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.5 }]}
                onPress={saveEdit}
                disabled={saving}
                activeOpacity={0.8}
              >
                {saving
                  ? <ActivityIndicator color="#0F172A" />
                  : <Text style={styles.saveButtonText}>Sauvegarder</Text>
                }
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.4)', marginTop: 2 },
  editBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(34,211,238,0.15)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)' },
  editBtnText: { fontSize: 12, fontWeight: '700', color: '#22D3EE' },
  presetBadge: { marginHorizontal: 16, marginBottom: 8, alignSelf: 'flex-start', backgroundColor: 'rgba(34,211,238,0.1)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: 'rgba(34,211,238,0.25)' },
  presetText: { fontSize: 11, fontWeight: '700', color: '#22D3EE' },
  tabBar: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: 'rgba(30,41,59,0.8)', borderRadius: 12, padding: 4, gap: 2 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: '#22D3EE' },
  tabText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.5)' },
  tabTextActive: { color: '#0F172A' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 40, gap: 4 },
  sportLabel: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  ruleCard: { backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 12, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  ruleCardInactive: { opacity: 0.5 },
  ruleHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleText: { fontSize: 18 },
  toggleBox: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  toggleBoxDisabled: { opacity: 0.4 },
  ruleLabel: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  ruleLabelInactive: { color: 'rgba(255,255,255,0.4)' },
  customBadge: { color: '#F59E0B', fontSize: 12 },
  ruleDefault: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2 },
  disabledHint: { fontSize: 10, color: '#EF4444', marginTop: 2 },
  pointsBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pointsValue: { fontSize: 18, fontWeight: '900', color: '#22D3EE', minWidth: 36, textAlign: 'right' },
  pointsInactive: { opacity: 0.4 },
  ptsLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '700' },
  emptyTab: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: 'rgba(255,255,255,0.3)' },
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
  editCard: { backgroundColor: 'rgba(15,23,42,0.9)', borderRadius: 12, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  editCardInactive: { opacity: 0.5 },
  pointsInput: { width: 52, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF', fontWeight: '800', fontSize: 16, textAlign: 'center', paddingVertical: 6 },
  rangeLine: { fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 6, textAlign: 'right' },
  modalFooter: { padding: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  saveButton: { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveButtonText: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
});

export default LeagueRulesScreen;
