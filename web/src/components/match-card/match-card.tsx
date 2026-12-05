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
import { LiveScoreText } from '../live/live-provider';
import { Logo } from '../logo/logo';
import { QuickPrediction } from './quick-prediction';
import styles from './match-card.module.css';

const texts = webTexts.carteMatch;

// Carte d'un match dans une liste (FixtureMatchCard du mobile). Le lien vers le détail couvre la carte ; avant le coup
// d'envoi, la saisie rapide passe au-dessus de lui.
export function MatchCard({
  match,
  prediction,
  now,
  returnPath,
}: {
  match: EventDetail;
  prediction: EventPredictionStatus | undefined;
  now: Date;
  returnPath: string;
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

  const homeTeam = (
    <span className={styles.team}>
      <Logo src={match.homeCompetitor.logoUrl} name={home} size={32} />
      <span className={styles.teamName}>{home}</span>
    </span>
  );
  const awayTeam = (
    <span className={`${styles.team} ${styles.teamAway}`}>
      <Logo src={match.awayCompetitor.logoUrl} name={away} size={32} />
      <span className={styles.teamName}>{away}</span>
    </span>
  );

  return (
    <div className={`${styles.card} ${styles[state.tone]}`}>
      <Link href={`/matchs/${match.id}`} className={styles.cardLink} aria-label={texts.detail(home, away)} />
      <div className={styles.meta}>
        <span className={`${styles.pill} ${styles[`pill_${state.tone}`]}`}>{texts.statut[state.statut]}</span>
        <span className={styles.time}>
          {state.kickoffPending ? texts.horaireAConfirmer : kickoff}
          {state.showCountdown ? <Countdown startsAt={match.startsAt} fallback="" variant="carte" /> : null}
        </span>
      </div>

      {state.canPredict ? (
        <QuickPrediction
          matchId={match.id}
          home={home}
          away={away}
          homeTeam={homeTeam}
          awayTeam={awayTeam}
          startsAt={match.startsAt}
          initialHome={predicted ? String(predicted.homeScore) : ''}
          initialAway={predicted ? String(predicted.awayScore) : ''}
          returnPath={returnPath}
        />
      ) : (
        <div className={styles.teams}>
          {homeTeam}
          <span className={hasScore || live ? `${styles.score} ${live ? styles.scoreLive : ''}` : styles.scorePending}>
            {live ? (
              <LiveScoreText fixtureId={match.id} home={match.homeScore} away={match.awayScore} />
            ) : hasScore ? (
              `${match.homeScore} – ${match.awayScore}`
            ) : (
              texts.contre
            )}
          </span>
          {awayTeam}
        </div>
      )}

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
    </div>
  );
}
