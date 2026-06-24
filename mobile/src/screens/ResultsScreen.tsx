import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService, CompetitionSummary } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import { BottomNav } from '../components/organisms/BottomNav';
import { CompetitionMatchesByDate } from '../components/organisms/CompetitionMatchesByDate';
import { PredictionInfo } from '../components/molecules/FixtureMatchCard';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import type { EventDetail } from '../types/event.types';

interface Sport { id: string; name: string; slug: string; }

const SPORTS: Sport[] = [
  { id: 'football', name: 'Football', slug: 'football' },
];

type RootStackParamList = {
  Results: undefined;
  EventDetail: { eventId: string };
  PredictionForm: { eventId: string; sportSlug?: string; homeTeam: string; awayTeam: string; startsAt: string; competitionId?: string };
};
type ResultsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Results'>;

const sportIcons: Record<string, string> = { football: '⚽' };
const sportColors: Record<string, string> = { football: colors.blue };

type CompetitionGroup = CompetitionSummary;

// ─── Vue matchs d'une compétition (refonte US-056 : date selector horizontal) ──

const CompetitionView: React.FC<{
  competition: CompetitionGroup;
  events: EventDetail[];
  predictions: Record<string, PredictionInfo | null>;
  liveCount: number;
  sportSlug: string;
  loading: boolean;
  refreshing: boolean;
  onMatchPress: (event: EventDetail) => void;
  onRefresh: () => void;
  onQuickSubmit: (eventId: string, prediction: Record<string, any>) => Promise<void>;
  onFullForm: (event: EventDetail) => void;
}> = ({ competition, events, predictions, liveCount, sportSlug, loading, refreshing, onMatchPress, onRefresh, onQuickSubmit, onFullForm }) => {
  const accentColor = sportColors[sportSlug] || colors.blue;
  const total = competition.finishedCount + competition.scheduledCount + liveCount;

  let statusLabel = 'EN COURS';
  let statusColor = colors.green;
  if (liveCount > 0) { statusColor = colors.red; }
  else if (competition.scheduledCount === 0 && competition.finishedCount > 0) {
    statusLabel = 'TERMINÉE'; statusColor = colors.t3;
  } else if (competition.finishedCount === 0) {
    statusLabel = 'À VENIR'; statusColor = colors.cyan;
  }

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.compHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.compHeaderSub}>
            {total} matchs · {competition.finishedCount} joués · {competition.scheduledCount} à venir
          </Text>
        </View>
        <View style={[styles.compSportBadge, { backgroundColor: `${statusColor}22` }]}>
          <Text style={[styles.compSportBadgeText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <CompetitionMatchesByDate
        events={events}
        predictions={predictions}
        loading={loading}
        refreshing={refreshing}
        onRefresh={onRefresh}
        onMatchPress={onMatchPress}
        onQuickSubmit={onQuickSubmit}
        onFullForm={onFullForm}
      />
    </View>
  );
};

// ─── Écran principal ──────────────────────────────────────────────────────────

