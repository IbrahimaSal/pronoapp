import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import type { EventDetail } from '@matchflair/shared-types/event.types';
import type { League } from '@matchflair/shared-types/league.types';
import { AppShell } from '../../components/app-shell/app-shell';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { leagueStatus, type LeagueStatusDetail, type StatusMatch } from '../../lib/leagues/league-status';
import { getMyLeagues, getMyUpcomingMatches } from '../../server/leagues/leagues';
import { getMyPredictionStatuses } from '../../server/matches/matches';
import { callApi } from '../../server/session/session';
import { logoutAction } from './actions';
import styles from './accueil.module.css';

const texts = webTexts.accueil;
const PATH = '/accueil';

export const metadata: Metadata = {
  title: texts.titrePage,
};

function statusMatch(match: EventDetail): StatusMatch {
  return {
    id: match.id,
    competitionId: match.competition.id,
    startsAt: match.startsAt,
    status: match.status,
    matchday: match.matchday,
    round: match.round,
    homeScore: match.homeScore ?? null,
    awayScore: match.awayScore ?? null,
  };
}

function statusDetail(detail: LeagueStatusDetail): string {
  switch (detail.kind) {
    case 'aucunMatch':
      return texts.aucunMatch;
    case 'saisonTerminee':
      return texts.saisonTerminee;
    case 'faits':
      return texts.faits(detail.journee);
    case 'manquants':
      return texts.manquants(detail.journee, detail.manquants);
    case 'direct':
      return detail.scores.length > 0 ? detail.scores.join('  ') : texts.matchs(detail.matchs);
  }
}

function LeagueCard({ league, matches, predicted, now }: {
  league: League;
  matches: StatusMatch[];
  predicted: Set<string>;
  now: Date;
}) {
  const competitions = league.competitions ?? [];
  const status = leagueStatus({ competitionIds: competitions.map((c) => c.competitionId) }, matches, predicted, now);
  return (
    <Link href={`/ligues/${league.id}`} className={`${styles.league} ${styles[status.type]}`} aria-label={texts.ouvrir(league.name)}>
      <span className={styles.leagueBody}>
        <span className={styles.leagueTop}>
          <span className={styles.leagueName}>{league.name}</span>
          <span className={`${styles.type} ${league.type === 'PUBLIC' ? styles.typePublic : styles.typePrivate}`}>
            {texts.type[league.type]}
          </span>
        </span>
        {competitions.length > 0 ? <span className={styles.muted}>{texts.competitions(competitions.length)}</span> : null}
        <span className={styles.status}>
          <span className={styles.statusLabel}>{texts.statut[status.type]}</span>
          <span>{statusDetail(status.detail)}</span>
        </span>
      </span>
      <span className={styles.arrow} aria-hidden="true">
        ›
      </span>
    </Link>
  );
}

export default async function AccueilPage() {
  const now = new Date();
  const [user, leagues, upcoming] = await Promise.all([
    callApi<User>(PATH, '/auth/me'),
    getMyLeagues(PATH),
    getMyUpcomingMatches(PATH),
  ]);
  const predictions = upcoming.length > 0 ? await getMyPredictionStatuses(PATH, upcoming.map((m) => m.id)) : {};
  const predicted = new Set(Object.keys(predictions));
  const matches = upcoming.map(statusMatch);

  return (
    <AppShell active="accueil">
      <header className={styles.header}>
        <p className={styles.welcome}>{texts.bienvenue}</p>
        <h1 className={styles.name}>{user.firstName || user.username}</h1>
      </header>

      <section aria-labelledby="mes-ligues">
        <div className={styles.sectionHeader}>
          <h2 id="mes-ligues" className={styles.sectionTitle}>
            {texts.mesLigues}
          </h2>
          <Link href="/ligues" className={styles.manage}>
            {webTexts.ligues.gerer}
          </Link>
        </div>
        {leagues.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>{texts.videTitre}</p>
            <p className={styles.muted}>{texts.videTexte}</p>
            <div className={styles.emptyActions}>
              <Link href="/ligues/creer" className="btn-primary">
                {webTexts.ligues.creerUneLigue}
              </Link>
              <Link href="/ligues/rejoindre" className="btn-secondary">
                {webTexts.ligues.rejoindreUneLigue}
              </Link>
            </div>
          </div>
        ) : (
          <ul className={styles.leagues}>
            {leagues.map((league) => (
              <li key={league.id}>
                <LeagueCard league={league} matches={matches} predicted={predicted} now={now} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className={styles.actions}>
        <Link href="/pronostics" className="btn-secondary">
          {webTexts.mesPronos.titre}
        </Link>
        <Link href="/android" className="btn-secondary">
          {texts.android}
        </Link>
        <form action={logoutAction}>
          <SubmitButton className="btn-secondary">{texts.deconnexion}</SubmitButton>
        </form>
      </div>
    </AppShell>
  );
}
