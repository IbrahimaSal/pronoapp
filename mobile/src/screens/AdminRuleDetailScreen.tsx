import React, { useState } from 'react';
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
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { adminService, AdminScoringRule } from '../services/admin.service';

const CATEGORY_LABELS: Record<string, string> = {
  BASE: 'BASE',
  BONUS_MATCH: 'BONUS MATCH',
  BONUS_META: 'BONUS META',
  MULTIPLIER: 'MULTIPLICATEUR',
  PENALTY: 'MALUS',
};

const AdminRuleDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const initial: AdminScoringRule = route.params.rule;

  const [isEnabled, setIsEnabled] = useState(initial.isEnabled);
  const [isDefault, setIsDefault] = useState(initial.isDefault);
  const [points, setPoints] = useState(String(initial.defaultPoints));
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const pts = parseInt(points, 10);
    if (isNaN(pts)) {
      Alert.alert('Valeur invalide', 'Entrez un nombre entier valide');
      return;
    }
    if (pts < initial.minPoints || pts > initial.maxPoints) {
      Alert.alert('Hors plage', `Les points doivent être entre ${initial.minPoints} et ${initial.maxPoints}`);
      return;
    }

    setSaving(true);
    try {
      await adminService.patchScoringRule(initial.id, {
        isEnabled,
        isDefault,
        defaultPoints: pts,
      });
      Alert.alert('Sauvegardé', 'La règle a été mise à jour.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert('Erreur', 'Impossible de sauvegarder');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.title} numberOfLines={1}>Éditer une règle</Text>
          <View style={{ width: 36 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.ruleLabel}>{initial.label}</Text>
          <View style={styles.metaRow}>
            <Text style={styles.metaBadge}>{initial.sportSlug ?? 'global'}</Text>
            <Text style={styles.metaBadge}>{CATEGORY_LABELS[initial.category] ?? initial.category}</Text>
          </View>
          {initial.description && (
            <Text style={styles.description}>{initial.description}</Text>
          )}

          <View style={styles.divider} />

          {/* Statut global */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Statut global</Text>
              <Text style={styles.rowSub}>Désactiver empêche son usage dans toutes les ligues</Text>
            </View>
            <Switch
              value={isEnabled}
              onValueChange={setIsEnabled}
              trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
              thumbColor={isEnabled ? '#22D3EE' : '#64748B'}
            />
          </View>

          {/* Points par défaut */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Points par défaut</Text>
            <Text style={styles.rangeHint}>Plage : {initial.minPoints} – {initial.maxPoints} pts</Text>
            <View style={styles.pointsRow}>
              <TextInput
                style={styles.pointsInput}
                value={points}
                onChangeText={setPoints}
                keyboardType="numeric"
                selectTextOnFocus
              />
              <Text style={styles.ptsLabel}>pts</Text>
            </View>
          </View>

          {/* Actif par défaut */}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>Actif par défaut dans les nouvelles ligues</Text>
            </View>
            <Switch
              value={isDefault}
              onValueChange={setIsDefault}
              trackColor={{ false: '#334155', true: 'rgba(34,211,238,0.3)' }}
              thumbColor={isDefault ? '#22D3EE' : '#64748B'}
            />
          </View>

          <View style={styles.divider} />

          {/* Stats */}
          <View style={styles.statsBox}>
            <Text style={styles.statsTitle}>Utilisation</Text>
            <Text style={styles.statsValue}>
              {initial.leagueCount} ligue{initial.leagueCount !== 1 ? 's' : ''} utilisent cette règle
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, saving && { opacity: 0.5 }]}
            onPress={save}
            disabled={saving}
            activeOpacity={0.8}
          >
            {saving
              ? <ActivityIndicator color="#0F172A" />
              : <Text style={styles.saveBtnText}>Sauvegarder</Text>
            }
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#0F172A' },
  header:       { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 8 },
  backBtn:      { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  backArrow:    { color: '#E2E8F0', fontSize: 28, fontWeight: '300' },
  title:        { flex: 1, color: '#E2E8F0', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  scroll:       { padding: 20, gap: 16, paddingBottom: 40 },
  ruleLabel:    { fontSize: 22, fontWeight: '900', color: '#E2E8F0' },
  metaRow:      { flexDirection: 'row', gap: 8, marginTop: 6 },
  metaBadge:    { fontSize: 10, fontWeight: '700', color: '#22D3EE', backgroundColor: 'rgba(34,211,238,0.1)', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3, textTransform: 'uppercase', letterSpacing: 0.5 },
  description:  { fontSize: 13, color: '#94A3B8', lineHeight: 20, marginTop: 4 },
  divider:      { height: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: 4 },
  row:          { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  rowLabel:     { fontSize: 14, fontWeight: '600', color: '#E2E8F0' },
  rowSub:       { fontSize: 11, color: '#64748B', marginTop: 2 },
  section:      { gap: 8 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#E2E8F0' },
  rangeHint:    { fontSize: 11, color: '#64748B' },
  pointsRow:    { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pointsInput:  { backgroundColor: '#1E293B', borderRadius: 12, borderWidth: 1, borderColor: 'rgba(34,211,238,0.3)', color: '#22D3EE', fontSize: 24, fontWeight: '900', textAlign: 'center', paddingVertical: 12, width: 110 },
  ptsLabel:     { fontSize: 14, fontWeight: '700', color: '#64748B' },
  statsBox:     { backgroundColor: '#1E293B', borderRadius: 12, padding: 16, gap: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' },
  statsTitle:   { fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5 },
  statsValue:   { fontSize: 14, fontWeight: '600', color: '#E2E8F0' },
  saveBtn:      { backgroundColor: '#22D3EE', borderRadius: 14, paddingVertical: 16, alignItems: 'center', marginTop: 8 },
  saveBtnText:  { fontSize: 16, fontWeight: '900', color: '#0F172A' },
});

export default AdminRuleDetailScreen;
