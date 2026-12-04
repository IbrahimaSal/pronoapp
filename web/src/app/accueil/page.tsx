import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import type { User } from '@matchflair/shared-types/auth.types';
import { MessagePage } from '../../components/message-page/message-page';
import { SubmitButton } from '../../components/submit-button/submit-button';
import { callApi } from '../../server/session/session';
import { logoutAction } from './actions';
import styles from './accueil.module.css';

const texts = webTexts.accueil;

export const metadata: Metadata = {
  title: texts.titrePage,
};

// Page protégée provisoire : US-101 la remplace par l'accueil joueur. Le pseudo vient de l'API (et non de la
// session) pour passer par le client authentifié et son renouvellement de jeton.
export default async function AccueilPage() {
  const user = await callApi<User>('/accueil', '/auth/me');

  return (
    <MessagePage
      title={texts.titre(user.username)}
      text={texts.texte}
      action={
        <div className={styles.actions}>
          <Link href="/android" className="btn-primary">
            {texts.android}
          </Link>
          <form action={logoutAction}>
            <SubmitButton className="btn-secondary">{texts.deconnexion}</SubmitButton>
          </form>
        </div>
      }
    />
  );
}
