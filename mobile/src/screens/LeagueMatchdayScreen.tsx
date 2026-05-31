import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import { liveService } from '../services/live.service';
import { predictionsService } from '../services/predictions.service';
import type { League, LeagueCompetition } from '../types/league.types';
import type { EventDetail } from '../types/event.types';

// ── Types ──────────────────────────────────────────────────────────────────────

type RootStackParamList = {
  LeagueMatchday: { leagueId: string; leagueName: string };
  LeagueDetail:   { leagueId: string };
  EventDetail:    { eventId: string };
  PredictionForm: { eventId: string; sportSlug: string; homeTeam: string; awayTeam: string; startsAt: string };
};

interface MatchdayGroup {
  key: string;     // e.g. "25" or "Australian Open"
  label: string;   // displayed in tab: "J25" or "Open AUS"
  events: EventDetail[];
  hasLive: boolean;
  isNext: boolean; // auto-selected tab
}

const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
};
const sportColors: Record<string, string> = {
  football: '#3B82F6', basketball: '#F97316', tennis: '#10B981',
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

/** Group events by matchday (football) or round (tennis/basketball) */
const groupByMatchday = (events: EventDetail[]): MatchdayGroup[] => {
  const map = new Map<string, EventDetail[]>();

  for (const e of events) {
    let key: string;
    if (e.matchday != null) {
      key = String(e.matchday);
    } else if (e.round) {
      key = e.round;
    } else {
      // Group by ISO week
      const d = new Date(e.startsAt);
      const week = Math.ceil((d.getDate() - d.getDay() + 1) / 7);
      key = `week-${d.getFullYear()}-${d.getMonth() + 1}-${week}`;
    }
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }

  const groups: MatchdayGroup[] = [...map.entries()].map(([key, evts]) => {
    // Sort events within group by date
    evts.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

    let label: string;
    const sample = evts[0];
    if (sample.matchday != null) {
      label = `J${sample.matchday}`;
    } else if (sample.round) {
      label = sample.round.length > 10 ? sample.round.slice(0, 10) + '…' : sample.round;
    } else {
      const d = new Date(sample.startsAt);
      label = d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    }

    const now = Date.now();
    const hasLive = evts.some(e =>
      e.status === 'LIVE' ||
      (e.status === 'SCHEDULED' && new Date(e.startsAt).getTime() <= now)
    );
    return { key, label, events: evts, hasLive, isNext: false };
  });

  // Sort: LIVE first, then by first event date
  groups.sort((a, b) => {
    if (a.hasLive && !b.hasLive) return -1;
    if (!a.hasLive && b.hasLive) return 1;
    return new Date(a.events[0].startsAt).getTime() - new Date(b.events[0].startsAt).getTime();
  });

  // Mark the "next" group (first with upcoming events)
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
  hasProno?: boolean;
  onPress: () => void;
  onPronostic: () => void;
}> = ({ event, liveScore, hasProno, onPress, onPronostic }) => {
  const sportSlug = event.sportSlug || 'football';
  const color = sportColors[sportSlug] || '#3B82F6';
  const icon  = sportIcons[sportSlug]  || '🏅';
  const now = Date.now();
  const hasStarted = new Date(event.startsAt).getTime() <= now;
  const isLive = event.status === 'LIVE' || (event.status === 'SCHEDULED' && hasStarted);
  const isFinished = event.status === 'FINISHED';
  // Score priority: Redis live score > DB result
  const dbResult = event.result as any;
  const result = liveScore
    ? { homeScore: liveScore.homeScore, awayScore: liveScore.awayScore }
    : dbResult;
  const hasScore = result?.homeScore != null;

  return (
    <TouchableOpacity style={styles.eventCard} onPress={onPress} activeOpacity={0.8}>
      <View style={[styles.eventAccent, { backgroundColor: isLive ? '#EF4444' : color }]} />

      {/* Sport + time */}
      <View style={styles.eventTop}>
        <View style={[styles.sportBadge, { backgroundColor: isLive ? 'rgba(239,68,68,0.15)' : `${color}22` }]}>
          <Text style={styles.sportBadgeIcon}>{icon}</Text>
          {isLive && <Text style={[styles.liveDot, { color: '#EF4444' }]}>● LIVE</Text>}
        </View>
        <Text style={[styles.eventTime, isLive && styles.eventTimeLive]}>
          {isLive ? 'EN DIRECT' : isFinished ? 'Terminé' : `${formatDate(event.startsAt)} · ${formatTime(event.startsAt)}`}
        </Text>
        {event.round && !event.matchday && (
          <Text style={styles.roundLabel} numberOfLines={1}>{event.round}</Text>
        )}
      </View>

      {/* Teams + score */}
      <View style={styles.teamsRow}>
        <Text style={styles.teamName} numberOfLines={2}>{event.homeCompetitor?.name || 'Équipe A'}</Text>

        <View style={[
          styles.scoreBox,
          isLive     && styles.scoreBoxLive,
          isFinished && styles.scoreBoxFinished,
          !hasScore  && styles.scoreBoxVS,
        ]}>
          {hasScore ? (
            <Text style={[styles.scoreText, isLive && styles.scoreTextLive]}>
              {result.homeScore} - {result.awayScore}
            </Text>
          ) : (
            <Text style={styles.vsText}>VS</Text>
          )}
        </View>

        <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={2}>
          {event.awayCompetitor?.name || 'Équipe B'}
        </Text>
      </View>

      {/* Footer: CTA */}
      {event.status === 'SCHEDULED' && !hasStarted && hasProno && (
        <View style={styles.pronoDoneBadge}>
          <Text style={styles.pronoDoneText}>✅ Pronostiqué</Text>
        </View>
      )}
      {event.status === 'SCHEDULED' && !hasStarted && !hasProno && (
        <TouchableOpacity
          style={[styles.pronoButton, { backgroundColor: color }]}
          onPress={onPronostic}
          activeOpacity={0.8}
        >
          <Text style={styles.pronoButtonText}>Pronostiquer</Text>
          <Text style={styles.pronoButtonTime}>{getRelativeTime(event.startsAt)}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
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
  const [pronoMap, setPronoMap]         = useState<Record<string, boolean>>({});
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
          // Skip clearly stale events (started > 24h ago and still SCHEDULED = definitely over)
          if (e.status === 'SCHEDULED' && new Date(e.startsAt).getTime() < oneDayAgo) continue;
          if (!seen.has(e.id)) { seen.add(e.id); leagueEvents.push(e); }
        }
      }
      leagueEvents.sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());

      // Fetch live scores from /api/events/live and build a score map by event ID
      const liveData = await liveService.getLiveEvents().catch(() => []);
      const liveScoreMap = new Map(
        liveData
          .filter(l => l.liveScore && Object.keys(l.liveScore).length > 0)
          .map(l => [l.id, l.liveScore as Record<string, string>])
      );
      setLiveScores(liveScoreMap);

      const newGroups = groupByMatchday(leagueEvents);
      setGroups(newGroups);
      setAllEvents(leagueEvents);

      const scheduledIds = leagueEvents.filter((e) => e.status === 'SCHEDULED').map((e) => e.id);
      if (scheduledIds.length > 0) {
        predictionsService.getMyPredictionsForEvents(scheduledIds)
          .then((map) => {
            const next: Record<string, boolean> = {};
            for (const id of scheduledIds) next[id] = id in map;
            setPronoMap(next);
          })
          .catch(() => {});
      }

      // Auto-select: LIVE > next > first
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
          const next: Record<string, boolean> = {};
          for (const id of scheduledIds) next[id] = id in map;
          setPronoMap(next);
        })
        .catch(() => {});
    }, [allEvents]),
  );

  const onRefresh = () => { setRefreshing(true); loadData(); };

  const selectedGroup = groups.find(g => g.key === selectedMatchday);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>{leagueName}</Text>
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

        {/* Matchday tabs */}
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
                return (
                  <TouchableOpacity
                    key={g.key}
                    style={[styles.tab, isActive && styles.tabActive, g.hasLive && styles.tabLive]}
                    onPress={() => setSelected(g.key)}
                    activeOpacity={0.7}
                  >
                    {g.hasLive && <Text style={styles.tabLiveDot}>●</Text>}
                    <Text style={[styles.tabLabel, isActive && styles.tabLabelActive, g.hasLive && styles.tabLabelLive]}>
                      {g.label}
                    </Text>
                    <Text style={[styles.tabCount, isActive && styles.tabCountActive]}>
                      {g.events.length}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Events list */}
            <FlatList
              data={selectedGroup?.events ?? []}
              keyExtractor={e => e.id}
              style={{ flex: 1 }}
              contentContainerStyle={styles.eventsList}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22D3EE" />}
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
                  hasProno={pronoMap[item.id] === true}
                  onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
                  onPronostic={() => navigation.navigate('PredictionForm', {
                    eventId:   item.id,
                    sportSlug: item.sportSlug,
                    homeTeam:  item.homeCompetitor?.name || '',
                    awayTeam:  item.awayCompetitor?.name || '',
                    startsAt:  item.startsAt,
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
    </View>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea:  { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 12, gap: 10,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  backButton: { padding: 6 },
  backArrow:  { fontSize: 26, color: '#FFFFFF' },
  headerCenter: { flex: 1 },
  headerTitle:    { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 1 },
  rankButton: {
    paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  rankButtonText: { fontSize: 11, fontWeight: '700', color: '#FFFFFF' },

  // Matchday tabs
  tabsBar:     { maxHeight: 56, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
  tabsContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center' },
  tab: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'transparent',
  },
  tabActive:  { backgroundColor: '#22D3EE', borderColor: '#22D3EE' },
  tabLive:    { borderColor: '#EF4444' },
  tabLiveDot: { fontSize: 8, color: '#EF4444' },
  tabLabel:   { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.55)' },
  tabLabelActive: { color: '#0F172A' },
  tabLabelLive:   { color: '#EF4444' },
  tabCount:   { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.3)', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 8 },
  tabCountActive: { color: 'rgba(15,23,42,0.7)', backgroundColor: 'rgba(15,23,42,0.2)' },

  // Events list
  eventsList: { padding: 16, gap: 12, paddingBottom: 40 },

  // Event card
  eventCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16, borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  eventAccent: { height: 3 },
  eventTop: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4,
  },
  sportBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6,
  },
  sportBadgeIcon: { fontSize: 13 },
  liveDot: { fontSize: 11, fontWeight: '800' },
  eventTime:     { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.45)', fontWeight: '600' },
  eventTimeLive: { color: '#EF4444', fontWeight: '800' },
  roundLabel: { fontSize: 10, color: 'rgba(255,255,255,0.3)', maxWidth: 80 },

  teamsRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 14, gap: 8,
  },
  teamName: { flex: 1, fontSize: 15, fontWeight: '800', color: '#FFFFFF', textAlign: 'left' },
  teamNameRight: { textAlign: 'right' },

  scoreBox: {
    minWidth: 52, height: 34, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 8,
  },
  scoreBoxLive:     { backgroundColor: 'rgba(239,68,68,0.2)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.5)' },
  scoreBoxFinished: { backgroundColor: 'rgba(16,185,129,0.15)' },
  scoreBoxVS:       { backgroundColor: 'rgba(255,255,255,0.06)' },
  scoreText:      { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  scoreTextLive:  { color: '#EF4444' },
  vsText:         { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.4)' },

  pronoButton: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
    marginHorizontal: 14, marginBottom: 12,
    paddingVertical: 10, borderRadius: 10,
  },
  pronoButtonText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  pronoButtonTime: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.7)' },
  pronoDoneBadge:  { marginHorizontal: 14, marginBottom: 12, paddingVertical: 8, borderRadius: 10, alignItems: 'center', backgroundColor: 'rgba(34,197,94,0.1)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.25)' },
  pronoDoneText:   { fontSize: 13, fontWeight: '700', color: '#22C55E' },

  // Empty states
  emptyState: { alignItems: 'center', paddingVertical: 40, gap: 8 },
  emptyIcon:  { fontSize: 36 },
  emptyText:  { fontSize: 14, color: 'rgba(255,255,255,0.4)' },
  noMatchesContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 32 },
  noMatchesTitle:    { fontSize: 18, fontWeight: '800', color: '#FFFFFF' },
  noMatchesSubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.4)', textAlign: 'center' },
});

export default LeagueMatchdayScreen;
