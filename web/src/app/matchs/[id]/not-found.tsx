import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { MessagePage } from '../../../components/message-page/message-page';

const texts = webTexts.detailMatch;

export default function MatchNotFound() {
  return (
    <MessagePage
      title={texts.introuvable}
      text={texts.introuvableTexte}
      action={
        <Link href="/competitions" className="btn-primary">
          {texts.retour}
        </Link>
      }
    />
  );
}
