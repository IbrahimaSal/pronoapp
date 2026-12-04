'use client';

import { useActionState, useEffect, useState, type ReactNode } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { savePredictionAction, type SavePredictionState } from '../../app/matchs/[id]/pronostic/actions';
import { shouldAutoSubmit } from '../../lib/matches/quick-prediction';
import styles from './match-card.module.css';

const texts = webTexts.carteMatch.rapide;
const SCORE_INPUT = /^\d{0,2}$/;
// Au-delà, setTimeout se déclenche tout de suite ; une page ne reste pas ouverte aussi longtemps.
const MAX_TIMEOUT_MS = 2_147_483_647;

// Saisie du score dans la carte (InlineQuickForm du mobile) : envoi quand le focus quitte la paire de champs
// (shouldAutoSubmit), ou par Entrée. Une carte, un état d'action : une erreur reste sur son match.
export function QuickPrediction({
  matchId,
  home,
  away,
  homeTeam,
  awayTeam,
  startsAt,
  initialHome,
  initialAway,
  returnPath,
}: {
  matchId: string;
  home: string;
  away: string;
  homeTeam: ReactNode;
  awayTeam: ReactNode;
  startsAt: string;
  initialHome: string;
  initialAway: string;
  returnPath: string;
}) {
  const [state, formAction, pending] = useActionState<SavePredictionState, FormData>(savePredictionAction, {
    status: 'saisie',
  });
  const [homeScore, setHomeScore] = useState(initialHome);
  const [awayScore, setAwayScore] = useState(initialAway);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const remaining = Date.parse(startsAt) - Date.now();
    if (remaining > MAX_TIMEOUT_MS) return;
    const timer = setTimeout(() => setStarted(true), Math.max(remaining, 0));
    return () => clearTimeout(timer);
  }, [startsAt]);

  const closed = started || state.status === 'ferme';
  const saved =
    state.status === 'enregistre'
      ? { home: String(state.homeScore), away: String(state.awayScore) }
      : { home: initialHome, away: initialAway };

  const message = closed
    ? webTexts.pronostic.erreurs.ferme
    : pending
      ? texts.enregistrement
      : state.status === 'erreur'
        ? state.message
        : state.status === 'enregistre'
          ? state.isUpdate
            ? texts.misAJour
            : texts.enregistre
          : '';
  const tone =
    closed || (!pending && state.status === 'erreur')
      ? 'erreur'
      : !pending && state.status === 'enregistre'
        ? 'ok'
        : 'neutre';

  const scoreField = (side: 'domicile' | 'exterieur', team: string, value: string, setValue: (v: string) => void) => {
    const id = `${matchId}-${side}`;
    return (
      <>
        <label htmlFor={id} className="visually-hidden">
          {webTexts.pronostic.scoreDe(team)}
        </label>
        <input
          id={id}
          name={side}
          className={styles.scoreInput}
          inputMode="numeric"
          pattern="[0-9]{1,2}"
          maxLength={2}
          autoComplete="off"
          placeholder="–"
          required
          readOnly={pending}
          value={value}
          aria-describedby={`${matchId}-etat`}
          onChange={(event) => {
            if (SCORE_INPUT.test(event.target.value)) setValue(event.target.value);
          }}
          onFocus={(event) => event.target.select()}
        />
      </>
    );
  };

  return (
    <form
      action={formAction}
      className={styles.quick}
      onBlur={(event) => {
        const form = event.currentTarget;
        if (form.contains(event.relatedTarget as Node | null)) return;
        if (shouldAutoSubmit({ home: homeScore, away: awayScore, saved, locked: pending || closed })) {
          form.requestSubmit();
        }
      }}
    >
      <input type="hidden" name="match" value={matchId} />
      <input type="hidden" name="retour" value={returnPath} />
      <div className={styles.teams}>
        {homeTeam}
        <fieldset className={styles.quickScores} disabled={closed}>
          {scoreField('domicile', home, homeScore, setHomeScore)}
          <span className={styles.quickSep} aria-hidden="true">
            –
          </span>
          {scoreField('exterieur', away, awayScore, setAwayScore)}
          <button type="submit" className="visually-hidden" tabIndex={-1}>
            {webTexts.pronostic.valider}
          </button>
        </fieldset>
        {awayTeam}
      </div>
      <p id={`${matchId}-etat`} className={`${styles.quickStatus} ${styles[`quickStatus_${tone}`]}`} aria-live="polite">
        {message}
      </p>
    </form>
  );
}
