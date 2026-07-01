import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { authService } from '../services/auth.service';
import { useAvatar } from '../contexts/AvatarContext';
import type { ApiError } from '../types/auth.types';
import { MicrosoftAuthWebView } from '../components/MicrosoftAuthWebView';
import { microsoftAuthWebViewService } from '../services/microsoftAuthWebView.service';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

const LoginScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { refreshAvatar } = useAvatar();
  const params = route.params as { email?: string } | undefined;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    // Pré-remplir l'email s'il est passé en paramètre
    if (params?.email) {
      setEmail(params.email);
    }
  }, [params]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMicrosoftWebView, setShowMicrosoftWebView] = useState(false);

  const handleLogin = async () => {
    // Reset error
    setError('');

    // Validation
    if (!email || !password) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email invalide');
      return;
    }

    setLoading(true);

    try {
      const response = await authService.login({ email, password });

      console.log('Login successful:', response.user);

      await refreshAvatar();
      navigation.navigate('Dashboard' as never);
    } catch (err) {
      const apiError = err as ApiError;
      const errorMessage = apiError.message || 'Erreur de connexion';

      setError(errorMessage);
      Alert.alert('Erreur de connexion', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    setLoading(true);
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
      setLoading(false);
    }
  };

  const handleAppleAuth = () => {
    // TODO: Implement Apple OAuth
    console.log('Apple Auth');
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

  const handleGoToRegister = () => {
    navigation.navigate('Register' as never);
  };

  const handleForgotPassword = () => {
    // TODO: Navigate to forgot password screen
    console.log('Forgot password');
  };

  const handleBack = () => {
    navigation.goBack();
  };

  const handleClose = () => {
    navigation.navigate('AuthChoice' as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Close Button */}
      <TouchableOpacity style={styles.closeButton} onPress={handleClose}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.backButton}>← Retour</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Se connecter</Text>
        </View>

        <Text style={styles.subtitle}>Bienvenue de retour!</Text>

        {/* Error Message */}
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Form */}
        <View style={styles.form}>
          <View>
            <Text style={styles.formLabel}>Email</Text>
            <TextInput
              style={styles.formInput}
              placeholder="toi@exemple.com"
              placeholderTextColor="rgb(90, 55, 174)"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View>
            <Text style={styles.formLabel}>Mot de passe</Text>
            <TextInput
              style={styles.formInput}
              placeholder="••••••••"
              placeholderTextColor="rgb(90, 55, 174)"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          {/* Login Button */}
          <TouchableOpacity
            style={[styles.btnLogin, loading && styles.btnLoginDisabled]}
            onPress={handleLogin}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.bg} />
            ) : (
              <Text style={styles.btnLoginText}>SE CONNECTER</Text>
            )}
          </TouchableOpacity>

          {/* Forgot Password */}
          <TouchableOpacity
            style={styles.forgotPassword}
            onPress={handleForgotPassword}
          >
            <Text style={styles.forgotPasswordText}>Mot de passe oublié?</Text>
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
            style={styles.btnOAuthGoogle}
            onPress={handleGoogleAuth}
            activeOpacity={0.8}
          >
            <Text style={styles.btnOAuthGoogleText}>🔴 Continuer avec Google</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnOAuthApple}
            onPress={handleAppleAuth}
            activeOpacity={0.8}
          >
            <Text style={styles.btnOAuthAppleText}>🍎 Continuer avec Apple</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.btnOAuthMicrosoft}
            onPress={handleMicrosoftAuth}
            activeOpacity={0.8}
          >
            <Text style={styles.btnOAuthMicrosoftText}>🪟 Continuer avec Microsoft</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Pas de compte?{' '}
            <Text style={styles.footerLink} onPress={handleGoToRegister}>
              S'inscrire
            </Text>
          </Text>
        </View>
      </ScrollView>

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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.lg,
    paddingTop: spacing.xxl + spacing.sm,
    gap: spacing.lg,
  },
  header: {
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  backButton: {
    color: colors.cyan,
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.t1,
  },
  subtitle: {
    fontSize: 14,
    color: colors.t2,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  form: {
    gap: spacing.lg,
  },
  formLabel: {
    fontSize: 12,
    color: colors.t2,
    fontWeight: '600',
    marginBottom: 6,
  },
  formInput: {
    paddingVertical: spacing.md,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: colors.borderL,
    borderRadius: radius.md,
    backgroundColor: colors.s1,
    color: colors.t1,
    fontSize: 14,
  },
  btnLogin: {
    paddingVertical: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
    shadowColor: colors.cyanBorder,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 8,
  },
  btnLoginText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: '700',
  },
  forgotPassword: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  forgotPasswordText: {
    fontSize: 12,
    color: colors.t2,
    textDecorationLine: 'underline',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    color: colors.t3,
    fontWeight: '600',
  },
  oauthButtons: {
    gap: spacing.md,
  },
  btnOAuthGoogle: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
    backgroundColor: colors.t1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.borderL,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 8,
  },
  btnOAuthGoogleText: {
    color: colors.bg,
    fontSize: 15,
    fontWeight: '700',
  },
  btnOAuthApple: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
    backgroundColor: colors.transparent,
    borderWidth: 2,
    borderColor: colors.t1,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 5,
  },
  btnOAuthAppleText: {
    color: colors.t1,
    fontSize: 15,
    fontWeight: '700',
  },
  btnOAuthMicrosoft: {
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.full,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.blueBorder,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 8,
  },
  btnOAuthMicrosoftText: {
    color: colors.t1,
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  footerText: {
    fontSize: 12,
    color: colors.t2,
  },
  footerLink: {
    color: colors.cyan,
    textDecorationLine: 'underline',
  },
  errorContainer: {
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
  btnLoginDisabled: {
    opacity: 0.6,
  },
});

export default LoginScreen;
