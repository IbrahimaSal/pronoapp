import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatKickoffTime, formatLongDay } from '@matchflair/format';
import { translateCompetition, translateCountry } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import type { LeagueWithPredictions, MyPrediction } from '@matchflair/shared-types/prediction.types';
import { AppShell } from '../../../components/app-shell/app-shell';
import { LiveProvider, LiveScoreText } from '../../../components/live/live-provider';
import { Logo } from '../../../components/logo/logo';
import { ScrollStrip } from '../../../components/scroll-strip/scroll-strip';
import { liveFixtureIds } from '../../../lib/live/live-url';
import { predictedScore } from '../../../lib/matches/predicted-score';
import { PARIS_TZ } from '../../../lib/time-zone';
import { getLeaguesForMatch, getMatch, getMyPrediction, isUuid } from '../../../server/matches/matches';
import styles from './match.module.css';

const texts = webTexts.detailMatch;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};


function statusLine(match: EventDetail): { text: string; tone: 'aVenir' | 'live' | 'termine' } {
  if (match.status === 'LIVE') {
    if (match.minute != null) return { text: texts.minute(match.minute), tone: 'live' };
    return { text: match.period === 'PAUSED' ? texts.statutMiTemps : texts.statutLive, tone: 'live' };
  }
  if (match.status === 'FINISHED') return { text: texts.statutTermine(formatLongDay(match.startsAt, PARIS_TZ)), tone: 'termine' };
  return {
    text: texts.statutAVenir(
      formatLongDay(match.startsAt, PARIS_TZ),
      match.kickoffConfirmed === false ? texts.horaireAConfirmer : formatKickoffTime(match.startsAt, PARIS_TZ),
    ),
    tone: 'aVenir',
  };
}

