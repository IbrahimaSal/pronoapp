import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api.service';
import { tokenStorage } from '../utils/tokenStorage';
import { API_CONFIG } from '../config/api.config';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { AVATAR_LIST } from '../assets/avatars/avatarList';
import type { User } from '../types/auth.types';

export const AVATAR_ID_KEY = '@pronoapp:avatarId';

const NUM_COLS = 5;

const EditProfileScreen: React.FC = () => {
  const navigation = useNavigation();

  const [user, setUser] = useState<User | null>(null);
  const [username, setUsername] = useState('');
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const stored = await tokenStorage.getUser();
      if (stored) {
        setUser(stored);
        setUsername(stored.username ?? '');
      }
      const savedId = await AsyncStorage.getItem(AVATAR_ID_KEY);
      if (savedId) setAvatarId(savedId);
    };
    init();
  }, []);

  const initials = user
    ? `${(user.firstName?.[0] ?? '').toUpperCase()}${(user.lastName?.[0] ?? '').toUpperCase()}`
    : '?';

  const selectedSource = avatarId
    ? AVATAR_LIST.find(a => a.id === avatarId)?.source ?? null
    : null;

  const handleAvatarSelect = useCallback(async (id: string) => {
    setAvatarId(id);
    setSuccessMsg(null);
    await AsyncStorage.setItem(AVATAR_ID_KEY, id);
  }, []);

  const handleSave = useCallback(async () => {
    if (!user) return;
    setUsernameError(null);
    setSuccessMsg(null);

    const trimmed = username.trim();
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(trimmed)) {
      setUsernameError('3 à 30 caractères, lettres, chiffres et underscore uniquement');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await apiService.patch<User>(
        `${API_CONFIG.ENDPOINTS.USERS}/${user.id}`,
        { username: trimmed },
      );
      await tokenStorage.setUser({ ...user, username: updated.username ?? trimmed });
      setUser(prev => prev ? { ...prev, username: updated.username ?? trimmed } : prev);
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
  }, [user, username]);

  const renderAvatar = useCallback(({ item }: { item: typeof AVATAR_LIST[0] }) => {
    const isSelected = item.id === avatarId;
    return (
      <TouchableOpacity
        style={[styles.gridItem, isSelected && styles.gridItemSelected]}
        onPress={() => handleAvatarSelect(item.id)}
        activeOpacity={0.75}
      >
        <Image source={item.source} style={styles.gridAvatar} />
        {isSelected && <View style={styles.selectedCheck}><Text style={styles.selectedCheckText}>✓</Text></View>}
      </TouchableOpacity>
    );
  }, [avatarId, handleAvatarSelect]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerLabel}>MON COMPTE</Text>
            <Text style={styles.headerTitle}>Mon Profil</Text>
          </View>
        </View>

        {/* ── Toast succès ── */}
        {successMsg ? (
          <View style={styles.successToast}>
            <Text style={styles.successIcon}>✅</Text>
            <View>
              <Text style={styles.successTitle}>Profil mis à jour</Text>
              <Text style={styles.successSub}>Tes modifications ont été enregistrées</Text>
            </View>
          </View>
        ) : null}

        {/* ── Avatar sélectionné ── */}
        <View style={styles.avatarPreview}>
          {selectedSource ? (
            <Image source={selectedSource} style={styles.avatarCircle} />
          ) : (
            <View style={[styles.avatarCircle, styles.avatarFallback]}>
              <Text style={styles.avatarInitials}>{initials}</Text>
            </View>
          )}
          <View style={styles.avatarInfo}>
            <Text style={styles.avatarName}>{user ? `${user.firstName} ${user.lastName}`.trim() : ''}</Text>
            <Text style={styles.avatarUsername}>@{username || '—'}</Text>
          </View>
        </View>

        {/* ── Grille avatars ── */}
        <View style={styles.gridSection}>
          <Text style={styles.sectionLabel}>CHOISIR UN AVATAR</Text>
          <FlatList
            data={AVATAR_LIST}
            keyExtractor={item => item.id}
            renderItem={renderAvatar}
            numColumns={NUM_COLS}
            scrollEnabled={false}
            columnWrapperStyle={styles.gridRow}
            contentContainerStyle={styles.gridContent}
          />
        </View>

        {/* ── Formulaire ── */}
        <View style={styles.formCard}>
          {/* Pseudo */}
          <View style={styles.field}>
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
            {usernameError
              ? <Text style={styles.errorHint}>{usernameError}</Text>
              : <Text style={styles.hint}>Visible dans les classements et les ligues</Text>
            }
          </View>

          {/* Email */}
          <View style={styles.field}>
            <View style={styles.fieldLabelRow}>
              <Text style={styles.fieldLabel}>EMAIL</Text>
              <View style={styles.readonlyBadge}>
                <Text style={styles.readonlyBadgeText}>LECTURE SEULE</Text>
              </View>
            </View>
            <View style={[styles.inputRow, styles.inputReadonly]}>
              <Text style={styles.readonlyText} numberOfLines={1}>{user?.email ?? ''}</Text>
              <Text style={styles.lockIcon}>🔒</Text>
            </View>
            <Text style={styles.hint}>Lié à votre compte Google — non modifiable</Text>
          </View>
        </View>

        {/* ── CTA ── */}
        <TouchableOpacity
          style={[styles.ctaBtn, isSaving && styles.ctaBtnDisabled]}
          onPress={handleSave}
          disabled={isSaving}
          activeOpacity={0.85}
        >
          {isSaving
            ? <ActivityIndicator color={colors.bg} size="small" />
            : <Text style={styles.ctaLabel}>✓  Enregistrer</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} activeOpacity={0.7}>
          <Text style={styles.cancelLabel}>Annuler</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const ITEM_SIZE = (375 - spacing.lg * 2 - spacing.sm * (NUM_COLS - 1)) / NUM_COLS;

