'use client';

import { useActionState, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { CompetitionPicker } from '../../../components/competition-picker/competition-picker';
import { createLeagueAction, type CreateLeagueState } from './actions';
import styles from './creer.module.css';

const texts = webTexts.ligues.creation;
const PRESETS = ['STANDARD', 'COMPETITIF', 'FUN'] as const;

// Création en deux étapes (CreateLeagueScreen) dans un seul formulaire : l'étape masquée garde ses champs, envoyés
// avec le reste. Le nom est contrôlé avant l'étape 2, tout est revalidé par l'action.
export function CreateForm({ choices }: { choices: { id: string; name: string; country: string | null }[] }) {
  const [state, formAction, pending] = useActionState<CreateLeagueState, FormData>(createLeagueAction, {
    message: null,
    step: 1,
  });
  const [step, setStep] = useState<1 | 2>(1);
  const [localError, setLocalError] = useState<string | null>(null);
  // Une réponse de l'action ramène à l'étape de son erreur (état dérivé, mis à jour pendant le rendu).
  const [seen, setSeen] = useState<CreateLeagueState>(state);
  if (state !== seen) {
    setSeen(state);
    if (state.message) setStep(state.step);
  }
  const message = localError ?? state.message;

  const next = (form: HTMLFormElement | null) => {
    const name = (form?.elements.namedItem('nom') as HTMLInputElement | null)?.value.trim() ?? '';
    const members = (form?.elements.namedItem('membres') as HTMLInputElement | null)?.value.trim() ?? '';
    if (name === '') return setLocalError(texts.erreurs.nom);
    if (members !== '' && (!/^\d+$/.test(members) || Number(members) < 2)) return setLocalError(texts.erreurs.membres);
    setLocalError(null);
    setStep(2);
  };

  return (
    <form action={formAction} className={styles.form} noValidate>
      <p className={styles.step}>{texts.etape(step)}</p>
      {message ? (
        <p role="alert" className={styles.error}>
          {message}
        </p>
      ) : null}

      <div hidden={step !== 1} className={styles.fields}>
        <label className={styles.field}>
          <span className={styles.label}>{texts.nom}</span>
          <input name="nom" className={styles.input} maxLength={100} placeholder={texts.nomExemple} autoComplete="off" />
        </label>
        <label className={styles.field}>
          <span className={styles.label}>{texts.description}</span>
          <textarea name="description" className={`${styles.input} ${styles.textarea}`} maxLength={500} placeholder={texts.descriptionExemple} />
        </label>
        <fieldset className={styles.field}>
          <legend className={styles.label}>{texts.type}</legend>
          <div className={styles.choices}>
            {(['PRIVATE', 'PUBLIC'] as const).map((type) => (
              <label key={type} className={styles.choice}>
                <input type="radio" name="type" value={type} defaultChecked={type === 'PRIVATE'} className="visually-hidden" />
                <span>{webTexts.accueil.type[type]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className={styles.field}>
          <span className={styles.label}>{texts.membres}</span>
          <input name="membres" className={styles.input} inputMode="numeric" placeholder={texts.membresExemple} autoComplete="off" />
        </label>
        <CompetitionPicker choices={choices} />
        <button type="button" className="btn-primary" onClick={(event) => next(event.currentTarget.form)}>
          {texts.suivant}
        </button>
      </div>

      <div hidden={step !== 2} className={styles.fields}>
        <div>
          <h2 className={styles.sectionTitle}>{texts.bareme}</h2>
          <p className={styles.help}>{texts.baremeAide}</p>
        </div>
        <fieldset className={styles.presets}>
          <legend className="visually-hidden">{texts.bareme}</legend>
          {PRESETS.map((preset) => (
            <label key={preset} className={styles.preset}>
              <input type="radio" name="bareme" value={preset} defaultChecked={preset === 'STANDARD'} className="visually-hidden" />
              <span className={styles.presetTitle}>{texts.presets[preset].titre}</span>
              <span className={styles.help}>{texts.presets[preset].texte}</span>
            </label>
          ))}
        </fieldset>
        <div className={styles.actions}>
          <button type="button" className="btn-secondary" onClick={() => setStep(1)} disabled={pending}>
            {texts.retour}
          </button>
          <button type="submit" className="btn-primary" disabled={pending}>
            {texts.creer}
          </button>
        </div>
      </div>
    </form>
  );
}
