import type { Metadata } from 'next';
import { webTexts } from '@matchflair/i18n/web';
import { Brand } from '../../components/brand/brand';
import styles from './android.module.css';

const texts = webTexts.android;

export const metadata: Metadata = {
  title: { absolute: texts.titrePage },
  description: texts.description,
};

export default function AndroidPage() {
  return (
    <main className={styles.page}>
      <Brand />
      <p className={styles.tagline}>{texts.accroche}</p>

      <section className={styles.card} aria-labelledby="telecharger">
        <h2 id="telecharger">{texts.telechargerTitre}</h2>
        {/* Fichier servi par Caddy, hors de l'app : un lien simple, pas de navigation client. */}
        <a className="btn-primary" href="/matchflair.apk" download>
          {texts.telechargerBouton}
        </a>
        <p className={styles.meta}>{texts.version}</p>
      </section>

      <section className={styles.card} aria-labelledby="installer">
        <h2 id="installer">{texts.installerTitre}</h2>
        <ol className={styles.list}>
          {texts.installerEtapes.map((etape) => (
            <li key={etape}>{etape}</li>
          ))}
        </ol>
      </section>

      <section className={styles.card} aria-labelledby="principe">
        <h2 id="principe">{texts.principeTitre}</h2>
        <ul className={styles.list}>
          {texts.principePoints.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      </section>

      <p className={styles.note}>{texts.avertissement}</p>

      <footer className={styles.footer}>{texts.piedDePage}</footer>
    </main>
  );
}
