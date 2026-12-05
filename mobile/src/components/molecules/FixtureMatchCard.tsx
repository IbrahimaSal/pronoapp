import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Alert } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { TeamFlag } from '../atoms/TeamFlag';
import { useCountdown } from '../../hooks/useCountdown';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import { translateCountry } from '@matchflair/i18n';

function computeOddsPercentages(
  oddsHome?: number | null,
  oddsDraw?: number | null,
  oddsAway?: number | null,
): { home: number; draw: number; away: number } | null {
  if (!oddsHome || !oddsAway) return null;
  const inv = (o?: number | null) => o ? 1 / o : 0;
  const invHome = inv(oddsHome);
  const invDraw = inv(oddsDraw);
  const invAway = inv(oddsAway);
  const total = invHome + invDraw + invAway;
  if (total === 0) return null;
  const pctHome = Math.round((invHome / total) * 100);
  const pctDraw = Math.round((invDraw / total) * 100);
  const pctAway = 100 - pctHome - pctDraw;
  return { home: pctHome, draw: pctDraw, away: pctAway };
}

export interface PredictionInfo {
  prediction: Record<string, any>;
  pointsEarned?: number | null;
  pointsLive?:   number | null;
}

interface FixtureMatchCardProps {
  event: EventDetail;
  prediction?: PredictionInfo | null;
  onPress?: () => void;
  onQuickSubmit?: (eventId: string, prediction: { homeScore: number; awayScore: number }) => Promise<void>;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function getLiveIndicator(event: EventDetail, prediction: Record<string, any>): { text: string; color: string } | null {
  const predHome = prediction.homeScore as number;
  const predAway = prediction.awayScore as number;
  const actualHome = event.homeScore;
  const actualAway = event.awayScore;
  if (predHome == null || predAway == null || actualHome == null || actualAway == null) return null;

  if (predHome === actualHome && predAway === actualAway) {
    return { text: '🎯 Score exact', color: colors.green };
  }
  const predWinner   = predHome > predAway ? 'home' : predAway > predHome ? 'away' : 'draw';
  const actualWinner = actualHome > actualAway ? 'home' : actualAway > actualHome ? 'away' : 'draw';
  if (predWinner === actualWinner) {
    return { text: '🔥 En bonne voie', color: colors.green };
  }
  return { text: '💔 Compromis', color: colors.red };
}

const InlineQuickForm: React.FC<{
  event:    EventDetail;
  existing?: { homeScore?: number; awayScore?: number } | null;
  onSubmit: (eventId: string, prediction: { homeScore: number; awayScore: number }) => Promise<void>;
}> = ({ event, existing, onSubmit }) => {
  const initHome = existing?.homeScore != null ? String(existing.homeScore) : '';
  const initAway = existing?.awayScore != null ? String(existing.awayScore) : '';
  const [home, setHome] = useState(initHome);
  const [away, setAway] = useState(initAway);
  const [busy, setBusy] = useState(false);
  const homeRef = useRef(initHome);
  const awayRef = useRef(initAway);

  useEffect(() => {
    setHome(initHome);
    setAway(initAway);
    homeRef.current = initHome;
    awayRef.current = initAway;
  }, [initHome, initAway]);

  const trySubmit = async () => {
    const h = parseInt(homeRef.current, 10);
    const a = parseInt(awayRef.current, 10);
    if (isNaN(h) || isNaN(a) || busy) return;
    if (homeRef.current === initHome && awayRef.current === initAway) return;
    setBusy(true);
    try {
      await onSubmit(event.id, { homeScore: h, awayScore: a });
    } catch (err: any) {
      Alert.alert('Erreur', err?.message ?? 'Impossible de soumettre');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.inputGroup}>
      <TextInput
        style={[styles.scoreInput, busy && styles.scoreInputBusy]}
        value={home}
        onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) { homeRef.current = v; setHome(v); } }}
        onBlur={trySubmit}
        keyboardType="numeric"
        placeholder="—"
        placeholderTextColor={colors.t3}
        selectTextOnFocus
        maxLength={2}
        editable={!busy}
      />
      <Text style={styles.inputSep}>–</Text>
      <TextInput
        style={[styles.scoreInput, busy && styles.scoreInputBusy]}
        value={away}
        onChangeText={(v) => { if (/^\d{0,2}$/.test(v)) { awayRef.current = v; setAway(v); } }}
        onBlur={trySubmit}
        keyboardType="numeric"
        placeholder="—"
        placeholderTextColor={colors.t3}
        selectTextOnFocus
        maxLength={2}
        editable={!busy}
      />
      {busy && <ActivityIndicator size="small" color={colors.cyan} style={{ position: 'absolute', right: -24 }} />}
    </View>
  );
};

