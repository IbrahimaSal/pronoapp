import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Switch,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminService, GlobalSetting } from '../services/admin.service';

const CATEGORY_LABELS: Record<string, string> = {
  scoring: '📊 Scoring',
  game: '🎮 Gameplay',
  limits: '🔒 Limites',
  features: '✨ Fonctionnalités',
};

const AdminGlobalParamsScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const [settings, setSettings] = useState<GlobalSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingChanges, setPendingChanges] = useState<Map<string, unknown>>(new Map());
  const [draftText, setDraftText] = useState<Map<string, string>>(new Map());
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await adminService.getAdminSettings();
      setSettings(data);
    } catch {
      Alert.alert('Erreur', 'Impossible de charger les paramètres');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const getValue = (s: GlobalSetting): unknown =>
    pendingChanges.get(s.key) ?? s.value;

  const setPending = (key: string, value: unknown) => {
    setPendingChanges((prev) => new Map(prev).set(key, value));
  };

  const save = async () => {
    if (pendingChanges.size === 0) return;
    setSaving(true);
    try {
      const updates = Array.from(pendingChanges.entries()).map(([key, value]) => ({ key, value }));
      const updated = await adminService.putSettings(updates);
      setSettings(updated);
      setPendingChanges(new Map());
      setDraftText(new Map());
      Alert.alert('Sauvegardé', 'Paramètres mis à jour.');
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

  const categories = [...new Set(settings.map((s) => s.category ?? 'other'))];

  const history = [...settings]
    .filter((s) => s.updaterName !== null)
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 10);

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Paramètres globaux</Text>
          <View style={{ width: 36 }} />
        </View>

        {loading ? (
          <ActivityIndicator color="#22D3EE" style={{ marginTop: 48 }} />
        ) : (
          <ScrollView contentContainerStyle={styles.scroll}>
            {categories.map((cat) => (
              <View key={cat} style={styles.section}>
                <Text style={styles.sectionTitle}>{CATEGORY_LABELS[cat] ?? cat.toUpperCase()}</Text>
                <View style={styles.sectionCard}>
                  {settings
                    .filter((s) => (s.category ?? 'other') === cat)
                    .map((s, idx, arr) => {
                      const val = getValue(s);
                      const isDirty = pendingChanges.has(s.key);
                      return (
                        <View
                          key={s.key}
                          style={[styles.paramRow, idx < arr.length - 1 && styles.paramRowBorder]}
                        >
                          <View style={styles.paramInfo}>
                            <Text style={[styles.paramLabel, isDirty && styles.paramLabelDirty]}>
                              {s.label ?? s.key}
                            </Text>
                            {s.description && (
                              <Text style={styles.paramSub} numberOfLines={2}>{s.description}</Text>
                            )}
                          </View>
                          {s.valueType === 'boolean' ? (
                            <Switch
                              value={Boolean(val)}
                              onValueChange={(v) => setPending(s.key, v)}
                              trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
                              thumbColor={Boolean(val) ? '#22D3EE' : '#64748B'}
                            />
                          ) : (
                            <View style={styles.numberBox}>
                              <TextInput
                                style={styles.numberInput}
                                value={draftText.has(s.key) ? draftText.get(s.key)! : String(val)}
                                onChangeText={(v) => {
                                  setDraftText((prev) => new Map(prev).set(s.key, v));
                                  const n = s.valueType === 'decimal' ? parseFloat(v) : parseInt(v, 10);
                                  if (!isNaN(n)) setPending(s.key, n);
                                }}
                                keyboardType="numeric"
                                selectTextOnFocus
                              />
                            </View>
                          )}
                        </View>
                      );
                    })}
                </View>
              </View>
            ))}

            {/* History */}
            {history.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🕐 Dernières modifications</Text>
                <View style={styles.sectionCard}>
                  {history.map((s, idx, arr) => (
                    <View
                      key={`hist-${s.key}`}
                      style={[styles.histRow, idx < arr.length - 1 && styles.paramRowBorder]}
                    >
                      <Text style={styles.histLabel} numberOfLines={1}>{s.label ?? s.key}</Text>
                      <Text style={styles.histMeta}>{formatDate(s.updatedAt)} · {s.updaterName}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <TouchableOpacity
              style={[styles.saveBtn, (saving || pendingChanges.size === 0) && styles.saveBtnDisabled]}
              onPress={save}
              disabled={saving || pendingChanges.size === 0}
              activeOpacity={0.8}
            >
              {saving
                ? <ActivityIndicator color="#0F172A" />
                : <Text style={styles.saveBtnText}>
                    Sauvegarder{pendingChanges.size > 0 ? ` (${pendingChanges.size} modification${pendingChanges.size > 1 ? 's' : ''})` : ''}
                  </Text>
              }
            </TouchableOpacity>
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { flex: 1, backgroundColor: '#0F172A' },
  header:           { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  backBtn:          { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:        { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:            { flex: 1, color: '#E2E8F0', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  scroll:           { padding: 16, gap: 20, paddingBottom: 40 },
  section:          { gap: 8 },
  sectionTitle:     { fontSize: 13, fontWeight: '800', color: '#22D3EE', textTransform: 'uppercase', letterSpacing: 1 },
  sectionCard:      { backgroundColor: '#1E293B', borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  paramRow:         { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 14 },
  paramRowBorder:   { borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  paramInfo:        { flex: 1 },
  paramLabel:       { fontSize: 13, fontWeight: '600', color: '#E2E8F0' },
  paramLabelDirty:  { color: '#22D3EE' },
  paramSub:         { fontSize: 11, color: '#64748B', marginTop: 2 },
  numberBox:        { alignItems: 'center' },
  numberInput:      { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 8, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', color: '#22D3EE', fontWeight: '800', fontSize: 15, textAlign: 'center', paddingVertical: 6, paddingHorizontal: 10, minWidth: 64 },
  histRow:          { paddingHorizontal: 14, paddingVertical: 10 },
  histLabel:        { fontSize: 12, fontWeight: '600', color: '#E2E8F0' },
  histMeta:         { fontSize: 10, color: '#64748B', marginTop: 2 },
  saveBtn:          { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 4 },
  saveBtnDisabled:  { opacity: 0.4 },
  saveBtnText:      { fontSize: 15, fontWeight: '900', color: '#0F172A' },
});

export default AdminGlobalParamsScreen;
