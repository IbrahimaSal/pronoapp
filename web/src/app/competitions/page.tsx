import type { Metadata } from 'next';
import Link from 'next/link';
import { countryLabel, sportLabel } from '@matchflair/format';
import { translateCompetition } from '@matchflair/i18n';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../components/app-shell/app-shell';
import { Logo } from '../../components/logo/logo';
import { competitionStatus } from '../../lib/matches/competition-status';
import { getFootballCompetitions } from '../../server/matches/matches';
import styles from './competitions.module.css';

const texts = webTexts.competitions;

export const metadata: Metadata = {
  title: texts.titre,
};

export default async function CompetitionsPage() {
  const competitions = await getFootballCompetitions('/competitions');

  return (
    <AppShell active="competitions">
      <h1 className={styles.title}>{texts.titre}</h1>
      <p className={styles.sport}>
        <span className={styles.sportChip}>{texts.football}</span>
      </p>

      {competitions.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>{texts.videTitre}</h2>
          <p className={styles.muted}>{texts.videTexte}</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {competitions.map((competition) => {
            const name = translateCompetition(competition.name);
            const status = competitionStatus(competition);
            const total = competition.finishedCount + competition.scheduledCount;
            return (
              <li key={competition.id}>
                <Link href={`/competitions/${competition.id}`} className={styles.competition}>
                  <Logo src={competition.logoUrl} name={name} size={48} />
                  <span className={styles.competitionText}>
                    <span className={styles.competitionName}>{name}</span>
                    <span className={styles.competitionMeta}>
                      {countryLabel(competition.country)} · {sportLabel(competition.sportSlug)}
                    </span>
                    <span className={styles.muted}>
                      {texts.compteurs(total, competition.finishedCount, competition.scheduledCount)}
                    </span>
                  </span>
                  <span className={`${styles.badge} ${styles[`badge_${status}`]}`}>{texts.statut[status]}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
