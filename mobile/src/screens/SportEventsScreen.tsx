import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AppState,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { AppStatus, AppStateEvent } from '../types/app-state';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService, CompetitionSummary } from '../services/events.service';
import { translateCompetition } from '@matchflair/i18n';
import { predictionsService } from '../services/predictions.service';
import { liveService } from '../services/live.service';
import type { LiveScore } from '../services/live.service';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { CompetitionMatchesByDate } from '../components/organisms/CompetitionMatchesByDate';
import { BackButton } from '../components/atoms';
import { PredictionInfo } from '../components/molecules/FixtureMatchCard';

const SAFE_EDGES = ['top'] as const;

function competitionStatusLabel(comp: CompetitionSummary, liveCount: number): { label: string; color: string } {
  if (liveCount > 0) return { label: 'EN COURS', color: colors.red };
  if (comp.scheduledCount > 0) return { label: 'EN COURS', color: colors.green };
  if (comp.finishedCount > 0)   return { label: 'TERMINÉE', color: colors.t3 };
  return { label: 'À VENIR', color: colors.cyan };
}

// ─── Screen ──────────────────────────────────────────────────────────────────

const SportEventsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { sportId, sportName, sportIcon } = route.params;

  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [selectedCompetition, setSelectedCompetition] = useState<CompetitionSummary | null>(null);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [liveScores, setLiveScores] = useState<Map<string, LiveScore>>(new Map());
  const [predictions, setPredictions] = useState<Record<string, PredictionInfo | null>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const liveCount = useMemo(
    () => events.filter(e => e.status === 'LIVE' || liveScores.has(e.id)).length,
    [events, liveScores],
  );

  const eventsWithLive = useMemo<EventDetail[]>(() => events.map(e => {
    const s = liveScores.get(e.id);
    if (!s) return e;
    return {
      ...e,
      status: 'LIVE' as const,
      homeScore: parseInt(s.homeScore, 10),
      awayScore: parseInt(s.awayScore, 10),
      minute: s.minute ? (parseInt(s.minute, 10) || null) : null,
      period: s.period ?? null,
    };
  }), [events, liveScores]);

  const fetchPronoStatuses = useCallback(async (evts: EventDetail[]) => {
    const ids = evts.map(e => e.id);
    if (ids.length === 0) return;
    const map = await predictionsService.getMyPredictionsForEvents(ids).catch(() => ({} as Record<string, { prediction: Record<string, any> }>));
    const next: Record<string, PredictionInfo | null> = {};
    for (const id of ids) {
      next[id] = map[id] ? { prediction: map[id].prediction, pointsEarned: map[id].pointsEarned ?? null, pointsLive: map[id].pointsLive ?? null } : null;
    }
    setPredictions(next);
  }, []);

  const handleQuickSubmit = useCallback(async (eventId: string, prediction: { homeScore: number; awayScore: number }) => {
    const sent = await predictionsService.submitQuickPrediction(eventId, prediction);
    setPredictions(prev => ({ ...prev, [eventId]: { prediction: sent } }));
  }, []);

  const loadEventsForCompetition = useCallback(async (competitionId: string) => {
    setLoadingEvents(true);
    try {
      const data = await eventsService.getEvents({ competitionId });
      setEvents(data);
      fetchPronoStatuses(data);
      const liveData = await liveService.getLiveEvents().catch(() => []);
      setLiveScores(new Map(
        liveData.filter(l => l.liveScore != null).map(l => [l.id, l.liveScore!])
      ));
    } catch {
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  }, [fetchPronoStatuses]);

  const loadCompetitions = useCallback(async () => {
    try {
      const data = await eventsService.getCompetitions(sportId);
      setCompetitions(data);
      if (data.length > 0) {
        setSelectedCompetition(data[0]);
        await loadEventsForCompetition(data[0].id);
      }
    } catch {
      setCompetitions([]);
    } finally {
      setLoading(false);
    }
  }, [sportId, loadEventsForCompetition]);

  useEffect(() => {
    loadCompetitions();
  }, [loadCompetitions]);

  useEffect(() => {
    const liveEvts = events.filter(e => e.status === 'LIVE').slice(0, 5);
    if (liveEvts.length === 0) return;

    const teardowns = liveEvts.map(evt =>
      liveService.subscribeToMatch(
        evt.id,
        (score: LiveScore) => {
          setLiveScores(prev => {
            const next = new Map(prev);
            next.set(evt.id, score);
            return next;
          });
        },
        (event: string) => {
          if (event === 'MATCH_FINISHED' && selectedCompetition) {
            loadEventsForCompetition(selectedCompetition.id);
          }
        },
      )
    );

    return () => {
      liveEvts.forEach(evt => liveService.unsubscribeFromMatch(evt.id));
      teardowns.forEach(fn => fn());
    };
  }, [events, selectedCompetition, loadEventsForCompetition]);

  useFocusEffect(
    useCallback(() => {
      if (events.length > 0) fetchPronoStatuses(events);
    }, [events, fetchPronoStatuses]),
  );

  useEffect(() => {
    const sub = AppState.addEventListener(AppStateEvent.Change, (state) => {
      if (state === AppStatus.Active && selectedCompetition) {
        loadEventsForCompetition(selectedCompetition.id);
      }
    });
    return () => sub.remove();
  }, [selectedCompetition, loadEventsForCompetition]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const data = await eventsService.getCompetitions(sportId);
      setCompetitions(data);
      const compToLoad = selectedCompetition
        ? (data.find((c) => c.id === selectedCompetition.id) ?? data[0])
        : data[0];
      if (compToLoad) {
        setSelectedCompetition(compToLoad);
        await loadEventsForCompetition(compToLoad.id);
      }
    } catch {
      // keep state
    } finally {
      setRefreshing(false);
    }
  }, [sportId, selectedCompetition, loadEventsForCompetition]);

  const handleSelectCompetition = (comp: CompetitionSummary) => {
    setSelectedCompetition(comp);
    loadEventsForCompetition(comp.id);
  };

  // Stat triple : total / joués / à venir (live inclus dans le total — sinon le compteur fluctue pendant les matchs en cours)
  const total      = selectedCompetition ? selectedCompetition.finishedCount + selectedCompetition.scheduledCount + liveCount : 0;
  const compStatus = selectedCompetition ? competitionStatusLabel(selectedCompetition, liveCount) : null;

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
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerIcon}>{sportIcon}</Text>
        <Text style={styles.headerTitle}>{sportName}</Text>
      </View>

      {competitions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyTitle}>Aucune compétition active</Text>
          <Text style={styles.emptySubtitle}>
            Aucune compétition {sportName} n'est suivie pour le moment
          </Text>
        </View>
      ) : (
        <>
          {/* Competition selector */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.compTabsContainer}
            contentContainerStyle={styles.compTabsContent}
          >
            {competitions.map((comp) => (
              <TouchableOpacity
                key={comp.id}
                style={[styles.compTab, selectedCompetition?.id === comp.id && styles.compTabActive]}
                onPress={() => handleSelectCompetition(comp)}
                activeOpacity={0.7}
              >
                <Text style={[styles.compTabText, selectedCompetition?.id === comp.id && styles.compTabTextActive]}>
                  {translateCompetition(comp.name)}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Competition info header */}
          {selectedCompetition && compStatus && (
            <View style={styles.compHeader}>
              <Text style={styles.compHeaderTitle} numberOfLines={1}>{selectedCompetition.name}</Text>
              <View style={styles.compHeaderRow}>
                <Text style={styles.compHeaderStats}>
                  {total} matchs · {selectedCompetition.finishedCount} joués · {selectedCompetition.scheduledCount} à venir
                </Text>
                <View style={[styles.compStatusBadge, { backgroundColor: `${compStatus.color}22` }]}>
                  <Text style={[styles.compStatusBadgeText, { color: compStatus.color }]}>{compStatus.label}</Text>
                </View>
              </View>
            </View>
          )}

          <CompetitionMatchesByDate
            events={eventsWithLive}
            predictions={predictions}
            loading={loadingEvents}
            refreshing={refreshing}
            onRefresh={onRefresh}
            onMatchPress={(event) => navigation.navigate('EventDetail', { eventId: event.id })}
            onQuickSubmit={handleQuickSubmit}
          />
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  flex:             { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
  centered:         { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },

  header:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerIcon:  { fontSize: 24 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: colors.t1 },

  // Competition tabs
  compTabsContainer: { maxHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.border },
  compTabsContent:   { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  compTab:           { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: colors.border },
  compTabActive:     { backgroundColor: colors.cyan },
  compTabText:       { fontSize: 13, fontWeight: '700', color: colors.t2 },
  compTabTextActive: { color: colors.bg },

  // Competition info header card
  compHeader:        { marginHorizontal: spacing.lg, marginTop: spacing.md, padding: spacing.md, backgroundColor: colors.s3, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, gap: spacing.xs },
  compHeaderTitle:   { fontSize: 16, fontWeight: '700', color: colors.t1 },
  compHeaderRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  compHeaderStats:   { flex: 1, fontSize: 12, color: colors.t2 },
  compStatusBadge:   { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm },
  compStatusBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },

  emptyState:    { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon:     { fontSize: 48, marginBottom: spacing.md },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: spacing.sm },
  emptySubtitle: { fontSize: 14, color: colors.t2, textAlign: 'center' },
});

export default SportEventsScreen;
