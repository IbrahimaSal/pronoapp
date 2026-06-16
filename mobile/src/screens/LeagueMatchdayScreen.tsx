import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import { liveService } from '../services/live.service';
import { predictionsService } from '../services/predictions.service';
import type { EventPredictionStatus } from '../services/predictions.service';
import type { League, LeagueCompetition } from '../types/league.types';
import type { EventDetail } from '../types/event.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamLogo } from '../components/atoms/TeamLogo';
import { EventQuickForm } from '../components/molecules/EventQuickForm';

// ── Types ──────────────────────────────────────────────────────────────────────

type RootStackParamList = {
  LeagueMatchday: { leagueId: string; leagueName: string };
  LeagueDetail:   { leagueId: string };
  EventDetail:    { eventId: string };
  PredictionForm: { eventId: string; sportSlug: string; homeTeam: string; awayTeam: string; startsAt: string };
};

interface MatchdayGroup {
  key: string;
  label: string;
  events: EventDetail[];
  hasLive: boolean;
  isNext: boolean;
}

const SAFE_EDGES = ['top'] as const;

const SPORT_COLORS: Record<string, string> = {
  football:   colors.blue,
  basketball: colors.orange,
  tennis:     colors.green,
};

const SPORT_ICONS: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
};

// ── Helpers ────────────────────────────────────────────────────────────────────

const getRelativeTime = (dateStr: string): string => {
  const diff = new Date(dateStr).getTime() - Date.now();
  if (diff < 0) return 'En cours';
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (h < 1) return `${Math.floor(diff / 60000)} min`;
  if (h < 24) return `${h}h`;
  if (d === 1) return 'Demain';
  return `${d}j`;
};

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
};

const formatTime = (dateStr: string): string =>
  new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