export const FixtureMatchCard: React.FC<FixtureMatchCardProps> = ({
  event, prediction, onPress, onQuickSubmit,
}) => {
  const countdown    = useCountdown(event.startsAt);
  const isLive       = event.status === 'LIVE';
  const isFinished   = event.status === 'FINISHED';
  const isScheduled  = event.status === 'SCHEDULED';
  const now          = Date.now();
  const hasStarted   = new Date(event.startsAt).getTime() <= now;
  // Match SCHEDULED dont kickoff est passé (data-service n'a pas encore basculé en LIVE)
  const isImminent   = isScheduled && hasStarted;
  const canPredict   = isScheduled && !hasStarted;
  // Date provisoire du fournisseur : ni heure ni compte à rebours (US-113)
  const kickoffPending = canPredict && event.kickoffConfirmed === false;
  // Au-delà de 24 h, l'heure du coup d'envoi suffit
  const showCountdown = canPredict && !kickoffPending && countdown != null && new Date(event.startsAt).getTime() - now < 86_400_000;
  const hasProno     = prediction != null;
  const hasScore     = event.homeScore != null && event.awayScore != null;

  const borderColor = isLive || isImminent
    ? colors.red
    : isFinished
    ? colors.borderL
    : canPredict && hasProno
    ? colors.green
    : canPredict && !hasProno
    ? colors.orange
    : colors.borderL;

  const cardBg = canPredict && hasProno ? 'rgba(34,197,94,0.07)' : colors.s3;

  let statusPillStyle = styles.statusScheduled;
  let statusPillText  = styles.statusTextScheduled;
  let statusLabel     = '⭐ Disponible';

  if (isLive) {
    statusPillStyle = styles.statusLive;
    statusPillText  = styles.statusTextLive;
    if (event.period === 'PAUSED') {
      statusLabel = '⏸ MI-TEMPS';
    } else if (event.period === 'EXTRA_TIME') {
      statusLabel = '🔴 PROL.';
    } else if (event.period === 'PENALTY_SHOOTOUT') {
      statusLabel = '🔴 TIRS AU BUT';
    } else {
      statusLabel = '🔴 LIVE';
    }
  } else if (isImminent) {
    statusPillStyle = styles.statusLive;
    statusPillText  = styles.statusTextLive;
    statusLabel = '🔴 EN DIRECT';
  } else if (isFinished) {
    statusPillStyle = styles.statusFinished;
    statusPillText  = styles.statusTextFinished;
    statusLabel = 'TERMINÉ';
  } else if (hasProno) {
    statusPillStyle = styles.statusProno;
    statusPillText  = styles.statusTextProno;
    statusLabel = '✓ Pronostiqué';
  }

  const showLiveBlock = (isLive || isImminent) && hasProno;
  const liveIndicator = showLiveBlock ? getLiveIndicator(event, prediction!.prediction) : null;
  const predHome = prediction?.prediction?.homeScore;
  const predAway = prediction?.prediction?.awayScore;

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: borderColor, backgroundColor: cardBg }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      {/* Ligne 1 : status pill | heure */}
      <View style={styles.metaRow}>
        <View style={[styles.statusPill, statusPillStyle]}>
          <Text style={[styles.statusText, statusPillText]}>{statusLabel}</Text>
        </View>
        {/* L'heure reste affichée : seul, « 22h 20min » se lit comme une heure de match (BUG-035) */}
        <Text style={styles.time}>
          {kickoffPending ? 'Horaire à confirmer' : formatTime(event.startsAt)}
          {showCountdown && <Text style={styles.countdown}> · ⏱ dans {countdown}</Text>}
        </Text>
      </View>

      {/* Ligne 2 : équipe domicile | score | équipe extérieure */}
      <View style={styles.cardRow}>
        <View style={styles.colTeamLeft}>
          <TeamFlag logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} width={36} height={24} />
          <Text style={[styles.teamName, styles.teamNameLeft]} numberOfLines={2}>{translateCountry(event.homeCompetitor.name)}</Text>
        </View>

        <View style={styles.colCenter}>
          {canPredict && onQuickSubmit ? (
            <InlineQuickForm
              key={`${event.id}-${hasProno}`}
              event={event}
              existing={prediction?.prediction as { homeScore?: number; awayScore?: number } | undefined}
              onSubmit={onQuickSubmit}
            />
          ) : hasScore ? (
            <View style={[styles.scoreBox, (isLive || isImminent) && styles.scoreBoxLive]}>
              <Text style={[styles.scoreText, (isLive || isImminent) && styles.scoreTextLive]}>
                {event.homeScore} – {event.awayScore}
              </Text>
            </View>
          ) : (
            <View style={styles.scoreBoxPending}>
              <Text style={styles.scoreTextPending}>– vs –</Text>
            </View>
          )}
        </View>

        <View style={styles.colTeamRight}>
          <TeamFlag logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} width={36} height={24} />
          <Text style={[styles.teamName, styles.teamNameRight]} numberOfLines={2}>{translateCountry(event.awayCompetitor.name)}</Text>
        </View>
      </View>

      {/* Match SCHEDULED non commencé : barre % cotes (si dispo) */}
      {canPredict && (() => {
        const pct = computeOddsPercentages(event.oddsHome, event.oddsDraw, event.oddsAway);
        if (!pct) return null;
        return (
          <View style={styles.oddsBar}>
            <View style={styles.oddsCell}>
              <Text style={styles.oddsPct}>{pct.home}%</Text>
              <Text style={styles.oddsLabel}>VICT.</Text>
            </View>
            <View style={styles.oddsCell}>
              <Text style={styles.oddsPct}>{pct.draw}%</Text>
              <Text style={styles.oddsLabel}>NUL</Text>
            </View>
            <View style={styles.oddsCell}>
              <Text style={styles.oddsPct}>{pct.away}%</Text>
              <Text style={styles.oddsLabel}>VICT.</Text>
            </View>
          </View>
        );
      })()}

      {/* Footer pour matchs LIVE ou imminents avec prono */}
      {showLiveBlock && (
        <View style={styles.pronoFooter}>
          <View style={styles.colLeft}>
            <Text style={styles.pronoFooterLabel}>
              Mon prono : <Text style={styles.pronoFooterValue}>{predHome}–{predAway}</Text>
            </Text>
          </View>
          <View style={styles.colCenter}>
            {liveIndicator ? (
              <Text style={[styles.liveIndicator, { color: liveIndicator.color }]}>
                {liveIndicator.text}
              </Text>
            ) : (
              <Text style={[styles.liveIndicator, { color: colors.t2 }]}>⏳ En attente</Text>
            )}
          </View>
          <View style={styles.colRight}>
            {prediction!.pointsLive != null && (
              <View style={styles.pointsPillLive}>
                <Text style={styles.pointsPillLiveText}>+{prediction!.pointsLive} pts ●</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Affichage prono + points pour matchs terminés */}
      {isFinished && hasProno && (
        <View style={styles.pronoFooter}>
          <View style={styles.colLeft}>
            <Text style={styles.pronoFooterLabel}>
              Mon prono : <Text style={styles.pronoFooterValue}>{predHome}–{predAway}</Text>
            </Text>
          </View>
          <View style={styles.colCenter} />
          <View style={styles.colRight}>
            {prediction!.pointsEarned != null && (
              <View style={[styles.pointsPill, prediction!.pointsEarned > 0 && styles.pointsPillPositive]}>
                <Text style={[styles.pointsPillText, prediction!.pointsEarned > 0 && styles.pointsPillTextPositive]}>
                  {prediction!.pointsEarned > 0 ? `+${prediction!.pointsEarned} pts` : '0 pt'}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Match terminé sans prono */}
      {isFinished && !hasProno && (
        <View style={styles.pronoFooter}>
          <Text style={styles.noPronoText}>Pas de prono</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.s3,
    borderRadius:    radius.lg,
    padding:         spacing.md,
    borderWidth:     1,
    borderColor:     colors.border,
    borderLeftWidth: 3,
    gap:             spacing.sm,
  },
  metaRow: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  cardRow: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingVertical: spacing.xs,
  },
  colLeft:      { flex: 1, alignItems: 'flex-start' },
  colCenter:    { flex: 1, alignItems: 'center' },
  colRight:     { flex: 1, alignItems: 'flex-end' },
  colTeamLeft:  { flex: 1, alignItems: 'flex-start', justifyContent: 'center', gap: 4 },
  colTeamRight: { flex: 1, alignItems: 'flex-end',   justifyContent: 'center', gap: 4 },
  statusPill: {
    paddingLeft:  0,
    paddingRight: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  statusScheduled: { backgroundColor: colors.orangeDim },
  statusLive:      { backgroundColor: colors.redDim },
  statusFinished:  { backgroundColor: colors.border },
  statusProno:     { backgroundColor: colors.greenDim },
  statusText: {
    fontSize:      10,
    fontWeight:    '700',
    letterSpacing: 0.3,
  },
  statusTextScheduled: { color: colors.orange },
  statusTextLive:      { color: colors.red },
  statusTextFinished:  { color: colors.t2 },
  statusTextProno:     { color: colors.green },
  time: {
    fontSize:   12,
    color:      colors.t2,
    fontWeight: '600',
  },
  countdown: {
    fontSize:   11,
    color:      colors.cyan,
    fontWeight: '700',
  },
  teamName:      { fontSize: 12, fontWeight: '600', color: colors.t1 },
  teamNameLeft:  { textAlign: 'left' },
  teamNameRight: { textAlign: 'right' },
  scoreBox: {
    paddingHorizontal: spacing.md,
    paddingVertical:   4,
    borderRadius:      radius.sm,
    minWidth:          60,
    alignItems:        'center',
  },
  scoreBoxLive: { backgroundColor: colors.red },
  scoreText: {
    fontSize:   17,
    fontWeight: '800',
    color:      colors.t1,
  },
  scoreTextLive: { color: '#fef2f2' },
  scoreBoxPending: {
    paddingHorizontal: spacing.md,
    paddingVertical:   4,
    minWidth:          60,
    alignItems:        'center',
  },
  scoreTextPending: {
    fontSize:   13,
    fontWeight: '600',
    color:      colors.t3,
  },
  pronoFooter: {
    flexDirection:  'row',
    alignItems:     'center',
    paddingTop:     spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderL,
  },
  pronoFooterLabel: { fontSize: 12, color: colors.t2 },
  pronoFooterValue: { color: colors.cyan, fontWeight: '700' },
  pointsPill:         { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.border, borderWidth: 1, borderColor: colors.borderL },
  pointsPillPositive: { backgroundColor: colors.greenDim, borderColor: 'rgba(34,197,94,.25)' },
  pointsPillText:     { fontSize: 11, fontWeight: '800', color: colors.t2 },
  pointsPillTextPositive: { color: colors.green },
  liveIndicator:         { fontSize: 11, fontWeight: '700' },
  pointsPillLive:        { paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.orangeDim, borderWidth: 1, borderColor: colors.orangeBorder },
  pointsPillLiveText:    { fontSize: 11, fontWeight: '800', color: colors.orange, lineHeight: 16 },
  noPronoText:      { flex: 1, fontSize: 11, color: colors.t3, fontStyle: 'italic', textAlign: 'center' },
  oddsBar:          { flexDirection: 'row', gap: 6, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderL },
  oddsCell:         { flex: 1, paddingVertical: 6, borderRadius: radius.sm, backgroundColor: colors.s2, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  oddsPct:          { fontSize: 13, fontWeight: '800', color: colors.cyan },
  oddsLabel:        { fontSize: 9, color: colors.t3, fontWeight: '600', letterSpacing: 0.3 },

  inputGroup:       { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: spacing.sm },
  inputSep:         { fontSize: 18, color: colors.t3, fontWeight: '300' },
  scoreInput:       { width: 42, height: 38, backgroundColor: colors.s2, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.cyan, color: colors.cyan, fontSize: 18, fontWeight: '900', textAlign: 'center', paddingVertical: 0 },
  scoreInputBusy:   { opacity: 0.5 },
});
