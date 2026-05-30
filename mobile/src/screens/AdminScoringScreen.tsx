import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminService, AdminScoringRule } from '../services/admin.service';

type CategoryKey = 'BASE' | 'BONUS_MATCH' | 'BONUS_META' | 'MULTIPLIER' | 'PENALTY';

const TAB_LABELS: Record<CategoryKey, string> = {
  BASE: 'BASE',
  BONUS_MATCH: 'BONUS',
  BONUS_META: 'META',
  MULTIPLIER: 'MULTI',
  PENALTY: 'MALUS',
};

const SPORT_ICONS: Record<string, string> = {
  football: '⚽',
  basketball: '🏀',
  tennis: '🎾',
  global: '🌐',
};

const AdminScoringScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [rules, setRules] = useState<AdminScoringRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<CategoryKey>('BASE');
  const [toggling, setToggling] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      const data = await adminService.listScoringRules();
      setRules(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les règles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const tabRules = rules.filter((r) => r.category === activeTab);
  const sports = [...new Set(tabRules.map((r) => r.sportSlug ?? 'global'))];

  const toggleRule = async (rule: AdminScoringRule) => {
    if (toggling.has(rule.id)) return;
    const next = !rule.isEnabled;
    setRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, isEnabled: next } : r));
    setToggling((prev) => new Set(prev).add(rule.id));
    try {
      await adminService.patchScoringRule(rule.id, { isEnabled: next });
    } catch {
      setRules((prev) => prev.map((r) => r.id === rule.id ? { ...r, isEnabled: !next } : r));
      Alert.alert('Erreur', 'Impossible de modifier la règle');
    } finally {
      setToggling((prev) => { const s = new Set(prev); s.delete(rule.id); return s; });
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Règles de scoring</Text>
          <TouchableOpacity
            style={styles.paramsBtn}
            onPress={() => navigation.navigate('AdminGlobalParams')}
            activeOpacity={0.7}
          >
            <Text style={styles.paramsBtnText}>⚙️ Paramètres</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabBar}>
          {(Object.keys(TAB_LABELS) as CategoryKey[]).map((tab) => (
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
          <ActivityIndicator color="#22D3EE" style={{ marginTop: 48 }} />
        ) : (
          <ScrollView contentContainerStyle={styles.scroll}>
            {sports.map((sport) => (
              <View key={sport}>
                <Text style={styles.sportLabel}>
                  {SPORT_ICONS[sport] ?? '🏅'} {sport.charAt(0).toUpperCase() + sport.slice(1)}
                </Text>
                {tabRules
                  .filter((r) => (r.sportSlug ?? 'global') === sport)
                  .map((rule) => (
                    <TouchableOpacity
                      key={rule.id}
                      style={[styles.ruleCard, !rule.isEnabled && styles.ruleCardDisabled]}
                      onPress={() => navigation.navigate('AdminRuleDetail', { rule })}
                      activeOpacity={0.7}
                    >
                      <Switch
                        value={rule.isEnabled}
                        onValueChange={() => toggleRule(rule)}
                        trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                        thumbColor={rule.isEnabled ? '#22D3EE' : '#64748B'}
                        style={styles.switch}
                      />
                      <View style={styles.ruleInfo}>
                        <Text style={[styles.ruleLabel, !rule.isEnabled && styles.ruleLabelOff]}>
                          {rule.label}
                        </Text>
                        {rule.leagueCount > 0 && (
                          <Text style={styles.leagueCount}>{rule.leagueCount} ligue{rule.leagueCount > 1 ? 's' : ''}</Text>
                        )}
                      </View>
                      <Text style={styles.rulePoints}>{rule.defaultPoints} pts</Text>
                      <Text style={styles.chevron}>›</Text>
                    </TouchableOpacity>
                  ))}
              </View>
            ))}
            {tabRules.length === 0 && (
              <Text style={styles.empty}>Aucune règle dans cette catégorie</Text>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:          { flex: 1, backgroundColor: '#0F172A' },
  header:             { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  backBtn:            { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:          { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:              { flex: 1, color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  paramsBtn:          { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: 'rgba(34,211,238,0.1)', borderWidth: 1, borderColor: 'rgba(34,211,238,0.25)' },
  paramsBtnText:      { fontSize: 11, fontWeight: '700', color: '#22D3EE' },
  tabBar:             { flexDirection: 'row', marginHorizontal: 16, marginBottom: 8, backgroundColor: 'rgba(30,41,59,0.8)', borderRadius: 12, padding: 3, gap: 2 },
  tab:                { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  tabActive:          { backgroundColor: '#22D3EE' },
  tabText:            { fontSize: 9, fontWeight: '800', color: 'rgba(255,255,255,0.5)' },
  tabTextActive:      { color: '#0F172A' },
  scroll:             { paddingHorizontal: 16, paddingBottom: 40 },
  sportLabel:         { fontSize: 11, fontWeight: '800', color: 'rgba(255,255,255,0.35)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 16, marginBottom: 6 },
  ruleCard:           { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#1E293B', borderRadius: 10, padding: 12, marginBottom: 5, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  ruleCardDisabled:   { opacity: 0.5 },
  switch:             { transform: [{ scaleX: 0.85 }, { scaleY: 0.85 }] },
  ruleInfo:           { flex: 1 },
  ruleLabel:          { fontSize: 13, fontWeight: '600', color: '#E2E8F0' },
  ruleLabelOff:       { color: '#64748B' },
  leagueCount:        { fontSize: 10, color: '#22D3EE', marginTop: 2 },
  rulePoints:         { fontSize: 13, fontWeight: '800', color: 'rgba(255,255,255,0.5)', fontVariant: ['tabular-nums'] },
  chevron:            { fontSize: 18, color: 'rgba(255,255,255,0.2)' },
  empty:              { textAlign: 'center', color: '#64748B', marginTop: 48, fontSize: 14 },
});

export default AdminScoringScreen;
