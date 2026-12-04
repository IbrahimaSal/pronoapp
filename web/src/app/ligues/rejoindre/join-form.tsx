'use client';

import { useActionState, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { joinLeagueAction, type JoinLeagueState } from './actions';
import styles from '../ligues.module.css';

const texts = webTexts.ligues;

export function JoinForm() {
  const [state, formAction, pending] = useActionState<JoinLeagueState, FormData>(joinLeagueAction, { message: null });
  const [code, setCode] = useState('');

  return (
    <form action={formAction} className={styles.form}>
      <p className={styles.text}>{texts.rejoindreTexte}</p>
      <label htmlFor="code" className="visually-hidden">
        {texts.champCode}
      </label>
      <input
        id="code"
        name="code"
        className={styles.codeInput}
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        maxLength={8}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder="A1B2C3D4"
        aria-invalid={state.message ? true : undefined}
        aria-describedby={state.message ? 'code-erreur' : undefined}
      />
      {state.message ? (
        <p id="code-erreur" role="alert" className={styles.error}>
          {state.message}
        </p>
      ) : null}
      <button type="submit" className="btn-primary" disabled={pending}>
        {texts.rejoindreBouton}
      </button>
    </form>
  );
}
