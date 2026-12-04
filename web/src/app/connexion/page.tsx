import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { MessagePage } from '../../components/message-page/message-page';

const texts = webTexts.connexion;

export const metadata: Metadata = {
  title: texts.titrePage,
};

export default function ConnexionPage() {
  return (
    <MessagePage
      title={texts.titre}
      text={texts.texte}
      action={
        <Link href="/android" className="btn-primary">
          {texts.bouton}
        </Link>
      }
    />
  );
}
