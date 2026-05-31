import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { liveService, LiveEventDto } from '../services/live.service';
import { BottomNav } from '../components/organisms/BottomNav';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

type RootStackParamList = {
  Live: undefined;
  EventDetail: { eventId: string };
  Dashboard: undefined;
  Leaderboard: undefined;
  MyLeagues: undefined;
  Results: undefined;
  Profile: undefined;
};

type LiveNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Live'>;

const SPORTS = [
  { slug: 'all',        label: 'Tous',       icon: '🏅' },
  { slug: 'football',   label: 'Football',   icon: '⚽' },
  { slug: 'basketball', label: 'Basketball', icon: '🏀' },
  { slug: 'tennis',     label: 'Tennis',     icon: '🎾' },
];

const sportColors: Record<string, string> = {
  football:   colors.blue,
  basketball: colors.orange,
  tennis:     colors.green,
};

const SPORT_ICON: Record<string, string> = Object.fromEntries(
  SPORTS.filter(s => s.slug !== 'all').map(s => [s.slug, s.icon]),
);

const SAFE_EDGES = ['top', 'left', 'right'] as const;

interface CompetitionGroup {
  id: string;
  name: string;
  sportSlug: string;
  matches: LiveEventDto[];
}

// ─── Vue matchs d'une compétition ─────────────────────────────────────────────

