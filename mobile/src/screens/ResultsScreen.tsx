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
  SectionList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService, CompetitionSummary } from '../services/events.service';
import { BottomNav } from '../components/organisms/BottomNav';
import { TeamLogo } from '../components/atoms/TeamLogo';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { formatShortDate } from '../utils/dateFormat';
import type { EventDetail } from '../types/event.types';

interface Sport { id: string; name: string; slug: string; }

const SPORTS: Sport[] = [
  { id: 'football', name: 'Football', slug: 'football' },
  { id: 'basketball', name: 'Basketball', slug: 'basketball' },
  { id: 'tennis', name: 'Tennis', slug: 'tennis' },
];

type RootStackParamList = {
  Results: undefined;
  EventDetail: { eventId: string };
};
type ResultsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Results'>;

const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
};
const sportColors: Record<string, string> = {
  football: colors.blue, basketball: colors.orange, tennis: colors.green,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatUpcomingDate(dateStr: string): string {
  const date = new Date(dateStr);
  const hh = date.getHours().toString().padStart(2, '0');
  const mm = date.getMinutes().toString().padStart(2, '0');
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const matchMidnight = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((matchMidnight - todayMidnight) / 86400000);
  if (diffDays === 0) return `Auj. ${hh}h${mm}`;
  if (diffDays === 1) return `Demain ${hh}h${mm}`;
  if (diffDays > 1 && diffDays < 7) return `Dans ${diffDays}j · ${hh}h${mm}`;
  if (diffDays < 0) return `Il y a ${Math.abs(diffDays)}j · ${hh}h${mm}`;
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ` ${hh}h${mm}`;
}

function dayKey(dateStr: string): string {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
}

interface Section {
  title: string;   // "Journée 28" ou "Dimanche 9 mars 2026"
  data: EventDetail[];
}

function groupByMatchday(events: EventDetail[], tab: 'finished' | 'upcoming'): Section[] {
  const hasMatchday = events.some((e) => e.matchday != null);

  if (hasMatchday) {
    const map: Record<string, EventDetail[]> = {};
    for (const e of events) {
      const key = e.matchday != null ? `J${e.matchday}` : 'Autre';
      if (!map[key]) map[key] = [];
      map[key].push(e);
    }
    // Pour les terminés : journées décroissantes ; pour à venir : croissantes
    const keys = Object.keys(map).sort((a, b) => {
      const na = parseInt(a.replace('J', ''), 10) || 0;
      const nb = parseInt(b.replace('J', ''), 10) || 0;
      return tab === 'finished' ? nb - na : na - nb;
    });
    return keys.map((k) => ({ title: k === 'Autre' ? 'Autre' : `Journée ${k.replace('J', '')}`, data: map[k] }));
  }

  // Pas de matchday → grouper par date
  const map: Record<string, EventDetail[]> = {};
  for (const e of events) {
    const key = dayKey(e.startsAt);
    if (!map[key]) map[key] = [];
    map[key].push(e);
  }
  const keys = Object.keys(map).sort((a, b) =>
    tab === 'finished' ? b.localeCompare(a) : a.localeCompare(b),
  );
  return keys.map((k) => ({ title: dayLabel(k), data: map[k] }));
}

// ─── Interfaces locales ───────────────────────────────────────────────────────

function formatRelativeDate(dateStr: string): string {
  const d = new Date(dateStr);
  const today = new Date();
  const diff = Math.floor((today.setHours(0,0,0,0) - d.setHours(0,0,0,0)) / 86400000);
  if (diff === 0) return "Aujourd'hui";
  if (diff === 1) return 'Hier';
  if (diff === -1) return 'Demain';
  if (diff > 0) return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
}

type CompetitionGroup = CompetitionSummary;

// ─── Carte match ──────────────────────────────────────────────────────────────

const MatchCard: React.FC<{
  event: EventDetail;
  tab: 'finished' | 'upcoming';
  accentColor: string;
  onPress: () => void;
}> = ({ event, tab, accentColor, onPress }) => {
  const result = event.result as { homeScore?: number; awayScore?: number } | null;
  const homeScore = event.homeScore ?? result?.homeScore;
  const awayScore = event.awayScore ?? result?.awayScore;
  const isTennis = event.sportSlug === 'tennis';
  const sets = (isTennis && tab === 'finished' && event.scores?.length)
    ? event.scores
    : null;

  return (
    <TouchableOpacity style={styles.matchCard} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.cardAccentLeft, { backgroundColor: accentColor }]} />
      <View style={styles.matchCardInner}>
        {tab === 'upcoming' && (
          <Text style={[styles.matchTime, { color: accentColor }]}>
            {formatUpcomingDate(event.startsAt)}
          </Text>
        )}
        <View style={styles.matchRow}>
          <View style={styles.teamCell}>
            <TeamLogo logoUrl={event.homeCompetitor?.logoUrl} name={event.homeCompetitor?.name ?? 'D'} size={24} />
            <Text style={styles.teamName} numberOfLines={1}>
              {event.homeCompetitor?.name ?? 'Domicile'}
            </Text>
          </View>
          {tab === 'finished' && homeScore != null && awayScore != null ? (
            <View style={[styles.scoreBadge, { backgroundColor: accentColor }]}>
              <Text style={styles.scoreText}>
                {homeScore} – {awayScore}
              </Text>
            </View>
          ) : tab === 'finished' ? (
            <View style={styles.vsBadge}>
              <Text style={styles.vsText}>–</Text>
            </View>
          ) : (
            <View style={styles.vsBadge}>
              <Text style={styles.vsText}>VS</Text>
            </View>
          )}
          <View style={[styles.teamCell, styles.teamCellRight]}>
            <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={1}>
              {event.awayCompetitor?.name ?? 'Extérieur'}
            </Text>
            <TeamLogo logoUrl={event.awayCompetitor?.logoUrl} name={event.awayCompetitor?.name ?? 'E'} size={24} />
          </View>
          {tab === 'finished' && (
            <Text style={styles.detailIcon}>ℹ️</Text>
          )}
        </View>
        {sets && (
          <Text style={[styles.setsText, { color: accentColor }]}>
            {sets.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
          </Text>
        )}
        {tab === 'finished' && (
          <Text style={styles.matchDateSmall}>{formatShortDate(event.startsAt)}</Text>
        )}
      </View>
    </TouchableOpacity>
  );
};

