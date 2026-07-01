import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { apiService } from '../services/api.service';
import { MicrosoftAuthWebView } from '../components/MicrosoftAuthWebView';
import { microsoftAuthWebViewService } from '../services/microsoftAuthWebView.service';
import { colors } from '../theme';
import { spacing, radius } from '../theme/spacing';
import { useAvatar } from '../contexts/AvatarContext';

const AuthChoiceScreen: React.FC = () => {
  const navigation = useNavigation();
  const { refreshAvatar } = useAvatar();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMicrosoftWebView, setShowMicrosoftWebView] = useState(false);

  const validateEmail = (email: string): boolean => {
    return /\S+@\S+\.\S+/.test(email);
  };

  const handleContinueWithEmail = async () => {
    setError('');

    // Validation
    if (!email) {
      setError('Veuillez entrer votre adresse email');
      return;
    }

    if (!validateEmail(email)) {
      setError('Email invalide');
      return;
    }

    setLoading(true);

    try {
      // Vérifier si l'email existe dans la base de données
      const response = await apiService.get<{ exists: boolean }>(
        `/api/users/check/email?email=${encodeURIComponent(email)}`
      );

      if (response.exists) {
        // Email existe → rediriger vers login
        navigation.navigate('Login' as never, { email } as never);
      } else {
        // Email n'existe pas → rediriger vers inscription
        navigation.navigate('Register' as never, { email } as never);
      }
    } catch (err: any) {
      const errorMessage = err.message || 'Erreur lors de la vérification';
      setError(errorMessage);
      Alert.alert('Erreur', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setError('');

    try {
      const { googleAuthService } = await import('../services/googleAuth.service');
      const response = await googleAuthService.signIn();

      console.log('Google sign-in successful:', response.user);

      await refreshAvatar();
      navigation.navigate('Dashboard' as never);
    } catch (err: any) {
      const errorMessage = err.message || 'Erreur lors de la connexion avec Google';
      setError(errorMessage);
      Alert.alert('Erreur Google', errorMessage);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleAppleAuth = () => {
    // TODO: Implement Apple OAuth
    console.log('Apple Auth');
    Alert.alert('Apple Auth', 'Cette fonctionnalité sera bientôt disponible');
  };

  const handleMicrosoftAuth = () => {
    setError('');
    setShowMicrosoftWebView(true);
  };

  const handleMicrosoftSuccess = async (idToken: string) => {
    setShowMicrosoftWebView(false);
    setLoading(true);

    try {
      const response = await microsoftAuthWebViewService.signIn(idToken);

      console.log('Microsoft sign-in successful:', response.user);

      await refreshAvatar();
      navigation.navigate('Dashboard' as never);
    } catch (err: any) {
      const errorMessage = err.message || 'Erreur lors de la connexion avec Microsoft';
      setError(errorMessage);
      Alert.alert('Erreur Microsoft', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleMicrosoftError = (err: Error) => {
    setShowMicrosoftWebView(false);
    const errorMessage = err.message || 'Erreur lors de la connexion avec Microsoft';
    setError(errorMessage);
    Alert.alert('Erreur Microsoft', errorMessage);
  };

  const handleMicrosoftCancel = () => {
    setShowMicrosoftWebView(false);
  };

  const handleClose = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Close Button */}
      <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>

      {/* Content */}
      <View style={styles.content}>
        {/* Logo */}
        <View style={styles.logoBox}>
          <Text style={styles.logoText}>BIF</Text>
        </View>

        <Text style={styles.title}>Bienvenue !</Text>
        <Text style={styles.subtitle}>Entrez votre email pour commencer</Text>

        {/* Error Message */}
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Email Input */}
        <View style={styles.formGroup}>
          <TextInput
            style={styles.emailInput}
            placeholder="votre@email.com"
            placeholderTextColor="rgb(225, 245, 246)"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading && !googleLoading}
          />

          {/* Continue Button */}
          <TouchableOpacity
            style={[styles.btnContinue, (loading || googleLoading) && styles.btnDisabled]}
            onPress={handleContinueWithEmail}
            activeOpacity={0.8}
            disabled={loading || googleLoading}
          >
            {loading ? (
              <ActivityIndicator color="rgb(37, 27, 94)" />
            ) : (
              <Text style={styles.btnContinueText}>CONTINUER</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OU</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* OAuth Buttons */}
        <View style={styles.oauthButtons}>
          <TouchableOpacity
            style={[styles.btnOAuthGoogle, (loading || googleLoading) && styles.btnDisabled]}
            onPress={handleGoogleAuth}
            activeOpacity={0.8}
            disabled={loading || googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={colors.t1} />
            ) : (
              <View style={styles.googleButtonContent}>
                <View style={styles.googleIconContainer}>
                  <Text style={styles.googleIcon}>G</Text>
                </View>
                <Text style={styles.btnOAuthGoogleText}>Continuer avec Google</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Microsoft Auth WebView Modal */}
      <MicrosoftAuthWebView
        visible={showMicrosoftWebView}
        onSuccess={handleMicrosoftSuccess}
        onError={handleMicrosoftError}
        onCancel={handleMicrosoftCancel}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight || 16 : 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    color: colors.t1,
    fontSize: 24,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    gap: spacing.xl,
  },
  logoBox: {
    paddingVertical: 18,
    paddingHorizontal: 45,
    borderWidth: 3,
    borderColor: colors.cyan,
    borderRadius: radius.lg,
    backgroundColor: colors.bg,
    shadowColor: colors.cyanBorder,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
    marginBottom: spacing.lg,
  },
  logoText: {
    fontSize: 52,
    fontWeight: '900',
    letterSpacing: 4,
    color: colors.cyan,
    textShadowColor: colors.cyanBorder,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.t1,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.t1,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  errorContainer: {
    width: '100%',
    padding: spacing.md,
    backgroundColor: colors.redDim,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.redBorder,
  },
  errorText: {
    color: colors.red,
    fontSize: 13,
    textAlign: 'center',
  },
  formGroup: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  emailInput: {
    width: '100%',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderColor: colors.borderL,
    borderRadius: radius.md,
    backgroundColor: colors.transparent,
    color: colors.t1,
    fontSize: 16,
  },
  btnContinue: {
    width: '100%',
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.s2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.cyanBorder,
    shadowColor: colors.s2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  btnContinueText: {
    color: colors.t1,
    fontSize: 16,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
    maxWidth: 400,
    marginVertical: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: colors.cyan,
    fontWeight: '600',
  },
  oauthButtons: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  btnOAuthGoogle: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.cyanBorder,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 8,
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  googleIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIcon: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.bg,
  },
  btnOAuthGoogleText: {
    color: colors.cyan,
    fontSize: 15,
    fontWeight: '700',
  },
  btnDisabled: {
    opacity: 0.6,
  },
});

export default AuthChoiceScreen;
