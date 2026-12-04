'use client';

import { useActionState, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { deleteLeagueAction, leaveLeagueAction, type LeagueActionState } from './actions';
import styles from './classement.module.css';

const texts = webTexts.ligues;

// Quitter (membre) ou supprimer (créateur), avec une confirmation sur la page plutôt que confirm() du navigateur.
export function LeagueExit({ leagueId, mode }: { leagueId: string; mode: 'quitter' | 'supprimer' }) {
  const action = mode === 'quitter' ? leaveLeagueAction : deleteLeagueAction;
  const [state, formAction, pending] = useActionState<LeagueActionState, FormData>(action, { message: null });
  const [confirming, setConfirming] = useState(false);
  const labels = texts[mode];

  if (!confirming) {
    return (
      <button type="button" className={`btn-secondary ${styles.danger}`} onClick={() => setConfirming(true)}>
        {labels.bouton}
      </button>
    );
  }

  return (
    <form action={formAction} className={styles.confirm}>
      <input type="hidden" name="ligue" value={leagueId} />
      <p className={styles.confirmText}>{labels.question}</p>
      {state.message ? (
        <p role="alert" className={styles.error}>
          {state.message}
        </p>
      ) : null}
      <div className={styles.confirmActions}>
        <button type="button" className="btn-secondary" onClick={() => setConfirming(false)} disabled={pending}>
          {texts.annuler}
        </button>
        <button type="submit" className={`btn-primary ${styles.dangerPrimary}`} disabled={pending}>
          {labels.confirmer}
        </button>
      </div>
    </form>
  );
}
