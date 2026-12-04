import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { Brand } from '../brand/brand';
import styles from './app-shell.module.css';

export type NavKey = 'accueil' | 'classement' | 'competitions' | 'profil';

// Mêmes entrées et même ordre que BottomNav du mobile.
const NAV_ITEMS: { key: NavKey; href: string; icon: React.ReactNode }[] = [
  {
    key: 'accueil',
    href: '/accueil',
    icon: <path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  },
  {
    key: 'classement',
    href: '/classement',
    icon: (
      <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3" />
    ),
  },
  {
    key: 'competitions',
    href: '/competitions',
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m12 7.5 4 3-1.5 4.5h-5L8 10.5zM12 3v4.5M21 10.5l-5 0M3 10.5h5M14.5 15l2.5 4M9.5 15 7 19" />
      </>
    ),
  },
  {
    key: 'profil',
    href: '/profil',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
  },
];

// Gabarit des écrans joueur : onglets en bas sous 640 px, barre latérale au-delà, panneau annexe à partir de
// 1024 px quand l'écran en fournit un.
export function AppShell({
  active,
  aside,
  children,
}: {
  active: NavKey;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const texts = webTexts.navigation;
  return (
    <div className={aside ? `${styles.shell} ${styles.withAside}` : styles.shell}>
      <a href="#contenu" className="skip-link">
        {texts.allerAuContenu}
      </a>
      <nav className={styles.nav} aria-label={texts.principale}>
        <div className={styles.navBrand}>
          <Brand size="sm" />
        </div>
        <ul className={styles.navList}>
          {NAV_ITEMS.map(({ key, href, icon }) => (
            <li key={key}>
              <Link
                href={href}
                className={styles.navLink}
                aria-current={key === active ? 'page' : undefined}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={styles.navIcon}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {icon}
                </svg>
                <span className={styles.navLabel}>{texts[key]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main id="contenu" tabIndex={-1} className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
      {aside ? <aside className={styles.aside}>{aside}</aside> : null}
    </div>
  );
}
