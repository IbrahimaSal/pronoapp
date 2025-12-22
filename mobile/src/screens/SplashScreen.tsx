import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  SafeAreaView,
  Dimensions,
  Pressable,
  ImageBackground,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { tokenStorage } from '../utils/tokenStorage';
import { apiService } from '../services/api.service';
import { API_CONFIG } from '../config/api.config';

type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Dashboard: undefined;
  Auth: undefined;
};

type SplashNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

const { width, height } = Dimensions.get('window');

interface SplashScreenProps {}

const SplashScreen: React.FC<SplashScreenProps> = () => {
  const navigation = useNavigation<SplashNavigationProp>();

  // Animations
  const logoScaleAnim = useRef(new Animated.Value(0.5)).current;
  const logoOpacityAnim = useRef(new Animated.Value(0)).current;
  const subtitleOpacityAnim = useRef(new Animated.Value(0)).current;
  const loaderOpacityAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // State
  const [connectionError, setConnectionError] = React.useState(false);
  const [isRetrying, setIsRetrying] = React.useState(false);

  useEffect(() => {
    startSplashAnimation();
  }, []);

  const startSplashAnimation = () => {
    setConnectionError(false);
    setIsRetrying(false);

    // Reset animations
    logoScaleAnim.setValue(0.5);
    logoOpacityAnim.setValue(0);
    subtitleOpacityAnim.setValue(0);
    loaderOpacityAnim.setValue(0);
    glowAnim.setValue(0);

    // Logo entrance with glow effect
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoScaleAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacityAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.loop(
          Animated.sequence([
            Animated.timing(glowAnim, {
              toValue: 1,
              duration: 1500,
              useNativeDriver: false,
            }),
            Animated.timing(glowAnim, {
              toValue: 0,
              duration: 1500,
              useNativeDriver: false,
            }),
          ])
        ),
      ]),
      Animated.timing(subtitleOpacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(loaderOpacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Initialize app after 2.5 seconds
    const timer = setTimeout(() => {
      initializeApp();
    }, 2500);

    return () => clearTimeout(timer);
  };

  const initializeApp = async () => {
    try {
      // Simulating config loading (A/B tests, feature flags, etc.)
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Check if user is already logged in
      const isLoggedIn = await checkUserSession();

      // Navigate based on user state
      if (isLoggedIn) {
        // Utilisateur connecté avec token valide → aller directement au Dashboard
        console.log('[SplashScreen] User authenticated, navigating to Dashboard');
        navigation.replace('Dashboard');
      } else {
        // Pas de session valide → onboarding ou login
        const onboardingSkipped = await checkOnboardingStatus();
        if (onboardingSkipped) {
          navigation.replace('Auth');
        } else {
          navigation.replace('Onboarding');
        }
      }
    } catch (error) {
      console.error('Initialization error:', error);
      setConnectionError(true);
    }
  };

  const checkUserSession = async (): Promise<boolean> => {
    try {
      // 1. Vérifier si des tokens existent
      const tokens = await tokenStorage.getTokens();
      if (!tokens) {
        console.log('[SplashScreen] No tokens found');
        return false;
      }

      // 2. Vérifier si l'accessToken est encore valide
      // Si expiré, tenter de refresh avec le refreshToken
      const now = Date.now();
      const expiresAt = await tokenStorage.getExpiresAt();

      if (expiresAt && now < expiresAt) {
        // Token encore valide
        console.log('[SplashScreen] Access token still valid');
        return true;
      }

      // 3. Token expiré, tenter un refresh
      console.log('[SplashScreen] Access token expired, attempting refresh');
      try {
        const response = await apiService.post(API_CONFIG.ENDPOINTS.AUTH.REFRESH, {
          refreshToken: tokens.refreshToken,
        });

        // Sauvegarder les nouveaux tokens
        await tokenStorage.setTokens(
          response.accessToken,
          response.refreshToken,
          response.user,
          response.expiresIn
        );

        console.log('[SplashScreen] Token refreshed successfully');
        return true;
      } catch (refreshError) {
        console.log('[SplashScreen] Refresh failed, user needs to login again');
        // Refresh échoué, supprimer les tokens invalides
        await tokenStorage.clearTokens();
        return false;
      }
    } catch (error) {
      console.error('[SplashScreen] Error checking session:', error);
      return false;
    }
  };

  const checkOnboardingStatus = async (): Promise<boolean> => {
    // TODO: Check AsyncStorage for onboarding_completed flag
    return false;
  };

  const handleRetry = () => {
    startSplashAnimation();
  };

  const glowInterpolation = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 30],
  });

  return (
    <SafeAreaView style={styles.container}>
      {/* Temporary background - replace ImageBackground with your stadium-pattern.png */}
      <View style={styles.background}>
        <View style={styles.content}>
          {/* Logo avec effet neon */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ scale: logoScaleAnim }],
                opacity: logoOpacityAnim,
              },
            ]}
          >
            {/* Glow effect background */}
            <Animated.View
              style={[
                styles.glowEffect,
                {
                  shadowOpacity: glowInterpolation.interpolate({
                    inputRange: [0, 30],
                    outputRange: [0.3, 0.8],
                  }),
                },
              ]}
            />

            {/* Logo box - Neon style */}
            <View style={styles.neonBox}>
              <Text style={styles.logoText}>BIF</Text>
              <View style={styles.neonBorder} />
            </View>
          </Animated.View>

          {/* Welcome text */}
          <Animated.View
            style={[
              styles.textContainer,
              { opacity: subtitleOpacityAnim },
            ]}
          >
            <Text style={styles.title}>Bienvenue sur BIF</Text>
            <Text style={styles.subtitle}>
              Prédis, compare, gagne des points
            </Text>
          </Animated.View>

          {/* Loader or Error */}
          {connectionError ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorTitle}>⚠️ Problème de connexion</Text>
              <Text style={styles.errorMessage}>
                Impossible de charger les données de l'application
              </Text>
              <Animated.View style={{ opacity: loaderOpacityAnim }}>
                <RetryButton
                  onPress={handleRetry}
                  text={isRetrying ? 'Réessai en cours...' : 'Réessayer'}
                  disabled={isRetrying}
                />
              </Animated.View>
            </View>
          ) : (
            <Animated.View style={{ opacity: loaderOpacityAnim }}>
              <View style={styles.loaderContainer}>
                <ActivityIndicator
                  size="large"
                  color="#00d4ff"
                  style={styles.loader}
                />
                <Text style={styles.loadingText}>Chargement...</Text>
              </View>
            </Animated.View>
          )}

          {/* Branding footer */}
          <Text style={styles.footer}>⚽ Faites vos pronos maintenant</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

