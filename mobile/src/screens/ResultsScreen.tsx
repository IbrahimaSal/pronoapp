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
  FlatList,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { sportsService } from '../services/sports.service';
import type { EventDetail } from '../types/event.types';
import type { Sport } from '../types/sport.types';

type RootStackParamList = {
  Results: undefined;
  EventDetail: { eventId: string };
};

type ResultsNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Results'>;

const sportIcons: Record<string, string> = {
  football: '\u26BD', basketball: '\uD83C\uDFC0', tennis: '\uD83C\uDFBE',
  rugby: '\uD83C\uDFC9', ufc: '\uD83E\uDD4A', boxing: '\uD83E\uDD4B',
  wrestling: '\uD83E\uDD3C', combat: '\uD83E\uDD4A', mma: '\uD83E\uDD4A',
};

const sportColors: Record<string, string> = {
  football: '#3B82F6', basketball: '#F97316', tennis: '#10B981',
  rugby: '#8B5CF6', ufc: '#EF4444', boxing: '#EF4444',
  wrestling: '#EF4444', combat: '#EF4444', mma: '#EF4444',
};

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return 'Hier';
  if (diffDays < 7) return `Il y a ${diffDays} jours`;

  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
};

const formatUpcomingDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');

  if (diffDays === 0) return `Aujourd'hui ${hours}h${minutes}`;
  if (diffDays === 1) return `Demain ${hours}h${minutes}`;
  if (diffDays < 7) return `Dans ${diffDays}j \u00B7 ${hours}h${minutes}`;

  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  }) + ` ${hours}h${minutes}`;
};

