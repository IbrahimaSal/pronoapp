import React, { useState, useEffect, useCallback } from 'react';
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
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService, CompetitionSummary } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import type { EventDetail } from '../types/event.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamLogo } from '../components/atoms/TeamLogo';
import { EventQuickForm } from '../components/molecules/EventQuickForm';

const SAFE_EDGES = ['top'] as const;

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'À venir',
  LIVE:      'LIVE',
  FINISHED:  'Terminé',
  CANCELLED: 'Annulé',
  POSTPONED: 'Reporté',
};

// ─── Screen ───────────────────────────────────────────────────────────────────

const SportEventsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { sportId, sportName, sportIcon } = route.params;

  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [selectedCompetition, setSelectedCompetition] = useState<CompetitionSummary | null>(null);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [pronoMap, setPronoMap] = useState<Record<string, boolean>>({});
  const [predictionDataMap, setPredictionDataMap] = useState<Record<string, Record<string, any>>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const fetchPronoStatuses = useCallback(async (evts: EventDetail[]) => {
    const scheduledIds = evts
      .filter((e) => e.status === 'SCHEDULED')
      .map((e) => e.id);
    if (scheduledIds.length === 0) return;
    const result = await predictionsService.getMyPredictionsForEvents(scheduledIds).catch(() => ({}));
    const nextBool: Record<string, boolean> = {};
    const nextData: Record<string, Record<string, any>> = {};
    for (const id of scheduledIds) {
      nextBool[id] = id in result;
      if (id in result) nextData[id] = result[id].prediction ?? {};
    }
    setPronoMap(nextBool);
    setPredictionDataMap(nextData);
  }, []);

  const loadEventsForCompetition = useCallback(async (competitionId: string) => {
    setLoadingEvents(true);
    try {
      const data = await eventsService.getEvents({ competitionId });
      setEvents(data);
      fetchPronoStatuses(data);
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

  useFocusEffect(
    useCallback(() => {
      if (events.length > 0) fetchPronoStatuses(events);
    }, [events, fetchPronoStatuses]),
  );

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
        const evts = await eventsService.getEvents({ competitionId: compToLoad.id });
        setEvents(evts);
        fetchPronoStatuses(evts);
      }
    } catch {
      // keep current state
    } finally {
      setRefreshing(false);
    }
  }, [sportId, selectedCompetition, fetchPronoStatuses]);

  const handleSelectCompetition = (comp: CompetitionSummary) => {
    setSelectedCompetition(comp);
    loadEventsForCompetition(comp.id);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleQuickSubmit = async (eventId: string, prediction: Record<string, any>) => {
    await predictionsService.createPrediction(eventId, prediction as any);
    setPronoMap((prev) => ({ ...prev, [eventId]: true }));
    setPredictionDataMap((prev) => ({ ...prev, [eventId]: prediction }));
  };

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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.tabsContainer}
            contentContainerStyle={styles.tabsContent}
          >
            {competitions.map((comp) => (
              <TouchableOpacity
                key={comp.id}
                style={[styles.tab, selectedCompetition?.id === comp.id && styles.tabActive]}
                onPress={() => handleSelectCompetition(comp)}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabText, selectedCompetition?.id === comp.id && styles.tabTextActive]}>
                  {comp.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {loadingEvents ? (
            <View style={styles.centered}>
              <ActivityIndicator size="large" color={colors.cyan} />
            </View>
          ) : (
            <ScrollView
              style={styles.flex}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />
              }
            >
              {events.length === 0 ? (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyIcon}>📅</Text>
                  <Text style={styles.emptyTitle}>Aucun match</Text>
                  <Text style={styles.emptySubtitle}>
                    Aucun match disponible pour cette compétition
                  </Text>
                </View>
              ) : (
                events.map((event) => {
                  const now = new Date();
                  const hasProno  = pronoMap[event.id] === true;
                  const canPredict = event.status === 'SCHEDULED' && new Date(event.startsAt) > now;
                  const existing   = predictionDataMap[event.id];

                  return (
                    <View key={event.id} style={styles.eventCard}>
                      <View style={styles.eventHeader}>
                        <Text style={styles.eventRound}>
                          {event.matchday ? `J${event.matchday}` : (event.round ?? '')}
                        </Text>
                        <Text style={styles.eventTime}>{formatDate(event.startsAt)}</Text>
                        <View style={[
                          styles.statusBadge,
                          event.status === 'FINISHED' && styles.statusFinished,
                          event.status === 'LIVE' && styles.statusLive,
                        ]}>
                          <Text style={[
                            styles.statusText,
                            event.status === 'LIVE' && styles.statusTextLive,
                            event.status === 'FINISHED' && styles.statusTextFinished,
                          ]}>
                            {event.status === 'LIVE' && event.period === 'PAUSED'
                              ? `MT ${event.homeScore ?? 0}-${event.awayScore ?? 0}`
                              : event.status === 'LIVE' && event.minute != null
                                ? `${event.minute}'`
                                : STATUS_LABELS[event.status] ?? event.status}
                          </Text>
                        </View>
                        {hasProno && (
                          <View style={styles.pronoBadge}>
                            <Text style={styles.pronoBadgeText}>✅ Modifiable</Text>
                          </View>
                        )}
                        {(event.status === 'LIVE' || event.status === 'FINISHED') && (
                          <TouchableOpacity
                            onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.detailIcon}>ℹ️</Text>
                          </TouchableOpacity>
                        )}
                      </View>

                      <View style={styles.teamsRow}>
                        <View style={styles.teamCell}>
                          <TeamLogo logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} size={28} />
                          <Text style={styles.teamName} numberOfLines={1}>{event.homeCompetitor.name}</Text>
                        </View>
                        {event.homeScore != null && event.awayScore != null ? (
                          <View style={styles.scoreBadge}>
                            <Text style={styles.scoreText}>
                              {event.homeScore} – {event.awayScore}
                            </Text>
                          </View>
                        ) : (
                          <Text style={styles.vsText}>VS</Text>
                        )}
                        <View style={[styles.teamCell, styles.teamCellRight]}>
                          <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
                            {event.awayCompetitor.name}
                          </Text>
                          <TeamLogo logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} size={28} />
                        </View>
                      </View>

                      {canPredict && (
                        <EventQuickForm
                          key={`${event.id}-${hasProno}`}
                          event={event}
                          existing={existing}
                          onSubmit={handleQuickSubmit}
                          onFullForm={() => navigation.navigate('PredictionForm', {
                            eventId:       event.id,
                            sportSlug:     event.sportSlug,
                            homeTeam:      event.homeCompetitor.name,
                            awayTeam:      event.awayCompetitor.name,
                            startsAt:      event.startsAt,
                            competitionId: event.competition?.id,
                          })}
                        />
                      )}
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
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
  backBtn:     { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:   { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerIcon:  { fontSize: 24 },
  headerTitle: { fontSize: 22, fontWeight: '900', color: colors.t1 },

  tabsContainer: { maxHeight: 48, borderBottomWidth: 1, borderBottomColor: colors.border },
  tabsContent:   { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  tab:           { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderRadius: radius.full, backgroundColor: colors.border },
  tabActive:     { backgroundColor: colors.cyan },
  tabText:       { fontSize: 13, fontWeight: '700', color: colors.t2 },
  tabTextActive: { color: colors.bg },

  scrollContent: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },

  emptyState:    { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon:     { fontSize: 48, marginBottom: spacing.md },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: spacing.sm },
  emptySubtitle: { fontSize: 14, color: colors.t2, textAlign: 'center' },

  eventCard:   { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, gap: spacing.md },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  detailIcon:  { fontSize: 14 },
  eventRound:  { fontSize: 12, fontWeight: '700', color: colors.cyan },
  eventTime:   { fontSize: 12, color: colors.t2 },

  statusBadge:        { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.border },
  statusFinished:     { backgroundColor: colors.greenDim },
  statusLive:         { backgroundColor: colors.redDim },
  statusText:         { fontSize: 10, fontWeight: '700', color: colors.t2 },
  statusTextLive:     { color: colors.red },
  statusTextFinished: { color: colors.green },

  pronoBadge:     { paddingHorizontal: 7, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  pronoBadgeText: { fontSize: 10, fontWeight: '700', color: colors.cyan },

  teamsRow:      { flexDirection: 'row', alignItems: 'center' },
  teamCell:      { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  teamCellRight: { justifyContent: 'flex-end' },
  teamName:      { flex: 1, fontSize: 15, fontWeight: '700', color: colors.t1 },
  teamNameRight: { textAlign: 'right' },
  vsText:        { fontSize: 12, fontWeight: '900', color: colors.t3, marginHorizontal: spacing.md },
  scoreBadge:    { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder, marginHorizontal: spacing.md },
  scoreText:     { fontSize: 15, fontWeight: '900', color: colors.cyan },
});

export default SportEventsScreen;