const styles = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: colors.bg },
  flex:          { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },

  header:       { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.xl, paddingBottom: spacing.lg },
  backBtn:      { width: 36, height: 36, borderRadius: 8, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  backChevron:  { fontSize: 20, color: colors.t1, lineHeight: 22 },
  headerLabel:  { fontSize: 10, fontWeight: '700', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 2 },
  headerTitle:  { fontSize: 22, fontWeight: '900', color: colors.t1 },

  successToast: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: 'rgba(34,197,94,.1)', borderWidth: 1, borderColor: 'rgba(34,197,94,.25)', borderRadius: 12, padding: spacing.md, marginBottom: spacing.lg },
  successIcon:  { fontSize: 20 },
  successTitle: { fontSize: 14, fontWeight: '700', color: colors.green },
  successSub:   { fontSize: 12, color: colors.t2, marginTop: 2 },

  avatarPreview: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.xl },
  avatarCircle:  { width: 72, height: 72, borderRadius: 36 },
  avatarFallback:{ backgroundColor: colors.cyanDim, justifyContent: 'center', alignItems: 'center' },
  avatarInitials:{ fontSize: 24, fontWeight: '900', color: colors.cyan },
  avatarInfo:    { flex: 1 },
  avatarName:    { fontSize: 16, fontWeight: '800', color: colors.t1 },
  avatarUsername:{ fontSize: 13, color: colors.cyan, marginTop: 2 },

  gridSection:  { marginBottom: spacing.xl },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: colors.t3, textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: spacing.md },
  gridContent:  {},
  gridRow:      { gap: spacing.sm, marginBottom: spacing.sm },
  gridItem:     { width: ITEM_SIZE, height: ITEM_SIZE, borderRadius: ITEM_SIZE / 2, borderWidth: 2, borderColor: 'transparent', overflow: 'hidden' },
  gridItemSelected: { borderColor: colors.cyan },
  gridAvatar:   { width: '100%', height: '100%' },
  selectedCheck:{ position: 'absolute', bottom: 0, right: 0, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.cyan, justifyContent: 'center', alignItems: 'center' },
  selectedCheckText: { fontSize: 10, fontWeight: '900', color: colors.bg },

  formCard:     { backgroundColor: colors.s3, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.xl, marginBottom: spacing.xl, gap: spacing.xl },
  field:        { gap: spacing.sm },
  fieldLabelRow:{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  fieldLabel:   { fontSize: 10, fontWeight: '700', color: colors.t3, textTransform: 'uppercase', letterSpacing: 1.5 },
  readonlyBadge:{ backgroundColor: 'rgba(59,130,246,.12)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  readonlyBadgeText: { fontSize: 8, fontWeight: '700', color: colors.blue, letterSpacing: 0.5 },
  inputRow:     { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.s2, borderRadius: 8, borderWidth: 1.5, borderColor: colors.border, paddingHorizontal: spacing.md, height: 52 },
  inputError:   { borderColor: colors.red },
  inputReadonly:{ opacity: 0.6 },
  atSign:       { fontSize: 15, color: colors.t3, marginRight: 4 },
  textInput:    { flex: 1, fontSize: 15, fontWeight: '600', color: colors.t1, height: 52 },
  readonlyText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.t3 },
  lockIcon:     { fontSize: 14 },
  hint:         { fontSize: 12, color: colors.t3 },
  errorHint:    { fontSize: 12, color: colors.red },

  ctaBtn:       { height: 52, borderRadius: radius.md, backgroundColor: colors.cyan, justifyContent: 'center', alignItems: 'center', marginBottom: spacing.md },
  ctaBtnDisabled:{ opacity: 0.6 },
  ctaLabel:     { fontSize: 15, fontWeight: '800', color: colors.bg, letterSpacing: 0.3 },
  cancelBtn:    { height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  cancelLabel:  { fontSize: 14, fontWeight: '600', color: colors.t2 },
});

export default EditProfileScreen;