const ResultsScreen: React.FC = () => {
  const navigation = useNavigation<ResultsNavigationProp>();
  const [sports] = useState<Sport[]>(SPORTS);
  const [selectedSport, setSelectedSport] = useState<string>('football');

  // Couche 1 — liste des compétitions
  const [competitionGroups, setCompetitionGroups] = useState<CompetitionGroup[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshingList, setRefreshingList] = useState(false);

  // Couche 2 — matchs d'une compétition (refonte US-056 : tous statuts, navigation par date)
  const [selectedCompetition, setSelectedCompetition] = useState<CompetitionGroup | null>(null);
  const [compEvents, setCompEvents] = useState<EventDetail[]>([]);
  const [predictions, setPredictions] = useState<Record<string, PredictionInfo | null>>({});
  const [loadingComp, setLoadingComp] = useState(false);
  const [refreshingComp, setRefreshingComp] = useState(false);

  const fetchPredictions = useCallback(async (events: EventDetail[]) => {
    const ids = events.map(e => e.id);
    if (ids.length === 0) return;
    const map = await predictionsService.getMyPredictionsForEvents(ids).catch(() => ({} as Record<string, { prediction: Record<string, any> }>));
    const next: Record<string, PredictionInfo | null> = {};
    for (const id of ids) {
      next[id] = map[id] ? { prediction: map[id].prediction } : null;
    }
    setPredictions(next);
  }, []);

  // Charge la liste des compétitions depuis le endpoint dédié
  const loadCompetitionList = useCallback(async () => {
    try {
      const competitions = await eventsService.getCompetitions(selectedSport);
      // Afficher toutes les compétitions qui ont au moins un match (toutes statuts confondus)
      const filtered = competitions.filter((c) => c.finishedCount + c.scheduledCount > 0);
      setCompetitionGroups(filtered);
    } catch {
      setCompetitionGroups([]);
    } finally {
      setLoadingList(false);
      setRefreshingList(false);
    }
  }, [selectedSport]);

  useEffect(() => {
    setLoadingList(true);
    setSelectedCompetition(null);
    loadCompetitionList();
  }, [loadCompetitionList]);

  // Charge tous les matchs d'une compétition + pronos
  const loadCompetitionMatches = useCallback(async (comp: CompetitionGroup, isRefresh = false) => {
    if (isRefresh) setRefreshingComp(true); else setLoadingComp(true);
    try {
      const all = await eventsService.getEvents({ competitionId: comp.id });
      setCompEvents(all);
      fetchPredictions(all);
    } catch {
      setCompEvents([]);
    } finally {
      setLoadingComp(false);
      setRefreshingComp(false);
    }
  }, [fetchPredictions]);

  const handleSelectCompetition = (comp: CompetitionGroup) => {
    setSelectedCompetition(comp);
    setCompEvents([]);
    setPredictions({});
    loadCompetitionMatches(comp);
  };

  const handleQuickSubmit = useCallback(async (eventId: string, prediction: Record<string, any>) => {
    await predictionsService.createPrediction(eventId, prediction as any);
    setPredictions(prev => ({ ...prev, [eventId]: { prediction } }));
  }, []);

  const accentColor = sportColors[selectedSport] || colors.blue;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={selectedCompetition ? () => setSelectedCompetition(null) : () => navigation.goBack()}
            style={styles.headerBackBtn}
          >
            <Text style={styles.backIcon}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {selectedCompetition ? selectedCompetition.name : 'Compétitions'}
          </Text>
          <View style={styles.headerBackBtn} />
        </View>

        {!selectedCompetition && (
          <>
            {/* Sport chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.sportTabs}
              contentContainerStyle={styles.sportTabsContent}
            >
              {sports.map((sport) => {
                const isActive = selectedSport === sport.slug;
                const color = sportColors[sport.slug] || colors.blue;
                return (
                  <TouchableOpacity
                    key={sport.id}
                    style={[styles.sportTab, isActive && { backgroundColor: color, borderColor: color }]}
                    onPress={() => { setSelectedSport(sport.slug); setSelectedCompetition(null); }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.sportTabIcon}>{sportIcons[sport.slug] ?? '🏅'}</Text>
                    <Text style={[styles.sportTabLabel, isActive && styles.sportTabLabelActive]}>
                      {sport.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

          </>
        )}

        {/* Contenu */}
        {selectedCompetition ? (
          <CompetitionView
            competition={selectedCompetition}
            events={compEvents}
            predictions={predictions}
            liveCount={compEvents.filter(e => e.status === 'LIVE').length}
            sportSlug={selectedSport}
            loading={loadingComp}
            refreshing={refreshingComp}
            onMatchPress={(event) => {
              if (event.status === 'LIVE' || event.status === 'FINISHED') {
                navigation.navigate('EventDetail', { eventId: event.id });
              }
            }}
            onRefresh={() => loadCompetitionMatches(selectedCompetition, true)}
            onQuickSubmit={handleQuickSubmit}
            onFullForm={(event) => navigation.navigate('PredictionForm', {
              eventId:       event.id,
              sportSlug:     event.sportSlug,
              homeTeam:      event.homeCompetitor.name,
              awayTeam:      event.awayCompetitor.name,
              startsAt:      event.startsAt,
              competitionId: event.competition?.id,
            })}
          />
        ) : loadingList ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.cyan} />
          </View>
        ) : competitionGroups.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>Aucune compétition</Text>
            <Text style={styles.emptySubtitle}>
              Aucune compétition active pour ce sport
            </Text>
          </View>
        ) : (
          <FlatList
            data={competitionGroups}
            keyExtractor={(item) => item.id}
            style={{ flex: 1 }}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshingList} onRefresh={() => { setRefreshingList(true); loadCompetitionList(); }} tintColor={colors.cyan} />
            }
            renderItem={({ item: group }) => (
              <TouchableOpacity
                style={styles.competitionCard}
                onPress={() => handleSelectCompetition(group)}
                activeOpacity={0.7}
              >
                <View style={[styles.cardAccentLeft, { backgroundColor: accentColor }]} />
                <View style={styles.competitionCardInner}>
                  <View style={[styles.sportBadge, { backgroundColor: `${accentColor}22` }]}>
                    <Text style={{ fontSize: 22 }}>{sportIcons[selectedSport ?? ''] ?? '🏅'}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.competitionCardName} numberOfLines={1}>{group.name}</Text>
                    <Text style={[styles.competitionCardCount, { color: accentColor }]}>
                      {group.finishedCount} joués · {group.scheduledCount} à venir
                    </Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )}

      <BottomNav
        activeRoute="Results"
        onNavigate={route => navigation.navigate(route as never)}
      />
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },

  header:        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
  headerBackBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  backIcon:      { fontSize: 24, color: colors.t1 },
  headerTitle:   { fontSize: 20, fontWeight: '900', color: colors.t1 },

  sportTabs:        { maxHeight: 50 },
  sportTabsContent: { paddingHorizontal: spacing.lg, gap: spacing.sm, alignItems: 'center' },
  sportTab:         { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.full, borderWidth: 1, borderColor: colors.borderL, gap: 6 },
  sportTabIcon:     { fontSize: 16 },
  sportTabLabel:    { fontSize: 13, fontWeight: '700', color: colors.t2 },
  sportTabLabelActive: { color: colors.t1 },


  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: 10 },

  competitionCard:      { backgroundColor: colors.s3, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  competitionCardInner: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, paddingLeft: 22, gap: 14 },
  sportBadge:           { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  competitionCardName:  { fontSize: 15, fontWeight: '700', color: colors.t1, marginBottom: 3 },
  competitionCardCount: { fontSize: 12, fontWeight: '600' },
  chevron:              { fontSize: 22, color: colors.t3, fontWeight: '300' },

  compHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: 4, paddingBottom: spacing.lg, gap: spacing.md },
  compHeaderName: { fontSize: 17, fontWeight: '800', color: colors.t1 },
  compHeaderSub:  { fontSize: 12, color: colors.t3, marginTop: 2 },
  compSportBadge:     { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.sm },
  compSportBadgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },

  cardAccentLeft: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 4, borderTopLeftRadius: radius.lg, borderBottomLeftRadius: radius.lg },

  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: 6 },
  emptySubtitle: { fontSize: 14, color: colors.t2, textAlign: 'center', paddingHorizontal: 40 },
});

export default ResultsScreen;
