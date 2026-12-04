import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { apiService } from '../services/api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { AVATAR_LIST } from '../assets/avatars/avatarList';
import { useAvatar } from '../contexts/AvatarContext';
import type { User } from '@matchflair/shared-types/auth.types';

export { AVATAR_ID_KEY } from '../contexts/AvatarContext';

const NUM_COLS = 5;
const H_PADDING = spacing.lg;
const GAP = spacing.sm;

const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();

  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [initUsername, setInitUsername] = useState('');
  const [initAvatarId, setInitAvatarId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const { avatarId: ctxAvatarId, updateAvatarId } = useAvatar();

  useEffect(() => {
    const init = async () => {
      const stored = await tokenStorage.getUser();
      if (stored) {
        setUser(stored);
        setUsername(stored.username ?? '');
        setInitUsername(stored.username ?? '');
      }
      // Lire depuis AsyncStorage directement pour éviter la race avec le contexte
      const localId = await AsyncStorage.getItem(AVATAR_ID_KEY);
      const id = localId ?? ctxAvatarId;
      setAvatarId(id);
      setInitAvatarId(id);
    };
    init();
  }, []);

  const hasChanges = username.trim() !== initUsername || avatarId !== initAvatarId;

  const initials = user
    ? `${(user.firstName?.[0] ?? '').toUpperCase()}${(user.lastName?.[0] ?? '').toUpperCase()}`
    : '?';

  const selectedSource = avatarId
    ? AVATAR_LIST.find(a => a.id === avatarId)?.source ?? null
    : null;

  const handleAvatarSelect = useCallback((id: string) => {
    setAvatarId(id);
    setSuccessMsg(null);
  }, []);

  const handleSave = useCallback(async () => {
    if (!user || !hasChanges) return;
    setUsernameError(null);
    setSuccessMsg(null);

    const trimmed = username.trim();
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmed)) {
      setUsernameError('3 à 30 caractères, lettres, chiffres et underscore');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await apiService.patch<User>(
        `${API_CONFIG.ENDPOINTS.USERS}/${user.id}`,
        { username: trimmed },
      );
      const newUsername = updated.username ?? trimmed;
      await tokenStorage.setUser({ ...user, username: newUsername });
      await updateAvatarId(avatarId);
      setUser(prev => prev ? { ...prev, username: newUsername } : prev);
      setInitUsername(newUsername);
      setInitAvatarId(avatarId);
      setSuccessMsg('Profil mis à jour');
    } catch (err: any) {
      if (err?.statusCode === 409) {
        setUsernameError('Ce pseudo est déjà utilisé');
      } else {
        setUsernameError(err?.message ?? 'Une erreur est survenue');
      }
    } finally {
      setIsSaving(false);
    }
  }, [user, username, avatarId, hasChanges]);

  const renderAvatar = useCallback(({ item }: { item: typeof AVATAR_LIST[0] }) => {
    const isSelected = item.id === avatarId;
    return (
      <TouchableOpacity
        style={[styles.gridItem, isSelected && styles.gridItemSelected]}
        onPress={() => handleAvatarSelect(item.id)}
        activeOpacity={0.75}
      >
        <Image source={item.source} style={styles.gridAvatar} />
        {isSelected && (
          <View style={styles.checkBadge}>
            <Text style={styles.checkText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }, [avatarId, handleAvatarSelect]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.container}>

          {/* ── Header ── */}
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.backChevron}>‹</Text>
            </TouchableOpacity>
            <View style={styles.flex}>
              <Text style={styles.headerLabel}>MON COMPTE</Text>
              <Text style={styles.headerTitle}>Mon Profil</Text>
            </View>
            {successMsg ? (
              <View style={styles.successPill}>
                <Text style={styles.successPillText}>✓ Enregistré</Text>
              </View>
            ) : null}
          </View>

          {/* ── Aperçu avatar ── */}
          <View style={styles.previewRow}>
            {selectedSource ? (
              <Image source={selectedSource} style={styles.previewAvatar} />
            ) : (
              <View style={[styles.previewAvatar, styles.previewFallback]}>
                <Text style={styles.previewInitials}>{initials}</Text>
              </View>
            )}
            <View style={styles.flex}>
              <Text style={styles.previewName}>
                {user ? `${user.firstName ?? ''} ${user.lastName ?? ''}`.trim() : ''}
              </Text>
              <Text style={styles.previewUsername}>@{username || '—'}</Text>
            </View>
          </View>

          {/* ── Grille avatars — flex:1, remplit tout l'espace disponible ── */}
          <Text style={styles.gridLabel}>CHOISIR UN AVATAR</Text>
          <View style={styles.gridWrapper}>
            <FlatList
              data={AVATAR_LIST}
              keyExtractor={item => item.id}
              renderItem={renderAvatar}
              numColumns={NUM_COLS}
              columnWrapperStyle={styles.gridRow}
              showsVerticalScrollIndicator={false}
              initialNumToRender={25}
              maxToRenderPerBatch={25}
              windowSize={5}
            />
          </View>

          {/* ── Séparateur ── */}
          <View style={styles.divider} />

          {/* ── Champs fixes ── */}
          <View style={styles.fields}>
            {/* Pseudo */}
            <View>
              <Text style={styles.fieldLabel}>PSEUDO</Text>
              <View style={[styles.inputRow, usernameError ? styles.inputError : null]}>
                <Text style={styles.atSign}>@</Text>
                <TextInput
                  style={styles.textInput}
                  value={username}
                  onChangeText={v => { setUsername(v); setUsernameError(null); setSuccessMsg(null); }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={30}
                  placeholderTextColor={colors.t3}
                  placeholder="ton_pseudo"
                />
              </View>
              {usernameError ? (
                <Text style={styles.errorHint}>{usernameError}</Text>
              ) : null}
            </View>

            {/* Email */}
            <View>
              <View style={styles.emailLabelRow}>
                <Text style={styles.fieldLabel}>EMAIL</Text>
                <View style={styles.readonlyBadge}>
                  <Text style={styles.readonlyBadgeText}>LECTURE SEULE</Text>
                </View>
              </View>
              <View style={[styles.inputRow, styles.inputReadonly]}>
                <Text style={styles.readonlyText} numberOfLines={1}>{user?.email ?? ''}</Text>
                <Text style={styles.lockIcon}>🔒</Text>
              </View>
            </View>
          </View>

          {/* ── Bouton Enregistrer ── */}
          <TouchableOpacity
            style={[styles.ctaBtn, (!hasChanges || isSaving) && styles.ctaDisabled]}
            onPress={handleSave}
            disabled={!hasChanges || isSaving}
            activeOpacity={0.85}
          >
            {isSaving
              ? <ActivityIndicator color={colors.bg} size="small" />
              : <Text style={[styles.ctaLabel, !hasChanges && styles.ctaLabelDisabled]}>
                  ✓  Enregistrer
                </Text>
            }
          </TouchableOpacity>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:      { flex: 1, backgroundColor: colors.bg },
  flex:      { flex: 1 },
  container: { flex: 1, paddingHorizontal: H_PADDING, paddingBottom: spacing.md },

  // Header
  header:          { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.md },
  backBtn:         { width: 36, height: 36, borderRadius: 8, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  backChevron:     { fontSize: 20, color: colors.t1, lineHeight: 22 },
  headerLabel:     { fontSize: 10, fontWeight: '700', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 2 },
  headerTitle:     { fontSize: 20, fontWeight: '900', color: colors.t1 },
  successPill:     { backgroundColor: colors.greenDim, borderWidth: 1, borderColor: colors.greenBorder, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 4 },
  successPillText: { fontSize: 11, fontWeight: '700', color: colors.green },

  // Preview
  previewRow:      { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.md, marginBottom: spacing.md },
  previewAvatar:   { width: 52, height: 52, borderRadius: 26 },
  previewFallback: { backgroundColor: colors.cyanDim, justifyContent: 'center', alignItems: 'center' },
  previewInitials: { fontSize: 18, fontWeight: '900', color: colors.cyan },
  previewName:     { fontSize: 15, fontWeight: '800', color: colors.t1 },
  previewUsername: { fontSize: 12, color: colors.cyan, marginTop: 1 },

  // Grid
  gridLabel:   { fontSize: 10, fontWeight: '700', color: colors.t3, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: spacing.sm },
  gridWrapper: { flex: 1 },
  gridRow:     { gap: GAP, marginBottom: GAP },
  gridItem:    { width: (375 - H_PADDING * 2 - GAP * (NUM_COLS - 1)) / NUM_COLS, aspectRatio: 1, borderRadius: 999, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  gridItemSelected: { borderColor: colors.cyan },
  gridAvatar:  { width: '100%', height: '100%' },
  checkBadge:  { position: 'absolute', bottom: 0, right: 0, width: 16, height: 16, borderRadius: 8, backgroundColor: colors.cyan, justifyContent: 'center', alignItems: 'center' },
  checkText:   { fontSize: 9, fontWeight: '900', color: colors.bg },

  // Divider
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },

  // Fields
  fields:           { gap: spacing.sm, marginBottom: spacing.md },
  fieldLabel:       { fontSize: 10, fontWeight: '700', color: colors.t3, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: spacing.sm },
  emailLabelRow:    { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  readonlyBadge:    { backgroundColor: 'rgba(59,130,246,.12)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  readonlyBadgeText:{ fontSize: 8, fontWeight: '700', color: colors.blue },
  inputRow:         { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.s3, borderRadius: 8, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: spacing.md, height: 48 },
  inputError:       { borderColor: colors.red },
  inputReadonly:    { opacity: 0.5 },
  atSign:           { fontSize: 15, color: colors.t3, marginRight: 4 },
  textInput:        { flex: 1, fontSize: 15, fontWeight: '600', color: colors.t1, height: 48 },
  readonlyText:     { flex: 1, fontSize: 14, color: colors.t3 },
  lockIcon:         { fontSize: 13 },
  errorHint:        { fontSize: 11, color: colors.red, marginTop: 3 },

  // CTA
  ctaBtn:           { height: 50, borderRadius: radius.md, backgroundColor: colors.cyan, justifyContent: 'center', alignItems: 'center' },
  ctaDisabled:      { backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border },
  ctaLabel:         { fontSize: 15, fontWeight: '800', color: colors.bg },
  ctaLabelDisabled: { color: colors.t3 },
});

export default EditProfileScreen;
