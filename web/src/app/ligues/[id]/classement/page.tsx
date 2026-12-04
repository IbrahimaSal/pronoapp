import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { translateCompetition } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { AppShell } from '../../../../components/app-shell/app-shell';
import { getCompetitionChoices, getLeague, getLeaderboard } from '../../../../server/leagues/leagues';
import { isUuid } from '../../../../server/matches/matches';
import { callApi } from '../../../../server/session/session';
import { EditCompetitions } from './edit-competitions';
import { LeagueExit } from './league-exit';
import styles from './classement.module.css';

const texts = webTexts.ligues;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const league = isUuid(id) ? await getLeague(`/ligues/${id}/classement`, id) : null;
  return { title: league ? `${league.name} · ${texts.sectionClassement}` : texts.titre };
}

// Comme le mobile : or, argent, bronze pour le podium.
const PODIUM = ['gold', 'silver', 'bronze'] as const;

// Détail d'une ligue (LeagueDetailScreen) : infos, compétitions, classement, quitter ou supprimer.
export default async function LeagueRankingPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/ligues/${id}/classement`;

  const [league, members, user] = await Promise.all([
    getLeague(path, id),
    getLeaderboard(path, id),
    callApi<User>(path, '/auth/me'),
  ]);
  if (!league || !members) notFound();

  const competitions = league.competitions ?? [];
  const isCreator = league.creatorId === user.id;
  const { creee } = await searchParams;
  const choices = isCreator ? await getCompetitionChoices(path) : [];

  return (
    <AppShell active="accueil">
      <Link href="/ligues" className="back-link">
        <span aria-hidden="true">‹</span> {texts.retour}
      </Link>
      {creee === '1' && league.inviteCode ? (
        <p role="status" className={styles.created}>
          {texts.creation.creee(league.inviteCode)}
        </p>
      ) : null}
      <h1 className={styles.title}>{league.name}</h1>
      <div className={styles.badges}>
        <span className={styles.badge}>{webTexts.accueil.type[league.type]}</span>
        <span className={`${styles.badge} ${styles.badgeBlue}`}>{texts.membres(members.length)}</span>
        {league.inviteCode ? (
          <span className={styles.codeChip}>
            <span className="visually-hidden">{texts.code} </span>
            {league.inviteCode}
          </span>
        ) : null}
      </div>

      <h2 className={styles.section}>{texts.sectionCompetitions}</h2>
      {competitions.length === 0 ? (
        <p className={styles.muted}>{texts.aucuneCompetition}</p>
      ) : (
        <ul className={styles.tags}>
          {competitions.map((c) => (
            <li key={c.id} className={styles.tag}>
              {translateCompetition(c.competition.name)}
            </li>
          ))}
        </ul>
      )}
      {isCreator ? (
        <div className={styles.editWrap}>
          <EditCompetitions
            leagueId={league.id}
            choices={choices}
            selected={competitions.map((c) => c.competitionId)}
          />
        </div>
      ) : null}
      <Link href={`/ligues/${league.id}`} className={`btn-primary ${styles.matchesLink}`}>
        {texts.voirMatchs}
      </Link>

      <h2 className={styles.section}>{texts.sectionClassement}</h2>
      <ol className={styles.ranking}>
        {members.map((member, index) => {
          const rank = member.rank ?? index + 1;
          const podium = index < PODIUM.length ? styles[PODIUM[index]] : '';
          return (
            <li key={member.id} className={styles.row}>
              <span className={`${styles.rank} ${podium}`}>{texts.rang(rank)}</span>
              <span className={styles.avatar} aria-hidden="true">
                {member.user.username.charAt(0).toUpperCase()}
              </span>
              <span className={styles.player}>{member.user.username}</span>
              <span className={styles.points}>{texts.points(member.totalPoints)}</span>
            </li>
          );
        })}
      </ol>

      <div className={styles.exit}>
        <LeagueExit leagueId={league.id} mode={isCreator ? 'supprimer' : 'quitter'} />
      </div>
    </AppShell>
  );
}
