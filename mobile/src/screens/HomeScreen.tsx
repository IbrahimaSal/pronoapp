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
import { GradientText } from '../components/GradientText';
import { GradientBorder } from '../components/GradientBorder';
import { GlowContainer } from '../components/GlowContainer';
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

  return (
    <ImageBackground
      source={require('../assets/images/space-background.jpg')}
      style={styles.container}
      resizeMode="cover"
    >
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Text style={styles.welcomeText}>Bienvenue</Text>
              {user && (
                <GradientText
                  colors={[colors.primary, colors.secondary]}
                  style={styles.userName}
                >
                  {`${user.firstName.toLowerCase()} ${user.lastName.toLowerCase()}`}
                </GradientText>
              )}
            </View>

            <TouchableOpacity onPress={navigateToProfile} style={styles.headerRight}>
              <GlowContainer
                glowColor={colors.primary}
                intensity={2}
                animated={false}
                borderRadius={30}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarIcon}>👤</Text>
                </View>
              </GlowContainer>
              <View style={styles.levelBadge}>
                <Text style={styles.levelText}>Niveau 5</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Barre de recherche - ÉCLAT MAXIMAL */}
          <GradientBorder
            // L'ajout du blanc au centre crée l'effet "brillance"
            colors={[colors.primary, '#FFFFFF', colors.secondary]}
            // Diagonale complète pour éviter les zones sombres
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            borderRadius={25}
            borderWidth={1.2}
            style={styles.searchContainer}
          >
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
          </GradientBorder>

          {/* Liste des compétitions */}
          <View style={styles.competitionsContainer}>
            {mockCompetitions.map((competition) => (
              <CompetitionCard
                key={competition.id}
                competition={competition}
                onPress={() => console.log('Competition pressed:', competition.id)}
                // Assure-toi que CompetitionCard utilise aussi GradientBorder 
                // avec start={0,0} end={1,1} et glowIntensity={8}
              />
            ))}
          </View>
        </ScrollView>

        {/* Bottom Navigation */}
        <View style={styles.bottomNav}>
          <View style={styles.bottomNavGradient}>
            <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
              <GlowContainer
                glowColor={colors.primary}
                intensity={3}
                animated={false}
                borderRadius={15}
              >
                <Text style={[styles.navIcon, styles.navIconActive]}>🏠</Text>
              </GlowContainer>
              <Text style={[styles.navLabel, styles.navLabelActive]}>Accueil</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.navItem} activeOpacity={0.7}>
              <Text style={styles.navIcon}>🏆</Text>
              <Text style={styles.navLabel}>Mes comptes</Text>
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
    paddingTop: spacing[4],
    marginBottom: spacing[6],
  },
  headerLeft: {
    flex: 1,
  },
  welcomeText: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.normal,
    color: colors.text,
    marginBottom: spacing[1],
  },
  userName: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
  },
  headerRight: {
    alignItems: 'center',
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarIcon: {
    fontSize: 24,
  },
  levelBadge: {
    marginTop: spacing[2],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    backgroundColor: colors.primary + '30',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  levelText: {
    fontSize: typography.fontSize.xs,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  searchContainer: {
    marginHorizontal: spacing[5],
    marginBottom: spacing[6],
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#00000060',
    borderRadius: 24,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  searchIcon: {
    fontSize: 18,
    marginRight: spacing[3],
  },
  searchInput: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.text,
  },
  competitionsContainer: {
    paddingHorizontal: spacing[5],
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  bottomNavGradient: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingBottom: spacing[6],
    paddingTop: spacing[4],
    backgroundColor: '#000000cc',
  },
  navItem: {
    alignItems: 'center',
    gap: spacing[1],
  },
  navIcon: {
    fontSize: 24,
    opacity: 0.6,
  },
  navIconActive: {
    opacity: 1,
  },
  navLabel: {
    fontSize: typography.fontSize.xs,
    color: colors.textSecondary,
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
});

export default HomeScreen;
