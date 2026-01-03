import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
  Dashboard: undefined;
  Profile: undefined;
};

type HomeNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

// Composant EventCard
interface EventCardProps {
  sport: string;
  match: string;
  homeTeam: string;
  awayTeam: string;
  homeEmoji: string;
  awayEmoji: string;
  startTime: string;
  prediction: string;
  rank: string;
  winRate: string;
  pronostics: string;
  accentColor: string;
  icon: string;
}

const EventCard: React.FC<EventCardProps> = ({
  sport,
  match,
  homeTeam,
  awayTeam,
  homeEmoji,
  awayEmoji,
  startTime,
  prediction,
  rank,
  winRate,
  pronostics,
  accentColor,
  icon,
}) => {
  const getPredictionBadgeStyle = () => {
    if (prediction === "Pronostic enregistré ✓") {
      return styles.badgeSuccess;
    } else if (prediction === "Pronostic imminent") {
      return styles.badgeWarning;
    }
    return styles.badgePrimary;
  };

  const getPredictionText = () => {
    if (prediction === "Pronostic enregistré ✓") {
      return "✓ Enregistré";
    } else if (prediction === "Pronostic imminent") {
      return "🔥 Imminent";
    }
    return "À faire";
  };

  return (
    <View style={styles.eventCard}>
      {/* Top accent line */}
      <View style={[styles.accentLine, { backgroundColor: accentColor }]} />

      {/* Header with icon and badge */}
      <View style={styles.cardHeader}>
        <View style={[styles.iconContainer, { backgroundColor: accentColor }]}>
          <Text style={styles.iconText}>{icon}</Text>
        </View>
        <View style={getPredictionBadgeStyle()}>
          <Text style={styles.badgeText}>{getPredictionText()}</Text>
        </View>
      </View>

      {/* Sport and Match Title */}
      <Text style={styles.sportLabel}>{sport}</Text>
      <Text style={styles.matchTitle}>{match}</Text>

      {/* Teams Match */}
      <View style={styles.teamsContainer}>
        <View style={styles.teamsInner}>
          {/* Home Team */}
          <View style={styles.team}>
            <Text style={styles.teamEmoji}>{homeEmoji}</Text>
            <Text style={styles.teamName}>{homeTeam}</Text>
          </View>

          {/* VS Circle */}
          <View style={[styles.vsCircle, { backgroundColor: accentColor }]}>
            <Text style={styles.vsText}>VS</Text>
          </View>

          {/* Away Team */}
          <View style={styles.team}>
            <Text style={styles.teamEmoji}>{awayEmoji}</Text>
            <Text style={styles.teamName}>{awayTeam}</Text>
          </View>
        </View>
      </View>

      {/* Time Info */}
      <View style={styles.timeContainer}>
        <Text style={styles.clockIcon}>🕐</Text>
        <Text style={styles.timeText}>{startTime}</Text>
        {startTime.includes("min") && !startTime.includes("Demain") && !startTime.includes("demain") && (
          <Text style={styles.liveText}>LIVE</Text>
        )}
      </View>

      {/* Stats - 3 columns */}
      <View style={styles.statsContainer}>
        {/* Rang */}
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>RANG</Text>
          <Text style={[styles.statValue, { color: accentColor }]}>{rank}</Text>
        </View>

        {/* Win Rate */}
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>RÉUSSITE</Text>
          <Text style={styles.statValueSuccess}>{winRate}</Text>
        </View>

        {/* Pronostics */}
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>TOTAL</Text>
          <Text style={styles.statValueCyan}>{pronostics}</Text>
        </View>
      </View>

      {/* CTA Button */}
      <TouchableOpacity style={[styles.ctaButton, { backgroundColor: accentColor }]}>
        <Text style={styles.ctaText}>Voir le match</Text>
        <Text style={styles.arrowIcon}>→</Text>
      </TouchableOpacity>
    </View>
  );
};

// Composant NavLink
interface NavLinkProps {
  icon: string;
  label: string;
  active?: boolean;
  onPress?: () => void;
}

