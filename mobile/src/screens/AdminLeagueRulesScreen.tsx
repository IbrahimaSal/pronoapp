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
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import type { LeagueRuleView, LeagueRuleOverride } from '../types/league.types';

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

const AdminLeagueRulesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { leagueId, leagueName } = route.params;

  const [rules, setRules] = useState<LeagueRuleView[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<CategoryTab>('BASE');
  const [pendingOverrides, setPendingOverrides] = useState<Map<string, { points?: number | null; isActive?: boolean | null }>>(new Map());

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

  const getEffectiveActive = (rule: LeagueRuleView): boolean => {
    const pending = pendingOverrides.get(rule.ruleId);
    if (pending?.isActive !== undefined) return pending.isActive ?? rule.effectiveIsActive;
    return rule.effectiveIsActive;
  };

  const getEffectivePoints = (rule: LeagueRuleView): string => {
    const pending = pendingOverrides.get(rule.ruleId);
    if (pending?.points !== undefined && pending.points !== null) return String(pending.points);
    return String(rule.effectivePoints);
  };

  const saveChanges = async () => {
    if (pendingOverrides.size === 0) return;

    const overrides: LeagueRuleOverride[] = [];
    for (const [ruleId, override] of pendingOverrides) {
      const rule = rules.find((r) => r.ruleId === ruleId);
      if (!rule) continue;

      const pts = override.points !== undefined ? override.points : null;
      if (pts !== null && (pts < rule.minPoints || pts > rule.maxPoints)) {
        Alert.alert(
          'Valeur invalide',
          `"${rule.label}" : les points doivent être entre ${rule.minPoints} et ${rule.maxPoints}`,
        );
        return;
      }
      overrides.push({ ruleId, points: override.points, isActive: override.isActive });
    }

    setSaving(true);
    try {
      const updated = await leaguesService.updateLeagueRules(leagueId, overrides);
      setRules(updated);
      setPendingOverrides(new Map());
      Alert.alert('Sauvegardé', 'Les règles ont été mises à jour.');
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder les modifications');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Réinitialiser',
      'Toutes les personnalisations seront supprimées. Les valeurs globales s\'appliqueront.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Réinitialiser',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              const updated = await leaguesService.resetLeagueRules(leagueId);
              setRules(updated);
              setPendingOverrides(new Map());
            } catch {
              Alert.alert('Erreur', 'Impossible de réinitialiser');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const tabRules = rules.filter((r) => r.category === activeTab);
  const sports = [...new Set(tabRules.map((r) => r.sportSlug ?? 'global'))];
  const rulesBySport = sports.reduce<Record<string, LeagueRuleView[]>>((acc, s) => {
    acc[s] = tabRules.filter((r) => (r.sportSlug ?? 'global') === s);
    return acc;
  }, {});

  const hasPending = pendingOverrides.size > 0;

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
        </View>

        <View style={styles.infoBar}>
          <Text style={styles.infoText}>
            Les règles désactivées globalement ne peuvent pas être réactivées ici.
          </Text>
        </View>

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
                  const effectiveActive = getEffectiveActive(rule);
                  const effectivePoints = getEffectivePoints(rule);
                  const isCustomised = rule.overridePoints !== null || rule.overrideIsActive !== null || pendingOverrides.has(rule.ruleId);
                  const disabled = !rule.isEnabledGlobally;

                  return (
                    <View key={rule.ruleId} style={[styles.ruleCard, !effectiveActive && styles.ruleCardInactive]}>
                      <View style={styles.ruleHeader}>
                        <TouchableOpacity
                          style={[styles.toggleBox, effectiveActive && styles.toggleBoxActive, disabled && styles.toggleBoxDisabled]}
                          onPress={() => toggleActive(rule.ruleId, effectiveActive, rule.isEnabledGlobally)}
                          activeOpacity={disabled ? 1 : 0.7}
                        >
                          <Text style={styles.toggleText}>{effectiveActive ? '✅' : '❌'}</Text>
                        </TouchableOpacity>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.ruleLabel, !effectiveActive && styles.ruleLabelInactive]}>
                            {rule.label}
                            {isCustomised && <Text style={styles.customBadge}> ✎</Text>}
                          </Text>
                          <Text style={styles.ruleDefault}>Défaut : {rule.defaultPoints} pts</Text>
                          {disabled && <Text style={styles.disabledHint}>Désactivée globalement</Text>}
                        </View>
                        <View style={styles.pointsBox}>
                          <TextInput
                            style={[styles.pointsInput, !effectiveActive && styles.pointsInputInactive]}
                            value={effectivePoints}
                            onChangeText={(v) => setPointsOverride(rule.ruleId, v)}
                            keyboardType="numeric"
                            editable={effectiveActive && !disabled}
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
            ))}

            {tabRules.length === 0 && (
              <View style={styles.emptyTab}>
                <Text style={styles.emptyText}>Aucune règle dans cette catégorie</Text>
              </View>
            )}

            <View style={styles.actionsSection}>
              <TouchableOpacity
                style={styles.resetButton}
                onPress={handleReset}
                activeOpacity={0.7}
              >
                <Text style={styles.resetButtonText}>Réinitialiser aux valeurs globales</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {hasPending && (
          <View style={styles.saveBar}>
            <TouchableOpacity
              style={[styles.saveButton, saving && { opacity: 0.5 }]}
              onPress={saveChanges}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving
                ? <ActivityIndicator color="#0F172A" />
                : <Text style={styles.saveButtonText}>Sauvegarder les modifications</Text>
              }
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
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
  infoBar: { marginHorizontal: 16, marginBottom: 8, backgroundColor: 'rgba(34,211,238,0.08)', borderRadius: 10, padding: 10, borderWidth: 1, borderColor: 'rgba(34,211,238,0.2)' },
  infoText: { fontSize: 11, color: 'rgba(34,211,238,0.8)', lineHeight: 16 },
  tabBar: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: 'rgba(30,41,59,0.8)', borderRadius: 12, padding: 4, gap: 2 },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  tabActive: { backgroundColor: '#22D3EE' },
  tabText: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.5)' },
  tabTextActive: { color: '#0F172A' },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 120, gap: 4 },
  sportLabel: { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  ruleCard: { backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 12, padding: 12, marginBottom: 6, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  ruleCardInactive: { opacity: 0.5 },
  ruleHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  toggleBox: { width: 32, height: 32, justifyContent: 'center', alignItems: 'center' },
  toggleBoxActive: {},
  toggleBoxDisabled: { opacity: 0.4 },
  toggleText: { fontSize: 18 },
  ruleLabel: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  ruleLabelInactive: { color: 'rgba(255,255,255,0.4)' },
  customBadge: { color: '#F59E0B', fontSize: 12 },
  ruleDefault: { fontSize: 10, color: 'rgba(255,255,255,0.35)', marginTop: 2 },
  disabledHint: { fontSize: 10, color: '#EF4444', marginTop: 2 },
  pointsBox: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pointsInput: { width: 52, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)', color: '#FFFFFF', fontWeight: '800', fontSize: 16, textAlign: 'center', paddingVertical: 6 },
  pointsInputInactive: { opacity: 0.4 },
  ptsLabel: { fontSize: 11, color: 'rgba(255,255,255,0.4)', fontWeight: '700' },
  rangeLine: { fontSize: 9, color: 'rgba(255,255,255,0.2)', marginTop: 6, textAlign: 'right' },
  emptyTab: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { fontSize: 14, color: 'rgba(255,255,255,0.3)' },
  actionsSection: { marginTop: 24, paddingBottom: 8 },
  resetButton: { borderWidth: 1, borderColor: 'rgba(239,68,68,0.4)', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  resetButtonText: { fontSize: 13, fontWeight: '700', color: '#F87171' },
  saveBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, backgroundColor: '#0F172A', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  saveButton: { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  saveButtonText: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
});

export default AdminLeagueRulesScreen;
