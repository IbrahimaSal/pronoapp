import type { Metadata } from 'next';
import Link from 'next/link';
import { webTexts } from '@matchflair/i18n/web';
import { AppShell } from '../../../components/app-shell/app-shell';
import { getCompetitionChoices } from '../../../server/leagues/leagues';
import { CreateForm } from './create-form';
import styles from './creer.module.css';

const texts = webTexts.ligues;

export const metadata: Metadata = {
  title: texts.creation.titre,
};

export default async function CreateLeaguePage() {
  const choices = await getCompetitionChoices('/ligues/creer');
  return (
    <AppShell active="accueil">
      <Link href="/ligues" className="back-link">
        <span aria-hidden="true">‹</span> {texts.retour}
      </Link>
      <h1 className={styles.title}>{texts.creation.titre}</h1>
      <CreateForm choices={choices} />
    </AppShell>
  );
}
