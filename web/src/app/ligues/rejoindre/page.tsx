import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../../components/app-shell/app-shell';
import { requireUser } from '../../../server/session/session';
import { JoinForm } from './join-form';
import styles from '../ligues.module.css';

const texts = webTexts.ligues;

export const metadata: Metadata = {
  title: texts.rejoindreTitre,
};

export default async function JoinLeaguePage() {
  await requireUser('/ligues/rejoindre');
  return (
    <AppShell active="accueil">
      <Link href="/ligues" className="back-link">
        <span aria-hidden="true">‹</span> {texts.retour}
      </Link>
      <h1 className={styles.title}>{texts.rejoindreTitre}</h1>
      <JoinForm />
    </AppShell>
  );
}
