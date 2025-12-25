import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GradientBorder } from '../components/GradientBorder';
import { tokenStorage } from '../utils/tokenStorage';
import { authService } from '../services/auth.service';
import { googleAuthService } from '../services/googleAuth.service';
import { colors, typography, spacing } from '../theme';
import type { User } from '../types/auth.types';

type RootStackParamList = {
  Auth: undefined;
  Profile: undefined;
};

type ProfileNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Profile'>;

const ProfileScreen: React.FC = () => {
  const navigation = useNavigation<ProfileNavigationProp>();
  const [user, setUser] = useState<User | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

  const handleLogout = async () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        {
          text: 'Annuler',
          style: 'cancel',
        },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoggingOut(true);

              // Déconnexion de Google si applicable
              await googleAuthService.signOut();

              // Déconnexion du backend et suppression des tokens
              await authService.logout();

              // Navigation vers l'écran d'authentification
              navigation.reset({
                index: 0,
                routes: [{ name: 'Auth' }],
              });
            } catch (error) {
              console.error('Logout error:', error);
              Alert.alert(
                'Erreur',
                'Une erreur est survenue lors de la déconnexion'
              );
            } finally {
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        {/* Header - Bouton fermeture */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.closeIcon}>✕</Text>
          </TouchableOpacity>
        </View>

        {/* Carte Profil avec bordure dégradée */}
        <GradientBorder
          colors={[colors.primary, colors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientBorder}
          borderRadius={20}
          borderWidth={1}
        >
          <View style={styles.profileCard}>
            {/* Avatar utilisateur */}
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarIcon}>👤</Text>
            </View>

            {/* Informations utilisateur */}
            {user && (
              <>
                <Text style={styles.userName}>
                  {user.firstName} {user.lastName}
                </Text>
                <Text style={styles.userEmail}>{user.email}</Text>
              </>
            )}

            {/* Séparateur */}
            <View style={styles.separator} />

            {/* Actions utilisateur */}
            <View style={styles.actionsContainer}>
              {/* Paramètres */}
              <TouchableOpacity style={styles.actionButton}>
                <Text style={styles.actionIcon}>⚙️</Text>
                <Text style={styles.actionText}>Paramètres</Text>
              </TouchableOpacity>

              {/* Déconnexion */}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? (
                  <ActivityIndicator color="#ff4444" size="small" />
                ) : (
                  <>
                    <Text style={styles.actionIcon}>🔒</Text>
                    <Text style={styles.logoutText}>Déconnexion</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </GradientBorder>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000', // Noir pur
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing[5],
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingTop: spacing[4],
    paddingBottom: spacing[6],
  },
  closeButton: {
    padding: spacing[2],
  },
  closeIcon: {
    fontSize: 24,
    color: colors.textSecondary,
  },
  gradientBorder: {
    borderRadius: 20,
    padding: 1, // Épaisseur de la bordure dégradée
    marginHorizontal: spacing[4],
    marginTop: spacing[10],
  },
  profileCard: {
    backgroundColor: colors.card, // #1a1a1a
    borderRadius: 19,
    padding: spacing[6],
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  avatarIcon: {
    fontSize: 56,
  },
  userName: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  userEmail: {
    fontSize: typography.fontSize.base,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing[6],
  },
  separator: {
    height: 1,
    backgroundColor: '#333333',
    marginVertical: spacing[4],
  },
  actionsContainer: {
    gap: spacing[3],
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
  },
  actionIcon: {
    fontSize: 24,
    marginRight: spacing[3],
  },
  actionText: {
    fontSize: typography.fontSize.base,
    color: colors.text,
    fontWeight: typography.fontWeight.normal,
  },
  logoutText: {
    fontSize: typography.fontSize.base,
    color: '#ff4444', // Rouge pour déconnexion
    fontWeight: typography.fontWeight.semibold,
  },
});

export default ProfileScreen;
