import { webTexts } from '@matchflair/i18n/web';
import { AppShell, type NavKey } from '../app-shell/app-shell';
import styles from './page-loading.module.css';

// État de chargement des écrans joueur : gabarit en place, blocs gris à la place des cartes.
export function PageLoading({ active = 'competitions' }: { active?: NavKey }) {
  return (
    <AppShell active={active}>
      <div role="status" aria-live="polite" className={styles.loading}>
        <span className="visually-hidden">{webTexts.chargement}</span>
        <div className={`${styles.block} ${styles.title}`} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${styles.block} ${styles.card}`} />
        ))}
      </div>
    </AppShell>
  );
}
