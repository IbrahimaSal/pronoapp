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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokenStorage } from '../utils/tokenStorage';
import { leaguesService } from '../services/leagues.service';
import { eventsService } from '../services/events.service';
import type { League } from '../types/league.types';
import type { EventDetail } from '../types/event.types';

type RootStackParamList = {
  Dashboard: undefined;
  Profile: undefined;
  SportEvents: { sportId: string; sportName: string; sportIcon: string };
  MyLeagues: undefined;
  Leaderboard: undefined;
  Results: undefined;
  EventDetail: { eventId: string };
  LeagueDetail: { leagueId: string };
  CreateLeague: undefined;
  JoinLeague: undefined;
};

type HomeNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

// Sport icon mapping
const sportIcons: Record<string, string> = {
  football: '⚽', basketball: '🏀', tennis: '🎾',
  rugby: '🏉', combat: '🥊', mma: '🥊',
};

const sportColors: Record<string, string> = {
  football: '#3B82F6', basketball: '#F97316', tennis: '#10B981',
  rugby: '#8B5CF6', combat: '#EF4444', mma: '#EF4444',
};

const getRelativeTime = (dateStr: string): string => {
  const now = new Date();
  const date = new Date(dateStr);
  const diff = date.getTime() - now.getTime();

  if (diff < 0) return 'En cours';

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 60) return `Dans ${minutes} min`;
  if (hours < 24) return `Dans ${hours}h${String(minutes % 60).padStart(2, '0')}`;
  if (days === 1) return 'Demain';
  return `Dans ${days} jours`;
};

