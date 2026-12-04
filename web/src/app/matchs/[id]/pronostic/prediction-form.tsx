'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { Countdown } from '../../../../components/countdown/countdown';
import { savePredictionAction, type SavePredictionState } from './actions';
import styles from './pronostic.module.css';

const texts = webTexts.pronostic;
const SCORE_INPUT = /^\d{0,2}$/;

export function PredictionForm({
  matchId,
  title,
  home,
  away,
  startsAt,
  initialHome,
  initialAway,
  maxBasePoints,
}: {
  matchId: string;
  title: string;
  home: string;
  away: string;
  startsAt: string;
  initialHome: string;
  initialAway: string;
  maxBasePoints: number;
}) {
  const [state, formAction, pending] = useActionState<SavePredictionState, FormData>(savePredictionAction, {
    status: 'saisie',
  });
  const [homeScore, setHomeScore] = useState(initialHome);
  const [awayScore, setAwayScore] = useState(initialAway);
  // Confirmation refermée par « Modifier mon prono » : le formulaire revient jusqu'au prochain enregistrement.
  const [dismissed, setDismissed] = useState<SavePredictionState | null>(null);

  if (state.status === 'enregistre' && state !== dismissed) {
    return (
      <>
        <h1 className={styles.title}>{texts.titre.confirme}</h1>
        <div className={styles.result}>
          <h2 className={styles.resultTitle}>{state.isUpdate ? texts.misAJour : texts.enregistre}</h2>
          <p className={styles.secondary}>{texts.enregistreTexte}</p>
          <div className={styles.recap}>
            <p className={styles.recapLabel}>{texts.votrePronostic}</p>
            <p className={styles.recapScore}>{texts.score(state.homeScore, state.awayScore)}</p>
          </div>
          <div className={styles.actions}>
            <button type="button" className="btn-secondary" onClick={() => setDismissed(state)}>
              {texts.modifier}
            </button>
            <Link href={`/matchs/${matchId}`} className="btn-primary">
              {texts.retour}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const closed = state.status === 'ferme';
  const message = closed ? texts.erreurs.ferme : state.status === 'erreur' ? state.message : null;
  const locked = closed || pending;
  const canSubmit = homeScore !== '' && awayScore !== '' && !locked;
  const scoreField = (id: 'domicile' | 'exterieur', team: string, value: string, setValue: (value: string) => void) => (
    <div className={styles.team}>
      <label htmlFor={id} className={styles.teamName}>
        <span aria-hidden="true">{team}</span>
        <span className="visually-hidden">{texts.scoreDe(team)}</span>
      </label>
      <input
        id={id}
        name={id}
        className={styles.scoreInput}
        inputMode="numeric"
        pattern="[0-9]{1,2}"
        maxLength={2}
        autoComplete="off"
        placeholder="—"
        required
        value={value}
        aria-invalid={state.status === 'erreur' && value === '' ? true : undefined}
        aria-describedby={message ? 'pronostic-message' : undefined}
        onChange={(event) => {
          if (SCORE_INPUT.test(event.target.value)) setValue(event.target.value);
        }}
        onFocus={(event) => event.target.select()}
      />
    </div>
  );

  return (
    <form action={formAction} className={styles.form}>
      <h1 className={styles.title}>{title}</h1>
      <input type="hidden" name="match" value={matchId} />
      <fieldset className={styles.section} disabled={closed}>
        <legend className={styles.sectionLabel}>{texts.scoreFinal}</legend>
        <div className={styles.scoreRow}>
          {scoreField('domicile', home, homeScore, setHomeScore)}
          <span className={styles.scoreSep} aria-hidden="true">
            –
          </span>
          {scoreField('exterieur', away, awayScore, setAwayScore)}
        </div>

        {message ? (
          <p id="pronostic-message" role="alert" className={styles.error}>
            {message}
          </p>
        ) : null}

        <button
          type="submit"
          className={`btn-primary ${styles.submit}`}
          disabled={!canSubmit}
        >
          {texts.valider}
        </button>

        <div className={styles.hints}>
          {maxBasePoints > 0 ? <p>{texts.potentiel(maxBasePoints)}</p> : null}
          {closed ? null : (
            <p>
              <Countdown startsAt={startsAt} fallback="" variant="formulaire" />
            </p>
          )}
        </div>
      </fieldset>
    </form>
  );
}
