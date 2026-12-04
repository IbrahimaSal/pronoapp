import type { Metadata } from 'next';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../components/app-shell/app-shell';
import { requireDemo } from './demo-enabled';
import styles from './gabarit.module.css';

const texts = webTexts.demo;

export const metadata: Metadata = {
  title: texts.titrePage,
  robots: { index: false },
};

export default async function GabaritPage() {
  await requireDemo();

  return (
    <AppShell
      active="accueil"
      aside={
        <section aria-labelledby="panneau">
          <h2 id="panneau" className={styles.asideTitle}>
            {texts.panneauTitre}
          </h2>
          <p className={styles.secondary}>{texts.panneauTexte}</p>
        </section>
      }
    >
      <h1 className={styles.title}>{texts.titre}</h1>
      <p className={styles.secondary}>{texts.texte}</p>
      {[1, 2, 3].map((n) => (
        <article key={n} className={styles.card}>
          <h2 className={styles.cardTitle}>{texts.carteTitre}</h2>
          <p className={styles.secondary}>{texts.carteTexte}</p>
          <p className={styles.muted}>{texts.carteDiscret}</p>
          <p className={styles.alert}>{texts.carteAlerte}</p>
        </article>
      ))}
    </AppShell>
  );
}