function teams(match: EventDetail) {
  return { home: translateCountry(match.homeCompetitor.name), away: translateCountry(match.awayCompetitor.name) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const match = isUuid(id) ? await getMatch(`/matchs/${id}`, id) : null;
  if (!match) return { title: texts.introuvable };
  const { home, away } = teams(match);
  return { title: texts.titre(home, away) };
}

function MyPronoBand({ match, prediction, now }: { match: EventDetail; prediction: MyPrediction | null; now: Date }) {
  const canPredict = match.status === 'SCHEDULED' && Date.parse(match.startsAt) > now.getTime();
  const score = predictedScore(prediction?.prediction);

  if (!prediction || !score) {
    return (
      <section className={styles.band} aria-labelledby="mon-prono">
        <h2 id="mon-prono" className={styles.bandLabel}>
          {texts.monProno}
        </h2>
        <div className={styles.bandRow}>
          <p className={styles.bandEmpty}>{texts.nonPronostique}</p>
          {canPredict ? (
            <Link href={`/matchs/${match.id}/pronostic`} className={`btn-primary ${styles.bandButton}`}>
              {texts.pronostiquer}
            </Link>
          ) : null}
        </div>
      </section>
    );
  }

  let points: React.ReactNode = null;
  if (match.status === 'FINISHED' && prediction.pointsEarned != null) {
    points = <span className={styles.pointsWon}>{texts.points(prediction.pointsEarned)}</span>;
  } else if (match.status === 'LIVE' && prediction.pointsLive != null) {
    points = <span className={styles.pointsLive}>{texts.points(prediction.pointsLive)}</span>;
  } else if (match.status !== 'FINISHED') {
    points = <span className={styles.bandPending}>{texts.calculApres}</span>;
  }

  return (
    <section className={`${styles.band} ${styles.bandFilled}`} aria-labelledby="mon-prono">
      <h2 id="mon-prono" className={`${styles.bandLabel} ${styles.bandLabelFilled}`}>
        {texts.monProno}
      </h2>
      <div className={styles.bandRow}>
        <p className={styles.bandScore}>
          {score.homeScore} – {score.awayScore}
        </p>
        {points}
        {canPredict ? (
          <Link href={`/matchs/${match.id}/pronostic`} className={`btn-secondary ${styles.bandButton}`}>
            {webTexts.pronostic.modifier}
          </Link>
        ) : null}
      </div>
    </section>
  );
}

function LeaguePanel({
  league,
  revealed,
  live,
}: {
  league: LeagueWithPredictions;
  revealed: boolean;
  live: boolean;
}) {
  return (
    <div className={styles.panel}>
      {!revealed ? <p className={styles.locked}>{texts.verrouille}</p> : null}
      <ol className={styles.members}>
        {league.members.map((member, index) => {
          const rank = index + 1;
          const breakdown = member.breakdown?.length ? member.breakdown : null;
          const prono = member.prediction
            ? `${member.prediction.homeScore} – ${member.prediction.awayScore}`
            : member.revealed
              ? texts.pasDeProno
              : texts.cache;
          const points =
            member.pointsEarned != null ? (
              <span className={styles.memberPoints}>{texts.points(member.pointsEarned)}</span>
            ) : live && member.pointsLive != null ? (
              <span className={styles.memberPointsLive}>{texts.points(member.pointsLive)}</span>
            ) : (
              <span className={styles.memberPointsMuted} aria-hidden="true">
                —
              </span>
            );
          const row = (
            <>
              <span className={styles.rank}>{rank}</span>
              <span className={styles.memberText}>
                <span className={styles.memberName}>
                  {member.displayName}
                  {member.isMe ? <span className={styles.me}> {texts.moi}</span> : null}
                </span>
                <span className={styles.memberProno}>{prono}</span>
              </span>
              {points}
            </>
          );
          return (
            <li key={member.userId} className={`${styles.member} ${member.isMe ? styles.memberMe : ''}`}>
              {breakdown ? (
                <details className={styles.details}>
                  <summary className={styles.memberRow}>
                    {row}
                    <span className="visually-hidden">{texts.detailPoints}</span>
                    <span className={styles.chevron} aria-hidden="true">
                      ›
                    </span>
                  </summary>
                  <dl className={styles.breakdown}>
                    {breakdown.map((entry, i) => (
                      <div key={`${entry.ruleKey}-${i}`} className={styles.breakdownRow}>
                        <dt className={entry.satisfied ? styles.ruleOk : styles.ruleKo}>
                          {entry.label}
                          <span className="visually-hidden">
                            {' '}
                            ({entry.satisfied ? texts.regleObtenue : texts.regleManquee})
                          </span>
                        </dt>
                        <dd className={entry.satisfied ? styles.ruleOkPoints : styles.ruleKo}>
                          {texts.points(entry.satisfied ? entry.points : 0)}
                        </dd>
                      </div>
                    ))}
                    <div className={`${styles.breakdownRow} ${styles.breakdownTotal}`}>
                      <dt>{texts.total}</dt>
                      <dd>{member.pointsEarned != null ? texts.points(member.pointsEarned) : '—'}</dd>
                    </div>
                  </dl>
                </details>
              ) : (
                <div className={styles.memberRow}>{row}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default async function MatchPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/matchs/${id}`;

  const [match, prediction, leagues] = await Promise.all([
    getMatch(path, id),
    getMyPrediction(path, id),
    getLeaguesForMatch(path, id),
  ]);
  if (!match) notFound();

  const now = new Date();
  const { home, away } = teams(match);
  const competition = translateCompetition(match.competition.name);
  const status = statusLine(match);
  const hasScore = match.homeScore != null && match.awayScore != null;
  const liveIds = liveFixtureIds([match], now);
  const revealed = now.getTime() >= Date.parse(match.startsAt);
  const { ligue } = await searchParams;
  const activeLeague = leagues.find((l) => l.leagueId === ligue) ?? leagues[0];

  return (
    <AppShell active="competitions">
      <LiveProvider fixtureIds={liveIds}>
        <Link href={`/competitions/${match.competition.id}`} className="back-link">
          <span aria-hidden="true">‹</span> {competition}
        </Link>

        <section className={styles.hero} aria-labelledby="match-titre">
          <h1 id="match-titre" className="visually-hidden">
            {texts.titre(home, away)}
          </h1>
          <div className={styles.heroTeams}>
            <div className={styles.heroTeam}>
              <Logo src={match.homeCompetitor.logoUrl} name={home} size={56} />
              <span className={styles.heroName}>{home}</span>
            </div>
            <p className={hasScore || liveIds.length > 0 ? styles.heroScore : styles.heroPending}>
              {liveIds.length > 0 ? (
                <LiveScoreText fixtureId={match.id} home={match.homeScore} away={match.awayScore} />
              ) : hasScore ? (
                `${match.homeScore} – ${match.awayScore}`
              ) : (
                webTexts.carteMatch.contre
              )}
            </p>
            <div className={styles.heroTeam}>
              <Logo src={match.awayCompetitor.logoUrl} name={away} size={56} />
              <span className={styles.heroName}>{away}</span>
            </div>
          </div>
          <p className={`${styles.heroStatus} ${styles[`status_${status.tone}`]}`}>{status.text}</p>
        </section>

        <MyPronoBand match={match} prediction={prediction} now={now} />

        {activeLeague ? (
          <section aria-labelledby="ligues">
            <h2 id="ligues" className="visually-hidden">
              {texts.ligues}
            </h2>
            {leagues.length > 1 ? (
              <ScrollStrip label={texts.ligues} className={styles.tabs}>
                <ul className={styles.tabList}>
                  {leagues.map((league) => (
                    <li key={league.leagueId}>
                      <Link
                        href={`${path}?ligue=${league.leagueId}`}
                        className={styles.tab}
                        aria-current={league.leagueId === activeLeague.leagueId ? 'page' : undefined}
                        scroll={false}
                        replace
                      >
                        {league.leagueName}
                      </Link>
                    </li>
                  ))}
                </ul>
              </ScrollStrip>
            ) : (
              <p className={styles.singleLeague}>{activeLeague.leagueName}</p>
            )}
            <LeaguePanel league={activeLeague} revealed={revealed} live={match.status === 'LIVE'} />
          </section>
        ) : null}
      </LiveProvider>
    </AppShell>
  );
}
