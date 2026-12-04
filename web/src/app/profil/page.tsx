import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { AppShell } from '../../components/app-shell/app-shell';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { UserAvatar } from '../../components/user-avatar/user-avatar';
import { PARIS_TZ } from '../../lib/time-zone';
import { callApi } from '../../server/session/session';
import { logoutAction } from './actions';
import styles from './profil.module.css';

const texts = webTexts.profil;

export const metadata: Metadata = {
  title: texts.titre,
};

const MONTH_YEAR = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: PARIS_TZ });

const ACTIVITY = [
  ['pronos', '/pronostics'],
  ['ligues', '/ligues'],
  ['badges', '/profil/badges'],
] as const;

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> };

// Profil (ProfileScreen) : identité, accès à l'activité, modification du profil, téléchargement et déconnexion.
export default async function ProfilePage({ searchParams }: Props) {
  const [user, { enregistre }] = await Promise.all([callApi<User>('/profil', '/auth/me'), searchParams]);
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username;
  const row = (key: string, href: string) => {
    const [label, sub] = texts.liens[key];
    return (
      <li key={key}>
        <Link href={href} className={styles.row}>
          <span className={styles.rowText}>
            <span className={styles.rowLabel}>{label}</span>
            <span className={styles.muted}>{sub}</span>
          </span>
          <span aria-hidden="true" className={styles.chevron}>
            ›
          </span>
        </Link>
      </li>
    );
  };

  return (
    <AppShell active="profil">
      <p className={styles.overline}>{texts.surtitre}</p>
      <h1 className={styles.title}>{texts.titre}</h1>
      {enregistre === '1' ? (
        <p role="status" className={styles.saved}>
          {texts.enregistre}
        </p>
      ) : null}

      <section className={styles.identity}>
        <UserAvatar avatarId={user.avatarUrl} name={name} size={72} />
        <div className={styles.identityText}>
          <p className={styles.name}>{name}</p>
          <p className={styles.muted}>@{user.username}</p>
          <p className={styles.muted}>{user.email}</p>
          {user.createdAt ? <p className={styles.since}>{texts.membreDepuis(MONTH_YEAR.format(new Date(user.createdAt)))}</p> : null}
        </div>
      </section>

      <h2 className={styles.section}>{texts.activite}</h2>
      <ul className={styles.list}>{ACTIVITY.map(([key, href]) => row(key, href))}</ul>

      <h2 className={styles.section}>{texts.compte}</h2>
      <ul className={styles.list}>{row('modifier', '/profil/modifier')}</ul>
      <div className={styles.actions}>
        <Link href="/android" className="btn-secondary">
          {webTexts.accueil.android}
        </Link>
        <form action={logoutAction}>
          <SubmitButton className={`btn-secondary ${styles.logout}`}>{webTexts.accueil.deconnexion}</SubmitButton>
        </form>
      </div>
    </AppShell>
  );
}
