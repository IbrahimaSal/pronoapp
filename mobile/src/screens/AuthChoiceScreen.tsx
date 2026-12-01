import React, { useEffect, useRef, useState } from 'react';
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
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { apiService } from '../services/api.service';
import { authService } from '../services/auth.service';
import { MicrosoftAuthWebView } from '../components/MicrosoftAuthWebView';
import { microsoftAuthWebViewService } from '../services/microsoftAuthWebView.service';
import { colors } from '../theme';
import { spacing, radius } from '../theme/spacing';
import { useAvatar } from '../contexts/AvatarContext';
import { EMAIL_NOT_VERIFIED } from '../types/auth.types';
import type { ApiError, CheckEmailResponse } from '../types/auth.types';

// email → saisie ; login → compte à mot de passe ; google → compte créé via Google ; register → nouveau compte ;
// verify → code reçu par email (US-081)
type Step = 'email' | 'login' | 'google' | 'register' | 'verify';

const CODE_LENGTH = 6;
const RESEND_COOLDOWN_S = 60;

const isGoogleMailbox = (email: string) => /@(gmail|googlemail)\.com$/i.test(email.trim());

const toMessage = (err: unknown, fallback: string) => {
  const message = (err as ApiError)?.message as unknown;
  if (Array.isArray(message)) return message.join('\n');
  return typeof message === 'string' && message ? message : fallback;
};

