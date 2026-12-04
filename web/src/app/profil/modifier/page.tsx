import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { AppShell } from '../../../components/app-shell/app-shell';
import { callApi } from '../../../server/session/session';
import { ProfileForm } from './profile-form';
import styles from '../profil.module.css';

const texts = webTexts.profil;

export const metadata: Metadata = {
  title: texts.modifierTitre,
};

export default async function EditProfilePage() {
  const user = await callApi<User>('/profil/modifier', '/auth/me');
  return (
    <AppShell active="profil">
      <Link href="/profil" className="back-link">
        <span aria-hidden="true">‹</span> {texts.titre}
      </Link>
      <h1 className={styles.title}>{texts.modifierTitre}</h1>
      <ProfileForm username={user.username} avatarId={user.avatarUrl ?? null} />
    </AppShell>
  );
}
