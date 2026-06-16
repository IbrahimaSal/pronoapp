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
  const isTennis = event.sportSlug === 'tennis';
  const isBasket = event.sportSlug === 'basketball';

  const [editing, setEditing] = useState(existing == null);
  const [homeScore, setHomeScore] = useState(
    existing?.homeScore != null ? String(existing.homeScore) : '',
  );
  const [awayScore, setAwayScore] = useState(
    existing?.awayScore != null ? String(existing.awayScore) : '',
  );
  const [winner, setWinner] = useState<'home' | 'away' | null>(
    existing?.winner ?? null,
  );
  const [submitting, setSubmitting] = useState(false);

  const homeRef = useRef(homeScore);
  const awayRef = useRef(awayScore);
  const submittingRef = useRef(false);

  const parsedHome = homeScore !== '' ? parseInt(homeScore, 10) : null;
  const parsedAway = awayScore !== '' ? parseInt(awayScore, 10) : null;
  const isDrawBasket = isBasket && parsedHome !== null && parsedAway !== null && parsedHome === parsedAway;

  const trySubmitScore = async () => {
    const h = parseInt(homeRef.current, 10);
    const a = parseInt(awayRef.current, 10);
    if (isNaN(h) || isNaN(a) || submittingRef.current) return;
    if (isBasket && h === a) return;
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

  const handleWinner = async (side: 'home' | 'away') => {
    if (submittingRef.current) return;
    setWinner(side);
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await onSubmit(event.id, {
        winner: side,
        sets: side === 'home'
          ? [{ home: 6, away: 0 }, { home: 6, away: 0 }]
          : [{ home: 0, away: 6 }, { home: 0, away: 6 }],
      });
      setEditing(false);
    } catch (err: any) {
      Alert.alert('Erreur', err?.message ?? 'Impossible de soumettre le pronostic');
      setWinner(existing?.winner ?? null);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // ── Vue compacte (déjà pronostiqué) ─────────────────────────────────────────
  if (!editing) {
    const scoreLabel = isTennis
      ? `Vainqueur : ${winner === 'home' ? event.homeCompetitor.name : winner === 'away' ? event.awayCompetitor.name : '—'}`
      : `Votre prono : ${homeScore} – ${awayScore}`;

    return (
      <View style={[styles.container, styles.compactRow]}>
        <Text style={styles.compactLabel}>{scoreLabel}</Text>
        <TouchableOpacity style={styles.editBtn} onPress={() => setEditing(true)} activeOpacity={0.7}>
          <Text style={styles.editBtnText}>✏️ Modifier</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.detailBtn} onPress={onFullForm} activeOpacity={0.7}>
          <Text style={styles.detailBtnText}>📋</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Vue édition ──────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      {isTennis ? (
        <View style={styles.winnerRow}>
          {(['home', 'away'] as const).map((side) => (
            <TouchableOpacity
              key={side}
              style={[styles.winnerBtn, winner === side && styles.winnerBtnActive, submitting && styles.disabled]}
              onPress={() => handleWinner(side)}
              activeOpacity={0.7}
              disabled={submitting}
            >
              <Text style={[styles.winnerName, winner === side && styles.winnerNameActive]} numberOfLines={1}>
                {side === 'home' ? event.homeCompetitor.name : event.awayCompetitor.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={styles.scoreRow}>
          <TextInput
            style={[styles.scoreInput, submitting && styles.scoreInputSaving]}
            value={homeScore}
            onChangeText={(v) => {
              if (/^\d{0,2}$/.test(v)) {
                homeRef.current = v;
                setHomeScore(v);
              }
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
              if (/^\d{0,2}$/.test(v)) {
                awayRef.current = v;
                setAwayScore(v);
              }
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
      )}

      {isDrawBasket && (
        <Text style={styles.errorText}>Le basket ne peut pas finir à égalité</Text>
      )}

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

  winnerRow:        { flexDirection: 'row', gap: spacing.sm },
  winnerBtn:        { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.md, borderWidth: 2, borderColor: colors.borderL, alignItems: 'center', backgroundColor: colors.s2 },
  winnerBtnActive:  { borderColor: colors.cyan, backgroundColor: colors.cyanDim },
  winnerName:       { ...typography.caption, fontWeight: '700', color: colors.t2, textAlign: 'center' },
  winnerNameActive: { color: colors.cyan },
  disabled:         { opacity: 0.45 },

  scoreRow:         { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  scoreInput:       { width: 64, height: 56, backgroundColor: colors.s2, borderRadius: radius.md, borderWidth: 2, borderColor: colors.cyan, color: colors.cyan, fontSize: 22, fontWeight: '900', textAlign: 'center' },
  scoreInputSaving: { opacity: 0.5 },
  scoreSep:         { fontSize: 20, color: colors.t3, fontWeight: '300' },

  errorText:        { ...typography.caption, color: colors.red, fontWeight: '700', textAlign: 'center' },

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
