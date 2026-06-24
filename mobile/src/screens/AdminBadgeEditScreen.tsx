import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Switch,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AdminBadge,
  AdminBadgePayload,
  BadgeRarity,
  adminService,
} from '../services/admin.service';

type Nav = NativeStackNavigationProp<any>;
type RouteParams =
  | { mode: 'create' }
  | { mode: 'edit'; badge: AdminBadge };

const RARITIES: BadgeRarity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const RARITY_LABEL: Record<BadgeRarity, string> = {
  COMMON: 'Commun',
  RARE: 'Rare',
  EPIC: 'Épique',
  LEGENDARY: 'Légendaire',
};

const SPORT_OPTIONS: { value: string | null; label: string }[] = [
  { value: null,       label: '🌐 Global'   },
  { value: 'football', label: '⚽ Football' },
];

const DEFAULT_CONDITION = JSON.stringify({ type: 'predictions_count', threshold: 10 }, null, 2);

const AdminBadgeEditScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const route = useRoute();
  const params = route.params as RouteParams;
  const isEdit = params.mode === 'edit';
  const initial = isEdit ? params.badge : null;

  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [iconUrl, setIconUrl] = useState(initial?.iconUrl ?? '');
  const [sportSlug, setSportSlug] = useState<string | null>(initial?.sportSlug ?? null);
  const [rarity, setRarity] = useState<BadgeRarity>(initial?.rarity ?? 'COMMON');
  const [conditionText, setConditionText] = useState(
    initial ? JSON.stringify(initial.condition, null, 2) : DEFAULT_CONDITION,
  );
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);

  const conditionError = useMemo(() => {
    try {
      const parsed = JSON.parse(conditionText);
      if (typeof parsed !== 'object' || Array.isArray(parsed) || parsed === null) {
        return 'Doit être un objet JSON';
      }
      if (!parsed.type || typeof parsed.type !== 'string') {
        return 'Champ "type" requis';
      }
      return null;
    } catch {
      return 'JSON invalide';
    }
  }, [conditionText]);

  const save = async () => {
    if (!name.trim() || !description.trim()) {
      Alert.alert('Champs requis', 'Nom et description sont obligatoires');
      return;
    }
    if (conditionError) {
      Alert.alert('Condition invalide', conditionError);
      return;
    }

    const payload: AdminBadgePayload = {
      name: name.trim(),
      description: description.trim(),
      iconUrl: iconUrl.trim() || null,
      sportSlug,
      condition: JSON.parse(conditionText),
      rarity,
      isActive,
    };

    setSaving(true);
    try {
      if (isEdit && initial) {
        await adminService.patchBadge(initial.id, payload);
      } else {
        await adminService.createBadge(payload);
      }
      navigation.goBack();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Échec de la sauvegarde';
      Alert.alert('Erreur', String(msg));
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = () => {
    if (!isEdit || !initial) return;
    const willSoftDelete = initial.unlockCount > 0;
    Alert.alert(
      'Supprimer le badge',
      willSoftDelete
        ? `Ce badge a déjà été débloqué par ${initial.unlockCount} utilisateur${initial.unlockCount > 1 ? 's' : ''}. Il sera désactivé (soft delete).`
        : 'Aucun utilisateur ne possède ce badge. Suppression définitive.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: willSoftDelete ? 'Désactiver' : 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await adminService.deleteBadge(initial.id);
              navigation.goBack();
            } catch {
              Alert.alert('Erreur', 'Suppression impossible');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.container}>
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Text style={styles.backArrow}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.title} numberOfLines={1}>
              {isEdit ? 'Éditer le badge' : 'Nouveau badge'}
            </Text>
            <View style={{ width: 36 }} />
          </View>

          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <Text style={styles.label}>Nom</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="Ex: Diable Rouge"
              placeholderTextColor="#475569"
              maxLength={100}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multiline]}
              value={description}
              onChangeText={setDescription}
              placeholder="Décris ce que le badge récompense"
              placeholderTextColor="#475569"
              multiline
              numberOfLines={3}
              maxLength={500}
            />

            <Text style={styles.label}>Icône (URL)</Text>
            <TextInput
              style={styles.input}
              value={iconUrl}
              onChangeText={setIconUrl}
              placeholder="https://..."
              placeholderTextColor="#475569"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <Text style={styles.label}>Sport</Text>
            <View style={styles.chipsRow}>
              {SPORT_OPTIONS.map((opt) => {
                const active = sportSlug === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.label}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setSportSlug(opt.value)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Rareté</Text>
            <View style={styles.chipsRow}>
              {RARITIES.map((r) => {
                const active = rarity === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setRarity(r)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {RARITY_LABEL[r]}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Condition (JSON)</Text>
            <Text style={styles.hint}>
              Types supportés : predictions_count, exact_score_count, consecutive_exact_scores,
              early_bird, secret
            </Text>
            <TextInput
              style={[styles.input, styles.code, conditionError && styles.inputError]}
              value={conditionText}
              onChangeText={setConditionText}
              multiline
              autoCapitalize="none"
              autoCorrect={false}
            />
            {conditionError && <Text style={styles.errorText}>{conditionError}</Text>}

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.rowLabel}>Actif</Text>
                <Text style={styles.rowSub}>
                  Désactivé : invisible côté joueurs, non débloquable
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                thumbColor={isActive ? '#22D3EE' : '#64748B'}
              />
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, (saving || !!conditionError) && { opacity: 0.5 }]}
              onPress={save}
              disabled={saving || !!conditionError}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator color="#0F172A" />
              ) : (
                <Text style={styles.saveBtnText}>
                  {isEdit ? 'Sauvegarder' : 'Créer le badge'}
                </Text>
              )}
            </TouchableOpacity>

            {isEdit && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={confirmDelete}
                disabled={saving}
                activeOpacity={0.7}
              >
                <Text style={styles.deleteBtnText}>Supprimer</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0F172A' },
  header:       { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  backBtn:      { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:    { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:        { flex: 1, color: '#E2E8F0', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  scroll:       { padding: 20, gap: 12, paddingBottom: 40 },

  label:        { color: '#22D3EE', fontSize: 12, fontWeight: '900', textTransform: 'uppercase', letterSpacing: 1.2, marginTop: 6 },
  hint:         { color: '#64748B', fontSize: 11, marginTop: -4, marginBottom: 4 },
  input:        { backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', color: '#E2E8F0', fontSize: 14, padding: 12 },
  multiline:    { minHeight: 80, textAlignVertical: 'top' },
  code:         { fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', fontSize: 12, minHeight: 110, textAlignVertical: 'top' },
  inputError:   { borderColor: '#F87171' },
  errorText:    { color: '#F87171', fontSize: 12, marginTop: -6 },

  chipsRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip:         { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', backgroundColor: 'rgba(255,255,255,0.04)' },
  chipActive:   { backgroundColor: 'rgba(34,211,238,0.12)', borderColor: '#22D3EE' },
  chipText:     { color: '#94A3B8', fontSize: 12, fontWeight: '700' },
  chipTextActive:{ color: '#22D3EE' },

  row:          { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, marginTop: 4 },
  rowLabel:     { color: '#E2E8F0', fontSize: 14, fontWeight: '700' },
  rowSub:       { color: '#64748B', fontSize: 11, marginTop: 2 },

  saveBtn:      { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 16 },
  saveBtnText:  { color: '#0F172A', fontSize: 16, fontWeight: '900' },
  deleteBtn:    { backgroundColor: 'rgba(248,113,113,0.08)', borderRadius: 14, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(248,113,113,0.3)' },
  deleteBtnText:{ color: '#F87171', fontSize: 14, fontWeight: '800' },
});

export default AdminBadgeEditScreen;
