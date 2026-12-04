'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useActionState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { AVATAR_IDS } from '../../../lib/avatars/avatars';
import { updateProfileAction, type ProfileState } from '../actions';
import styles from '../profil.module.css';

const texts = webTexts.profil;

// Pseudo et avatar (EditProfileScreen) : la grille d'avatars est un groupe de boutons radio, utilisable au clavier.
export function ProfileForm({ username, avatarId }: { username: string; avatarId: string | null }) {
  const [state, formAction, pending] = useActionState<ProfileState, FormData>(updateProfileAction, { message: null });

  return (
    <form action={formAction} className={styles.form}>
      {state.message ? (
        <p role="alert" className={styles.error}>
          {state.message}
        </p>
      ) : null}
      <label className={styles.field}>
        <span className={styles.label}>{texts.pseudo}</span>
        <input name="pseudo" defaultValue={username} className={styles.input} maxLength={30} autoComplete="username" spellCheck={false} />
      </label>
      <fieldset className={styles.avatars}>
        <legend className={styles.label}>{texts.avatar}</legend>
        <div className={styles.grid}>
          {AVATAR_IDS.map((id, index) => (
            <label key={id} className={styles.avatarChoice}>
              <input type="radio" name="avatar" value={id} defaultChecked={id === avatarId} className="visually-hidden" />
              <Image src={`/avatars/${id}.webp`} alt={texts.choisirAvatar(index + 1)} width={56} height={56} className={styles.avatarImage} loading="lazy" />
            </label>
          ))}
        </div>
      </fieldset>
      <div className={styles.actions}>
        <Link href="/profil" className="btn-secondary">
          {texts.annuler}
        </Link>
        <button type="submit" className="btn-primary" disabled={pending}>
          {texts.enregistrer}
        </button>
      </div>
    </form>
  );
}
