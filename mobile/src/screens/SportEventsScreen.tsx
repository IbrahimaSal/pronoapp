import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService, CompetitionSummary } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import type { EventDetail } from '../types/event.types';

const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: 'À venir',
  LIVE: 'LIVE',
  FINISHED: 'Terminé',
  CANCELLED: 'Annulé',
  POSTPONED: 'Reporté',
};

const SportEventsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { sportId, sportName, sportIcon } = route.params;

  const [competitions, setCompetitions] = useState<CompetitionSummary[]>([]);
  const [selectedCompetition, setSelectedCompetition] = useState<CompetitionSummary | null>(null);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [pronoMap, setPronoMap] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingEvents, setLoadingEvents] = useState(false);

  const fetchPronoStatuses = useCallback(async (evts: EventDetail[]) => {
    const scheduledIds = evts
      .filter((e) => e.status === 'SCHEDULED')
      .map((e) => e.id);
    if (scheduledIds.length === 0) return;
    const map = await predictionsService.getMyPredictionsForEvents(scheduledIds).catch(() => ({}));
    const next: Record<string, boolean> = {};
    for (const id of scheduledIds) {
      next[id] = id in map;
    }
    setPronoMap(next);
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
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
                  style={[
                    styles.tab,
                    selectedCompetition?.id === comp.id && styles.tabActive,
                  ]}
                  onPress={() => handleSelectCompetition(comp)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.tabText,
                      selectedCompetition?.id === comp.id && styles.tabTextActive,
                    ]}
                  >
                    {comp.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {loadingEvents ? (
              <View style={styles.centered}>
                <ActivityIndicator size="large" color="#22D3EE" />
              </View>
            ) : (
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22D3EE" />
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
                    const hasProno = pronoMap[event.id] === true;
                    const canPredict = event.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();
                    return (
                      <TouchableOpacity
                        key={event.id}
                        style={styles.eventCard}
                        onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                        activeOpacity={0.7}
                      >
                        <View style={styles.eventHeader}>
                          <Text style={styles.eventRound}>
                            {event.matchday ? `J${event.matchday}` : (event.round ?? '')}
                          </Text>
                          <Text style={styles.eventTime}>{formatDate(event.startsAt)}</Text>
                          <View
                            style={[
                              styles.statusBadge,
                              event.status === 'FINISHED' && styles.statusFinished,
                              event.status === 'LIVE' && styles.statusLive,
                            ]}
                          >
                            <Text style={styles.statusText}>
                              {STATUS_LABELS[event.status] ?? event.status}
                            </Text>
                          </View>
                          {hasProno && (
                            <View style={styles.pronoBadge}>
                              <Text style={styles.pronoBadgeText}>✅ Pronostiqué</Text>
                            </View>
                          )}
                          {(event.status === 'LIVE' || event.status === 'FINISHED') && (
                            <Text style={styles.detailIcon}>ℹ️</Text>
                          )}
                        </View>

                        <View style={styles.teamsRow}>
                          <Text style={styles.teamName} numberOfLines={1}>
                            {event.homeCompetitor.name}
                          </Text>
                          {event.homeScore != null && event.awayScore != null ? (
                            <View style={styles.scoreBadge}>
                              <Text style={styles.scoreText}>
                                {event.homeScore} – {event.awayScore}
                              </Text>
                            </View>
                          ) : (
                            <Text style={styles.vsText}>VS</Text>
                          )}
                          <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
                            {event.awayCompetitor.name}
                          </Text>
                        </View>

                        {canPredict && !hasProno && (
                          <TouchableOpacity
                            style={styles.pronoBtn}
                            onPress={() => navigation.navigate('PredictionForm', {
                              eventId: event.id,
                              sportSlug: event.sportSlug,
                              homeTeam: event.homeCompetitor.name,
                              awayTeam: event.awayCompetitor.name,
                              startsAt: event.startsAt,
                            })}
                            activeOpacity={0.7}
                          >
                            <Text style={styles.pronoBtnText}>🎯 Pronostiquer</Text>
                          </TouchableOpacity>
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>
            )}
          </>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#0F172A' },
  safeArea:         { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' },
  centered:         { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },
  header:           { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton:       { padding: 8 },
  backText:         { fontSize: 24, color: '#FFFFFF' },
  headerIcon:       { fontSize: 28 },
  headerTitle:      { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  tabsContainer:    { maxHeight: 48 },
  tabsContent:      { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  tab:              { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)' },
  tabActive:        { backgroundColor: '#22D3EE' },
  tabText:          { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  tabTextActive:    { color: '#FFFFFF' },
  scrollView:       { flex: 1 },
  scrollContent:    { padding: 16, gap: 12 },
  emptyState:       { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon:        { fontSize: 48, marginBottom: 12 },
  emptyTitle:       { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 6 },
  emptySubtitle:    { fontSize: 14, color: 'rgba(255,255,255,0.5)', textAlign: 'center' },
  eventCard:        { backgroundColor: 'rgba(30,41,59,0.9)', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', gap: 10 },
  eventHeader:      { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  detailIcon:       { fontSize: 14 },
  eventRound:       { fontSize: 12, fontWeight: '700', color: '#22D3EE' },
  eventTime:        { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statusBadge:      { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)' },
  statusFinished:   { backgroundColor: 'rgba(16,185,129,0.2)' },
  statusLive:       { backgroundColor: 'rgba(239,68,68,0.2)' },
  statusText:       { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  pronoBadge:       { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: 'rgba(34,197,94,0.15)', borderWidth: 1, borderColor: 'rgba(34,197,94,0.3)' },
  pronoBadgeText:   { fontSize: 10, fontWeight: '700', color: '#22C55E' },
  teamsRow:         { flexDirection: 'row', alignItems: 'center' },
  teamName:         { flex: 1, fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  teamNameRight:    { textAlign: 'right' },
  vsText:           { fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.4)', marginHorizontal: 12 },
  scoreBadge:       { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: '#22D3EE', marginHorizontal: 10 },
  scoreText:        { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  pronoBtn:         { borderRadius: 10, paddingVertical: 8, alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.07)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  pronoBtnText:     { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.7)' },
});

export default SportEventsScreen;