const groupByDay = (events: EventDetail[]): MatchdayGroup[] => {
  const map = new Map<string, EventDetail[]>();

  for (const e of events) {
    const d = new Date(e.startsAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }

  const groups: MatchdayGroup[] = [...map.entries()].map(([key, evts]) => {
    evts.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
    const [y, m, d] = key.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const label = date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    const now = Date.now();
    const hasLive = evts.some(e =>
      e.status === 'LIVE' ||
      (e.status === 'SCHEDULED' && new Date(e.startsAt).getTime() <= now)
    );
    return { key, label, events: evts, hasLive, isNext: false };
  });

  groups.sort((a, b) => {
    if (a.hasLive && !b.hasLive) return -1;
    if (!a.hasLive && b.hasLive) return 1;
    return a.key.localeCompare(b.key);
  });

  const now = Date.now();
  for (const g of groups) {
    if (g.hasLive || g.events.some(e => new Date(e.startsAt).getTime() > now)) {
      g.isNext = true;
      break;
    }
  }

  return groups;
};

// ── Event card ─────────────────────────────────────────────────────────────────

const EventCard: React.FC<{
  event: EventDetail;
  liveScore?: Record<string, string>;
  predictionStatus?: EventPredictionStatus | null;
  onPress: () => void;
  onQuickSubmit: (eventId: string, prediction: Record<string, any>) => Promise<void>;
  onFullForm: () => void;
}> = ({ event, liveScore, predictionStatus, onPress, onQuickSubmit, onFullForm }) => {
  const sportSlug = event.sportSlug || 'football';
  const accentColor = SPORT_COLORS[sportSlug] || colors.blue;
  const icon = SPORT_ICONS[sportSlug] || '🏅';
  const now = Date.now();
  const hasStarted = new Date(event.startsAt).getTime() <= now;
  const isLive = event.status === 'LIVE' || (event.status === 'SCHEDULED' && hasStarted);
  const isFinished = event.status === 'FINISHED';
  const hasProno = predictionStatus != null;
  const dbResult = event.result as any;
  const result = liveScore
    ? { homeScore: liveScore.homeScore, awayScore: liveScore.awayScore }
    : dbResult;
  const hasScore = result?.homeScore != null;

  const isScheduledFuture = event.status === 'SCHEDULED' && !hasStarted;

  const cardBorderColor = isLive
    ? colors.red
    : isFinished
    ? colors.borderL
    : isScheduledFuture && hasProno
    ? colors.green
    : isScheduledFuture && !hasProno
    ? colors.orange
    : colors.borderL;

  const cardBg = isScheduledFuture && hasProno
    ? 'rgba(34,197,94,0.07)'
    : colors.s3;

  return (
    <View style={[styles.eventCard, { borderLeftColor: cardBorderColor, backgroundColor: cardBg }]}>
      {/* Header: icon + date + état badge + nav detail */}
      <TouchableOpacity style={styles.eventTop} onPress={onPress} activeOpacity={0.7}>
        <View style={[styles.sportBadge, { backgroundColor: isLive ? colors.redDim : `${accentColor}22` }]}>
          <Text style={styles.sportBadgeIcon}>{icon}</Text>
          {isLive && <Text style={[styles.liveDotText, { color: colors.red }]}>● LIVE</Text>}
        </View>
        <Text style={[styles.eventTime, isLive && styles.eventTimeLive]}>
          {isLive ? 'EN DIRECT' : isFinished ? 'Terminé' : `${formatDate(event.startsAt)} · ${formatTime(event.startsAt)}`}
        </Text>
        {isScheduledFuture && hasProno && (
          <View style={styles.headerBadgeProno}>
            <Text style={styles.headerBadgePronoText}>✓ Pronostiqué</Text>
          </View>
        )}
        {isScheduledFuture && !hasProno && (
          <View style={styles.headerBadgeDispo}>
            <Text style={styles.headerBadgeDispoText}>⭐ Disponible</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Teams — horizontal layout (size 28, même que commit original) */}
      <View style={styles.teamsRow}>
        <View style={styles.teamCell}>
          <TeamLogo logoUrl={event.homeCompetitor?.logoUrl} name={event.homeCompetitor?.name || 'A'} size={28} />
          <Text style={styles.teamName} numberOfLines={1}>{event.homeCompetitor?.name || 'Équipe A'}</Text>
        </View>

        <View style={[
          styles.scoreBox,
          isLive     && styles.scoreBoxLive,
          isFinished && styles.scoreBoxFinished,
          !hasScore  && styles.scoreBoxVS,
        ]}>
          {hasScore ? (
            <Text style={[styles.scoreText, isLive && styles.scoreTextLive]}>
              {result.homeScore} – {result.awayScore}
            </Text>
          ) : (
            <Text style={styles.vsText}>VS</Text>
          )}
        </View>

        <View style={[styles.teamCell, styles.teamCellRight]}>
          <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
            {event.awayCompetitor?.name || 'Équipe B'}
          </Text>
          <TeamLogo logoUrl={event.awayCompetitor?.logoUrl} name={event.awayCompetitor?.name || 'B'} size={28} />
        </View>
      </View>

      {/* Quick predict form */}
      {isScheduledFuture && (
        <View style={styles.formWrapper}>
          <EventQuickForm
            key={`${event.id}-${hasProno}`}
            event={event}
            existing={predictionStatus?.prediction ?? undefined}
            onSubmit={onQuickSubmit}
            onFullForm={onFullForm}
          />
        </View>
      )}
    </View>
  );
};

// ── Main Screen ────────────────────────────────────────────────────────────────

const LeagueMatchdayScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<any>();
  const { leagueId, leagueName } = route.params as { leagueId: string; leagueName: string };

  const [league, setLeague]             = useState<League | null>(null);
  const [allEvents, setAllEvents]       = useState<EventDetail[]>([]);
  const [groups, setGroups]             = useState<MatchdayGroup[]>([]);
  const [selectedMatchday, setSelected] = useState<string | null>(null);
  const [liveScores, setLiveScores]     = useState<Map<string, Record<string, string>>>(new Map());
  const [pronoMap, setPronoMap]         = useState<Record<string, EventPredictionStatus | null>>({});
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const tabScrollRef = useRef<ScrollView>(null);

  const loadData = useCallback(async () => {
    try {
      const leagueData = await leaguesService.getLeagueDetail(leagueId);
      setLeague(leagueData);

      const competitions = leagueData.competitions ?? [];
      if (competitions.length === 0) {
        setGroups([]);
        setAllEvents([]);
        return;
      }

      const eventsArrays = await Promise.all(
        competitions.flatMap((lc: LeagueCompetition) => [
          eventsService.getEvents({ competitionId: lc.competitionId, status: 'SCHEDULED' }).catch(() => [] as EventDetail[]),
          eventsService.getEvents({ competitionId: lc.competitionId, status: 'LIVE'      }).catch(() => [] as EventDetail[]),
        ])
      );

      const oneDayAgo = Date.now() - 24 * 3600 * 1000;
      const seen = new Set<string>();
      const leagueEvents: EventDetail[] = [];
      for (const batch of eventsArrays) {
        for (const e of batch) {
          if (e.status === 'SCHEDULED' && new Date(e.startsAt).getTime() < oneDayAgo) continue;
          if (!seen.has(e.id)) { seen.add(e.id); leagueEvents.push(e); }
        }
      }
      leagueEvents.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

      const liveData = await liveService.getLiveEvents().catch(() => []);
      const liveScoreMap = new Map(
        liveData
          .filter(l => l.liveScore && Object.keys(l.liveScore).length > 0)
          .map(l => [l.id, l.liveScore as Record<string, string>])
      );
      setLiveScores(liveScoreMap);

      const newGroups = groupByDay(leagueEvents);
      setGroups(newGroups);
      setAllEvents(leagueEvents);

      const scheduledIds = leagueEvents.filter((e) => e.status === 'SCHEDULED').map((e) => e.id);
      if (scheduledIds.length > 0) {
        predictionsService.getMyPredictionsForEvents(scheduledIds)
          .then((map) => {
            const next: Record<string, EventPredictionStatus | null> = {};
            for (const id of scheduledIds) next[id] = map[id] ?? null;
            setPronoMap(next);
          })
          .catch(() => {});
      }

      const auto = newGroups.find(g => g.hasLive) ?? newGroups.find(g => g.isNext) ?? newGroups[0];
      if (auto) setSelected(auto.key);
    } catch (err) {
      console.error('LeagueMatchday load error', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [leagueId]);

  useEffect(() => { loadData(); }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      const scheduledIds = allEvents.filter((e) => e.status === 'SCHEDULED').map((e) => e.id);
      if (scheduledIds.length === 0) return;
      predictionsService.getMyPredictionsForEvents(scheduledIds)
        .then((map) => {
          const next: Record<string, EventPredictionStatus | null> = {};
          for (const id of scheduledIds) next[id] = map[id] ?? null;
          setPronoMap(next);
        })
        .catch(() => {});
    }, [allEvents]),
  );

  const handleQuickSubmit = useCallback(async (eventId: string, prediction: Record<string, any>) => {
    await predictionsService.createPrediction(eventId, prediction as any);
    setPronoMap((prev) => ({
      ...prev,
      [eventId]: { prediction, submittedAt: new Date().toISOString() },
    }));
  }, []);

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const selectedGroup = useMemo(
    () => groups.find(g => g.key === selectedMatchday),
    [groups, selectedMatchday],
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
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
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{leagueName} · Matchday</Text>
          {league && (
            <Text style={styles.headerSubtitle}>
              {(league.competitions ?? []).length} compétition{(league.competitions ?? []).length > 1 ? 's' : ''}
            </Text>
          )}
        </View>
        <TouchableOpacity
          style={styles.rankButton}
          onPress={() => navigation.navigate('LeagueDetail', { leagueId })}
          activeOpacity={0.7}
        >
          <Text style={styles.rankButtonText}>🏆 Classement</Text>
        </TouchableOpacity>
      </View>

      {groups.length > 0 ? (
        <>
          <ScrollView
            ref={tabScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsBar}
            contentContainerStyle={styles.tabsContent}
          >
            {groups.map(g => {
              const isActive = g.key === selectedMatchday;
              const [y, mo, d] = g.key.split('-').map(Number);
              const date = new Date(y, mo - 1, d);
              const weekday = date.toLocaleDateString('fr-FR', { weekday: 'short' })
                .replace('.', '').toUpperCase();
              const dayNum = String(d);
              const month = date.toLocaleDateString('fr-FR', { month: 'short' })
                .replace('.', '').toUpperCase();
              return (
                <TouchableOpacity
                  key={g.key}
                  style={[styles.tab, isActive && styles.tabActive, g.hasLive && styles.tabLive]}
                  onPress={() => setSelected(g.key)}
                  activeOpacity={0.7}
                >
                  {g.hasLive && <View style={styles.tabLiveDot} />}
                  <Text style={[styles.tabWeekday, isActive && styles.tabWeekdayActive, g.hasLive && styles.tabTextLive]}>
                    {weekday}
                  </Text>
                  <Text style={[styles.tabDayNum, isActive && styles.tabDayNumActive, g.hasLive && styles.tabTextLive]}>
                    {dayNum}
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

          <FlatList
            data={selectedGroup?.events ?? []}
            keyExtractor={e => e.id}
            style={styles.flex}
            contentContainerStyle={styles.eventsList}
            keyboardShouldPersistTaps="handled"
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyIcon}>📅</Text>
                <Text style={styles.emptyText}>Aucun match pour cette journée</Text>
              </View>
            }
            renderItem={({ item }) => (
              <EventCard
                event={item}
                liveScore={liveScores.get(item.id)}
                predictionStatus={pronoMap[item.id]}
                onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
                onQuickSubmit={handleQuickSubmit}
                onFullForm={() => navigation.navigate('PredictionForm', {
                  eventId:       item.id,
                  sportSlug:     item.sportSlug,
                  homeTeam:      item.homeCompetitor?.name || '',
                  awayTeam:      item.awayCompetitor?.name || '',
                  startsAt:      item.startsAt,
                  competitionId: item.competition?.id,
                })}
              />
            )}
          />
        </>
      ) : (
        <View style={styles.noMatchesContainer}>
          <Text style={styles.emptyIcon}>🗓️</Text>
          <Text style={styles.noMatchesTitle}>Aucun match à venir</Text>
          <Text style={styles.noMatchesSubtitle}>
            Les prochains matchs de tes compétitions apparaîtront ici
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  flex:             { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },

  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  backBtn:     { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:   { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerCenter:    { flex: 1 },
  headerTitle:     { fontSize: 18, fontWeight: '800', color: colors.t1 },
  headerSubtitle:  { fontSize: 11, color: colors.t3, marginTop: 1 },
  rankButton:      { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.border, borderWidth: 1, borderColor: colors.borderL },
  rankButtonText:  { fontSize: 11, fontWeight: '700', color: colors.t1 },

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

  eventsList: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },

  eventCard:   { backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderLeftWidth: 4, borderColor: colors.border },
  eventTop:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 14, paddingTop: spacing.md, paddingBottom: spacing.xs },
  sportBadge:  { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm },
  sportBadgeIcon: { fontSize: 13 },
  liveDotText:    { fontSize: 11, fontWeight: '800' },
  eventTime:      { flex: 1, fontSize: 12, color: colors.t2, fontWeight: '600' },
  eventTimeLive:  { color: colors.red, fontWeight: '800' },

  headerBadgeProno:     { backgroundColor: colors.greenDim, borderWidth: 1, borderColor: colors.greenBorder, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  headerBadgePronoText: { fontSize: 11, fontWeight: '700', color: colors.green },
  headerBadgeDispo:     { backgroundColor: colors.orangeDim, borderWidth: 1, borderColor: colors.orangeBorder, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 3 },
  headerBadgeDispoText: { fontSize: 11, fontWeight: '700', color: colors.orange },

  teamsRow:        { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 14, gap: spacing.sm },
  teamCell:        { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  teamCellRight:   { justifyContent: 'flex-end' },
  teamName:        { flex: 1, fontSize: 15, fontWeight: '800', color: colors.t1 },
  teamNameRight:   { textAlign: 'right' },
  scoreBox:        { minWidth: 52, height: 34, borderRadius: radius.md, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.border, paddingHorizontal: spacing.sm },
  scoreBoxLive:    { backgroundColor: colors.redDim, borderWidth: 1, borderColor: colors.redBorder },
  scoreBoxFinished:{ backgroundColor: colors.greenDim },
  scoreBoxVS:      { backgroundColor: colors.border },
  scoreText:       { fontSize: 15, fontWeight: '900', color: colors.t1 },
  scoreTextLive:   { color: colors.red },
  vsText:          { fontSize: 12, fontWeight: '700', color: colors.t3 },

  formWrapper:     { paddingHorizontal: 14, paddingBottom: spacing.md },

  emptyState:          { alignItems: 'center', paddingVertical: 40, gap: spacing.sm },
  emptyIcon:           { fontSize: 36 },
  emptyText:           { fontSize: 14, color: colors.t2 },
  noMatchesContainer:  { flex: 1, justifyContent: 'center', alignItems: 'center', gap: spacing.md, padding: spacing.xxl },
  noMatchesTitle:      { fontSize: 18, fontWeight: '800', color: colors.t1 },
  noMatchesSubtitle:   { fontSize: 14, color: colors.t2, textAlign: 'center' },
});

export default LeagueMatchdayScreen;