const CompetitionView: React.FC<{
  group: CompetitionGroup;
  onBack: () => void;
  onMatchPress: (eventId: string) => void;
}> = ({ group, onBack, onMatchPress }) => {
  const accentColor = sportColors[group.sportSlug] || colors.blue;

  return (
    <View style={styles.flex}>
      <View style={styles.compHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={styles.flex}>
          <Text style={styles.compHeaderName} numberOfLines={1}>{group.name}</Text>
          <Text style={styles.compHeaderSub}>
            {group.matches.length} match{group.matches.length !== 1 ? 's' : ''} en direct
          </Text>
        </View>
        <View style={[styles.compSportBadge, { backgroundColor: `${accentColor}22` }]}>
          <Text style={styles.compSportIcon}>{SPORT_ICON[group.sportSlug] ?? '🏅'}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {group.matches.map((event) => {
          const hs = event.liveScore?.homeScore ?? '0';
          const as_ = event.liveScore?.awayScore ?? '0';
          const minute = event.liveScore?.minute;
          const period = event.liveScore?.period;
          const timeLabel = minute ? `${minute}'` : (period ?? 'LIVE');

          return (
            <TouchableOpacity
              key={event.id}
              style={styles.matchCard}
              onPress={() => onMatchPress(event.id)}
              activeOpacity={0.7}
            >
              <View style={[styles.accentLine, { backgroundColor: accentColor }]} />

              <View style={styles.matchCardHeader}>
                <View style={styles.liveBadge}>
                  <View style={styles.liveBadgeDot} />
                  <Text style={styles.liveBadgeText}>LIVE {timeLabel}</Text>
                </View>
                <Text style={styles.detailIcon}>ℹ️</Text>
              </View>

              <View style={styles.teamsRow}>
                <Text style={styles.teamName} numberOfLines={1}>{event.homeCompetitor.name}</Text>
                <View style={[styles.scoreBox, { borderColor: accentColor }]}>
                  <Text style={[styles.scoreText, { color: accentColor }]}>
                    {hs} – {as_}
                  </Text>
                </View>
                <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
                  {event.awayCompetitor.name}
                </Text>
              </View>
              {event.sportSlug === 'tennis' && (event.sets?.length ?? 0) > 0 && (
                <Text style={[styles.setsRow, { color: accentColor }]}>
                  {event.sets!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ─── Vue principale ───────────────────────────────────────────────────────────

const LiveScreen: React.FC = () => {
  const navigation = useNavigation<LiveNavigationProp>();
  const [events, setEvents] = useState<LiveEventDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSport, setSelectedSport] = useState('all');
  const [selectedCompetitionId, setSelectedCompetitionId] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      const sport = selectedSport === 'all' ? undefined : selectedSport;
      const data = await liveService.getLiveEvents(sport);
      setEvents(data);
    } catch {
      // keep current state
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSport]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadEvents();
      intervalRef.current = setInterval(loadEvents, 30000);
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current);
      };
    }, [loadEvents]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const filteredEvents = useMemo(
    () => selectedSport === 'all' ? events : events.filter(e => e.sportSlug === selectedSport),
    [events, selectedSport],
  );

  const competitionGroups = useMemo<CompetitionGroup[]>(
    () => Object.values(
      filteredEvents.reduce<Record<string, CompetitionGroup>>((acc, event) => {
        const key = event.competition.id;
        if (!acc[key]) {
          acc[key] = { id: key, name: event.competition.name, sportSlug: event.sportSlug, matches: [] };
        }
        acc[key].matches.push(event);
        return acc;
      }, {}),
    ),
    [filteredEvents],
  );

  const selectedGroup = selectedCompetitionId
    ? competitionGroups.find(g => g.id === selectedCompetitionId) ?? null
    : null;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.red} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={SAFE_EDGES}>
      {selectedGroup ? (
        <CompetitionView
          group={selectedGroup}
          onBack={() => setSelectedCompetitionId(null)}
          onMatchPress={id => navigation.navigate('EventDetail', { eventId: id })}
        />
      ) : (
        <>
          <View style={styles.header}>
            <View style={styles.headerTitleRow}>
              <View style={styles.liveDot} />
              <Text style={styles.headerTitle}>En Direct</Text>
            </View>
            <Text style={styles.headerSub}>
              {filteredEvents.length} match{filteredEvents.length !== 1 ? 's' : ''} en cours
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsContainer}
            contentContainerStyle={styles.tabsContent}
          >
            {SPORTS.map(s => (
              <TouchableOpacity
                key={s.slug}
                style={[styles.chip, selectedSport === s.slug && styles.chipActive]}
                onPress={() => { setSelectedSport(s.slug); setSelectedCompetitionId(null); }}
                activeOpacity={0.7}
              >
                <Text style={styles.chipIcon}>{s.icon}</Text>
                <Text style={[styles.chipLabel, selectedSport === s.slug && styles.chipLabelActive]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.red} />
            }
          >
            {competitionGroups.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📡</Text>
                <Text style={styles.emptyTitle}>Aucun match en direct</Text>
                <Text style={styles.emptySubtitle}>
                  Les matchs en cours apparaîtront ici automatiquement
                </Text>
              </View>
            ) : (
              competitionGroups.map(group => {
                const accentColor = sportColors[group.sportSlug] || colors.blue;
                return (
                  <TouchableOpacity
                    key={group.id}
                    style={styles.competitionCard}
                    onPress={() => setSelectedCompetitionId(group.id)}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.accentLine, { backgroundColor: accentColor }]} />
                    <View style={styles.competitionCardInner}>
                      <View style={[styles.sportIconBadge, { backgroundColor: `${accentColor}22` }]}>
                        <Text style={styles.sportIconText}>{SPORT_ICON[group.sportSlug] ?? '🏅'}</Text>
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.competitionCardName} numberOfLines={1}>{group.name}</Text>
                        <Text style={[styles.competitionCardCount, { color: accentColor }]}>
                          {group.matches.length} match{group.matches.length !== 1 ? 's' : ''} en direct
                        </Text>
                      </View>
                      <Text style={styles.chevron}>›</Text>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </>
      )}

      <BottomNav
        activeRoute="Live"
        onNavigate={route => navigation.navigate(route as never)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  flex:             { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },

  header:         { paddingHorizontal: spacing.xl, paddingTop: spacing.xxl, paddingBottom: spacing.lg },
  headerTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  liveDot:        { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.red },
  headerTitle:    { fontSize: 28, fontWeight: '900', color: colors.t1 },
  headerSub:      { fontSize: 14, color: colors.t2 },

  tabsContainer: { maxHeight: 56 },
  tabsContent:   { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  chip:           { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.full, backgroundColor: colors.border, borderWidth: 1, borderColor: colors.transparent },
  chipActive:     { backgroundColor: colors.redDim, borderColor: colors.red },
  chipIcon:       { fontSize: 16 },
  chipLabel:      { fontSize: 13, fontWeight: '700', color: colors.t2 },
  chipLabelActive:{ color: colors.red },

  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: 10 },

  emptyState:    { alignItems: 'center', paddingTop: 80 },
  emptyIcon:     { fontSize: 48, marginBottom: 16 },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: colors.t2, textAlign: 'center' },

  competitionCard:      { backgroundColor: colors.s3, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  competitionCardInner: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: 14, marginTop: 3 },
  sportIconBadge:       { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  sportIconText:        { fontSize: 22 },
  competitionCardName:  { fontSize: 15, fontWeight: '700', color: colors.t1, marginBottom: 3 },
  competitionCardCount: { fontSize: 12, fontWeight: '600' },
  chevron:              { fontSize: 22, color: colors.t3, fontWeight: '300' },

  compHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  backBtn:        { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:      { fontSize: 20, color: colors.t1, fontWeight: '700' },
  compHeaderName: { fontSize: 17, fontWeight: '800', color: colors.t1 },
  compHeaderSub:  { fontSize: 12, color: colors.t3, marginTop: 2 },
  compSportBadge: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  compSportIcon:  { fontSize: 20 },

  matchCard:       { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  accentLine:      { position: 'absolute', top: 0, left: 0, right: 0, height: 3, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  matchCardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, marginTop: 4 },
  detailIcon:      { fontSize: 14 },
  liveBadge:       { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.redDim, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 3, borderWidth: 1, borderColor: colors.redBorder },
  liveBadgeDot:    { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.red },
  liveBadgeText:   { fontSize: 10, fontWeight: '900', color: colors.red },

  teamsRow:      { flexDirection: 'row', alignItems: 'center', gap: 12 },
  teamName:      { flex: 1, fontSize: 15, fontWeight: '700', color: colors.t1 },
  teamNameRight: { textAlign: 'right' },
  setsRow:       { fontSize: 12, fontWeight: '600', marginTop: 6, textAlign: 'center', opacity: 0.85 },
  scoreBox:      { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 1.5, backgroundColor: colors.border },
  scoreText:     { fontSize: 18, fontWeight: '900' },
});

export default LiveScreen;
