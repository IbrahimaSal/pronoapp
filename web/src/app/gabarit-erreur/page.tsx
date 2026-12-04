import { webTexts } from '@matchflair/i18n/web';
import { MessagePage } from '../../components/message-page/message-page';
import { isFailingDemoRender, requireDemo } from '../gabarit/demo-enabled';

export default async function ErreurDemoPage() {
  await requireDemo();

  if (isFailingDemoRender()) {
    throw new Error('Layout demo: intentional render failure');
  }

  return (
    <MessagePage title={webTexts.demo.titre} text={webTexts.demo.erreurReussie} />
  );
}