const NavLink: React.FC<NavLinkProps> = ({ icon, label, active = false, onPress }) => {
  return (
    <TouchableOpacity
      style={[styles.navItem, active && styles.navItemActive]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Text style={styles.navIcon}>{icon}</Text>
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>{label}</Text>
    </TouchableOpacity>
  );
};

// Composant principal
const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const [timeRemaining, setTimeRemaining] = useState({ min: 37, sec: 46 });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev.sec === 0) {
          if (prev.min === 0) {
            return prev;
          }
          return { min: prev.min - 1, sec: 59 };
        }
        return { min: prev.min, sec: prev.sec - 1 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const navigateToProfile = () => {
    navigation.navigate('Profile');
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Hero Header */}
          <View style={styles.heroHeader}>
            <View style={styles.headerContent}>
              <View style={styles.headerLeft}>
                <Text style={styles.welcomeLabel}>Bienvenue</Text>
                <Text style={styles.userName}>iba{'\n'}moulinga</Text>
              </View>

              <View style={styles.headerRight}>
                <TouchableOpacity style={styles.profileButton} onPress={navigateToProfile} activeOpacity={0.7}>
                  <View style={styles.profileInner}>
                    <Text style={styles.profileIcon}>👤</Text>
                  </View>
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelText}>Lvl 5</Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Level Progress */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progression</Text>
                <Text style={styles.progressXP}>1250 / 2000 XP</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View style={[styles.progressBar, { width: '62.5%' }]} />
              </View>
            </View>
          </View>

          {/* Main Content */}
          <View style={styles.mainContent}>
            {/* FOOTBALL */}
            <View style={styles.sportSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionEmoji}>⚽</Text>
                <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionSubtitle}>Sport</Text>
                  <Text style={styles.sectionTitle}>Football - Ligue 1</Text>
                </View>
              </View>
              <EventCard
                sport="Football - Ligue 1"
                match="PSG vs OM"
                homeTeam="PSG"
                awayTeam="OM"
                homeEmoji="🔵"
                awayEmoji="🟠"
                startTime={`Démarre dans ${timeRemaining.min}min ${timeRemaining.sec}s`}
                prediction="Pronostic à faire"
                rank="64"
                winRate="72%"
                pronostics="75"
                accentColor="#3B82F6"
                icon="⚽"
              />
            </View>

            {/* BASKETBALL */}
            <View style={styles.sportSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionEmoji}>🏀</Text>
                <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionSubtitle}>Sport</Text>
                  <Text style={styles.sectionTitle}>Basketball NBA</Text>
                </View>
              </View>
              <EventCard
                sport="Basketball NBA"
                match="Atlanta vs Boston"
                homeTeam="Atlanta"
                awayTeam="Boston"
                homeEmoji="🔴"
                awayEmoji="🟢"
                startTime="Demain 02h12min"
                prediction="Pronostic imminent"
                rank="64"
                winRate="72%"
                pronostics="42"
                accentColor="#F97316"
                icon="🏀"
              />
            </View>

            {/* TENNIS */}
            <View style={styles.sportSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionEmoji}>🎾</Text>
                <View style={styles.sectionTitleContainer}>
                  <Text style={styles.sectionSubtitle}>Sport</Text>
                  <Text style={styles.sectionTitle}>Tennis - ATP 500</Text>
                </View>
              </View>
              <EventCard
                sport="Tennis ATP 500"
                match="Sinner vs Fritz"
                homeTeam="Sinner"
                awayTeam="Fritz"
                homeEmoji="🏆"
                awayEmoji="🎾"
                startTime="Débute demain à 17h"
                prediction="Pronostic enregistré ✓"
                rank="52"
                winRate="76%"
                pronostics="34"
                accentColor="#10B981"
                icon="🎾"
              />
            </View>
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavBar}>
            <NavLink icon="🏠" label="Accueil" active />
            <NavLink icon="🏆" label="Classements" />
            <NavLink icon="⚡" label="Trending" />
            <NavLink icon="📊" label="Résultats" />
            <NavLink icon="👤" label="Profil" onPress={navigateToProfile} />
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 120,
  },

  // Hero Header
  heroHeader: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  headerLeft: {
    flex: 1,
  },
  welcomeLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#22D3EE',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  userName: {
    fontSize: 48,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 56,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  profileButton: {
    position: 'relative',
  },
  profileInner: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  profileIcon: {
    fontSize: 28,
  },
  levelBadge: {
    position: 'absolute',
    bottom: -8,
    right: -8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: '#22D3EE',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  levelText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Progress Section
  progressSection: {
    gap: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  progressXP: {
    fontSize: 14,
    fontWeight: '900',
    color: '#22D3EE',
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3B82F6',
    borderRadius: 6,
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
  },

  // Main Content
  mainContent: {
    paddingHorizontal: 24,
    gap: 24,
  },
  sportSection: {
    gap: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionEmoji: {
    fontSize: 32,
  },
  sectionTitleContainer: {
    flex: 1,
  },
  sectionSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Event Card
  eventCard: {
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    overflow: 'hidden',
  },
  accentLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
    marginTop: 6,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  iconText: {
    fontSize: 20,
  },
  badgePrimary: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#3B82F6',
    borderRadius: 12,
  },
  badgeWarning: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F97316',
    borderRadius: 12,
  },
  badgeSuccess: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#10B981',
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  sportLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  matchTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 24,
  },

  // Teams Container
  teamsContainer: {
    marginBottom: 24,
    padding: 20,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  teamsInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
  },
  team: {
    flex: 1,
    alignItems: 'center',
    gap: 8,
  },
  teamEmoji: {
    fontSize: 36,
  },
  teamName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  vsCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  vsText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#FFFFFF',
  },

  // Time Container
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.4)',
    marginBottom: 20,
  },
  clockIcon: {
    fontSize: 16,
  },
  timeText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  liveText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#EF4444',
  },

  // Stats Container
  statsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 20,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
  },
  statValueSuccess: {
    fontSize: 24,
    fontWeight: '900',
    color: '#10B981',
  },
  statValueCyan: {
    fontSize: 24,
    fontWeight: '900',
    color: '#22D3EE',
  },

  // CTA Button
  ctaButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  ctaText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  arrowIcon: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Bottom Navigation
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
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
  navItemActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  navIcon: {
    fontSize: 20,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.5)',
  },
  navLabelActive: {
    color: '#FFFFFF',
  },
});

export default HomeScreen;
