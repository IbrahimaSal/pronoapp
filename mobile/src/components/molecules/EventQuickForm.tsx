import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Alert,
} from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import type { EventDetail } from '../../types/event.types';

export interface EventQuickFormProps {
  event: EventDetail;
  existing?: Record<string, any>;
  onSubmit: (eventId: string, prediction: Record<string, any>) => Promise<void>;
  onFullForm: () => void;
}

export const EventQuickForm: React.FC<EventQuickFormProps> = ({
  event, existing, onSubmit, onFullForm,
}) => {
  const [editing, setEditing] = useState(existing == null);
  const [homeScore, setHomeScore] = useState(
    existing?.homeScore != null ? String(existing.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState(
    existing?.awayScore != null ? String(existing.awayScore) : '',
  );
  const [submitting, setSubmitting] = useState(false);

  const homeRef = useRef(homeScore);
  const awayRef = useRef(awayScore);
  const submittingRef = useRef(false);

  const trySubmitScore = async () => {
    const h = parseInt(homeRef.current, 10);
    const a = parseInt(awayRef.current, 10);
    if (isNaN(h) || isNaN(a) || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(event.id, { homeScore: h, awayScore: a });
      setEditing(false);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message ?? 'Impossible de soumettre le pronostic');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (!editing) {
    return (
      <View style={[styles.container, styles.compactRow]}>
        <Text style={styles.compactLabel}>Votre prono : {homeScore} – {awayScore}</Text>
        <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)} activeOpacity={0.7}>
          <Text style={styles.editBtnText}>✏️ Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.detailBtn} onPress={onFullForm} activeOpacity={0.7}>
          <Text style={styles.detailBtnText}>📋</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.scoreRow}>
        <TextInput
          style={[styles.scoreInput, submitting && styles.scoreInputSaving]}
          value={homeScore}
          onChangeText={(v) => {
            if (/^\d{0,2}$/.test(v)) { homeRef.current = v; setHomeScore(v); }
          }}
          onBlur={trySubmitScore}
          keyboardType="numeric"
          placeholder="—"
          placeholderTextColor={colors.t3}
          selectTextOnFocus
          maxLength={2}
          editable={!submitting}
        />
        <Text style={styles.scoreSep}>–</Text>
        <TextInput
          style={[styles.scoreInput, submitting && styles.scoreInputSaving]}
          value={awayScore}
          onChangeText={(v) => {
            if (/^\d{0,2}$/.test(v)) { awayRef.current = v; setAwayScore(v); }
          }}
          onBlur={trySubmitScore}
          keyboardType="numeric"
          placeholder="—"
          placeholderTextColor={colors.t3}
          selectTextOnFocus
          maxLength={2}
          editable={!submitting}
        />
      </View>

      <View style={styles.actions}>
        {submitting ? (
          <View style={styles.statusRow}>
            <ActivityIndicator size="small" color={colors.cyan} />
            <Text style={styles.savingText}>Enregistrement…</Text>
          </View>
        ) : (
          <View style={styles.statusRow} />
        )}
        <TouchableOpacity style={styles.detailBtn} onPress={onFullForm} activeOpacity={0.7}>
          <Text style={styles.detailBtnText}>📋 Prono détaillé →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container:        { gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderL },

  scoreRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  scoreInput:       { width: 64, height: 56, backgroundColor: colors.s2, borderRadius: radius.md, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  scoreInputSaving: { opacity: 0.5 },
  scoreSep:         { fontSize: 20, color: colors.t3, fontWeight: '300' },

  actions:          { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  statusRow:        { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  savingText:       { ...typography.caption, color: colors.cyan, fontWeight: '600' },
  detailBtn:        { borderRadius: radius.md, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, alignItems: 'center', borderWidth: 1, borderColor: colors.borderL },
  detailBtnText:    { ...typography.caption, fontWeight: '700', color: colors.t2 },

  compactRow:       { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingTop: spacing.sm },
  compactLabel:     { flex: 1, fontSize: 13, fontWeight: '700', color: colors.green },
  editBtn:          { borderRadius: radius.md, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, borderWidth: 1, borderColor: colors.borderL },
  editBtnText:      { ...typography.caption, fontWeight: '700', color: colors.t2 },
});
