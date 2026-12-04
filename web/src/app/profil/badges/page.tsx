import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import type { BadgeRarity } from '@matchflair/shared-types/gamification.types';
import { AppShell } from '../../../components/app-shell/app-shell';
import { PARIS_TZ } from '../../../lib/time-zone';
import { callApi } from '../../../server/session/session';
import styles from '../profil.module.css';

const texts = webTexts.profil.badges;
const PATH = '/profil/badges';
const RARITIES: BadgeRarity[] = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const DATE = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: PARIS_TZ });

export const metadata: Metadata = {
  title: texts.titre,
};

// GET /gamification/badges : seuls les champs affichés.
interface BadgeItem {
  id: string;
  name: string;
  description: string;
  rarity: BadgeRarity;
  unlocked: boolean;
  unlockedAt: string | null;
  isV1Visible: boolean;
}

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

// Badges (BadgesScreen) : onglet et rareté dans l'adresse, débloqués d'abord.
export default async function BadgesPage({ searchParams }: Props) {
  const [all, query] = await Promise.all([callApi<BadgeItem[]>(PATH, '/gamification/badges'), searchParams]);
  const badges = all.filter((b) => b.isV1Visible);
  const tab = query.onglet === 'debloques' ? 'debloques' : 'tous';
  const rarity = RARITIES.find((r) => r === query.rarete) ?? null;
  const shown = badges
    .filter((b) => (tab === 'debloques' ? b.unlocked : true) && (rarity ? b.rarity === rarity : true))
    .sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  const href = (onglet: string, rarete: string | null) =>
    `${PATH}?onglet=${onglet}${rarete ? `&rarete=${rarete}` : ''}`;

  return (
    <AppShell active="profil">
      <Link href="/profil" className="back-link">
        <span aria-hidden="true">‹</span> {webTexts.profil.titre}
      </Link>
      <div className={styles.titleRow}>
        <h1 className={styles.title}>{texts.titre}</h1>
        <span className={styles.count}>{texts.compteur(badges.filter((b) => b.unlocked).length, badges.length)}</span>
      </div>
      <nav className={styles.tabs} aria-label={texts.titre}>
        {(['tous', 'debloques'] as const).map((t) => (
          <Link key={t} href={href(t, rarity)} className={styles.tab} aria-current={t === tab ? 'page' : undefined} scroll={false} replace>
            {texts.onglets[t]}
          </Link>
        ))}
      </nav>
      <nav className={styles.chips} aria-label={texts.filtreRarete}>
        <Link href={href(tab, null)} className={styles.chip} aria-current={rarity === null ? 'true' : undefined} scroll={false} replace>
          {texts.toutesRaretes}
        </Link>
        {RARITIES.map((r) => (
          <Link key={r} href={href(tab, r)} className={`${styles.chip} ${styles[`rarity_${r}`]}`} aria-current={r === rarity ? 'true' : undefined} scroll={false} replace>
            {texts.raretes[r]}
          </Link>
        ))}
      </nav>
      {shown.length === 0 ? (
        <p className={styles.emptyText}>{texts.vide}</p>
      ) : (
        <ul className={styles.badges}>
          {shown.map((b) => (
            <li key={b.id} className={`${styles.badge} ${b.unlocked ? '' : styles.locked}`}>
              <span className={`${styles.rarity} ${styles[`rarity_${b.rarity}`]}`}>{texts.raretes[b.rarity]}</span>
              <span className={styles.badgeName}>{b.name}</span>
              <span className={styles.muted}>{b.description}</span>
              <span className={styles.badgeState}>
                {b.unlocked && b.unlockedAt ? texts.debloque(DATE.format(new Date(b.unlockedAt))) : texts.verrouille}
              </span>
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