// NavLink component
const NavLink: React.FC<{
  icon: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
}> = ({ icon, label, active = false, onPress }) => (
  <TouchableOpacity
    style={[styles.navItem, active && styles.navItemActive]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={styles.navIcon}>{icon}</Text>
    <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
  </TouchableOpacity>
);

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const [userName, setUserName] = useState('');
  const [leagues, setLeagues] = useState<League[]>([]);
  const [events, setEvents] = useState<EventDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [user, leaguesData, eventsData] = await Promise.all([
        tokenStorage.getUser(),
        leaguesService.getMyLeagues().catch(() => []),
        eventsService.getMyUpcomingEvents(20).catch(() => []),
      ]);

      if (user) {
        setUserName(user.firstName || user.username || user.email?.split('@')[0] || '');
      }
      setLeagues(leaguesData);
      setEvents(eventsData);
    } catch {
      // Keep current state on error
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color="#22D3EE" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#22D3EE" />
          }
        >
          {/* Hero Header */}
          <View style={styles.heroHeader}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.welcomeLabel}>Bienvenue</Text>
                <Text style={styles.userName} numberOfLines={2}>{userName || 'Joueur'}</Text>
              </View>

              <View style={styles.headerRight}>
                <TouchableOpacity style={styles.profileButton} onPress={() => navigation.navigate('Profile')} activeOpacity={0.7}>
                  <View style={styles.profileInner}>
                    <Text style={styles.profileIcon}>👤</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Main Content */}
          <View style={styles.mainContent}>
            {/* Mes Leagues Section */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Mes Leagues</Text>
                <TouchableOpacity onPress={() => navigation.navigate('MyLeagues')}>
                  <Text style={styles.seeAllText}>Voir tout</Text>
                </TouchableOpacity>
              </View>

              {leagues.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>👥</Text>
                  <Text style={styles.emptyTitle}>Aucune league</Text>
                  <Text style={styles.emptySubtitle}>Créez ou rejoignez une league pour commencer</Text>
                  <View style={styles.emptyActions}>
                    <TouchableOpacity
                      style={styles.emptyButton}
                      onPress={() => navigation.navigate('CreateLeague')}
                    >
                      <Text style={styles.emptyButtonText}>Créer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.emptyButton, styles.emptyButtonOutline]}
                      onPress={() => navigation.navigate('JoinLeague')}
                    >
                      <Text style={[styles.emptyButtonText, styles.emptyButtonOutlineText]}>Rejoindre</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.leaguesCarousel}>
                  {leagues.map((league) => (
                    <TouchableOpacity
                      key={league.id}
                      style={styles.leagueCard}
                      onPress={() => navigation.navigate('LeagueDetail', { leagueId: league.id })}
                      activeOpacity={0.7}
                    >
                      <View style={styles.leagueCardTop}>
                        <Text style={styles.leagueCardIcon}>🏆</Text>
                        <View style={[
                          styles.leagueTypeBadge,
                          league.type === 'PUBLIC' ? styles.badgePublic : styles.badgePrivate,
                        ]}>
                          <Text style={styles.leagueTypeBadgeText}>
                            {league.type === 'PUBLIC' ? 'Public' : 'Privée'}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.leagueCardName} numberOfLines={2}>{league.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Prochains Matchs Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Prochains matchs</Text>

              {events.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyIcon}>📅</Text>
                  <Text style={styles.emptyTitle}>Aucun match à venir</Text>
                  <Text style={styles.emptySubtitle}>
                    {leagues.length === 0
                      ? 'Rejoignez une league pour voir des matchs'
                      : 'Aucun match programmé dans vos leagues'}
                  </Text>
                </View>
              ) : (
                events.map((event) => {
                  const sportSlug = event.sportSlug || 'football';
                  const icon = sportIcons[sportSlug] || '🏅';
                  const accentColor = sportColors[sportSlug] || '#3B82F6';

                  return (
                    <TouchableOpacity
                      key={event.id}
                      style={styles.eventCard}
                      onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.accentLine, { backgroundColor: accentColor }]} />

                      {/* Header */}
                      <View style={styles.eventCardHeader}>
                        <View style={[styles.eventIconContainer, { backgroundColor: accentColor }]}>
                          <Text style={styles.eventIconText}>{icon}</Text>
                        </View>
                        <View style={styles.eventMeta}>
                          <Text style={styles.eventCompetition}>{event.competition?.name || 'Compétition'}</Text>
                          {event.leagueNames && event.leagueNames.length > 0 && (
                            <View style={styles.leagueBadgesRow}>
                              {event.leagueNames.map((name, i) => (
                                <View key={i} style={styles.leagueBadge}>
                                  <Text style={styles.leagueBadgeText}>{name}</Text>
                                </View>
                              ))}
                            </View>
                          )}
                          <Text style={styles.eventTime}>{getRelativeTime(event.startsAt)}</Text>
                        </View>
                      </View>

                      {/* Teams */}
                      <View style={styles.teamsContainer}>
                        <View style={styles.team}>
                          <Text style={styles.teamName}>{event.homeCompetitor?.name || 'Équipe A'}</Text>
                        </View>
                        <View style={[
                          styles.vsCircle,
                          { backgroundColor: event.status === 'LIVE' ? '#EF4444' : accentColor },
                        ]}>
                          {event.result && (event.result as any).homeScore != null ? (
                            <Text style={styles.vsText}>
                              {(event.result as any).homeScore} - {(event.result as any).awayScore}
                            </Text>
                          ) : (
                            <Text style={styles.vsText}>VS</Text>
                          )}
                        </View>
                        <View style={styles.team}>
                          <Text style={styles.teamName}>{event.awayCompetitor?.name || 'Équipe B'}</Text>
                        </View>
                      </View>

                      {/* CTA */}
                      <View style={[styles.ctaButton, { backgroundColor: accentColor }]}>
                        <Text style={styles.ctaText}>Voir le match</Text>
                        <Text style={styles.arrowIcon}>→</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })
              )}
            </View>
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBar}>
            <NavLink icon="🏠" label="Accueil" active />
            <NavLink icon="🏆" label="Classements" onPress={() => navigation.navigate('Leaderboard')} />
            <NavLink icon="👥" label="Leagues" onPress={() => navigation.navigate('MyLeagues')} />
            <NavLink icon="📊" label="Résultats" onPress={() => navigation.navigate('Results')} />
            <NavLink icon="👤" label="Profil" onPress={() => navigation.navigate('Profile')} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  safeArea: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 120 },

  // Hero Header
  heroHeader: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 24 },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: { flex: 1 },
  welcomeLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#22D3EE',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  userName: {
    fontSize: 36,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 42,
  },
  headerRight: { alignItems: 'flex-end' },
  profileButton: { position: 'relative' },
  profileInner: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  profileIcon: { fontSize: 24 },

  // Main Content
  mainContent: { paddingHorizontal: 24, gap: 28 },

  // Section
  section: { gap: 14 },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { fontSize: 20, fontWeight: '900', color: '#FFFFFF' },
  seeAllText: { fontSize: 14, fontWeight: '600', color: '#22D3EE' },

  // Empty state
  emptyCard: {
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  emptyIcon: { fontSize: 36, marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF', marginBottom: 4 },
  emptySubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.5)', textAlign: 'center' },
  emptyActions: { flexDirection: 'row', gap: 12, marginTop: 16 },
  emptyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#22D3EE',
  },
  emptyButtonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#22D3EE',
  },
  emptyButtonText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  emptyButtonOutlineText: { color: '#22D3EE' },

  // League cards carousel
  leaguesCarousel: { flexDirection: 'row' },
  leagueCard: {
    width: 150,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 16,
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  leagueCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  leagueCardIcon: { fontSize: 24 },
  leagueTypeBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  badgePublic: { backgroundColor: 'rgba(16,185,129,0.2)' },
  badgePrivate: { backgroundColor: 'rgba(139,92,246,0.2)' },
  leagueTypeBadgeText: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.7)' },
  leagueCardName: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },

  // Event card
  eventCard: {
    backgroundColor: 'rgba(15,23,42,0.95)',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  eventCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
    marginTop: 4,
  },
  eventIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventIconText: { fontSize: 18 },
  eventMeta: { flex: 1 },
  eventCompetition: {
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.6)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  eventTime: { fontSize: 14, fontWeight: '600', color: '#22D3EE', marginTop: 2 },
  leagueBadgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 3 },
  leagueBadge: {
    backgroundColor: 'rgba(139,92,246,0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  leagueBadgeText: { fontSize: 9, fontWeight: '700', color: '#A78BFA' },

  // Teams
  teamsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 16,
  },
  team: { flex: 1, alignItems: 'center' },
  teamName: { fontSize: 15, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  vsCircle: {
    minWidth: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 8,
    paddingHorizontal: 8,
  },
  vsText: { fontSize: 11, fontWeight: '900', color: '#FFFFFF' },

  // CTA
  ctaButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 10,
  },
  ctaText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  arrowIcon: { fontSize: 14, color: '#FFFFFF', fontWeight: '700' },

  // Bottom Navigation
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15,23,42,0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  bottomNavBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    gap: 8,
  },
  navItem: {
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  navItemActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
  navIcon: { fontSize: 20 },
  navLabel: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.5)' },
  navLabelActive: { color: '#FFFFFF' },
});

export default HomeScreen;
