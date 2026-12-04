import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../components/app-shell/app-shell';
import { getMyLeagues } from '../../server/leagues/leagues';
import styles from './ligues.module.css';

const texts = webTexts.ligues;

export const metadata: Metadata = {
  title: texts.titre,
};

// Mes ligues (MyLeaguesScreen) : chaque ligue mène à son classement.
export default async function LeaguesPage() {
  const leagues = await getMyLeagues('/ligues');

  return (
    <AppShell active="accueil">
      <Link href="/accueil" className="back-link">
        <span aria-hidden="true">‹</span> {webTexts.journee.retour}
      </Link>
      <h1 className={styles.title}>{texts.titre}</h1>
      <div className={styles.actions}>
        <Link href="/ligues/creer" className="btn-primary">
          {texts.creer}
        </Link>
        <Link href="/ligues/rejoindre" className="btn-secondary">
          {texts.rejoindre}
        </Link>
      </div>

      {leagues.length === 0 ? (
        <div className={styles.empty}>
          <h2 className={styles.emptyTitle}>{webTexts.accueil.videTitre}</h2>
          <p className={styles.muted}>{webTexts.accueil.videTexte}</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {leagues.map((league) => (
            <li key={league.id}>
              <Link href={`/ligues/${league.id}/classement`} className={styles.card}>
                <span className={styles.initial} aria-hidden="true">
                  {league.name.charAt(0).toUpperCase()}
                </span>
                <span className={styles.cardText}>
                  <span className={styles.name}>{league.name}</span>
                  {league.description ? <span className={styles.muted}>{league.description}</span> : null}
                  {league.inviteCode ? (
                    <span className={styles.code}>
                      {texts.code} <strong>{league.inviteCode}</strong>
                    </span>
                  ) : null}
                </span>
                <span className={styles.type}>{webTexts.accueil.type[league.type]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