// ─── Vue matchs d'une compétition (groupés par journée) ──────────────────────

const CompetitionView: React.FC<{
  competitionName: string;
  sections: Section[];
  tab: 'finished' | 'upcoming';
  sportSlug: string;
  loading: boolean;
  loadingMore: boolean;
  refreshing: boolean;
  hasMore: boolean;
  onBack: () => void;
  onMatchPress: (id: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
}> = ({ competitionName, sections, tab, sportSlug, loading, loadingMore, refreshing, hasMore, onBack, onMatchPress, onRefresh, onLoadMore }) => {
  const accentColor = sportColors[sportSlug] || colors.blue;

  return (
    <View style={{ flex: 1 }}>
      <View style={styles.compHeader}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.compHeaderName} numberOfLines={1}>{competitionName}</Text>
          <Text style={styles.compHeaderSub}>
            {sections.reduce((acc, s) => acc + s.data.length, 0)} match{sections.reduce((acc, s) => acc + s.data.length, 0) !== 1 ? 's' : ''} · {tab === 'finished' ? 'Terminés' : 'À venir'}
          </Text>
        </View>
        <View style={[styles.compSportBadge, { backgroundColor: `${accentColor}22` }]}>
          <Text style={{ fontSize: 20 }}>{sportIcons[sportSlug] ?? '🏅'}</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={accentColor} />
        </View>
      ) : sections.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>{tab === 'finished' ? '📊' : '📅'}</Text>
          <Text style={styles.emptyTitle}>Aucun match</Text>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          style={{ flex: 1 }}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
          onEndReached={hasMore ? onLoadMore : undefined}
          onEndReachedThreshold={0.3}
          ListFooterComponent={loadingMore ? <ActivityIndicator style={{ marginVertical: 16 }} color={sportColors[sportSlug] || colors.cyan} /> : null}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />
          }
          renderSectionHeader={({ section }) => (
            <View style={[styles.sectionHeader, { borderLeftColor: accentColor }]}>
              <Text style={[styles.sectionTitle, { color: accentColor }]}>{section.title}</Text>
              <Text style={styles.sectionCount}>
                {section.data.length} match{section.data.length !== 1 ? 's' : ''}
              </Text>
            </View>
          )}
          renderItem={({ item }) => (
            <MatchCard
              event={item}
              tab={tab}
              accentColor={accentColor}
              onPress={() => onMatchPress(item.id)}
            />
          )}
        />
      )}
    </View>
  );
};