interface RetryButtonProps {
  onPress: () => void;
  text: string;
  disabled?: boolean;
}

const RetryButton: React.FC<RetryButtonProps> = ({
  onPress,
  text,
  disabled = false,
}) => {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        styles.buttonContainer,
        {
          transform: [{ scale: pressAnim }],
          opacity: disabled ? 0.6 : 1,
        },
      ]}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={onPress}
        disabled={disabled}
        style={styles.retryButton}
      >
        <Text style={styles.retryButtonText}>{text}</Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0e27',
  },
  background: {
    flex: 1,
    backgroundColor: '#0a0e27',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 80,
  },
  logoContainer: {
    marginTop: height * 0.12,
    position: 'relative',
  },
  glowEffect: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 212, 255, 0.15)',
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 30,
    elevation: 15,
    zIndex: -1,
  },
  neonBox: {
    width: 120,
    height: 120,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 3,
    borderColor: '#00d4ff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 25,
    elevation: 20,
  },
  neonBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 255, 0.4)',
  },
  logoText: {
    fontSize: 56,
    fontWeight: '900',
    color: '#00d4ff',
    textShadowColor: '#00d4ff',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
    letterSpacing: 2,
  },
  textContainer: {
    alignItems: 'center',
    marginVertical: 30,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 10,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#a0a9c9',
    textAlign: 'center',
    lineHeight: 22,
    fontWeight: '400',
  },
  loaderContainer: {
    alignItems: 'center',
  },
  loader: {
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 13,
    color: '#a0a9c9',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  errorContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 68, 68, 0.3)',
    backgroundColor: 'rgba(255, 68, 68, 0.05)',
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ff6b6b',
    marginBottom: 8,
  },
  errorMessage: {
    fontSize: 13,
    color: '#a0a9c9',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  buttonContainer: {
    marginTop: 12,
  },
  retryButton: {
    paddingHorizontal: 32,
    paddingVertical: 13,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#00d4ff',
    backgroundColor: 'rgba(0, 212, 255, 0.08)',
  },
  retryButtonText: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  footer: {
    fontSize: 12,
    color: '#5a6280',
    fontStyle: 'italic',
    fontWeight: '500',
  },
});

export default SplashScreen;
