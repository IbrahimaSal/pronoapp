import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AdminBadge, BadgeRarity, adminService } from '../services/admin.service';

type Nav = NativeStackNavigationProp<any>;

const RARITY_ORDER: BadgeRarity[] = ['LEGENDARY', 'EPIC', 'RARE', 'COMMON'];
const RARITY_LABEL: Record<BadgeRarity, string> = {
  COMMON: 'Commun',
  RARE: 'Rare',
  EPIC: 'Épique',
  LEGENDARY: 'Légendaire',
};
const RARITY_COLOR: Record<BadgeRarity, string> = {
  COMMON: '#94A3B8',
  RARE: '#22D3EE',
  EPIC: '#A78BFA',
  LEGENDARY: '#FBBF24',
};

const SPORT_LABEL: Record<string, string> = {
  football: '⚽ Football',
};

const V1_SPORTS = new Set(['football']);

function isV1Visible(badge: AdminBadge): boolean {
  if (!badge.sportSlug) return true;
  return V1_SPORTS.has(badge.sportSlug);
}

const AdminBadgesScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [badges, setBadges] = useState<AdminBadge[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterRarity, setFilterRarity] = useState<BadgeRarity | null>(null);
  const [filterSport, setFilterSport] = useState<string | null>(null);
  const [showDeferred, setShowDeferred] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await adminService.listBadges();
      setBadges(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les badges');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const sports = useMemo(() => {
    const set = new Set(
      badges.filter(b => isV1Visible(b)).map(b => b.sportSlug).filter(Boolean) as string[],
    );
    return [...set];
  }, [badges]);

  const { v1Badges, deferredBadges } = useMemo(() => {
    const v1 = badges.filter(b => isV1Visible(b));
    const deferred = badges.filter(b => !isV1Visible(b));
    return { v1Badges: v1, deferredBadges: deferred };
  }, [badges]);

  const filtered = useMemo(() => {
    let list = v1Badges;
    if (filterRarity) list = list.filter(b => b.rarity === filterRarity);
    if (filterSport) list = list.filter(b => b.sportSlug === filterSport);
    return [...list].sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      const ra = RARITY_ORDER.indexOf(a.rarity);
      const rb = RARITY_ORDER.indexOf(b.rarity);
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name);
    });
  }, [v1Badges, filterRarity, filterSport]);

  const renderBadgeCard = (badge: AdminBadge) => (
    <TouchableOpacity
      key={badge.id}
      style={[styles.badgeCard, !badge.isActive && styles.badgeCardInactive]}
      onPress={() => navigation.navigate('AdminBadgeEdit', { mode: 'edit', badge })}
      activeOpacity={0.7}
    >
      <View style={styles.badgeHeader}>
        <Text style={styles.badgeName} numberOfLines={1}>{badge.name}</Text>
        <View style={[styles.rarityChip, { backgroundColor: `${RARITY_COLOR[badge.rarity]}22` }]}>
          <Text style={[styles.rarityChipText, { color: RARITY_COLOR[badge.rarity] }]}>
            {RARITY_LABEL[badge.rarity]}
          </Text>
        </View>
      </View>
      <Text style={styles.badgeDesc} numberOfLines={2}>{badge.description}</Text>
      <View style={styles.badgeFooter}>
        <Text style={styles.badgeMeta}>
          {badge.sportSlug ? (SPORT_LABEL[badge.sportSlug] ?? badge.sportSlug) : '🌐 Global'}
        </Text>
        <Text style={styles.badgeMeta}>
          {badge.unlockCount} débloqué{badge.unlockCount > 1 ? 's' : ''}
        </Text>
        {!badge.isActive && (
          <View style={styles.inactiveBadge}>
            <Text style={styles.inactiveBadgeText}>INACTIF</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Badges</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('AdminBadgeEdit', { mode: 'create' })}
            style={styles.addBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.addBtnText}>＋</Text>
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filtersBar}
          contentContainerStyle={styles.filtersContent}
        >
          {RARITY_ORDER.map(r => {
            const active = filterRarity === r;
            return (
              <TouchableOpacity
                key={r}
                style={[styles.chip, active && { backgroundColor: 'rgba(34,211,238,0.12)', borderColor: '#22D3EE' }]}
                onPress={() => setFilterRarity(active ? null : r)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, active && { color: '#22D3EE' }]}>{RARITY_LABEL[r]}</Text>
              </TouchableOpacity>
            );
          })}
          {sports.map(s => {
            const active = filterSport === s;
            return (
              <TouchableOpacity
                key={s}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setFilterSport(active ? null : s)}
                activeOpacity={0.7}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {SPORT_LABEL[s] ?? s}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading ? (
          <ActivityIndicator color="#22D3EE" style={{ marginTop: 48 }} />
        ) : (
          <ScrollView
            contentContainerStyle={styles.list}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => { setRefreshing(true); load(); }}
                tintColor="#22D3EE"
              />
            }
          >
            {filtered.length === 0 ? (
              <Text style={styles.emptyText}>Aucun badge</Text>
            ) : (
              filtered.map(renderBadgeCard)
            )}

            {/* Section Différé V2 */}
            {deferredBadges.length > 0 && (
              <View style={styles.deferredSection}>
                <TouchableOpacity
                  style={styles.deferredHeader}
                  onPress={() => setShowDeferred(v => !v)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.deferredTitle}>
                    🟦 Différé V2 ({deferredBadges.length})
                  </Text>
                  <Text style={styles.deferredChevron}>{showDeferred ? '▲' : '▼'}</Text>
                </TouchableOpacity>
                {showDeferred && (
                  <View style={styles.deferredList}>
                    {deferredBadges.map(renderBadgeCard)}
                  </View>
                )}
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#0F172A' },
  header:           { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  backBtn:          { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:        { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:            { color: '#E2E8F0', fontSize: 18, fontWeight: '700' },
  addBtn:           { width: 36, height: 36, borderRadius: 18, backgroundColor: '#22D3EE', alignItems: 'center', justifyContent: 'center' },
  addBtnText:       { color: '#0F172A', fontSize: 22, fontWeight: '900', lineHeight: 26 },

  filtersBar:       { maxHeight: 48, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)' },
  filtersContent:   { paddingHorizontal: 16, paddingVertical: 8, gap: 8, alignItems: 'center' },
  chip:             { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' },
  chipActive:       { backgroundColor: 'rgba(34,211,238,0.12)', borderColor: '#22D3EE' },
  chipText:         { fontSize: 12, fontWeight: '700', color: '#94A3B8' },
  chipTextActive:   { color: '#22D3EE' },

  list:             { padding: 16, gap: 12, paddingBottom: 40 },
  emptyText:        { color: '#64748B', textAlign: 'center', marginTop: 40, fontSize: 14 },

  badgeCard:        { backgroundColor: '#1E293B', borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  badgeCardInactive:{ opacity: 0.55 },
  badgeHeader:      { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badgeName:        { flex: 1, color: '#E2E8F0', fontSize: 15, fontWeight: '800' },
  rarityChip:       { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  rarityChipText:   { fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  badgeDesc:        { color: '#94A3B8', fontSize: 12, lineHeight: 18 },
  badgeFooter:      { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badgeMeta:        { color: '#64748B', fontSize: 11, fontWeight: '600' },
  inactiveBadge:    { marginLeft: 'auto', backgroundColor: 'rgba(248,113,113,0.15)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  inactiveBadgeText:{ color: '#F87171', fontSize: 9, fontWeight: '900' },

  deferredSection:  { marginTop: 24, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)', paddingTop: 12 },
  deferredHeader:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  deferredTitle:    { color: '#60A5FA', fontSize: 14, fontWeight: '700' },
  deferredChevron:  { color: '#60A5FA', fontSize: 12 },
  deferredList:     { gap: 12, marginTop: 8 },
});

export default AdminBadgesScreen;
