import Link from 'next/link';
import { formatKickoffTime } from '@matchflair/format';
import { translateCountry } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import type { EventPredictionStatus } from '@matchflair/shared-types/prediction.types';
import { liveIndicator, matchCardState, oddsPercentages } from '../../lib/matches/match-state';
import { predictedScore } from '../../lib/matches/predicted-score';
import { PARIS_TZ } from '../../lib/time-zone';
import { Countdown } from '../countdown/countdown';
import { Logo } from '../logo/logo';
import styles from './match-card.module.css';

const texts = webTexts.carteMatch;

// Carte d'un match dans une liste (FixtureMatchCard du mobile, sans la saisie rapide) : mène au détail du match.
export function MatchCard({
  match,
  prediction,
  now,
}: {
  match: EventDetail;
  prediction: EventPredictionStatus | undefined;
  now: Date;
}) {
  const state = matchCardState(match, prediction != null, now);
  const home = translateCountry(match.homeCompetitor.name);
  const away = translateCountry(match.awayCompetitor.name);
  const kickoff = formatKickoffTime(match.startsAt, PARIS_TZ);
  const hasScore = match.homeScore != null && match.awayScore != null;
  const live = state.tone === 'live';
  const predicted = predictedScore(prediction?.prediction);
  const indicator = live && predicted ? liveIndicator(predicted, match.homeScore, match.awayScore) : null;
  const odds = state.canPredict ? oddsPercentages(match.oddsHome, match.oddsDraw, match.oddsAway) : null;
  const finished = match.status === 'FINISHED';

  return (
    <Link href={`/matchs/${match.id}`} className={`${styles.card} ${styles[state.tone]}`}>
      <div className={styles.meta}>
        <span className={`${styles.pill} ${styles[`pill_${state.tone}`]}`}>{texts.statut[state.statut]}</span>
        <span className={styles.time}>
          {state.showCountdown ? <Countdown startsAt={match.startsAt} fallback={kickoff} variant="carte" /> : kickoff}
        </span>
      </div>

      <div className={styles.teams}>
        <span className={styles.team}>
          <Logo src={match.homeCompetitor.logoUrl} name={home} size={32} />
          <span className={styles.teamName}>{home}</span>
        </span>
        <span className={hasScore ? `${styles.score} ${live ? styles.scoreLive : ''}` : styles.scorePending}>
          {hasScore ? `${match.homeScore} – ${match.awayScore}` : texts.contre}
        </span>
        <span className={`${styles.team} ${styles.teamAway}`}>
          <Logo src={match.awayCompetitor.logoUrl} name={away} size={32} />
          <span className={styles.teamName}>{away}</span>
        </span>
      </div>

      {odds ? (
        <dl className={styles.odds} aria-label={texts.cotesLibelle}>
          {[
            [texts.cotes.victoire, odds.home],
            [texts.cotes.nul, odds.draw],
            [texts.cotes.victoire, odds.away],
          ].map(([label, pct], i) => (
            <div key={i} className={styles.oddsCell}>
              <dt className={styles.oddsLabel}>{label}</dt>
              <dd className={styles.oddsPct}>{pct}%</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {(live || finished) && predicted ? (
        <div className={styles.footer}>
          <span>
            {texts.monProno}{' '}
            <strong className={styles.footerValue}>
              {predicted.homeScore}–{predicted.awayScore}
            </strong>
          </span>
          {indicator ? <span className={styles[`indicateur_${indicator}`]}>{texts.indicateur[indicator]}</span> : null}
          {live && prediction?.pointsLive != null ? (
            <span className={styles.pointsLive}>{texts.pointsLive(prediction.pointsLive)}</span>
          ) : null}
          {finished && prediction?.pointsEarned != null ? (
            <span className={prediction.pointsEarned > 0 ? styles.pointsWon : styles.points}>
              {texts.points(prediction.pointsEarned)}
            </span>
          ) : null}
        </div>
      ) : null}

      {finished && !predicted ? <p className={`${styles.footer} ${styles.noProno}`}>{texts.pasDeProno}</p> : null}
    </Link>
  );
}
