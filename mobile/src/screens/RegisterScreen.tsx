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
import type { ApiError } from '../types/auth.types';
import { MicrosoftAuthWebView } from '../components/MicrosoftAuthWebView';
import { microsoftAuthWebViewService } from '../services/microsoftAuthWebView.service';

const RegisterScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const params = route.params as { email?: string } | undefined;

  const [pseudo, setPseudo] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMicrosoftWebView, setShowMicrosoftWebView] = useState(false);

  useEffect(() => {
    // Pré-remplir l'email s'il est passé en paramètre
    if (params?.email) {
      setEmail(params.email);
    }
  }, [params]);

  const validateForm = () => {
    // Reset error
    setError('');

    // Check all fields
    if (!pseudo || !email || !firstName || !lastName || !dateOfBirth || !password || !confirmPassword) {
      setError('Veuillez remplir tous les champs');
      return false;
    }

    // Validate email
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email invalide');
      return false;
    }

    // Validate username (3-50 chars, letters, numbers, underscore)
    if (pseudo.length < 3 || pseudo.length > 50) {
      setError('Le pseudo doit contenir entre 3 et 50 caractères');
      return false;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(pseudo)) {
      setError('Le pseudo ne peut contenir que des lettres, chiffres et underscores');
      return false;
    }

    // Validate password
    if (password.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return false;
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setError('Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre');
      return false;
    }

    // Confirm password match
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return false;
    }

    // Validate date format (YYYY-MM-DD)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
      setError('Format de date invalide (AAAA-MM-JJ)');
      return false;
    }

    // Check if user accepted terms
    if (!acceptTerms) {
      setError('Veuillez accepter les conditions d\'utilisation');
      return false;
    }

    return true;
  };

  const handleRegister = async () => {
    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const response = await authService.register({
        username: pseudo,
        email,
        firstName,
        lastName,
        dateOfBirth,
        password,
      });

      console.log('Registration successful:', response.user);

      // Navigate to Dashboard
      navigation.navigate('Dashboard' as never);
    } catch (err) {
      const apiError = err as ApiError;
      const errorMessage = apiError.message || 'Erreur lors de l\'inscription';

      setError(errorMessage);
      Alert.alert('Erreur d\'inscription', errorMessage);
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

      // Navigate to Dashboard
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

  const handleGoToLogin = () => {
    navigation.navigate('Login' as never);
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
          <Text style={styles.title}>S'inscrire</Text>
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

        {/* Error Message */}
        {error ? (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {/* Divider */}
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OU</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View>
            <Text style={styles.formLabel}>Pseudo</Text>
            <TextInput
              style={styles.formInput}
              placeholder="pronodream92"
              placeholderTextColor="rgb(90, 55, 174)"
              value={pseudo}
              onChangeText={setPseudo}
              autoCapitalize="none"
            />
          </View>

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
            <Text style={styles.formLabel}>Prénom</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Jean"
              placeholderTextColor="rgb(90, 55, 174)"
              value={firstName}
              onChangeText={setFirstName}
            />
          </View>

          <View>
            <Text style={styles.formLabel}>Nom</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Dupont"
              placeholderTextColor="rgb(90, 55, 174)"
              value={lastName}
              onChangeText={setLastName}
            />
          </View>

          <View>
            <Text style={styles.formLabel}>Date de naissance</Text>
            <TextInput
              style={styles.formInput}
              placeholder="AAAA-MM-JJ (ex: 1990-01-15)"
              placeholderTextColor="rgb(90, 55, 174)"
              value={dateOfBirth}
              onChangeText={setDateOfBirth}
              keyboardType="numbers-and-punctuation"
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

          <View>
            <Text style={styles.formLabel}>Confirmer mot de passe</Text>
            <TextInput
              style={styles.formInput}
              placeholder="••••••••"
              placeholderTextColor="rgb(90, 55, 174)"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
            />
          </View>

          {/* Terms Checkbox */}
          <TouchableOpacity
            style={styles.checkboxGroup}
            onPress={() => setAcceptTerms(!acceptTerms)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkbox, acceptTerms && styles.checkboxChecked]}>
              {acceptTerms && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkboxLabel}>
              J'accepte les{' '}
              <Text style={styles.checkboxLink}>Conditions d'utilisation</Text>
            </Text>
          </TouchableOpacity>

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.btnRegister, loading && styles.btnRegisterDisabled]}
            onPress={handleRegister}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#000" />
            ) : (
              <Text style={styles.btnRegisterText}>S'INSCRIRE</Text>
            )}
          </TouchableOpacity>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Déjà inscrit?{' '}
              <Text style={styles.footerLink} onPress={handleGoToLogin}>
                Se connecter
              </Text>
            </Text>
          </View>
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
    backgroundColor: '#000',
  },
  closeButton: {
    position: 'absolute',
    top: Platform.OS === 'android' ? StatusBar.currentHeight || 16 : 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(204, 183, 238, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    color: 'rgb(194, 209, 244)',
    fontSize: 24,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingTop: 40,
    gap: 20,
  },
  header: {
    gap: 12,
  },
  backButton: {
    color: 'rgb(204, 183, 238)',
    fontSize: 16,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  oauthButtons: {
    gap: 12,
  },
  btnOAuthGoogle: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 50,
    backgroundColor: 'rgb(194, 209, 244)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(194, 209, 244, 0.6)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 8,
  },
  btnOAuthGoogleText: {
    color: '#000',
    fontSize: 15,
    fontWeight: '700',
  },
  btnOAuthApple: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 50,
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: 'rgb(204, 183, 238)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(204, 183, 238, 0.4)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 5,
  },
  btnOAuthAppleText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  btnOAuthMicrosoft: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 50,
    backgroundColor: 'rgb(90, 55, 174)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: 'rgba(90, 55, 174, 0.6)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 30,
    elevation: 8,
  },
  btnOAuthMicrosoftText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(153, 122, 212, 0.2)',
  },
  dividerText: {
    fontSize: 12,
    color: 'rgb(90, 55, 174)',
    fontWeight: '600',
  },
  form: {
    gap: 16,
  },
  formLabel: {
    fontSize: 12,
    color: 'rgb(153, 122, 212)',
    fontWeight: '600',
    marginBottom: 6,
  },
  formInput: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 2,
    borderColor: 'rgb(90, 55, 174)',
    borderRadius: 12,
    backgroundColor: 'rgba(204, 183, 238, 0.04)',
    color: 'rgb(194, 209, 244)',
    fontSize: 14,
  },
  checkboxGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 0,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#2d3748',
    borderRadius: 4,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#00d4ff',
    borderColor: '#00d4ff',
  },
  checkmark: {
    color: '#000',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 12,
    color: '#a0a9c9',
    flex: 1,
  },
  checkboxLink: {
    color: '#00d4ff',
    textDecorationLine: 'underline',
  },
  btnRegister: {
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: 'rgb(204, 183, 238)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    shadowColor: 'rgba(204, 183, 238, 0.8)',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 8,
  },
  btnRegisterText: {
    color: '#000',
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: 8,
  },
  footerText: {
    fontSize: 12,
    color: 'rgb(153, 122, 212)',
  },
  footerLink: {
    color: 'rgb(204, 183, 238)',
    textDecorationLine: 'underline',
  },
  errorContainer: {
    padding: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    marginBottom: 12,
  },
  errorText: {
    color: 'rgb(252, 165, 165)',
    fontSize: 13,
    textAlign: 'center',
  },
  btnRegisterDisabled: {
    opacity: 0.6,
  },
});

export default RegisterScreen;