const AuthChoiceScreen: React.FC = () => {
  const navigation = useNavigation();
  const { refreshAvatar } = useAvatar();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [showMicrosoftWebView, setShowMicrosoftWebView] = useState(false);
  const [code, setCode] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [info, setInfo] = useState('');
  const codeInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn(s => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const busy = loading || googleLoading;

  const goToDashboard = async () => {
    await refreshAvatar();
    navigation.navigate('Dashboard' as never);
  };

  const handleContinueWithEmail = async () => {
    setError('');
    if (!email) {
      setError('Veuillez entrer votre adresse email');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Email invalide');
      return;
    }

    setLoading(true);
    try {
      const { exists, hasPassword } = await apiService.get<CheckEmailResponse>(
        `/api/users/check/email?email=${encodeURIComponent(email.trim())}`
      );
      setStep(!exists ? 'register' : hasPassword ? 'login' : 'google');
    } catch (err) {
      setError(toMessage(err, 'Erreur lors de la vérification'));
    } finally {
      setLoading(false);
    }
  };

  const handleEditEmail = () => {
    setStep('email');
    setPassword('');
    setConfirmPassword('');
    setAcceptTerms(false);
    setCode('');
    setInfo('');
    setError('');
  };

  const goToVerify = () => {
    setStep('verify');
    setPassword('');
    setConfirmPassword('');
    setCode('');
    setInfo('');
    setResendIn(RESEND_COOLDOWN_S);
  };

  const handleLogin = async () => {
    setError('');
    if (!password) {
      setError('Veuillez entrer votre mot de passe');
      return;
    }
    setLoading(true);
    try {
      await authService.login({ email: email.trim(), password });
      await goToDashboard();
    } catch (err) {
      if ((err as ApiError)?.error === EMAIL_NOT_VERIFIED) {
        goToVerify();
        return;
      }
      setError(toMessage(err, 'Erreur de connexion'));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError('');
    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }
    setLoading(true);
    try {
      await authService.register({ email: email.trim(), password });
      goToVerify();
    } catch (err) {
      setError(toMessage(err, 'Erreur lors de l\'inscription'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      await authService.verifyEmail({ email: email.trim(), code });
      await goToDashboard();
    } catch (err) {
      setError(toMessage(err, 'Erreur de vérification'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfo('');
    try {
      await authService.resendCode(email.trim());
      setCode('');
      setInfo('Nouveau code envoyé');
      setResendIn(RESEND_COOLDOWN_S);
    } catch (err) {
      const message = toMessage(err, 'Erreur lors de l\'envoi du code');
      const wait = /(\d+) s$/.exec(message);
      if (wait) setResendIn(Number(wait[1]));
      else setError(message);
    }
  };

  const handleGoogleAuth = async () => {
    setGoogleLoading(true);
    setError('');
    try {
      const { googleAuthService } = await import('../services/googleAuth.service');
      await googleAuthService.signIn();
      await goToDashboard();
    } catch (err) {
      const errorMessage = toMessage(err, 'Erreur lors de la connexion avec Google');
      setError(errorMessage);
      Alert.alert('Erreur Google', errorMessage);
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleMicrosoftSuccess = async (idToken: string) => {
    setShowMicrosoftWebView(false);
    setLoading(true);
    try {
      await microsoftAuthWebViewService.signIn(idToken);
      await goToDashboard();
    } catch (err) {
      const errorMessage = toMessage(err, 'Erreur lors de la connexion avec Microsoft');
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

  const googleButton = (primary = false) => (
    <TouchableOpacity
      style={[primary ? styles.btnPrimary : styles.btnGoogle, busy && styles.btnDisabled]}
      onPress={handleGoogleAuth}
      activeOpacity={0.8}
      disabled={busy}
    >
      {googleLoading ? (
        <ActivityIndicator color={primary ? colors.bg : colors.t1} />
      ) : (
        <View style={styles.googleButtonContent}>
          <View style={[styles.googleIconContainer, primary && styles.googleIconOnPrimary]}>
            <Text style={[styles.googleIcon, primary && styles.googleIconTextOnPrimary]}>G</Text>
          </View>
          <Text style={primary ? styles.btnPrimaryText : styles.btnGoogleText}>Continuer avec Google</Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const primaryButton = (label: string, onPress: () => void, disabled = false) => (
    <TouchableOpacity
      style={[styles.btnPrimary, (busy || disabled) && styles.btnDisabled]}
      onPress={onPress}
      activeOpacity={0.8}
      disabled={busy || disabled}
    >
      {loading ? <ActivityIndicator color={colors.bg} /> : <Text style={styles.btnPrimaryText}>{label}</Text>}
    </TouchableOpacity>
  );

  const divider = (label: string) => (
    <View style={styles.divider}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>{label}</Text>
      <View style={styles.dividerLine} />
    </View>
  );

  const readOnlyEmail = (
    <View>
      <Text style={styles.fieldLabel}>{step === 'verify' ? 'CODE ENVOYÉ À' : 'EMAIL'}</Text>
      <View style={styles.emailReadOnly}>
        <Text style={styles.emailReadOnlyText} numberOfLines={1}>{email.trim()}</Text>
        <TouchableOpacity onPress={handleEditEmail} disabled={busy} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={styles.editLink}>Modifier</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const passwordInput = (
    value: string,
    onChange: (v: string) => void,
    autoComplete: 'password' | 'password-new',
  ) => (
    <TextInput
      style={styles.input}
      placeholder="••••••••"
      placeholderTextColor={colors.t3}
      value={value}
      onChangeText={onChange}
      secureTextEntry
      autoCapitalize="none"
      autoCorrect={false}
      autoComplete={autoComplete}
      editable={!busy}
    />
  );

  const isRegister = step === 'register';
  const isGmailRegister = isRegister && isGoogleMailbox(email);
  const title =
    step === 'email' ? 'Bienvenue !'
    : isRegister ? 'Créer votre compte'
    : step === 'verify' ? 'Vérifiez votre email'
    : 'Bon retour !';
  const subtitle =
    step === 'email' ? 'Entrez votre email pour commencer'
    : step === 'login' ? 'Entrez votre mot de passe'
    : step === 'verify' ? 'Saisissez le code reçu par email'
    : step === 'register' && !isGmailRegister ? 'Choisissez un mot de passe'
    : null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <TouchableOpacity style={styles.closeButton} onPress={() => navigation.goBack()}>
        <Text style={styles.closeButtonText}>✕</Text>
      </TouchableOpacity>

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {(step === 'email' || step === 'login' || step === 'google') && (
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>BIF</Text>
            </View>
          )}

          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          </View>

          {isGmailRegister && (
            <View style={styles.callout}>
              <Text style={styles.calloutTitle}>Adresse Gmail</Text>
              <Text style={styles.calloutText}>Créez votre compte en un geste avec Google</Text>
              {googleButton()}
            </View>
          )}

          {info ? (
            <View style={styles.infoBanner}>
              <Text style={styles.infoBannerText}>{info}</Text>
            </View>
          ) : null}

          {error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <View style={styles.form}>
            {step === 'email' ? (
              <>
                <TextInput
                  style={styles.input}
                  placeholder="votre@email.com"
                  placeholderTextColor={colors.t3}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                  editable={!busy}
                />
                {primaryButton('CONTINUER', handleContinueWithEmail)}
                {divider('OU')}
                {googleButton()}
              </>
            ) : step === 'login' ? (
              <>
                {readOnlyEmail}
                <View>
                  <Text style={styles.fieldLabel}>MOT DE PASSE</Text>
                  {passwordInput(password, setPassword, 'password')}
                  <Text style={styles.forgotLink}>Mot de passe oublié ?</Text>
                </View>
                {primaryButton('SE CONNECTER', handleLogin)}
                {divider('OU')}
                {googleButton()}
              </>
            ) : step === 'verify' ? (
              <>
                {readOnlyEmail}
                <TouchableOpacity style={styles.codeRow} activeOpacity={1} onPress={() => codeInputRef.current?.focus()}>
                  {Array.from({ length: CODE_LENGTH }, (_, i) => (
                    <View key={i} style={[styles.codeBox, i < code.length && styles.codeBoxFilled]}>
                      <Text style={styles.codeDigit}>{code[i] ?? ''}</Text>
                    </View>
                  ))}
                </TouchableOpacity>
                <TextInput
                  ref={codeInputRef}
                  style={styles.hiddenInput}
                  value={code}
                  onChangeText={v => setCode(v.replace(/\D/g, '').slice(0, CODE_LENGTH))}
                  keyboardType="number-pad"
                  maxLength={CODE_LENGTH}
                  autoComplete="sms-otp"
                  textContentType="oneTimeCode"
                  autoFocus
                  editable={!busy}
                />
                <Text style={styles.help}>Le code expire dans 15 minutes</Text>
                <TouchableOpacity onPress={handleResend} disabled={busy || resendIn > 0} style={styles.resend}>
                  <Text style={[styles.resendText, resendIn > 0 && styles.resendTextWaiting]}>
                    {resendIn > 0 ? `Renvoyer dans ${resendIn} s` : 'Renvoyer le code'}
                  </Text>
                </TouchableOpacity>
                {primaryButton('VALIDER', handleVerify, code.length < CODE_LENGTH)}
              </>
            ) : step === 'google' ? (
              <>
                {readOnlyEmail}
                <View style={styles.info}>
                  <Text style={styles.infoTitle}>Ce compte utilise Google</Text>
                  <Text style={styles.infoText}>Connectez-vous avec votre compte Google</Text>
                </View>
                {googleButton(true)}
              </>
            ) : (
              <>
                {isGmailRegister && divider('OU AVEC UN MOT DE PASSE')}
                {readOnlyEmail}
                <View>
                  <Text style={styles.fieldLabel}>MOT DE PASSE</Text>
                  {passwordInput(password, setPassword, 'password-new')}
                  <Text style={styles.help}>8 caractères min., une majuscule, une minuscule, un chiffre</Text>
                </View>
                <View>
                  <Text style={styles.fieldLabel}>CONFIRMER LE MOT DE PASSE</Text>
                  {passwordInput(confirmPassword, setConfirmPassword, 'password-new')}
                </View>
                <TouchableOpacity style={styles.check} onPress={() => setAcceptTerms(v => !v)} disabled={busy}>
                  <View style={[styles.checkBox, acceptTerms && styles.checkBoxOn]}>
                    {acceptTerms && <Text style={styles.checkMark}>✓</Text>}
                  </View>
                  <Text style={styles.checkText}>J'accepte les conditions d'utilisation</Text>
                </TouchableOpacity>
                {primaryButton('CRÉER MON COMPTE', handleRegister, !acceptTerms)}
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <MicrosoftAuthWebView
        visible={showMicrosoftWebView}
        onSuccess={handleMicrosoftSuccess}
        onError={handleMicrosoftError}
        onCancel={() => setShowMicrosoftWebView(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  flex: {
    flex: 1,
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
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 64,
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
  header: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.t1,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.t2,
    textAlign: 'center',
  },
  errorContainer: {
    width: '100%',
    maxWidth: 400,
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
  form: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.t2,
    marginBottom: spacing.sm,
  },
  input: {
    width: '100%',
    height: 52,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderL,
    borderRadius: radius.md,
    backgroundColor: colors.s2,
    color: colors.t1,
    fontSize: 16,
  },
  emailReadOnly: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  emailReadOnlyText: {
    flex: 1,
    fontSize: 15,
    color: colors.t2,
  },
  editLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.cyan,
  },
  forgotLink: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.cyan,
    textAlign: 'right',
    marginTop: spacing.md,
  },
  help: {
    fontSize: 12,
    color: colors.t3,
    marginTop: spacing.sm,
  },
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
  },
  checkBox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxOn: {
    backgroundColor: colors.cyanDim,
  },
  checkMark: {
    color: colors.cyan,
    fontSize: 13,
    fontWeight: '800',
  },
  checkText: {
    flex: 1,
    fontSize: 14,
    color: colors.t2,
  },
  btnPrimary: {
    width: '100%',
    height: 56,
    borderRadius: radius.lg,
    backgroundColor: colors.cyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimaryText: {
    color: colors.bg,
    fontSize: 16,
    fontWeight: '800',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    width: '100%',
    marginVertical: spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 11,
    color: colors.t3,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  btnGoogle: {
    width: '100%',
    height: 52,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderL,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnGoogleText: {
    color: colors.t1,
    fontSize: 15,
    fontWeight: '700',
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
    backgroundColor: colors.t1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIconOnPrimary: {
    backgroundColor: colors.bg,
  },
  googleIcon: {
    fontSize: 13,
    fontWeight: '900',
    color: colors.bg,
  },
  googleIconTextOnPrimary: {
    color: colors.cyan,
  },
  callout: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.blueDim,
    borderWidth: 1,
    borderColor: colors.blueBorder,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  calloutTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.t1,
  },
  calloutText: {
    fontSize: 13,
    color: colors.t2,
    marginBottom: spacing.sm,
  },
  info: {
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.borderL,
    borderRadius: radius.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.t1,
  },
  infoText: {
    fontSize: 13,
    color: colors.t2,
    textAlign: 'center',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  infoBanner: {
    width: '100%',
    maxWidth: 400,
    padding: spacing.md,
    backgroundColor: colors.greenDim,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.greenBorder,
  },
  infoBannerText: {
    color: colors.green,
    fontSize: 13,
    textAlign: 'center',
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  codeBox: {
    flex: 1,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.borderL,
    backgroundColor: colors.s2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxFilled: {
    borderColor: colors.cyan,
  },
  codeDigit: {
    fontSize: 24,
    fontWeight: '600',
    color: colors.t1,
    fontVariant: ['tabular-nums'],
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  resend: {
    alignSelf: 'center',
    paddingVertical: spacing.md,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.cyan,
  },
  resendTextWaiting: {
    color: colors.t3,
  },
});

export default AuthChoiceScreen;
