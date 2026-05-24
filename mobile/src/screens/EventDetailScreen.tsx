import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import { liveService, LiveScore } from '../services/live.service';
import type { EventDetail } from '../types/event.types';
import type { Prediction } from '../types/prediction.types';

const EventDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId } = route.params;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [myPrediction, setMyPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (event?.status === 'LIVE') {
      liveService.connect();
      unsubRef.current = liveService.subscribeToMatch(event.id, (score) => {
        setLiveScore(score);
      });
    }
    return () => {
      if (event?.status === 'LIVE') {
        liveService.unsubscribeFromMatch(event?.id ?? '');
      }
      unsubRef.current?.();
    };
  }, [event?.id, event?.status]);

  const loadData = async () => {
    try {
      const [eventData, predictions] = await Promise.all([
        eventsService.getEventDetail(eventId),
        predictionsService.getMyPredictions({ eventId }).catch(() => []),
      ]);
      setEvent(eventData);
      if (predictions.length > 0) {
        setMyPrediction(predictions[0]);
      }
    } catch (error) {
      console.error('Failed to load event:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const canPredict = event?.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();

  if (loading || !event) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
              <Text style={styles.backText}>{'←'}</Text>
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <Text style={styles.competitionName}>{event.competition.name}</Text>
              {event.season && <Text style={styles.seasonName}>{event.season.name}</Text>}
            </View>
          </View>

          {/* Match Card */}
          <View style={styles.matchCard}>
            <Text style={styles.matchDate}>{formatDate(event.startsAt)}</Text>

            <View style={styles.teamsContainer}>
              <View style={styles.team}>
                <View style={styles.teamLogo}>
                  <Text style={styles.teamInitial}>
                    {event.homeCompetitor.shortName ?? event.homeCompetitor.name.charAt(0)}
                  </Text>
                </View>
                <Text style={styles.teamName}>{event.homeCompetitor.name}</Text>
              </View>

              <View style={styles.vsContainer}>
                {event.status === 'LIVE' ? (
                  <View style={styles.liveScoreContainer}>
                    <Text style={styles.scoreText}>
                      {liveScore
                        ? `${liveScore.homeScore} - ${liveScore.awayScore}`
                        : (event.result
                          ? `${(event.result as any).homeScore ?? '-'} - ${(event.result as any).awayScore ?? '-'}`
                          : '- -')}
                    </Text>
                    <View style={styles.liveBadge}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveBadgeText}>
                        {liveScore?.minute
                          ? `LIVE ${liveScore.minute}'`
                          : liveScore?.period
                          ? `LIVE · ${liveScore.period}`
                          : 'LIVE'}
                      </Text>
                    </View>
                    {event.sportSlug === 'tennis' && (liveScore?.sets?.length ?? 0) > 0 && (
                      <Text style={styles.setsText}>
                        {liveScore!.sets!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                      </Text>
                    )}
                  </View>
                ) : event.result ? (
                  <View style={styles.liveScoreContainer}>
                    <Text style={styles.scoreText}>
                      {(event.result as any).homeScore ?? '-'} - {(event.result as any).awayScore ?? '-'}
                    </Text>
                    {event.sportSlug === 'tennis' && (event.scores?.length ?? 0) > 0 && (
                      <Text style={styles.setsText}>
                        {event.scores!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Text style={styles.vsText}>VS</Text>
                )}
              </View>

              <View style={styles.team}>
                <View style={styles.teamLogo}>
                  <Text style={styles.teamInitial}>
                    {event.awayCompetitor.shortName ?? event.awayCompetitor.name.charAt(0)}
                  </Text>
                </View>
                <Text style={styles.teamName}>{event.awayCompetitor.name}</Text>
              </View>
            </View>

            <View style={[styles.statusBadge, event.status === 'LIVE' && styles.statusLive]}>
              <Text style={styles.statusText}>{event.status}</Text>
            </View>
          </View>

          {/* Odds */}
          {event.odds && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cotes</Text>
              <View style={styles.oddsRow}>
                <View style={styles.oddCard}>
                  <Text style={styles.oddLabel}>{event.homeCompetitor.shortName ?? '1'}</Text>
                  <Text style={styles.oddValue}>{event.odds.homeWin}</Text>
                </View>
                {event.odds.draw != null && (
                  <View style={styles.oddCard}>
                    <Text style={styles.oddLabel}>Nul</Text>
                    <Text style={styles.oddValue}>{event.odds.draw}</Text>
                  </View>
                )}
                <View style={styles.oddCard}>
                  <Text style={styles.oddLabel}>{event.awayCompetitor.shortName ?? '2'}</Text>
                  <Text style={styles.oddValue}>{event.odds.awayWin}</Text>
                </View>
              </View>
            </View>
          )}

          {/* My Prediction */}
          {myPrediction && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Mon pronostic</Text>
              <View style={styles.predictionCard}>
                <Text style={styles.predictionData}>
                  {JSON.stringify(myPrediction.prediction)}
                </Text>
                {myPrediction.pointsEarned != null && (
                  <View style={styles.pointsRow}>
                    <Text style={styles.pointsLabel}>Points gagnés</Text>
                    <Text style={styles.pointsValue}>+{myPrediction.pointsEarned}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* CTA */}
          {canPredict && (
            <TouchableOpacity
              style={styles.ctaButton}
              onPress={() => navigation.navigate('PredictionForm', {
                eventId: event.id,
                sportSlug: event.sportSlug,
                homeTeam: event.homeCompetitor.name,
                awayTeam: event.awayCompetitor.name,
              })}
            >
              <Text style={styles.ctaText}>
                {myPrediction ? 'Modifier mon prono' : 'Faire mon prono'}
              </Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  loadingContainer: { flex: 1, backgroundColor: '#0F172A', justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 16, paddingBottom: 40 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 24, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerInfo: { flex: 1 },
  competitionName: { fontSize: 18, fontWeight: '900', color: '#FFFFFF' },
  seasonName: { fontSize: 14, color: 'rgba(255,255,255,0.6)' },
  matchCard: {
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 24,
  },
  matchDate: { fontSize: 14, color: 'rgba(255,255,255,0.6)', marginBottom: 20 },
  teamsContainer: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: 16 },
  team: { flex: 1, alignItems: 'center', gap: 8 },
  teamLogo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  teamInitial: { fontSize: 20, fontWeight: '900', color: '#22D3EE' },
  teamName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  vsContainer: { paddingHorizontal: 12, alignItems: 'center' },
  vsText: { fontSize: 16, fontWeight: '900', color: 'rgba(255,255,255,0.4)' },
  scoreText: { fontSize: 24, fontWeight: '900', color: '#22D3EE' },
  setsText: { fontSize: 13, fontWeight: '600', color: 'rgba(34,211,238,0.7)', letterSpacing: 0.5 },
  liveScoreContainer: { alignItems: 'center', gap: 6 },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.4)',
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#EF4444' },
  liveBadgeText: { fontSize: 10, fontWeight: '900', color: '#EF4444' },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  statusLive: { backgroundColor: 'rgba(239,68,68,0.3)' },
  statusText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#FFFFFF', marginBottom: 12 },
  oddsRow: { flexDirection: 'row', gap: 12 },
  oddCard: {
    flex: 1,
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  oddLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)', marginBottom: 4 },
  oddValue: { fontSize: 20, fontWeight: '900', color: '#22D3EE' },
  predictionCard: {
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(34,211,238,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34,211,238,0.3)',
  },
  predictionData: { fontSize: 14, color: '#FFFFFF', marginBottom: 8 },
  pointsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pointsLabel: { fontSize: 14, color: 'rgba(255,255,255,0.6)' },
  pointsValue: { fontSize: 20, fontWeight: '900', color: '#10B981' },
  ctaButton: {
    backgroundColor: '#22D3EE',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  ctaText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
});

export default EventDetailScreen;
