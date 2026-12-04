import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../../components/app-shell/app-shell';
import { DayStrip } from '../../../components/day-strip/day-strip';
import { LiveProvider } from '../../../components/live/live-provider';
import { liveFixtureIds } from '../../../lib/live/live-url';
import { MatchCard } from '../../../components/match-card/match-card';
import { groupMatchesByDay, isDayKey, pickNextDay } from '../../../lib/matches/match-days';
import { getLeague, getLeagueMatches } from '../../../server/leagues/leagues';
import { getMyPredictionStatuses, isUuid } from '../../../server/matches/matches';
import styles from './ligue.module.css';

const texts = webTexts.journee;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const league = isUuid(id) ? await getLeague(`/ligues/${id}`, id) : null;
  return { title: league ? texts.titre(league.name) : webTexts.accueil.mesLigues };
}

// Journée d'une ligue (LeagueMatchdayScreen) : matchs des compétitions de la ligue par jour, avec le prono rapide.
export default async function LeaguePage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const path = `/ligues/${id}`;
  const { jour, rejointe } = await searchParams;
  const now = new Date();

  const league = await getLeague(path, id);
  if (!league) notFound();

  const matches = await getLeagueMatches(path, league, now);
  const days = groupMatchesByDay(matches);
  const selectedKey = isDayKey(jour) && days.some((d) => d.key === jour) ? jour : pickNextDay(days, now);
  const selected = days.find((d) => d.key === selectedKey);
  const predictions = selected ? await getMyPredictionStatuses(path, selected.matches.map((m) => m.id)) : {};
  const competitionCount = (league.competitions ?? []).length;

  return (
    <AppShell active="accueil">
      <Link href="/accueil" className="back-link">
        <span aria-hidden="true">‹</span> {texts.retour}
      </Link>
      {rejointe === '1' ? (
        <p role="status" className={styles.welcome}>
          {webTexts.ligues.bienvenue(league.name)}
        </p>
      ) : null}
      <header className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>{texts.titre(league.name)}</h1>
          {competitionCount > 0 ? <p className={styles.muted}>{webTexts.accueil.competitions(competitionCount)}</p> : null}
        </div>
        <Link href={`/ligues/${league.id}/classement`} className={`btn-secondary ${styles.rankingLink}`}>
          {webTexts.ligues.classementBouton}
        </Link>
      </header>

      {days.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>{texts.videTitre}</h2>
          <p>{texts.videTexte}</p>
        </div>
      ) : (
        <>
          <DayStrip
            label={webTexts.competitions.jours}
            basePath={path}
            days={days.map((day) => ({ key: day.key, count: day.matches.length, hasLive: day.hasLive }))}
            selectedKey={selectedKey}
          />
          <h2 className="visually-hidden">{webTexts.competitions.matchsDuJour}</h2>
          {selected ? (
            <LiveProvider fixtureIds={liveFixtureIds(selected.matches, now)}>
              <ul className={styles.matches}>
                {selected.matches.map((match) => (
                  <li key={match.id}>
                    <MatchCard
                      match={match}
                      prediction={predictions[match.id]}
                      now={now}
                      returnPath={`${path}?jour=${selectedKey}`}
                    />
                  </li>
                ))}
              </ul>
            </LiveProvider>
          ) : (
            <p className={styles.empty}>{texts.jourVide}</p>
          )}
        </>
      )}
    </AppShell>
  );
}