// ─── Écran principal ──────────────────────────────────────────────────────────

const ResultsScreen: React.FC = () => {
  const navigation = useNavigation<ResultsNavigationProp>();
  const [sports] = useState<Sport[]>(SPORTS);
  const [selectedSport, setSelectedSport] = useState<string>('football');
  const [tab, setTab] = useState<'finished' | 'upcoming'>('finished');

  // Couche 1 — liste des compétitions
  const [competitionGroups, setCompetitionGroups] = useState<CompetitionGroup[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [refreshingList, setRefreshingList] = useState(false);

  // Couche 2 — matchs d'une compétition
  const [selectedCompetition, setSelectedCompetition] = useState<CompetitionGroup | null>(null);
  const [compEvents, setCompEvents] = useState<EventDetail[]>([]);
  const [compSections, setCompSections] = useState<Section[]>([]);
  const [loadingComp, setLoadingComp] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshingComp, setRefreshingComp] = useState(false);
  const [compSkip, setCompSkip] = useState(0);
  const [compHasMore, setCompHasMore] = useState(true);
  const PAGE_SIZE = 50;

  // Charge la liste des compétitions depuis le endpoint dédié
  const loadCompetitionList = useCallback(async () => {
    try {
      const competitions = await eventsService.getCompetitions(selectedSport);
      // Filtrer selon l'onglet : on n'affiche que les compétitions qui ont des matchs dans l'onglet courant
      const filtered = competitions.filter((c) =>
        tab === 'finished' ? c.finishedCount > 0 : c.scheduledCount > 0,
      );
      setCompetitionGroups(filtered);
    } catch {
      setCompetitionGroups([]);
    } finally {
      setLoadingList(false);
      setRefreshingList(false);
    }
  }, [selectedSport, tab]);

  useEffect(() => {
    setLoadingList(true);
    setSelectedCompetition(null);
    loadCompetitionList();
  }, [loadCompetitionList]);

  // Charge les matchs d'une compétition (avec pagination)
  const loadCompetitionMatches = useCallback(async (comp: CompetitionGroup, skip = 0, isRefresh = false) => {
    if (skip === 0) {
      if (isRefresh) setRefreshingComp(true); else setLoadingComp(true);
    } else {
      setLoadingMore(true);
    }
    try {
      let newEvents: EventDetail[];
      if (tab === 'finished') {
        newEvents = await eventsService.getResults({ competitionId: comp.id, limit: PAGE_SIZE, skip });
      } else {
        newEvents = await eventsService.getEvents({ competitionId: comp.id, status: 'SCHEDULED' });
      }
      setCompHasMore(tab === 'finished' ? newEvents.length === PAGE_SIZE : false);
      setCompSkip(skip + newEvents.length);
      setCompEvents((prev) => {
        const seen = new Set(prev.map((e) => e.id));
        const merged = skip === 0 ? newEvents : [...prev, ...newEvents.filter((e) => !seen.has(e.id))];
        setCompSections(groupByMatchday(merged, tab));
        return merged;
      });
    } catch {
      if (skip === 0) setCompSections([]);
    } finally {
      setLoadingComp(false);
      setRefreshingComp(false);
      setLoadingMore(false);
    }
  }, [tab]);

  const handleSelectCompetition = (comp: CompetitionGroup) => {
    setSelectedCompetition(comp);
    setCompEvents([]);
    setCompSkip(0);
    setCompHasMore(true);
    loadCompetitionMatches(comp, 0);
  };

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
            {selectedCompetition ? selectedCompetition.name : 'Résultats'}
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

            {/* Toggle À venir / Terminés */}
            <View style={styles.toggleContainer}>
              <TouchableOpacity
                style={[styles.toggleButton, tab === 'upcoming' && styles.toggleActive]}
                onPress={() => setTab('upcoming')}
              >
                <Text style={[styles.toggleText, tab === 'upcoming' && styles.toggleTextActive]}>
                  À venir
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.toggleButton, tab === 'finished' && styles.toggleActive]}
                onPress={() => setTab('finished')}
              >
                <Text style={[styles.toggleText, tab === 'finished' && styles.toggleTextActive]}>
                  Terminés
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* Contenu */}
        {selectedCompetition ? (
          <CompetitionView
            competitionName={selectedCompetition.name}
            sections={compSections}
            tab={tab}
            sportSlug={selectedSport}
            loading={loadingComp}
            loadingMore={loadingMore}
            refreshing={refreshingComp}
            hasMore={compHasMore}
            onBack={() => setSelectedCompetition(null)}
            onMatchPress={(id) => navigation.navigate('EventDetail', { eventId: id })}
            onRefresh={() => loadCompetitionMatches(selectedCompetition, 0, true)}
            onLoadMore={() => { if (!loadingMore && compHasMore) loadCompetitionMatches(selectedCompetition, compSkip); }}
          />
        ) : loadingList ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.cyan} />
          </View>
        ) : competitionGroups.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyIcon}>{tab === 'finished' ? '📊' : '📅'}</Text>
            <Text style={styles.emptyTitle}>
              {tab === 'finished' ? 'Aucun résultat' : 'Aucun match à venir'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {tab === 'finished'
                ? 'Les résultats apparaîtront ici après les matchs'
                : 'Les prochains matchs apparaîtront ici'}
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
                      {tab === 'finished'
                        ? `${group.finishedCount} match${group.finishedCount !== 1 ? 's' : ''} terminé${group.finishedCount !== 1 ? 's' : ''}`
                        : `${group.scheduledCount} match${group.scheduledCount !== 1 ? 's' : ''} à venir`}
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

  toggleContainer: { flexDirection: 'row', marginHorizontal: spacing.lg, marginTop: 14, marginBottom: 10, backgroundColor: colors.s3, borderRadius: radius.md, padding: 4 },
  toggleButton:    { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  toggleActive:    { backgroundColor: colors.cyan },
  toggleText:      { fontSize: 14, fontWeight: '700', color: colors.t2 },
  toggleTextActive:{ color: colors.t1 },

  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl, gap: 10 },

  competitionCard:      { backgroundColor: colors.s3, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  competitionCardInner: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, paddingLeft: 22, gap: 14 },
  sportBadge:           { width: 44, height: 44, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  competitionCardName:  { fontSize: 15, fontWeight: '700', color: colors.t1, marginBottom: 3 },
  competitionCardCount: { fontSize: 12, fontWeight: '600' },
  chevron:              { fontSize: 22, color: colors.t3, fontWeight: '300' },

  compHeader:     { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: 4, paddingBottom: spacing.lg, gap: spacing.md },
  backBtn:        { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:      { fontSize: 20, color: colors.t1, fontWeight: '700' },
  compHeaderName: { fontSize: 17, fontWeight: '800', color: colors.t1 },
  compHeaderSub:  { fontSize: 12, color: colors.t3, marginTop: 2 },
  compSportBadge: { width: 40, height: 40, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },

  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, marginBottom: 8, paddingLeft: 10, borderLeftWidth: 3 },
  sectionTitle:  { fontSize: 14, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionCount:  { fontSize: 12, color: colors.t3, fontWeight: '600' },

  matchCard:      { backgroundColor: colors.s3, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border, marginBottom: 8 },
  matchCardInner: { padding: 14, paddingLeft: 22 },
  cardAccentLeft: { position: 'absolute', top: 0, left: 0, bottom: 0, width: 4, borderTopLeftRadius: radius.lg, borderBottomLeftRadius: radius.lg },
  matchTime:      { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  matchRow:       { flexDirection: 'row', alignItems: 'center', gap: 4 },
  teamCell:       { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  teamCellRight:  { justifyContent: 'flex-end' },
  teamName:       { flex: 1, fontSize: 15, fontWeight: '700', color: colors.t1 },
  detailIcon:     { fontSize: 14, marginLeft: 4 },
  teamNameRight:  { textAlign: 'right' },
  scoreBadge:     { paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.sm, marginHorizontal: 10 },
  scoreText:      { fontSize: 16, fontWeight: '900', color: colors.t1 },
  vsBadge:        { paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.border, marginHorizontal: 10 },
  vsText:         { fontSize: 12, fontWeight: '900', color: colors.t3 },
  matchDateSmall: { fontSize: 11, color: colors.t3, marginTop: 6 },
  setsText:       { fontSize: 11, fontWeight: '600', marginTop: 4, textAlign: 'center' },

  centered:      { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },
  emptyIcon:     { fontSize: 48, marginBottom: 12 },
  emptyTitle:    { fontSize: 18, fontWeight: '700', color: colors.t1, marginBottom: 6 },
  emptySubtitle: { fontSize: 14, color: colors.t2, textAlign: 'center', paddingHorizontal: 40 },
});

export default ResultsScreen;
