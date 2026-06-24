import React, { useMemo, useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { FixtureMatchCard, PredictionInfo } from '../molecules/FixtureMatchCard';
import type { EventDetail } from '../../types/event.types';

interface DateGroup {
  key: string;
  events: EventDetail[];
  hasLive: boolean;
}

function buildDateGroups(events: EventDetail[]): DateGroup[] {
  const map = new Map<string, EventDetail[]>();
  for (const e of events) {
    const d = new Date(e.startsAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }
  const groups: DateGroup[] = [...map.entries()].map(([key, evts]) => {
    evts.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    return { key, events: evts, hasLive: evts.some(e => e.status === 'LIVE') };
  });
  groups.sort((a, b) => a.key.localeCompare(b.key));
  return groups;
}

function pickInitialKey(groups: DateGroup[]): string | null {
  if (groups.length === 0) return null;
  // Priorité au jour avec un match LIVE
  const live = groups.find(g => g.hasLive);
  if (live) return live.key;
  // Sinon : jour le plus proche d'aujourd'hui (distance absolue minimale)
  const today = new Date();
  const todayMs = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  let best = groups[0];
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const g of groups) {
    const [y, m, d] = g.key.split('-').map(Number);
    const diff = Math.abs(new Date(y, m - 1, d).getTime() - todayMs);
    if (diff < bestDiff) { bestDiff = diff; best = g; }
  }
  return best.key;
}

interface Props {
  events: EventDetail[];
  predictions?: Record<string, PredictionInfo | null>;
  loading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onMatchPress?: (event: EventDetail) => void;
  onQuickSubmit?: (eventId: string, prediction: Record<string, any>) => Promise<void>;
  onFullForm?: (event: EventDetail) => void;
}

export const CompetitionMatchesByDate: React.FC<Props> = ({
  events, predictions, loading, refreshing, onRefresh, onMatchPress, onQuickSubmit, onFullForm,
}) => {
  const groups = useMemo(() => buildDateGroups(events), [events]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const tabsRef = useRef<ScrollView>(null);
  // Largeur d'un tab + gap (cf styles : width 64 + gap spacing.sm=8)
  const TAB_WIDTH = 72;

  useEffect(() => {
    if (selectedKey == null || !groups.find(g => g.key === selectedKey)) {
      setSelectedKey(pickInitialKey(groups));
    }
  }, [groups, selectedKey]);

  // Auto-scroll horizontal vers le tab actif (centré dans la viewport)
  useEffect(() => {
    if (!selectedKey || groups.length === 0) return;
    const index = groups.findIndex(g => g.key === selectedKey);
    if (index < 0) return;
    // Centre approximatif : décale de quelques tabs vers la gauche
    const offsetX = Math.max(0, index * TAB_WIDTH - 2 * TAB_WIDTH);
    // setTimeout pour attendre que le ScrollView soit rendu
    const t = setTimeout(() => tabsRef.current?.scrollTo({ x: offsetX, animated: true }), 50);
    return () => clearTimeout(t);
  }, [selectedKey, groups]);

  const selectedGroup = useMemo(
    () => groups.find(g => g.key === selectedKey) ?? null,
    [groups, selectedKey],
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  if (groups.length === 0) {
    return (
      <View style={styles.centered}>
        <Text style={styles.emptyIcon}>📅</Text>
        <Text style={styles.emptyTitle}>Aucun match</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        ref={tabsRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.tabsBar}
        contentContainerStyle={styles.tabsContent}
      >
        {groups.map(g => {
          const isActive = g.key === selectedKey;
          const [y, mo, d] = g.key.split('-').map(Number);
          const date = new Date(y, mo - 1, d);
          const weekday = date.toLocaleDateString('fr-FR', { weekday: 'short' })
            .replace('.', '').toUpperCase();
          const month = date.toLocaleDateString('fr-FR', { month: 'short' })
            .replace('.', '').toUpperCase();
          return (
            <TouchableOpacity
              key={g.key}
              style={[styles.tab, isActive && styles.tabActive, g.hasLive && styles.tabLive]}
              onPress={() => setSelectedKey(g.key)}
              activeOpacity={0.7}
            >
              {g.hasLive && <View style={styles.tabLiveDot} />}
              <Text style={[styles.tabWeekday, isActive && styles.tabWeekdayActive, g.hasLive && styles.tabTextLive]}>
                {weekday}
              </Text>
              <Text style={[styles.tabDayNum, isActive && styles.tabDayNumActive, g.hasLive && styles.tabTextLive]}>
                {d}
              </Text>
              <Text style={[styles.tabMonth, isActive && styles.tabWeekdayActive, g.hasLive && styles.tabTextLive]}>
                {month}
              </Text>
              <View style={[styles.tabCountBadge, isActive && styles.tabCountBadgeActive]}>
                <Text style={[styles.tabCountText, isActive && styles.tabCountTextActive]}>
                  {g.events.length}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh
            ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />
            : undefined
        }
      >
        {selectedGroup && selectedGroup.events.map(event => (
          <FixtureMatchCard
            key={event.id}
            event={event}
            prediction={predictions?.[event.id] ?? null}
            onPress={onMatchPress ? () => onMatchPress(event) : undefined}
            onQuickSubmit={onQuickSubmit}
            onFullForm={onFullForm ? () => onFullForm(event) : undefined}
          />
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  centered:    { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },
  emptyIcon:   { fontSize: 48, marginBottom: 12 },
  emptyTitle:  { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: 6 },

  // Styles repris EXACTEMENT de LeagueMatchdayScreen pour cohérence visuelle
  tabsBar:     { maxHeight: 120, borderBottomWidth: 1, borderBottomColor: colors.border },
  tabsContent: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.sm, alignItems: 'center' },

  tab:            { width: 64, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 4, borderRadius: radius.lg, backgroundColor: colors.border, borderWidth: 1.5, borderColor: 'transparent', gap: 2 },
  tabActive:      { backgroundColor: colors.cyan, borderColor: colors.cyan },
  tabLive:        { borderColor: colors.red },

  tabLiveDot:     { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.red, position: 'absolute', top: 6, right: 6 },
  tabTextLive:    { color: colors.red },

  tabWeekday:       { fontSize: 10, fontWeight: '700', color: colors.t3, letterSpacing: 0.5 },
  tabWeekdayActive: { color: 'rgba(8,12,18,0.6)' },
  tabDayNum:        { fontSize: 24, fontWeight: '900', color: colors.t1, lineHeight: 28 },
  tabDayNumActive:  { color: colors.bg },
  tabMonth:         { fontSize: 10, fontWeight: '700', color: colors.t3, letterSpacing: 0.5 },

  tabCountBadge:       { marginTop: 2, minWidth: 22, height: 18, borderRadius: 9, backgroundColor: colors.s2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  tabCountBadgeActive: { backgroundColor: 'rgba(8,12,18,0.25)' },
  tabCountText:        { fontSize: 10, fontWeight: '800', color: colors.t2 },
  tabCountTextActive:  { color: colors.bg },

  listContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
});
