'use client';

import { useEffect } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { MessagePage } from '../components/message-page/message-page';

const texts = webTexts.erreur;

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <MessagePage
      title={texts.titre}
      text={texts.texte}
      action={
        <button type="button" className="btn-primary" onClick={() => retry()}>
          {texts.bouton}
        </button>
      }
    />
  );
}