const ResultsScreen: React.FC = () => {
  const navigation = useNavigation<ResultsNavigationProp>();
  const [sports, setSports] = useState<Sport[]>([]);
  const [selectedSport, setSelectedSport] = useState<string | null>(null);
  const [tab, setTab] = useState<'finished' | 'upcoming'>('finished');
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    sportsService.getSports().then((data) => {
      setSports(data);
      if (data.length > 0) {
        setSelectedSport(data[0].slug);
      }
    }).catch(() => {});
  }, []);

  const loadEvents = useCallback(async () => {
    if (!selectedSport) return;

    try {
      if (tab === 'finished') {
        const data = await eventsService.getResults({ sportSlug: selectedSport, limit: 30 });
        setEvents(data);
      } else {
        const data = await eventsService.getEvents({ sportSlug: selectedSport, status: 'SCHEDULED' });
        setEvents(data);
      }
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedSport, tab]);

  useEffect(() => {
    setLoading(true);
    loadEvents();
  }, [loadEvents]);

  const onRefresh = () => {
    setRefreshing(true);
    loadEvents();
  };

  const renderEventCard = ({ item: event }: { item: EventDetail }) => {
    const isFinished = event.status === 'FINISHED';
    const result = event.result as { homeScore?: number; awayScore?: number } | null;
    const accentColor = sportColors[selectedSport || 'football'] || '#3B82F6';

    return (
      <TouchableOpacity
        style={styles.eventCard}
        onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
        activeOpacity={0.7}
      >
        <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />

        {/* Competition + date */}
        <View style={styles.eventHeader}>
          <Text style={styles.competitionName}>{event.competition?.name || 'Competition'}</Text>
          <Text style={styles.eventDate}>
            {event.matchday ? `J${event.matchday} \u00B7 ` : ''}
            {isFinished ? formatDate(event.startsAt) : formatUpcomingDate(event.startsAt)}
          </Text>
        </View>

        {/* Teams + Score */}
        <View style={styles.matchRow}>
          <View style={styles.teamCol}>
            <Text style={styles.teamName} numberOfLines={1}>
              {event.homeCompetitor?.name || 'Home'}
            </Text>
          </View>

          {isFinished && result ? (
            <View style={[styles.scoreBadge, { backgroundColor: accentColor }]}>
              <Text style={styles.scoreText}>
                {result.homeScore} - {result.awayScore}
              </Text>
            </View>
          ) : (
            <View style={styles.vsBadge}>
              <Text style={styles.vsText}>VS</Text>
            </View>
          )}

          <View style={styles.teamCol}>
            <Text style={[styles.teamName, { textAlign: 'right' }]} numberOfLines={1}>
              {event.awayCompetitor?.name || 'Away'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backIcon}>{'\u2190'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>R\u00E9sultats</Text>
          <View style={styles.backButton} />
        </View>

        {/* Sport tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sportTabs}
          contentContainerStyle={styles.sportTabsContent}
        >
          {sports.map((sport) => {
            const isActive = selectedSport === sport.slug;
            const color = sportColors[sport.slug] || '#3B82F6';
            const icon = sportIcons[sport.slug] || '\uD83C\uDFC5';

            return (
              <TouchableOpacity
                key={sport.id}
                style={[
                  styles.sportTab,
                  isActive && { backgroundColor: color, borderColor: color },
                ]}
                onPress={() => setSelectedSport(sport.slug)}
                activeOpacity={0.7}
              >
                <Text style={styles.sportTabIcon}>{icon}</Text>
                <Text style={[
                  styles.sportTabLabel,
                  isActive && styles.sportTabLabelActive,
                ]}>
                  {sport.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Status toggle */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            style={[styles.toggleButton, tab === 'upcoming' && styles.toggleActive]}
            onPress={() => setTab('upcoming')}
          >
            <Text style={[styles.toggleText, tab === 'upcoming' && styles.toggleTextActive]}>
              \u00C0 venir
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.toggleButton, tab === 'finished' && styles.toggleActive]}
            onPress={() => setTab('finished')}
          >
            <Text style={[styles.toggleText, tab === 'finished' && styles.toggleTextActive]}>
              Termin\u00E9s
            </Text>
          </TouchableOpacity>
        </View>

        {/* Events list */}
        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color="#22D3EE" />
          </View>
        ) : events.length === 0 ? (
          <View style={styles.centered}>
            <Text style={styles.emptyIcon}>
              {tab === 'finished' ? '\uD83D\uDCCA' : '\uD83D\uDCC5'}
            </Text>
            <Text style={styles.emptyTitle}>
              {tab === 'finished' ? 'Aucun r\u00E9sultat' : 'Aucun match \u00E0 venir'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {tab === 'finished'
                ? 'Les r\u00E9sultats appara\u00EEtront ici apr\u00E8s les matchs'
                : 'Les prochains matchs appara\u00EEtront ici'}
            </Text>
          </View>
        ) : (
          <FlatList
            data={events}
            renderItem={renderEventCard}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22D3EE" />
            }
          />
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  backIcon: { fontSize: 24, color: '#FFFFFF' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },

  // Sport tabs
  sportTabs: { maxHeight: 50 },
  sportTabsContent: { paddingHorizontal: 20, gap: 8 },
  sportTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    gap: 6,
  },
  sportTabIcon: { fontSize: 16 },
  sportTabLabel: { fontSize: 13, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  sportTabLabelActive: { color: '#FFFFFF' },

  // Toggle
  toggleContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 16,
    marginBottom: 12,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  toggleActive: { backgroundColor: '#22D3EE' },
  toggleText: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  toggleTextActive: { color: '#FFFFFF' },

  // Events list
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },

  eventCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4,
    height: '100%',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingLeft: 8,
  },
  competitionName: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flex: 1,
  },
  eventDate: { fontSize: 12, fontWeight: '600', color: '#22D3EE' },

  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 8,
  },
  teamCol: { flex: 1 },
  teamName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  scoreBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    marginHorizontal: 10,
  },
  scoreText: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  vsBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 10,
  },
  vsText: { fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.5)' },

  // Empty state
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 40 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', marginBottom: 6 },
  emptySubtitle: { fontSize: 14, color: 'rgba(255,255,255,0.5)', textAlign: 'center', paddingHorizontal: 40 },
});

export default ResultsScreen;
