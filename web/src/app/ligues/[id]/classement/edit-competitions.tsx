'use client';

import { useActionState, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { CompetitionPicker } from '../../../../components/competition-picker/competition-picker';
import { updateCompetitionsAction, type CompetitionsState } from './actions';
import styles from './classement.module.css';

const texts = webTexts.ligues;

// Modifier les compétitions d'une ligue (créateur) : le sélecteur s'ouvre sur la page, se referme après un
// enregistrement réussi ; la liste affichée vient du rendu serveur rafraîchi par l'action.
export function EditCompetitions({
  leagueId,
  choices,
  selected,
}: {
  leagueId: string;
  choices: { id: string; name: string; country: string | null }[];
  selected: string[];
}) {
  const [state, formAction, pending] = useActionState<CompetitionsState, FormData>(updateCompetitionsAction, {
    message: null,
  });
  // État de l'action au moment de l'ouverture : une nouvelle réponse sans message signale un enregistrement réussi.
  const [openedAt, setOpenedAt] = useState<CompetitionsState | null>(null);
  const open = openedAt !== null && (state === openedAt || state.message !== null);

  if (!open) {
    return (
      <button type="button" className={`btn-secondary ${styles.edit}`} onClick={() => setOpenedAt(state)}>
        {selected.length === 0 ? texts.configurerCompetitions : texts.modifierCompetitions}
      </button>
    );
  }

  return (
    <form action={formAction} className={styles.editor}>
      <input type="hidden" name="ligue" value={leagueId} />
      <CompetitionPicker choices={choices} initialSelected={selected} />
      {state !== openedAt && state.message ? (
        <p role="alert" className={styles.error}>
          {state.message}
        </p>
      ) : null}
      <div className={styles.confirmActions}>
        <button type="button" className="btn-secondary" onClick={() => setOpenedAt(null)} disabled={pending}>
          {texts.annuler}
        </button>
        <button type="submit" className="btn-primary" disabled={pending}>
          {texts.enregistrer}
        </button>
      </div>
    </form>
  );
}
