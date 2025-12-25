import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GradientBorder } from '../components/GradientBorder';
import { GlowContainer } from '../components/GlowContainer';
import { tokenStorage } from '../utils/tokenStorage';
import { colors, typography, spacing } from '../theme';
import type { User } from '../types/auth.types';
import { GradientText } from '../components/GradientText';

type RootStackParamList = {
  Dashboard: undefined;
  Profile: undefined;
};

type DashboardNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Dashboard'>;

const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<DashboardNavigationProp>();
  const [user, setUser] = useState<User | null>(null);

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
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header - Icône profil uniquement */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.profileIconButton} onPress={navigateToProfile}>
            <View style={styles.profileIcon}>
              <Text style={styles.profileIconText}>👤</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Bloc de bienvenue */}
        <View style={styles.welcomeSection}>
          <GradientText colors={[colors.primary, colors.secondary]} style={styles.welcomeText}>Bienvenue</GradientText>
          {user && (
            <GradientText
              colors={[colors.primary, colors.secondary]}
              style={styles.userName}
              children={`${user.firstName.toLowerCase()} ${user.lastName.toLowerCase()}`}
            />
          )}
        </View>

        {/* Carte d'informations (Stats) - Une seule carte avec bordure dégradée */}
        <View style={styles.statsSection}>
          <GradientBorder
            colors={[colors.primary, colors.secondary]}
            start={{ x: 0, y: 0.2 }}
            end={{ x: 0, y: 0.5}}
            borderWidth={1}
          >
            <View style={styles.statsCard}>
              {/* Ligne 1 - Matchs joués */}
              <View style={styles.statRow}>
                <GlowContainer
                  glowColor={colors.primary}
                  intensity={2}
                  animated={false}
                  borderRadius={20}
                  style={styles.iconGlow}
                >
                  <Text style={styles.statEmoji}>⚽</Text>
                </GlowContainer>
                <Text style={styles.statTextPrimary}>
                  <Text style={styles.statNumberPrimary}>0</Text> Matchs joués
                </Text>
              </View>

              {/* Ligne 2 - Points gagnés */}
              <View style={styles.statRow}>
                <GlowContainer
                  glowColor={colors.secondary}
                  intensity={2}
                  animated={false}
                  borderRadius={20}
                  style={styles.iconGlow}
                >
                  <Text style={styles.statEmoji}>🏆</Text>
                </GlowContainer>
                <Text style={styles.statTextSecondary}>
                  <Text style={styles.statNumberSecondary}>0</Text> Points gagnés
                </Text>
              </View>
            </View>
          </GradientBorder>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // Noir pur
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing[10],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    marginBottom: spacing[8],
  },
  profileIconButton: {
    padding: spacing[1],
  },
  profileIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.primary, // Bleu néon
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileIconText: {
    fontSize: 20,
  },
  welcomeSection: {
    paddingHorizontal: spacing[5],
    marginBottom: spacing[8],
  },
  welcomeText: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing[2],
  },
  userName: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary, // Bleu néon
    marginBottom: spacing[2],
  },
  subtitle: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.normal,
  },
  statsSection: {
    paddingHorizontal: spacing[5],
  },
  gradientBorder: {
    borderRadius: 16,
    padding: 1, // Épaisseur de la bordure dégradée
  },
  statsCard: {
    backgroundColor: colors.card, // #1a1a1a
    borderRadius: 15,
    padding: spacing[5],
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[5],
  },
  iconGlow: {
    marginRight: spacing[4],
  },
  statEmoji: {
    fontSize: 28,
  },
  statTextPrimary: {
    fontSize: typography.fontSize.base,
    color: colors.primary,
    fontWeight: typography.fontWeight.normal,
  },
  statTextSecondary: {
    fontSize: typography.fontSize.base,
    color: colors.secondary,
    fontWeight: typography.fontWeight.normal,
  },
  statNumberPrimary: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },
  statNumberSecondary: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.semibold,
    color: colors.secondary,
  },
});

export default DashboardScreen;
