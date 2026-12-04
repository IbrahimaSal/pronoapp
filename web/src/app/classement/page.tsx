import type { Metadata } from 'next';
import Link from 'next/link';
import { translateCompetition } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import type { LeaderboardEntry } from '@matchflair/shared-types/gamification.types';
import { AppShell } from '../../components/app-shell/app-shell';
import { Logo } from '../../components/logo/logo';
import { RankingList, type RankingRow } from '../../components/ranking-list/ranking-list';
import { ScrollStrip } from '../../components/scroll-strip/scroll-strip';
import { getLeaderboard, getMyLeagues } from '../../server/leagues/leagues';
import { getFootballCompetitions } from '../../server/matches/matches';
import { callApi } from '../../server/session/session';
import styles from './classement.module.css';

const texts = webTexts.classement;
const PATH = '/classement';

export const metadata: Metadata = {
  title: texts.titre,
};

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

const param = (value: string | string[] | undefined) => (typeof value === 'string' ? value : undefined);

// Classements (LeaderboardScreen) : par compétition (onglet Global) ou par ligue. Onglet et pastille passent par
// l'adresse ; une valeur inconnue retombe sur la première pastille.
export default async function RankingPage({ searchParams }: Props) {
  const query = await searchParams;
  const tab = param(query.onglet) === 'ligues' ? 'ligues' : 'global';

  const [user, competitions, leagues] = await Promise.all([
    callApi<User>(PATH, '/auth/me'),
    tab === 'global' ? getFootballCompetitions(PATH) : Promise.resolve([]),
    tab === 'ligues' ? getMyLeagues(PATH) : Promise.resolve([]),
  ]);

  const pills =
    tab === 'global'
      ? competitions.map((c) => ({ id: c.id, label: translateCompetition(c.name), logo: c.logoUrl, href: `${PATH}?competition=${c.id}` }))
      : leagues.map((l) => ({ id: l.id, label: l.name, logo: undefined, href: `${PATH}?onglet=ligues&ligue=${l.id}` }));
  const wanted = param(tab === 'global' ? query.competition : query.ligue);
  const selected = pills.find((p) => p.id === wanted) ?? pills[0];

  let rows: RankingRow[] = [];
  if (selected && tab === 'global') {
    const entries = await callApi<LeaderboardEntry[]>(
      PATH,
      `/leaderboard?scope=COMPETITION&scopeId=${encodeURIComponent(selected.id)}&limit=50`,
    );
    rows = entries.map((e, index) => ({
      id: e.userId,
      rank: e.rank ?? index + 1,
      name: e.user.username,
      points: e.totalPoints,
      isMe: e.userId === user.id,
    }));
  } else if (selected) {
    const members = (await getLeaderboard(PATH, selected.id)) ?? [];
    rows = members.map((m, index) => ({
      id: m.userId,
      rank: m.rank ?? index + 1,
      name: m.user.username,
      points: m.totalPoints,
      isMe: m.userId === user.id,
    }));
  }

  return (
    <AppShell active="classement">
      <h1 className={styles.title}>{texts.titre}</h1>
      <nav className={styles.tabs} aria-label={texts.titre}>
        <Link href={PATH} className={styles.tab} aria-current={tab === 'global' ? 'page' : undefined}>
          {texts.onglets.global}
        </Link>
        <Link href={`${PATH}?onglet=ligues`} className={styles.tab} aria-current={tab === 'ligues' ? 'page' : undefined}>
          {texts.onglets.ligues}
        </Link>
      </nav>

      {pills.length === 0 ? (
        <p className={styles.empty}>{tab === 'ligues' ? texts.aucuneLigue : texts.vide}</p>
      ) : (
        <>
          <ScrollStrip label={tab === 'global' ? texts.competitions : texts.ligues} className={styles.pills}>
            <ul className={styles.pillList}>
              {pills.map((p) => (
                <li key={p.id}>
                  <Link
                    href={p.href}
                    className={styles.pill}
                    aria-current={p.id === selected?.id ? 'true' : undefined}
                    scroll={false}
                    replace
                  >
                    {p.logo !== undefined ? <Logo src={p.logo} name={p.label} size={22} /> : null}
                    <span className={styles.pillLabel}>{p.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </ScrollStrip>
          {rows.length === 0 ? <p className={styles.empty}>{texts.vide}</p> : <RankingList rows={rows} />}
        </>
      )}
    </AppShell>
  );
}
