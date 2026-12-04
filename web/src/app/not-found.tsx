import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { MessagePage } from '../components/message-page/message-page';

const texts = webTexts.introuvable;

export const metadata: Metadata = {
  title: texts.titre,
};

export default function NotFound() {
  return (
    <MessagePage
      title={texts.titre}
      text={texts.texte}
      action={
        <Link href="/" className="btn-primary">
          {texts.bouton}
        </Link>
      }
    />
  );
}
