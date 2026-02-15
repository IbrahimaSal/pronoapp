import React, { useState, useEffect } from 'react';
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
import { sportsService } from '../services/sports.service';
import { eventsService } from '../services/events.service';
import type { Competition, Season } from '../types/sport.types';
import type { EventDetail } from '../types/event.types';

const SportEventsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { sportId, sportName, sportIcon } = route.params;

  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [selectedCompetition, setSelectedCompetition] = useState<Competition | null>(null);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCompetitions();
  }, []);

  const loadCompetitions = async () => {
    try {
      const data = await sportsService.getCompetitions(sportId);
      setCompetitions(data);
      if (data.length > 0) {
        setSelectedCompetition(data[0]);
        await loadSeasons(data[0].id);
      }
    } catch (error) {
      console.error('Failed to load competitions:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSeasons = async (competitionId: string) => {
    try {
      const data = await sportsService.getSeasons(competitionId);
      setSeasons(data);
      if (data.length > 0) {
        await loadEvents(data[0].id);
      }
    } catch (error) {
      console.error('Failed to load seasons:', error);
    }
  };

  const loadEvents = async (seasonId: string) => {
    try {
      const data = await eventsService.getEvents({ seasonId });
      setEvents(data);
    } catch (error) {
      console.error('Failed to load events:', error);
    }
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>{'←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerIcon}>{sportIcon}</Text>
          <Text style={styles.headerTitle}>{sportName}</Text>
        </View>

        {/* Competition Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsContainer}>
          {competitions.map((comp) => (
            <TouchableOpacity
              key={comp.id}
              style={[
                styles.tab,
                selectedCompetition?.id === comp.id && styles.tabActive,
              ]}
              onPress={() => {
                setSelectedCompetition(comp);
                loadSeasons(comp.id);
              }}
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

        {/* Events List */}
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {events.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={styles.emptyText}>Aucun événement pour le moment</Text>
            </View>
          ) : (
            events.map((event) => (
              <TouchableOpacity
                key={event.id}
                style={styles.eventCard}
                onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
              >
                <View style={styles.eventHeader}>
                  <Text style={styles.eventRound}>
                    {event.matchday ? `J${event.matchday}` : event.round ?? ''}
                  </Text>
                  <Text style={styles.eventTime}>{formatDate(event.startsAt)}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      event.status === 'FINISHED' && styles.statusFinished,
                      event.status === 'LIVE' && styles.statusLive,
                    ]}
                  >
                    <Text style={styles.statusText}>{event.status}</Text>
                  </View>
                </View>

                <View style={styles.teamsRow}>
                  <View style={styles.teamInfo}>
                    <Text style={styles.teamName}>{event.homeCompetitor.name}</Text>
                  </View>
                  <Text style={styles.vsText}>VS</Text>
                  <View style={styles.teamInfo}>
                    <Text style={styles.teamName}>{event.awayCompetitor.name}</Text>
                  </View>
                </View>

                {event.odds && (
                  <View style={styles.oddsRow}>
                    <View style={styles.oddBox}>
                      <Text style={styles.oddLabel}>1</Text>
                      <Text style={styles.oddValue}>{event.odds.homeWin}</Text>
                    </View>
                    {event.odds.draw != null && (
                      <View style={styles.oddBox}>
                        <Text style={styles.oddLabel}>X</Text>
                        <Text style={styles.oddValue}>{event.odds.draw}</Text>
                      </View>
                    )}
                    <View style={styles.oddBox}>
                      <Text style={styles.oddLabel}>2</Text>
                      <Text style={styles.oddValue}>{event.odds.awayWin}</Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            ))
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
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 },
  backButton: { padding: 8 },
  backText: { fontSize: 24, color: '#FFFFFF' },
  headerIcon: { fontSize: 28 },
  headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF' },
  tabsContainer: { maxHeight: 48, paddingHorizontal: 16 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  tabActive: { backgroundColor: '#22D3EE' },
  tabText: { fontSize: 14, fontWeight: '700', color: 'rgba(255,255,255,0.6)' },
  tabTextActive: { color: '#FFFFFF' },
  scrollView: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: 'rgba(255,255,255,0.5)' },
  eventCard: {
    backgroundColor: 'rgba(30,41,59,0.9)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  eventRound: { fontSize: 12, fontWeight: '700', color: '#22D3EE' },
  eventTime: { fontSize: 12, color: 'rgba(255,255,255,0.6)' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.1)' },
  statusFinished: { backgroundColor: 'rgba(16,185,129,0.2)' },
  statusLive: { backgroundColor: 'rgba(239,68,68,0.2)' },
  statusText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  teamsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  teamInfo: { flex: 1 },
  teamName: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  vsText: { fontSize: 12, fontWeight: '900', color: 'rgba(255,255,255,0.4)', marginHorizontal: 12 },
  oddsRow: { flexDirection: 'row', gap: 8 },
  oddBox: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  oddLabel: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.5)', marginBottom: 2 },
  oddValue: { fontSize: 14, fontWeight: '900', color: '#22D3EE' },
});

export default SportEventsScreen;
