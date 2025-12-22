import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokenStorage } from '../utils/tokenStorage';
import { colors, typography, spacing } from '../theme';
import type { User } from '../types/auth.types';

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
        {/* Header avec avatar */}
        <View style={styles.header}>
          <View style={styles.headerLeft} />
          <TouchableOpacity style={styles.avatarButton} onPress={navigateToProfile}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase() : '?'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Welcome section */}
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>Bienvenue</Text>
          {user && (
            <Text style={styles.userName}>
              {user.firstName} {user.lastName}
            </Text>
          )}
        </View>

        {/* Stats cards */}
        <View style={styles.statsSection}>
          <View style={styles.statsContainer}>
            {/* Matchs joués */}
            <TouchableOpacity style={styles.statCard}>
              <View style={styles.statCardContent}>
                <View style={styles.statIcon}>
                  <Text style={styles.iconText}>⚽</Text>
                </View>
                <View style={styles.statInfo}>
                  <Text style={styles.statValue}>0</Text>
                  <Text style={styles.statLabel}>Matchs joués</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </View>
              <View style={styles.cardGradient} />
            </TouchableOpacity>

            {/* Points gagnés */}
            <TouchableOpacity style={styles.statCard}>
              <View style={styles.statCardContent}>
                <View style={styles.statIcon}>
                  <Text style={styles.iconText}>🏆</Text>
                </View>
                <View style={styles.statInfo}>
                  <Text style={styles.statValue}>0</Text>
                  <Text style={styles.statLabel}>Points gagnés</Text>
                </View>
                <Text style={styles.chevron}>›</Text>
              </View>
              <View style={styles.cardGradient} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27', // Fond bleu très foncé comme dans la maquette
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing[10],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    marginBottom: spacing[6],
  },
  headerLeft: {
    width: 50,
  },
  avatarButton: {
    padding: spacing[1],
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 217, 255, 0.2)',
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },
  welcomeSection: {
    paddingHorizontal: spacing[5],
    marginBottom: spacing[8],
  },
  welcomeText: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    marginBottom: spacing[2],
  },
  userName: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.extrabold,
    color: colors.primary, // Cyan
  },
  statsSection: {
    paddingHorizontal: spacing[5],
  },
  statsContainer: {
    gap: spacing[4],
  },
  statCard: {
    position: 'relative',
    backgroundColor: 'rgba(10, 14, 39, 0.8)',
    borderRadius: 20,
    padding: spacing[5],
    borderWidth: 2,
    borderColor: 'rgba(0, 217, 255, 0.3)',
    overflow: 'hidden',
  },
  cardGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'transparent',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    opacity: 0.3,
    // Effet gradient bleu/violet
    shadowColor: '#D946EF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  statCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[4],
    zIndex: 1,
  },
  statIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(0, 217, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: {
    fontSize: 24,
  },
  statInfo: {
    flex: 1,
  },
  statValue: {
    fontSize: typography.fontSize['3xl'],
    fontWeight: typography.fontWeight.extrabold,
    color: colors.text,
    marginBottom: spacing[1],
  },
  statLabel: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.medium,
    color: colors.text,
  },
  chevron: {
    fontSize: 32,
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
});

export default DashboardScreen;
