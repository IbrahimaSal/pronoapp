import React, { useEffect, useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { apiService } from '../services/api.service';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const SAFE_EDGES = ['top'] as const;

type BadgeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';

interface BadgeItem {
  id: string;
  name: string;
  description: string;
  rarity: BadgeRarity;
  sportId: string | null;
  unlocked: boolean;
  unlockedAt: string | null;
  recentlyUnlocked: boolean;
  isV1Visible: boolean;
}

const RARITY_CONFIG: Record<BadgeRarity, { label: string; color: string; bg: string; icon: string }> = {
  COMMON:    { label: 'Commun',     color: colors.t2,     bg: colors.border,    icon: '⭐' },
  RARE:      { label: 'Rare',       color: colors.cyan,   bg: colors.cyanDim,   icon: '💎' },
  EPIC:      { label: 'Épique',     color: colors.purple, bg: colors.purpleDim, icon: '🔮' },
  LEGENDARY: { label: 'Légendaire', color: colors.gold,   bg: 'rgba(251,191,36,0.12)', icon: '👑' },
};

const RARITY_ORDER: BadgeRarity[] = ['LEGENDARY', 'EPIC', 'RARE', 'COMMON'];
const SPORT_LABELS: Record<string, string> = {
  football: '⚽ Football',
};

const sportLabel = (slug: string) =>
  SPORT_LABELS[slug] ?? slug.charAt(0).toUpperCase() + slug.slice(1);

const BadgesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();

  const [badges, setBadges] = useState<BadgeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<'mine' | 'all'>('all');
  const [filterRarity, setFilterRarity] = useState<BadgeRarity | null>(null);
  const [filterSport, setFilterSport] = useState<string | null>(null);

  const load = async () => {
    try {
      const data = await apiService.get<BadgeItem[]>('/api/gamification/badges');
      setBadges(data.filter(b => b.isV1Visible));
    } catch {
      // keep state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    let list = tab === 'mine' ? badges.filter(b => b.unlocked) : badges;
    if (filterRarity) list = list.filter(b => b.rarity === filterRarity);
    if (filterSport) list = list.filter(b => b.sportId === filterSport || (!filterSport && !b.sportId));
    return [...list].sort((a, b) => {
      const ra = RARITY_ORDER.indexOf(a.rarity);
      const rb = RARITY_ORDER.indexOf(b.rarity);
      if (ra !== rb) return ra - rb;
      if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
  }, [badges, tab, filterRarity, filterSport]);

  const sports = useMemo(() => {
    const set = new Set(badges.map(b => b.sportId).filter(Boolean) as string[]);
    return [...set];
  }, [badges]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Badges</Text>
        <Text style={styles.headerCount}>{badges.filter(b => b.unlocked).length}/{badges.length}</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {(['all', 'mine'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
            activeOpacity={0.7}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === 'all' ? 'Tous les badges' : 'Mes badges'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersBar}
        contentContainerStyle={styles.filtersContent}
      >
        {RARITY_ORDER.map(r => {
          const cfg = RARITY_CONFIG[r];
          const active = filterRarity === r;
          return (
            <TouchableOpacity
              key={r}
              style={[styles.chip, active && { backgroundColor: cfg.bg, borderColor: cfg.color }]}
              onPress={() => setFilterRarity(active ? null : r)}
              activeOpacity={0.7}
            >
              <Text style={[styles.chipText, active && { color: cfg.color }]}>
                {cfg.icon} {cfg.label}
              </Text>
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
                {sportLabel(s)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.cyan} />}
        showsVerticalScrollIndicator={false}
      >
        {filtered.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🏅</Text>
            <Text style={styles.emptyText}>Aucun badge dans cette catégorie</Text>
          </View>
        ) : (
          filtered.map(badge => {
            const cfg = RARITY_CONFIG[badge.rarity];
            const locked = !badge.unlocked;
            return (
              <View
                key={badge.id}
                style={[
                  styles.badgeCard,
                  locked && styles.badgeCardLocked,
                  badge.recentlyUnlocked && styles.badgeCardNew,
                ]}
              >
                <View style={[styles.badgeIcon, { backgroundColor: locked ? colors.border : cfg.bg }]}>
                  <Text style={styles.badgeIconText}>{locked ? '🔒' : cfg.icon}</Text>
                </View>
                <View style={styles.badgeInfo}>
                  <View style={styles.badgeNameRow}>
                    <Text style={[styles.badgeName, locked && styles.textDim]}>{badge.name}</Text>
                    {badge.recentlyUnlocked && (
                      <View style={styles.newBadge}>
                        <Text style={styles.newBadgeText}>NEW</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.badgeDesc, locked && styles.textDim]} numberOfLines={2}>
                    {badge.description}
                  </Text>
                  <View style={[styles.rarityChip, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.rarityChipText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },

  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn:     { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:   { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '900', color: colors.t1 },
  headerCount: { fontSize: 13, fontWeight: '700', color: colors.cyan },

  tabs:        { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.border },
  tab:         { flex: 1, paddingVertical: 12, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabActive:   { borderBottomColor: colors.cyan },
  tabText:     { fontSize: 14, fontWeight: '700', color: colors.t3 },
  tabTextActive:{ color: colors.cyan },

  filtersBar:    { flexGrow: 0, flexShrink: 0, borderBottomWidth: 1, borderBottomColor: colors.border },
  filtersContent:{ paddingHorizontal: spacing.lg, paddingVertical: 10, gap: spacing.sm, alignItems: 'center' },
  chip:          { minHeight: 32, paddingHorizontal: spacing.md, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderL, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  chipActive:    { backgroundColor: colors.cyanDim, borderColor: colors.cyan },
  chipText:      { ...typography.caption, fontWeight: '700', color: colors.t2, lineHeight: 16, includeFontPadding: false, textAlignVertical: 'center' },
  chipTextActive:{ color: colors.cyan },

  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },

  badgeCard:       { flexDirection: 'row', gap: spacing.md, backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  badgeCardLocked: { opacity: 0.5 },
  badgeCardNew:    { borderColor: colors.gold, backgroundColor: 'rgba(251,191,36,0.06)' },

  badgeIcon:     { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  badgeIconText: { fontSize: 24 },

  badgeInfo:    { flex: 1, gap: 4 },
  badgeNameRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badgeName:    { fontSize: 16, fontWeight: '800', color: colors.t1 },
  badgeDesc:    { ...typography.caption, color: colors.t2 },
  textDim:      { color: colors.t3 },

  rarityChip:     { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm, marginTop: 2 },
  rarityChipText: { fontSize: 10, fontWeight: '800' },

  newBadge:     { backgroundColor: colors.gold, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm },
  newBadgeText: { fontSize: 9, fontWeight: '900', color: colors.bg },

  empty:     { alignItems: 'center', paddingTop: 60, gap: spacing.md },
  emptyIcon: { fontSize: 48 },
  emptyText: { ...typography.body, color: colors.t3 },
});

export default BadgesScreen;
