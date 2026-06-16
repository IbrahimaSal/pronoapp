import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { eventsService } from '../services/events.service';
import { predictionsService } from '../services/predictions.service';
import { liveService, LiveScore } from '../services/live.service';
import type { EventDetail, MatchDetails, MatchEvent } from '../types/event.types';
import type { Prediction } from '../types/prediction.types';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { TeamLogo } from '../components/atoms/TeamLogo';

type Tab = 'TIMELINE' | 'STATS' | 'COMPOS';

const TABS: Tab[] = ['TIMELINE', 'STATS', 'COMPOS'];

const PERIOD_LABELS: Record<string, string> = {
  'Set 1': 'Set 1', 'Set 2': 'Set 2', 'Set 3': 'Set 3',
  'Set 4': 'Set 4', 'Set 5': 'Set 5',
  'Q1': '1er quart', 'Q2': '2e quart', 'Q3': '3e quart', 'Q4': '4e quart', 'OT': 'Prolongation',
  'HT': 'Mi-temps', 'FT': 'Résultat final',
};

const EVENT_ICONS: Record<string, string> = {
  GOAL: '⚽',
  PENALTY_GOAL: '⚽ (P)',
  OWN_GOAL: '⚽ (CSC)',
  YELLOW_CARD: '🟨',
  RED_CARD: '🟥',
  SUBSTITUTION: '🔄',
};

function formatFreshness(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diff < 1) return 'Mis à jour à l\'instant';
  return `Mis à jour il y a ${diff} min`;
}

