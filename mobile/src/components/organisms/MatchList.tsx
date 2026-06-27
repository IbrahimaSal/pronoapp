import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import { EmptyState } from '../molecules/EmptyState';
import { MatchCard, MatchStatus } from '../molecules/MatchCard';
import { SectionHeader } from '../molecules/SectionHeader';

interface MatchItem {
  id:           string;
  homeTeam:     string;
  awayTeam:     string;
  homeScore?:   number | null;
  awayScore?:   number | null;
  status:       MatchStatus;
  period?:      string | null;
  competition?: string;
  matchday?:    number | string;
  scheduledAt?: string;
}

interface MatchListProps {
  matches:      MatchItem[];
  loading?:     boolean;
  emptyLabel?:  string;
  onPressMatch: (item: MatchItem) => void;
  sectionBy?:   'matchday' | 'date' | 'none';
}

type Section   = { key: string; label: string; items: MatchItem[] };
type ListItem  = { type: 'header'; section: Section } | { type: 'match'; item: MatchItem };

const groupBy = (matches: MatchItem[], by: 'matchday' | 'date' | 'none'): Section[] => {
  if (by === 'none') return [{ key: 'all', label: '', items: matches }];

  const map = new Map<string, MatchItem[]>();
  for (const m of matches) {
    const key = by === 'matchday'
      ? (m.matchday != null ? String(m.matchday) : '—')
      : m.scheduledAt
        ? new Date(m.scheduledAt).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
        : '—';
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(m);
  }

  return Array.from(map.entries()).map(([key, items]) => ({
    key,
    label: by === 'matchday' ? `Journée ${key}` : key,
    items,
  }));
};

export const MatchList: React.FC<MatchListProps> = ({
  matches, loading, emptyLabel = 'Aucun match', onPressMatch, sectionBy = 'none',
}) => {
  const data = useMemo<ListItem[]>(() => {
    const sections = groupBy(matches, sectionBy);
    return sections.flatMap(section => [
      ...(sectionBy !== 'none' ? [{ type: 'header' as const, section }] : []),
      ...section.items.map(item => ({ type: 'match' as const, item })),
    ]);
  }, [matches, sectionBy]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  if (!matches.length) {
    return <EmptyState icon="🏟️" title={emptyLabel} />;
  }

  return (
    <FlatList
      data={data}
      keyExtractor={(item, i) => item.type === 'header' ? `hdr-${item.section.key}` : `match-${item.item.id}-${i}`}
      renderItem={({ item }) =>
        item.type === 'header'
          ? <SectionHeader label={item.section.label} />
          : <MatchCard
              homeTeam={item.item.homeTeam}
              awayTeam={item.item.awayTeam}
              homeScore={item.item.homeScore}
              awayScore={item.item.awayScore}
              status={item.item.status}
              period={item.item.period}
              competition={item.item.competition}
              onPress={() => onPressMatch(item.item)}
            />
      }
      contentContainerStyle={styles.list}
      showsVerticalScrollIndicator={false}
    />
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxl },
  list:   { paddingHorizontal: spacing.md, paddingBottom: spacing.xxl },
});
