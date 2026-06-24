import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { spacing, radius } from '../../theme/spacing';
import { TeamFlag } from '../atoms/TeamFlag';
import { EventQuickForm } from './EventQuickForm';
import type { EventDetail } from '../../types/event.types';

export interface PredictionInfo {
  prediction: Record<string, any>;
  pointsEarned?: number | null;
}

interface FixtureMatchCardProps {
  event: EventDetail;
  prediction?: PredictionInfo | null;
  onPress?: () => void;
  onQuickSubmit?: (eventId: string, prediction: Record<string, any>) => Promise<void>;
  onFullForm?: () => void;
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

export const FixtureMatchCard: React.FC<FixtureMatchCardProps> = ({
  event, prediction, onPress, onQuickSubmit, onFullForm,
}) => {
  const isLive       = event.status === 'LIVE';
  const isFinished   = event.status === 'FINISHED';
  const isScheduled  = event.status === 'SCHEDULED';
  const now          = Date.now();
  const hasStarted   = new Date(event.startsAt).getTime() <= now;
  const canPredict   = isScheduled && !hasStarted;
  const hasProno     = prediction != null;
  const hasScore     = event.homeScore != null && event.awayScore != null;

  const borderColor = isLive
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
    statusLabel = event.period === 'PAUSED'
      ? '🔴 LIVE · MT'
      : event.minute != null
        ? `🔴 LIVE · ${event.minute}'`
        : '🔴 LIVE';
  } else if (isFinished) {
    statusPillStyle = styles.statusFinished;
    statusPillText  = styles.statusTextFinished;
    statusLabel = 'TERMINÉ';
  } else if (hasProno) {
    statusPillStyle = styles.statusProno;
    statusPillText  = styles.statusTextProno;
    statusLabel = '✓ Pronostiqué';
  }

  const liveIndicator = isLive && hasProno ? getLiveIndicator(event, prediction!.prediction) : null;
  const predHome = prediction?.prediction?.homeScore;
  const predAway = prediction?.prediction?.awayScore;

  return (
    <TouchableOpacity
      style={[styles.card, { borderLeftColor: borderColor, backgroundColor: cardBg }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
      disabled={!onPress}
    >
      <View style={styles.meta}>
        <View style={[styles.statusPill, statusPillStyle]}>
          <Text style={[styles.statusText, statusPillText]}>{statusLabel}</Text>
        </View>
        <Text style={styles.time}>{formatTime(event.startsAt)}</Text>
      </View>

      <View style={styles.teamsRow}>
        <View style={styles.team}>
          <TeamFlag logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} />
          <Text style={styles.teamName} numberOfLines={2}>{event.homeCompetitor.name}</Text>
        </View>

        {hasScore && !isScheduled ? (
          <View style={[styles.scoreBox, isLive && styles.scoreBoxLive]}>
            <Text style={[styles.scoreText, isLive && styles.scoreTextLive]}>
              {event.homeScore} – {event.awayScore}
            </Text>
          </View>
        ) : (
          <View style={styles.scoreBoxPending}>
            <Text style={styles.scoreTextPending}>– vs –</Text>
          </View>
        )}

        <View style={[styles.team, styles.teamAway]}>
          <Text style={[styles.teamName, styles.teamNameAway]} numberOfLines={2}>{event.awayCompetitor.name}</Text>
          <TeamFlag logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} />
        </View>
      </View>

      {/* Quick predict form pour matchs SCHEDULED non commencés */}
      {canPredict && onQuickSubmit && onFullForm && (
        <EventQuickForm
          key={`${event.id}-${hasProno}`}
          event={event}
          existing={prediction?.prediction}
          onSubmit={onQuickSubmit}
          onFullForm={onFullForm}
        />
      )}

      {/* Indicateur live pour matchs en cours avec prono */}
      {liveIndicator && (
        <View style={styles.pronoFooter}>
          <Text style={styles.pronoFooterLabel}>
            Mon prono : <Text style={styles.pronoFooterValue}>{predHome}–{predAway}</Text>
          </Text>
          <Text style={[styles.liveIndicator, { color: liveIndicator.color }]}>
            {liveIndicator.text}
          </Text>
        </View>
      )}

      {/* Affichage prono + points pour matchs terminés */}
      {isFinished && hasProno && (
        <View style={styles.pronoFooter}>
          <Text style={styles.pronoFooterLabel}>
            Mon prono : <Text style={styles.pronoFooterValue}>{predHome}–{predAway}</Text>
          </Text>
          {prediction!.pointsEarned != null && (
            <Text style={styles.pointsBadge}>+{prediction!.pointsEarned} pts ✓</Text>
          )}
        </View>
      )}

      {/* Match terminé non joué */}
      {isFinished && !hasProno && (
        <View style={styles.pronoFooter}>
          <Text style={styles.notPlayedText}>Non joué</Text>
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
  meta: {
    flexDirection:  'row',
    justifyContent: 'space-between',
    alignItems:     'center',
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical:   3,
    borderRadius:      radius.sm,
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
  teamsRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
  },
  team: {
    flex:          1,
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
  },
  teamAway:       { justifyContent: 'flex-end' },
  teamName:       { flex: 1, fontSize: 14, fontWeight: '600', color: colors.t1 },
  teamNameAway:   { textAlign: 'right' },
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
    justifyContent: 'space-between',
    alignItems:     'center',
    paddingTop:     spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderL,
  },
  pronoFooterLabel: { fontSize: 12, color: colors.t2 },
  pronoFooterValue: { color: colors.cyan, fontWeight: '700' },
  pointsBadge:      { fontSize: 12, fontWeight: '700', color: colors.green },
  liveIndicator:    { fontSize: 11, fontWeight: '700' },
  notPlayedText:    { flex: 1, fontSize: 11, color: colors.t3, fontStyle: 'italic', textAlign: 'center' },
});