const TimelineTab: React.FC<{ events: MatchEvent[]; homeName: string; awayName: string }> = ({ events, homeName, awayName }) => {
  if (events.length === 0) {
    return (
      <View style={styles.emptyTab}>
        <Text style={styles.emptyTabText}>Données non disponibles</Text>
      </View>
    );
  }
  return (
    <View>
      {events.map((e) => {
        const isHome = e.teamSide === 'home';
        const isAway = e.teamSide === 'away';
        const icon = EVENT_ICONS[e.type] ?? '•';
        const minute = e.minute != null ? `${e.minute}'` : '–';
        const player = e.player ?? '';
        const detail = e.detail;
        return (
          <View key={e.id} style={styles.eventRow}>
            <View style={styles.eventSideHome}>
              {isHome && (
                <>
                  <Text style={styles.eventIcon}>{icon}</Text>
                  <View style={styles.eventInfo}>
                    <Text style={[styles.eventPlayer, styles.eventPlayerHome]} numberOfLines={1}>{player}</Text>
                    {detail ? <Text style={[styles.eventDetail, styles.eventDetailHome]}>{detail}</Text> : null}
                  </View>
                </>
              )}
            </View>
            <View style={styles.eventCenter}>
              <Text style={styles.eventMinute}>{minute}</Text>
            </View>
            <View style={styles.eventSideAway}>
              {isAway && (
                <>
                  <View style={styles.eventInfo}>
                    <Text style={[styles.eventPlayer, styles.eventPlayerAway]} numberOfLines={1}>{player}</Text>
                    {detail ? <Text style={[styles.eventDetail, styles.eventDetailAway]}>{detail}</Text> : null}
                  </View>
                  <Text style={styles.eventIcon}>{icon}</Text>
                </>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};

const PeriodScoresTimeline: React.FC<{
  scores: Array<{ period: string; homeScore: number; awayScore: number }>;
  homeName: string;
  awayName: string;
}> = ({ scores, homeName, awayName }) => {
  if (scores.length === 0) {
    return (
      <View style={styles.emptyTab}>
        <Text style={styles.emptyTabText}>Données non disponibles</Text>
      </View>
    );
  }
  return (
    <View>
      <View style={styles.periodHeader}>
        <Text style={[styles.periodHeaderTeam, { textAlign: 'right' }]} numberOfLines={1}>{homeName}</Text>
        <View style={styles.periodHeaderCenter} />
        <Text style={[styles.periodHeaderTeam, { textAlign: 'left' }]} numberOfLines={1}>{awayName}</Text>
      </View>
      {scores.map((s) => {
        const homeWins = s.homeScore > s.awayScore;
        const awayWins = s.awayScore > s.homeScore;
        return (
          <View key={s.period} style={styles.periodRow}>
            <Text style={[styles.periodScore, homeWins && styles.periodScoreWinner]}>{s.homeScore}</Text>
            <View style={styles.periodLabelBox}>
              <Text style={styles.periodLabel}>{PERIOD_LABELS[s.period] ?? s.period}</Text>
            </View>
            <Text style={[styles.periodScore, styles.periodScoreRight, awayWins && styles.periodScoreWinner]}>{s.awayScore}</Text>
          </View>
        );
      })}
    </View>
  );
};

const KEY_POINT_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  match: { label: 'Match', bg: colors.redDim,    text: colors.red    },
  set:   { label: 'Set',   bg: colors.orangeDim,  text: colors.orange },
  break: { label: 'Break', bg: '#3a2800',          text: '#f5a623'     },
};

const TennisTimelineTab: React.FC<{
  events: MatchEvent[];
  homeName: string;
  awayName: string;
}> = ({ events, homeName, awayName }) => {
  const { bySet, keyPoints } = useMemo(() => {
    const gameWonEvents = events.filter((e) => e.type === 'GAME_WON' && e.setNumber != null);
    const bySet = gameWonEvents.reduce<Record<number, MatchEvent[]>>((acc, e) => {
      const s = e.setNumber!;
      if (!acc[s]) acc[s] = [];
      acc[s].push(e);
      return acc;
    }, {});

    const keyPoints: Record<string, MatchEvent[]> = {};
    for (const e of events) {
      if (e.type !== 'KEY_POINT' || e.setNumber == null || e.gameNumber == null) continue;
      const key = `${e.setNumber}-${e.gameNumber}`;
      if (!keyPoints[key]) keyPoints[key] = [];
      keyPoints[key].push(e);
    }
    return { bySet, keyPoints };
  }, [events]);

  const sortedSets = Object.entries(bySet).sort(([a], [b]) => Number(a) - Number(b));

  if (sortedSets.length === 0) {
    return (
      <View style={styles.emptyTab}>
        <Text style={styles.emptyTabText}>Match en cours — données à venir</Text>
      </View>
    );
  }

  return (
    <View style={styles.tennisTimeline}>
      {sortedSets.map(([setKey, games]) => {
        const setNum = Number(setKey);
        const lastGame = games[games.length - 1];
        return (
          <View key={setKey} style={styles.tennisSet}>
            <View style={styles.tennisSetHeader}>
              <Text style={styles.tennisSetTitle}>Set {setNum}</Text>
              {lastGame.setScore ? (
                <Text style={styles.tennisSetScore}>{lastGame.setScore}</Text>
              ) : null}
            </View>
            {games.map((game) => {
              const winner = game.winnerSide === 'home' ? homeName : game.winnerSide === 'away' ? awayName : '—';
              const gameKPs = keyPoints[`${game.setNumber}-${game.gameNumber}`] ?? [];
              return (
                <View key={game.id}>
                  <View style={styles.tennisGameRow}>
                    <Text style={styles.tennisGameText}>
                      {`Jeu ${game.gameNumber} · ${game.setScore ?? '—'} — ${winner}`}
                    </Text>
                    {game.isBreak && (
                      <View style={styles.tennisBreakBadge}>
                        <Text style={styles.tennisBreakText}>Break</Text>
                      </View>
                    )}
                  </View>
                  {gameKPs.map((kp, i) => {
                    const kind = kp.isMatchPoint ? 'match' : kp.isSetPoint ? 'set' : 'break';
                    const badge = KEY_POINT_BADGE[kind];
                    return (
                      <View key={i} style={styles.keyPointRow}>
                        <Text style={styles.keyPointScore}>{kp.pointScore ?? '—'}</Text>
                        <View style={[styles.keyPointBadge, { backgroundColor: badge.bg }]}>
                          <Text style={[styles.keyPointBadgeText, { color: badge.text }]}>{badge.label}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
};

const POSITION_LABELS: Record<number, string> = {
  1: 'GK', 2: 'DEF', 3: 'DEF', 4: 'DEF', 5: 'DEF',
  6: 'MID', 7: 'MID', 8: 'MID', 9: 'ATT', 10: 'ATT', 11: 'ATT',
};

const ComposTab: React.FC<{ lineups: any; playerStats: any | null; sportSlug: string; homeName: string; awayName: string }> = ({ lineups, playerStats, sportSlug, homeName, awayName }) => {
  const isFootball = sportSlug === 'football';
  const isBasketball = sportSlug === 'basketball';

  const homeStarters: any[] = lineups?.home_team?.starting_lineups ?? [];
  const awayStarters: any[] = lineups?.away_team?.starting_lineups ?? [];
  const homeSubs: any[] = lineups?.home_team?.substitutes ?? [];
  const awaySubs: any[] = lineups?.away_team?.substitutes ?? [];
  const homeCoach = lineups?.home_team?.coaches?.[0]?.lineup_player ?? null;
  const awayCoach = lineups?.away_team?.coaches?.[0]?.lineup_player ?? null;

  const homePlayersFromStats: any[] = isBasketball && homeStarters.length === 0 ? (playerStats?.home_team ?? []) : [];
  const awayPlayersFromStats: any[] = isBasketball && awayStarters.length === 0 ? (playerStats?.away_team ?? []) : [];

  const effectiveHomeStarters = homeStarters.length > 0 ? homeStarters : homePlayersFromStats;
  const effectiveAwayStarters = awayStarters.length > 0 ? awayStarters : awayPlayersFromStats;

  const hasAnyData = effectiveHomeStarters.length > 0 || effectiveAwayStarters.length > 0 || homeSubs.length > 0 || awaySubs.length > 0;

  if (!hasAnyData) {
    return (
      <View style={styles.emptyTab}>
        <Text style={styles.emptyTabText}>Données non disponibles</Text>
      </View>
    );
  }

  const renderPlayer = (p: any, side: 'home' | 'away', idx: number) => {
    const name = p.lineup_player ?? p.player ?? '';
    const number = p.lineup_number ?? p.jersey_number ?? null;
    const posNum = p.lineup_position ?? null;
    const posLabel = isFootball && posNum ? (POSITION_LABELS[Number(posNum)] ?? '') : '';
    return (
      <View key={`${side}-${idx}`} style={[styles.playerRow, side === 'away' && styles.playerRowAway]}>
        {isFootball && number != null && (
          <View style={styles.playerNumber}>
            <Text style={styles.playerNumberText}>{number}</Text>
          </View>
        )}
        <Text style={styles.playerName} numberOfLines={1}>{name}</Text>
        {isFootball && posLabel ? <Text style={styles.playerPos}>{posLabel}</Text> : null}
      </View>
    );
  };

  return (
    <View>
      <View style={styles.composHeader}>
        <Text style={styles.composTeamTitle} numberOfLines={1}>{homeName}</Text>
        <Text style={styles.composTeamTitle} numberOfLines={1}>{awayName}</Text>
      </View>

      <Text style={styles.composSection}>TITULAIRES</Text>
      <View style={styles.composRow}>
        <View style={styles.composSide}>{effectiveHomeStarters.map((p: any, i: number) => renderPlayer(p, 'home', i))}</View>
        <View style={styles.composDivider} />
        <View style={styles.composSide}>{effectiveAwayStarters.map((p: any, i: number) => renderPlayer(p, 'away', i))}</View>
      </View>

      {(homeSubs.length > 0 || awaySubs.length > 0) && (
        <>
          <Text style={styles.composSection}>REMPLAÇANTS</Text>
          <View style={styles.composRow}>
            <View style={styles.composSide}>{homeSubs.map((p: any, i: number) => renderPlayer(p, 'home', i))}</View>
            <View style={styles.composDivider} />
            <View style={styles.composSide}>{awaySubs.map((p: any, i: number) => renderPlayer(p, 'away', i))}</View>
          </View>
        </>
      )}

      {(homeCoach || awayCoach) && (
        <View style={styles.coachRow}>
          <Text style={styles.coachText} numberOfLines={1}>{homeCoach ?? '–'}</Text>
          <Text style={styles.coachLabel}>Coach</Text>
          <Text style={[styles.coachText, { textAlign: 'right' }]} numberOfLines={1}>{awayCoach ?? '–'}</Text>
        </View>
      )}
    </View>
  );
};

const PlayerStatsTable: React.FC<{ players: any[]; side: 'home' | 'away' }> = ({ players, side }) => {
  if (!players || players.length === 0) return null;
  const isHome = side === 'home';
  return (
    <View style={[styles.playerStatsTable, isHome ? styles.playerStatsHome : styles.playerStatsAway]}>
      <View style={styles.playerStatsHeader}>
        <Text style={[styles.playerStatsCell, styles.playerStatsCellName]}>Joueur</Text>
        <Text style={styles.playerStatsCell}>MIN</Text>
        <Text style={styles.playerStatsCell}>PTS</Text>
        <Text style={styles.playerStatsCell}>REB</Text>
        <Text style={styles.playerStatsCell}>AST</Text>
      </View>
      {players.map((p: any, i: number) => (
        <View key={`${side}-${i}`} style={styles.playerStatsRow}>
          <Text style={[styles.playerStatsCell, styles.playerStatsCellName]} numberOfLines={1}>{p.player ?? ''}</Text>
          <Text style={styles.playerStatsCell}>{p.player_minutes?.split(':')[0] ?? '-'}</Text>
          <Text style={styles.playerStatsCell}>{p.player_points || '-'}</Text>
          <Text style={styles.playerStatsCell}>{p.player_total_rebounds || '-'}</Text>
          <Text style={styles.playerStatsCell}>{p.player_assists || '-'}</Text>
        </View>
      ))}
    </View>
  );
};

const StatsTab: React.FC<{ stats: MatchDetails['stats']; playerStats: any | null; sportSlug: string }> = ({ stats, playerStats, sportSlug }) => {
  const hasTeamStats = stats.length > 0;
  const hasPlayerStats = sportSlug === 'basketball' && playerStats && (playerStats.home_team?.length > 0 || playerStats.away_team?.length > 0);

  if (!hasTeamStats && !hasPlayerStats) {
    return (
      <View style={styles.emptyTab}>
        <Text style={styles.emptyTabText}>Données non disponibles</Text>
      </View>
    );
  }
  return (
    <View>
      {hasTeamStats && stats.map((s) => {
        const total = parseFloat(s.homeValue) + parseFloat(s.awayValue);
        const homeRatio = total > 0 ? parseFloat(s.homeValue) / total : 0.5;
        return (
          <View key={s.key} style={styles.statRow}>
            <Text style={styles.statValue}>{s.homeValue}</Text>
            <View style={styles.statBarContainer}>
              <Text style={styles.statKey} numberOfLines={1}>{s.key}</Text>
              <View style={styles.statBar}>
                <View style={[styles.statBarHome, { flex: homeRatio }]} />
                <View style={[styles.statBarAway, { flex: 1 - homeRatio }]} />
              </View>
            </View>
            <Text style={[styles.statValue, styles.statValueRight]}>{s.awayValue}</Text>
          </View>
        );
      })}
      {hasPlayerStats && (
        <View style={styles.playerStatsSection}>
          <Text style={styles.composSection}>STATS PAR JOUEUR</Text>
          <PlayerStatsTable players={playerStats.home_team ?? []} side="home" />
          <PlayerStatsTable players={playerStats.away_team ?? []} side="away" />
        </View>
      )}
    </View>
  );
};

const EventDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const route = useRoute<any>();
  const { eventId } = route.params;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [details, setDetails] = useState<MatchDetails | null>(null);
  const [myPrediction, setMyPrediction] = useState<Prediction | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('TIMELINE');
  const [liveScore, setLiveScore] = useState<LiveScore | null>(null);
  const unsubRef = useRef<(() => void) | null>(null);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const loadDetails = useCallback(async () => {
    try {
      const data = await eventsService.getEventDetails(eventId);
      setDetails(data);
    } catch {
      // details remain null — tabs show "Données non disponibles"
    }
  }, [eventId]);

  const loadData = useCallback(async () => {
    try {
      const [eventData, predictions] = await Promise.all([
        eventsService.getEventDetail(eventId),
        predictionsService.getMyPredictions({ eventId }).catch(() => []),
      ]);
      setEvent(eventData);
      if (predictions.length > 0) setMyPrediction(predictions[0]);
    } catch (error) {
      console.error('Failed to load event:', error);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    Promise.all([loadData(), loadDetails()]);
  }, []);

  useEffect(() => {
    if (event?.status === 'LIVE') {
      liveService.connect();
      unsubRef.current = liveService.subscribeToMatch(event.id, (score) => {
        setLiveScore(score);
      });
      refreshIntervalRef.current = setInterval(() => loadDetails(), 60 * 1000);
    }
    return () => {
      if (event?.status === 'LIVE') {
        liveService.unsubscribeFromMatch(event?.id ?? '');
      }
      unsubRef.current?.();
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, [event?.id, event?.status]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadData(), loadDetails()]);
    setRefreshing(false);
  }, [loadData, loadDetails]);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    });

  const canPredict = event?.status === 'SCHEDULED' && new Date(event.startsAt) > new Date();
  const hasDetailsTabs = event?.status === 'LIVE' || event?.status === 'FINISHED';

  if (loading || !event) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.cyan} />
      </View>
    );
  }

  const freshnessLabel = hasDetailsTabs ? formatFreshness(details?.enrichedAt ?? null) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.cyan} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.competitionName}>{event.competition.name}</Text>
            {event.season && <Text style={styles.seasonName}>{event.season.name}</Text>}
          </View>
        </View>

        {/* Match Card */}
        <View style={styles.matchCard}>
          <Text style={styles.matchDate}>{formatDate(event.startsAt)}</Text>

          <View style={styles.teamsContainer}>
            <View style={styles.team}>
              <TeamLogo logoUrl={event.homeCompetitor.logoUrl} name={event.homeCompetitor.name} size={64} />
              <Text style={styles.teamName}>{event.homeCompetitor.name}</Text>
            </View>

            <View style={styles.vsContainer}>
              {event.status === 'LIVE' ? (
                <View style={styles.liveScoreContainer}>
                  <Text style={styles.scoreText}>
                    {liveScore
                      ? `${liveScore.homeScore} - ${liveScore.awayScore}`
                      : (event.result
                        ? `${(event.result as any).homeScore ?? '-'} - ${(event.result as any).awayScore ?? '-'}`
                        : '- -')}
                  </Text>
                  <View style={styles.liveBadge}>
                    <View style={styles.liveDot} />
                    <Text style={styles.liveBadgeText}>
                      {liveScore?.minute
                        ? `LIVE ${liveScore.minute}'`
                        : liveScore?.period
                        ? `LIVE · ${liveScore.period}`
                        : 'LIVE'}
                    </Text>
                  </View>
                  {event.sportSlug === 'tennis' && (liveScore?.sets?.length ?? 0) > 0 && (
                    <Text style={styles.setsText}>
                      {liveScore!.sets!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                    </Text>
                  )}
                </View>
              ) : event.result ? (
                <View style={styles.liveScoreContainer}>
                  <Text style={styles.scoreText}>
                    {(event.result as any).homeScore ?? '-'} - {(event.result as any).awayScore ?? '-'}
                  </Text>
                  {event.sportSlug === 'tennis' && (event.scores?.length ?? 0) > 0 && (
                    <Text style={styles.setsText}>
                      {event.scores!.map(s => `${s.homeScore}-${s.awayScore}`).join(' · ')}
                    </Text>
                  )}
                </View>
              ) : (
                <Text style={styles.vsText}>VS</Text>
              )}
            </View>

            <View style={styles.team}>
              <TeamLogo logoUrl={event.awayCompetitor.logoUrl} name={event.awayCompetitor.name} size={64} />
              <Text style={styles.teamName}>{event.awayCompetitor.name}</Text>
            </View>
          </View>

          <View style={[styles.statusBadge, event.status === 'LIVE' && styles.statusLive]}>
            <Text style={styles.statusText}>{event.status}</Text>
          </View>
        </View>

        {/* Tabs for LIVE/FINISHED */}
        {hasDetailsTabs && (
          <View style={styles.tabsSection}>
            {event.status === 'LIVE' && freshnessLabel && (
              <Text style={styles.freshnessLabel}>{freshnessLabel}</Text>
            )}
            <View style={styles.tabBar}>
              {TABS.map((tab) => (
                <TouchableOpacity
                  key={tab}
                  style={[styles.tabButton, activeTab === tab && styles.tabButtonActive]}
                  onPress={() => setActiveTab(tab)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
                    {tab}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.tabContent}>
              {activeTab === 'TIMELINE' && (() => {
                const sport = event.sportSlug;
                if (sport === 'football') {
                  return details
                    ? <TimelineTab events={details.events} homeName={event.homeCompetitor.name} awayName={event.awayCompetitor.name} />
                    : <View style={styles.emptyTab}><ActivityIndicator size="small" color={colors.cyan} /></View>;
                }
                if (sport === 'tennis') {
                  return details
                    ? <TennisTimelineTab events={details.events} homeName={event.homeCompetitor.name} awayName={event.awayCompetitor.name} />
                    : <PeriodScoresTimeline scores={event.scores ?? []} homeName={event.homeCompetitor.name} awayName={event.awayCompetitor.name} />;
                }
                const periodScores = details?.scores?.length ? details.scores : (event.scores ?? []);
                return (
                  <PeriodScoresTimeline
                    scores={periodScores}
                    homeName={event.homeCompetitor.name}
                    awayName={event.awayCompetitor.name}
                  />
                );
              })()}
              {activeTab === 'STATS' && (
                details
                  ? <StatsTab stats={details.stats} playerStats={details.playerStats} sportSlug={event.sportSlug} />
                  : <View style={styles.emptyTab}><ActivityIndicator size="small" color={colors.cyan} /></View>
              )}
              {activeTab === 'COMPOS' && (
                details
                  ? <ComposTab lineups={details.lineups} playerStats={details.playerStats} sportSlug={event.sportSlug} homeName={event.homeCompetitor.name} awayName={event.awayCompetitor.name} />
                  : <View style={styles.emptyTab}><ActivityIndicator size="small" color={colors.cyan} /></View>
              )}
            </View>
          </View>
        )}

        {/* Odds */}
        {event.odds && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cotes</Text>
            <View style={styles.oddsRow}>
              <View style={styles.oddCard}>
                <Text style={styles.oddLabel}>{event.homeCompetitor.shortName ?? '1'}</Text>
                <Text style={styles.oddValue}>{event.odds.homeWin}</Text>
              </View>
              {event.odds.draw != null && (
                <View style={styles.oddCard}>
                  <Text style={styles.oddLabel}>Nul</Text>
                  <Text style={styles.oddValue}>{event.odds.draw}</Text>
                </View>
              )}
              <View style={styles.oddCard}>
                <Text style={styles.oddLabel}>{event.awayCompetitor.shortName ?? '2'}</Text>
                <Text style={styles.oddValue}>{event.odds.awayWin}</Text>
              </View>
            </View>
          </View>
        )}

        {/* My Prediction */}
        {myPrediction && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mon pronostic</Text>
            <View style={styles.predictionCard}>
              {myPrediction.prediction.homeScore != null && myPrediction.prediction.awayScore != null ? (
                <View style={styles.predictionScoreRow}>
                  <Text style={styles.predictionTeam} numberOfLines={1}>{event.homeCompetitor.name}</Text>
                  <View style={styles.predictionScoreBadge}>
                    <Text style={styles.predictionScoreText}>
                      {myPrediction.prediction.homeScore} – {myPrediction.prediction.awayScore}
                    </Text>
                  </View>
                  <Text style={[styles.predictionTeam, { textAlign: 'right' }]} numberOfLines={1}>{event.awayCompetitor.name}</Text>
                </View>
              ) : myPrediction.prediction.winner != null ? (
                <Text style={styles.predictionData}>
                  Vainqueur : {myPrediction.prediction.winner === 'home' ? event.homeCompetitor.name : event.awayCompetitor.name}
                  {myPrediction.prediction.sets ? ` · ${myPrediction.prediction.sets.map((s: any) => `${s.home}-${s.away}`).join(' ')}` : ''}
                </Text>
              ) : (
                <Text style={styles.predictionData}>{JSON.stringify(myPrediction.prediction)}</Text>
              )}
              {myPrediction.pointsEarned != null && (
                <View style={styles.pointsRow}>
                  <Text style={styles.pointsLabel}>Points gagnés</Text>
                  <Text style={styles.pointsValue}>+{myPrediction.pointsEarned}</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* CTA */}
        {canPredict && (
          <TouchableOpacity
            style={styles.ctaButton}
            onPress={() => navigation.navigate('PredictionForm', {
              eventId:  event.id,
              sportSlug: event.sportSlug,
              homeTeam: event.homeCompetitor.name,
              awayTeam: event.awayCompetitor.name,
              startsAt: event.startsAt,
            })}
            activeOpacity={0.75}
          >
            <Text style={styles.ctaText}>
              {myPrediction ? 'Modifier mon prono' : 'Faire mon prono'}
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe:             { flex: 1, backgroundColor: colors.bg },
  loadingContainer: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' },
  scrollContent:    { padding: spacing.lg, paddingBottom: spacing.xl * 2 },

  header:          { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.xl, gap: spacing.md },
  backBtn:         { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  backArrow:       { fontSize: 18, color: colors.t1, fontWeight: '700' },
  headerInfo:      { flex: 1 },
  competitionName: { fontSize: 17, fontWeight: '900', color: colors.t1 },
  seasonName:      { fontSize: 13, color: colors.t2 },

  matchCard: { backgroundColor: colors.s3, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', borderWidth: 1, borderColor: colors.border, marginBottom: spacing.xl },
  matchDate: { fontSize: 13, color: colors.t2, marginBottom: spacing.xl },

  teamsContainer: { flexDirection: 'row', alignItems: 'center', gap: 20, marginBottom: spacing.lg },
  team:           { flex: 1, alignItems: 'center', gap: spacing.sm },
  teamName:       { fontSize: 14, fontWeight: '700', color: colors.t1, textAlign: 'center' },

  vsContainer:      { paddingHorizontal: spacing.md, alignItems: 'center' },
  vsText:           { fontSize: 16, fontWeight: '900', color: colors.t3 },
  scoreText:        { fontSize: 24, fontWeight: '900', color: colors.cyan },
  setsText:         { fontSize: 13, fontWeight: '600', color: colors.cyanBorder, letterSpacing: 0.5 },
  liveScoreContainer: { alignItems: 'center', gap: spacing.sm },

  liveBadge:     { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.redDim, borderRadius: radius.sm, paddingHorizontal: spacing.sm, paddingVertical: 3, borderWidth: 1, borderColor: colors.redBorder },
  liveDot:       { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.red },
  liveBadgeText: { fontSize: 10, fontWeight: '900', color: colors.red },

  statusBadge: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.border },
  statusLive:  { backgroundColor: colors.redDim },
  statusText:  { fontSize: 12, fontWeight: '700', color: colors.t1 },

  // Tabs
  tabsSection:    { marginBottom: spacing.xl },
  freshnessLabel: { fontSize: 11, color: colors.t3, textAlign: 'center', marginBottom: spacing.sm },
  tabBar:         { flexDirection: 'row', backgroundColor: colors.s3, borderRadius: radius.md, padding: spacing.xs, marginBottom: spacing.lg, borderWidth: 1, borderColor: colors.border },
  tabButton:      { flex: 1, paddingVertical: spacing.sm, borderRadius: radius.sm, alignItems: 'center' },
  tabButtonActive:{ backgroundColor: colors.cyan },
  tabText:        { fontSize: 12, fontWeight: '700', color: colors.t2 },
  tabTextActive:  { color: colors.bg },
  tabContent:     { backgroundColor: colors.s3, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.border, minHeight: 80 },

  emptyTab:     { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xl },
  emptyTabText: { fontSize: 14, color: colors.t2 },

  // Tennis timeline
  tennisTimeline: { gap: spacing.lg },
  tennisSet:      { backgroundColor: colors.s2, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  tennisSetHeader:{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: spacing.md, backgroundColor: colors.cyanDim },
  tennisSetTitle: { fontSize: 13, fontWeight: '800', color: colors.cyan, textTransform: 'uppercase', letterSpacing: 0.5 },
  tennisSetScore: { fontSize: 14, fontWeight: '900', color: colors.cyan },
  tennisGameRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.border },
  tennisGameText: { fontSize: 13, color: colors.t2, flex: 1 },
  tennisBreakBadge:{ marginLeft: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: 3, borderRadius: radius.sm, backgroundColor: colors.orangeDim, borderWidth: 1, borderColor: colors.orangeBorder },
  tennisBreakText: { fontSize: 10, fontWeight: '800', color: colors.orange },

  keyPointRow:      { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: 28, paddingVertical: 5, borderTopWidth: 1, borderTopColor: colors.border },
  keyPointScore:    { fontSize: 12, fontWeight: '700', color: colors.t2 },
  keyPointBadge:    { paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.sm },
  keyPointBadgeText:{ fontSize: 10, fontWeight: '800' },

  // Football timeline — center-line layout
  eventRow:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  eventSideHome: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.sm, paddingRight: spacing.sm },
  eventCenter:   { width: 40, alignItems: 'center' },
  eventSideAway: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: spacing.sm, paddingLeft: spacing.sm },
  eventMinute:   { fontSize: 13, fontWeight: '800', color: colors.t2, textAlign: 'center' },
  eventIcon:     { fontSize: 18 },
  eventInfo:     { flexShrink: 1 },
  eventPlayer:       { fontSize: 14, fontWeight: '700', color: colors.t1 },
  eventPlayerHome:   { textAlign: 'right' },
  eventPlayerAway:   { textAlign: 'left' },
  eventDetail:       { fontSize: 12, color: colors.t2, marginTop: 2 },
  eventDetailHome:   { textAlign: 'right' },
  eventDetailAway:   { textAlign: 'left' },

  // Period scores (tennis sets / basketball quarters)
  periodHeader:      { flexDirection: 'row', alignItems: 'center', paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: spacing.xs },
  periodHeaderTeam:  { flex: 1, fontSize: 12, fontWeight: '700', color: colors.t2 },
  periodHeaderCenter:{ width: 120 },
  periodRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  periodScore:       { flex: 1, fontSize: 22, fontWeight: '900', color: colors.t3, textAlign: 'right', paddingRight: spacing.lg },
  periodScoreRight:  { textAlign: 'left', paddingRight: 0, paddingLeft: spacing.lg },
  periodScoreWinner: { color: colors.cyan },
  periodLabelBox:    { width: 120, alignItems: 'center', paddingVertical: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.border },
  periodLabel:       { fontSize: 12, fontWeight: '700', color: colors.t2, textAlign: 'center' },

  // Stats
  statRow:          { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  statValue:        { fontSize: 13, fontWeight: '700', color: colors.t1, width: 40, textAlign: 'left' },
  statValueRight:   { textAlign: 'right' },
  statBarContainer: { flex: 1, alignItems: 'center', gap: spacing.xs },
  statKey:          { fontSize: 11, color: colors.t2, textAlign: 'center' },
  statBar:          { flexDirection: 'row', height: 6, width: '100%', borderRadius: 3, overflow: 'hidden' },
  statBarHome:      { backgroundColor: colors.cyan },
  statBarAway:      { backgroundColor: colors.purple },

  // Compositions
  composHeader:    { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.sm },
  composTeamTitle: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.t2, textAlign: 'center' },
  composSection:   { fontSize: 10, fontWeight: '800', color: colors.t3, letterSpacing: 1, textAlign: 'center', marginVertical: spacing.sm },
  composRow:       { flexDirection: 'row' },
  composSide:      { flex: 1 },
  composDivider:   { width: 1, backgroundColor: colors.border, marginHorizontal: spacing.xs },
  playerRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, gap: spacing.sm },
  playerRowAway:     { justifyContent: 'flex-end' },
  playerNumber:      { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.cyanDim, alignItems: 'center', justifyContent: 'center' },
  playerNumberText:  { fontSize: 10, fontWeight: '700', color: colors.cyan },
  playerName:        { flex: 1, fontSize: 12, fontWeight: '600', color: colors.t1 },
  playerPos:         { fontSize: 10, fontWeight: '700', color: colors.t3, width: 28 },
  coachRow:          { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, gap: spacing.sm },
  coachText:         { flex: 1, fontSize: 12, fontWeight: '600', color: colors.t2 },
  coachLabel:        { fontSize: 10, fontWeight: '700', color: colors.t3, letterSpacing: 0.5 },
  playerStatsSection:{ marginTop: spacing.lg },
  playerStatsTable:  { marginBottom: spacing.lg },
  playerStatsHome:   {},
  playerStatsAway:   {},
  playerStatsHeader: { flexDirection: 'row', paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.border, marginBottom: 2 },
  playerStatsRow:    { flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: colors.border },
  playerStatsCell:   { flex: 1, fontSize: 11, fontWeight: '600', color: colors.t2, textAlign: 'center' },
  playerStatsCellName:{ flex: 3, textAlign: 'left' },

  // Sections
  section:      { marginBottom: spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.t1, marginBottom: spacing.md },

  oddsRow: { flexDirection: 'row', gap: spacing.md },
  oddCard: { flex: 1, alignItems: 'center', padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.s3, borderWidth: 1, borderColor: colors.border },
  oddLabel:{ fontSize: 12, fontWeight: '700', color: colors.t2, marginBottom: spacing.xs },
  oddValue:{ fontSize: 20, fontWeight: '900', color: colors.cyan },

  predictionCard:       { padding: spacing.lg, borderRadius: radius.lg, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  predictionData:       { fontSize: 14, color: colors.t1, marginBottom: spacing.sm },
  predictionScoreRow:   { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  predictionTeam:       { flex: 1, fontSize: 13, fontWeight: '700', color: colors.t1 },
  predictionScoreBadge: { paddingHorizontal: 14, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.cyanDim, borderWidth: 1, borderColor: colors.cyanBorder },
  predictionScoreText:  { fontSize: 18, fontWeight: '900', color: colors.cyan },
  pointsRow:            { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pointsLabel:          { fontSize: 14, color: colors.t2 },
  pointsValue:          { fontSize: 20, fontWeight: '900', color: colors.green },

  ctaButton: { backgroundColor: colors.cyan, paddingVertical: spacing.lg, borderRadius: radius.lg, alignItems: 'center' },
  ctaText:   { fontSize: 16, fontWeight: '900', color: colors.bg },
});

export default EventDetailScreen;
