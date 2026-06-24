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
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import type { EventDetail } from '../types/event.types';
import type { Prediction } from '../types/prediction.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamLogo } from '../components/atoms/TeamLogo';

const STATUS_LABEL: Record<string, string> = {
  SCHEDULED: 'À venir',
  LIVE:      'LIVE',
  FINISHED:  'Terminé',
  CANCELLED: 'Annulé',
  POSTPONED: 'Reporté',
};

const EventDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId } = route.params;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [myPrediction, setMyPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [eventData, predictions] = await Promise.all([
        eventsService.getEventDetail(eventId),
        predictionsService.getMyPredictions({ eventId }).catch(() => []),
      ]);
      setEvent(eventData);
      if (predictions.length > 0) setMyPrediction(predictions[0]);
    } catch (error) {
      console.error('Failed to load event:', error);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadData();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    });

  const canPredict = event?.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();

  if (loading || !event) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  const homeScore = event.homeScore ?? (event.result as any)?.homeScore;
  const awayScore = event.awayScore ?? (event.result as any)?.awayScore;
  const hasScore  = homeScore != null && awayScore != null;
  const isLive    = event.status === 'LIVE';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.competitionName}>{event.competition.name}</Text>
          </View>
        </View>

        {/* Match Card */}
        <View style={styles.matchCard}>
          <Text style={styles.matchDate}>{formatDate(event.startsAt)}</Text>

          <View style={styles.teamsContainer}>
            <View style={styles.team}>
              <TeamLogo logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} size={64} />
              <Text style={styles.teamName}>{event.homeCompetitor.name}</Text>
            </View>

            <View style={styles.vsContainer}>
              {hasScore ? (
                <View style={styles.scoreBlock}>
                  <Text style={[styles.scoreText, isLive && styles.scoreLive]}>
                    {homeScore} – {awayScore}
                  </Text>
                  {isLive && (
                    <View style={styles.liveBadge}>
                      <View style={styles.liveDot} />
                      <Text style={styles.liveBadgeText}>
                        {event.period ? `LIVE · ${event.period}` : 'LIVE'}
                      </Text>
                    </View>
                  )}
                </View>
              ) : (
                <Text style={styles.vsText}>VS</Text>
              )}
            </View>

            <View style={styles.team}>
              <TeamLogo logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} size={64} />
              <Text style={styles.teamName}>{event.awayCompetitor.name}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, isLive && styles.statusLive]}>
            <Text style={styles.statusText}>{STATUS_LABEL[event.status] ?? event.status}</Text>
          </View>
        </View>

        {/* Résumé match */}
        {(event.matchday != null || event.round) && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Infos</Text>
            <View style={styles.infoCard}>
              {event.matchday != null && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Journée</Text>
                  <Text style={styles.infoValue}>J{event.matchday}</Text>
                </View>
              )}
              {event.round && !event.matchday && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phase</Text>
                  <Text style={styles.infoValue}>{event.round}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* My Prediction */}
        {myPrediction && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mon pronostic</Text>
            <View style={styles.predictionCard}>
              {myPrediction.prediction.homeScore != null && myPrediction.prediction.awayScore != null ? (
                <View style={styles.predictionScoreRow}>
                  <Text style={styles.predictionTeam} numberOfLines={1}>{event.homeCompetitor.name}</Text>
                  <View style={styles.predictionScoreBadge}>
                    <Text style={styles.predictionScoreText}>
                      {myPrediction.prediction.homeScore} – {myPrediction.prediction.awayScore}
                    </Text>
                  </View>
                  <Text style={[styles.predictionTeam, { textAlign: 'right' }]} numberOfLines={1}>{event.awayCompetitor.name}</Text>
                </View>
              ) : (
                <Text style={styles.predictionData}>{JSON.stringify(myPrediction.prediction)}</Text>
              )}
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
              eventId:  event.id,
              sportSlug: event.sportSlug,
              homeTeam: event.homeCompetitor.name,
              awayTeam: event.awayCompetitor.name,
              startsAt: event.startsAt,
            })}
            activeOpacity={0.75}
          >
            <Text style={styles.ctaText}>
              {myPrediction ? 'Modifier mon prono' : 'Faire mon prono'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
  scrollContent:    { padding: spacing.lg, paddingBottom: spacing.xl * 2 },

  header:          { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl, gap: spacing.md },
  backBtn:         { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:       { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerInfo:      { flex: 1 },
  competitionName: { fontSize: 17, fontWeight: '900', color: colors.t1 },

  matchCard: { backgroundColor: colors.s3, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginBottom: spacing.xl },
  matchDate: { fontSize: 13, color: colors.t2, marginBottom: spacing.xl },

  teamsContainer: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: spacing.lg },
  team:           { flex: 1, alignItems: 'center', gap: spacing.sm },
  teamName:       { fontSize: 14, fontWeight: '700', color: colors.t1, textAlign: 'center' },

  vsContainer: { paddingHorizontal: spacing.md, alignItems: 'center' },
  vsText:      { fontSize: 16, fontWeight: '900', color: colors.t3 },
  scoreBlock:  { alignItems: 'center', gap: spacing.sm },
  scoreText:   { fontSize: 24, fontWeight: '900', color: colors.t1 },
  scoreLive:   { color: colors.cyan },

  liveBadge:     { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.redDim, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 3, borderWidth: 1, borderColor: colors.redBorder },
  liveDot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.red },
  liveBadgeText: { fontSize: 10, fontWeight: '900', color: colors.red },

  statusBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.border },
  statusLive:  { backgroundColor: colors.redDim },
  statusText:  { fontSize: 12, fontWeight: '700', color: colors.t1 },

  section:      { marginBottom: spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.t1, marginBottom: spacing.md },

  infoCard: { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border },
  infoRow:  { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.sm },
  infoLabel:{ fontSize: 14, color: colors.t2 },
  infoValue:{ fontSize: 14, fontWeight: '700', color: colors.t1 },

  predictionCard:       { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  predictionData:       { fontSize: 14, color: colors.t1, marginBottom: spacing.sm },
  predictionScoreRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  predictionTeam:       { flex: 1, fontSize: 13, fontWeight: '700', color: colors.t1 },
  predictionScoreBadge: { paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  predictionScoreText:  { fontSize: 18, fontWeight: '900', color: colors.cyan },
  pointsRow:            { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pointsLabel:          { fontSize: 14, color: colors.t2 },
  pointsValue:          { fontSize: 20, fontWeight: '900', color: colors.green },

  ctaButton: { backgroundColor: colors.cyan, paddingVertical: spacing.lg, borderRadius: radius.lg, alignItems: 'center' },
  ctaText:   { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default EventDetailScreen;
