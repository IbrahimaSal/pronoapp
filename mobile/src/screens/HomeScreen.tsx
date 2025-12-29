import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ImageBackground,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CompetitionCard } from '../components/CompetitionCard';
import { mockCompetitions } from '../data/mockCompetitions';
import { tokenStorage } from '../utils/tokenStorage';
import { colors, typography, spacing } from '../theme';
import type { User } from '../types/auth.types';

type RootStackParamList = {
  Home: undefined;
  Profile: undefined;
};

type HomeNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeNavigationProp>();
  const [user, setUser] = useState<User | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNavBar, setShowNavBar] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userData = await tokenStorage.getUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const navigateToProfile = () => {
    navigation.navigate('Profile');
  };

  const handleScroll = (event: any) => {
    const scrollY = event.nativeEvent.contentOffset.y;
    // Afficher la navbar si on a scrollé plus de 100px
    setShowNavBar(scrollY > 100);
  };

  return (
    <ImageBackground
      source={require('../assets/images/realbackgroundimage.png')}
      style={styles.container}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.welcomeText}>Bienvenue</Text>
              {user && (
                <Text style={styles.userName}>
                  {`${user.firstName.toLowerCase()} ${user.lastName.toLowerCase()}`}
                </Text>
              )}
            </View>

            <View style={styles.headerRight}>
              <TouchableOpacity onPress={navigateToProfile}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarIcon}>👤</Text>
                </View>
              </TouchableOpacity>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Niveau 5</Text>
              </View>
            </View>
          </View>

          {/* Barre de recherche */}
          <View style={styles.searchContainer}>
            <View style={styles.searchBar}>
              <Text style={styles.searchIcon}>🔍</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Rechercher événement ou compétition"
                placeholderTextColor={colors.textSecondary}
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </View>

          {/* Liste des compétitions */}
          <View style={styles.competitionsContainer}>
            {mockCompetitions.map((competition) => (
              <View key={competition.id}>
                <View style={styles.competitionHeader}>
                  <Text style={styles.competitionIcon}>{competition.icon}</Text>
                  <Text style={styles.competitionTitle}>{competition.name}</Text>
                </View>
                <CompetitionCard
                  competition={competition}
                  onPress={() => console.log('Competition pressed:', competition.id)}
                />
                <View style={styles.statsFooter}>
                  <Text style={styles.footerText}>
                    👑 Rang : {competition.userRank}  |  🎯 Réussite : <Text style={[styles.footerSuccessRate, {
                      color: competition.successRate >= 70 ? colors.success :
                             competition.successRate >= 50 ? '#FF9800' : colors.error
                    }]}>{competition.successRate}%</Text>  |  🧠 {competition.totalPredictions} pronostics
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Bottom Navigation - Apparait au scroll */}
        {showNavBar && (
          <View style={styles.bottomNav}>
            <View style={styles.bottomNavBar}>
              <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
                <Text style={[styles.navIcon, styles.navIconActive]}>🏠</Text>
                <Text style={[styles.navLabel, styles.navLabelActive]}>Accueil</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
                <Text style={styles.navIcon}>🏆</Text>
                <Text style={styles.navLabel}>Comptes</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
                <Text style={styles.navIcon}>🔍</Text>
                <Text style={styles.navLabel}>Recherche</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
                <Text style={styles.navIcon}>📊</Text>
                <Text style={styles.navLabel}>Résultats</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
                <Text style={styles.navIcon}>👤</Text>
                <Text style={styles.navLabel}>Profil</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </SafeAreaView>
    </ImageBackground>
  );
};



const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    paddingBottom: spacing[4],
  },
  headerLeft: {
    flex: 1,
  },
  welcomeText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.normal,
    color: '#FFFFFF',
    marginBottom: spacing[1],
    opacity: 0.9,
  },
  userName: {
    fontSize: 32,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
  },
  headerRight: {
    alignItems: 'center',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  avatarIcon: {
    fontSize: 28,
  },
  levelBadge: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    backgroundColor: '#1E3A5F',
    borderRadius: 20,
  },
  levelText: {
    fontSize: typography.fontSize.sm,
    fontWeight: typography.fontWeight.semibold,
    color: '#FFFFFF',
  },
  searchContainer: {
    marginHorizontal: spacing[5],
    marginBottom: spacing[5],
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 25,
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  searchIcon: {
    fontSize: 20,
    marginRight: spacing[3],
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: '#666666',
  },
  competitionsContainer: {
    paddingHorizontal: spacing[5],
  },
  competitionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
    marginTop: spacing[2],
  },
  competitionIcon: {
    fontSize: 24,
    marginRight: spacing[2],
  },
  competitionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
  },
  statsFooter: {
    backgroundColor: 'transparent',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderRadius: 15,
    marginTop: -spacing[3],
    marginBottom: spacing[5],
  },
  footerText: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
    textAlign: 'center',
  },
  footerSuccessRate: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.bold,
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomNavBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: spacing[6],
    paddingTop: spacing[4],
    backgroundColor: '#C8A882',
  },
  navItem: {
    alignItems: 'center',
    gap: spacing[1],
  },
  navIcon: {
    fontSize: 26,
    opacity: 0.5,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: typography.fontSize.xs,
    color: '#FFFFFF',
    opacity: 0.7,
  },
  navLabelActive: {
    color: colors.secondary,
    fontWeight: typography.fontWeight.semibold,
    opacity: 1,
  },
});

export default HomeScreen;
