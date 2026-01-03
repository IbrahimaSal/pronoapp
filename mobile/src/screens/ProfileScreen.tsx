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
import { GradientText } from '../components/GradientText';
import { GlowContainer } from '../components/GlowContainer';
import { tokenStorage } from '../utils/tokenStorage';
import { authService } from '../services/auth.service';
import { googleAuthService } from '../services/googleAuth.service';
import { colors, typography, spacing } from '../theme';
import type { User } from '../types/auth.types';

type RootStackParamList = {
  AuthChoice: undefined;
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

              // Navigation vers l'écran de choix (inscription/connexion)
              navigation.reset({
                index: 0,
                routes: [{ name: 'AuthChoice' }],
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
          <GradientBorder
            colors={['#00AEEF', '#0080FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            borderRadius={20}
            borderWidth={1}
          >
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.closeIcon}>✕</Text>
            </TouchableOpacity>
          </GradientBorder>
        </View>

        {/* Carte Profil avec bordure dégradée */}
        <GradientBorder
          colors={['#00AEEF', '#0080FF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          borderRadius={20}
          borderWidth={2}
        >
          <View style={styles.profileCard}>
            {/* Avatar utilisateur avec glow */}
            <View style={styles.avatarContainer}>
              <GlowContainer
                glowColor="#00AEEF"
                intensity={4}
                animated={true}
                borderRadius={50}
              >
                <Text style={styles.avatarIcon}>👤</Text>
              </GlowContainer>
            </View>

            {/* Informations utilisateur */}
            {user && (
              <View style={styles.userInfoContainer}>
                <GradientText
                  colors={['#00AEEF', '#0080FF']}
                  style={styles.userName}
                >
                  {`${user.firstName} ${user.lastName}`}
                </GradientText>
                <GradientText
                  colors={['#00AEEF', '#0080FF']}
                  style={styles.userEmail}
                >
                  {user.email}
                </GradientText>
              </View>
            )}

            {/* Séparateur */}
            <View style={styles.separator} />

            {/* Actions utilisateur */}
            <View style={styles.actionsContainer}>
              {/* Paramètres */}
              <GradientBorder
                colors={['#00AEEF', '#0080FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                borderRadius={12}
                borderWidth={2}
              >
                <TouchableOpacity style={styles.actionButton}>
                  <View style={styles.iconContainer}>
                    <GlowContainer
                      glowColor="#00AEEF"
                      intensity={2}
                      animated={true}
                      borderRadius={20}
                    >
                      <Text style={styles.actionIcon}>⚙️</Text>
                    </GlowContainer>
                  </View>
                  <GradientText
                    colors={['#00AEEF', '#0080FF']}
                    style={styles.actionText}
                  >
                    Paramètres
                  </GradientText>
                </TouchableOpacity>
              </GradientBorder>

              {/* Déconnexion avec effet néon rouge */}
              <GradientBorder
                colors={['#ff4444', '#cc0000']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                borderRadius={12}
                borderWidth={2}
              >
                <TouchableOpacity
                  style={styles.logoutButton}
                  onPress={handleLogout}
                  disabled={isLoggingOut}
                >
                  {isLoggingOut ? (
                    <ActivityIndicator color="#ff4444" size="small" />
                  ) : (
                    <>
                      <View style={styles.iconContainer}>
                        <GlowContainer
                          glowColor="#ff4444"
                          intensity={2}
                          animated={true}
                          borderRadius={20}
                        >
                          <Text style={styles.actionIcon}>🔒</Text>
                        </GlowContainer>
                      </View>
                      <Text style={styles.logoutText}>Déconnexion</Text>
                    </>
                  )}
                </TouchableOpacity>
              </GradientBorder>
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
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 24,
    color: '#00AEEF',
  },
  profileCard: {
    backgroundColor: '#000000',
    borderRadius: 19,
    padding: spacing[6],
    shadowColor: 'rgba(0, 174, 239, 0.5)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  avatarIcon: {
    fontSize: 56,
  },
  userInfoContainer: {
    width: '100%',
    alignItems: 'center',
    textAlign: 'center',
    marginBottom: spacing[6],
  },
  userName: {
    fontSize: typography.fontSize['2xl'],
    fontWeight: typography.fontWeight.bold,
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  userEmail: {
    fontSize: typography.fontSize.base,
    textAlign: 'center',
    opacity: 0.8,
  },
  separator: {
    height: 1,
    backgroundColor: 'rgba(0, 174, 239, 0.3)',
    marginVertical: spacing[5],
  },
  actionsContainer: {
    gap: spacing[4],
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: '#000000',
    borderRadius: 11,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    backgroundColor: '#000000',
    borderRadius: 11,
  },
  iconContainer: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  actionIcon: {
    fontSize: 24,
  },
  actionText: {
    fontSize: typography.fontSize.base,
    fontWeight: typography.fontWeight.semibold,
    flex: 1,
  },
  logoutText: {
    fontSize: typography.fontSize.base,
    color: '#ff4444',
    fontWeight: typography.fontWeight.semibold,
    flex: 1,
  },
});

export default ProfileScreen;
