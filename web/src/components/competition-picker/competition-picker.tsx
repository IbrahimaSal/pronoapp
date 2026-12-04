'use client';

import { useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import styles from './competition-picker.module.css';

const texts = webTexts.ligues.creation;

// Cases à cocher des compétitions suivies (création et modification d'une ligue) : chaque case cochée envoie un
// champ `competition` avec le formulaire qui l'entoure.
export function CompetitionPicker({
  choices,
  initialSelected = [],
}: {
  choices: { id: string; name: string; country: string | null }[];
  initialSelected?: string[];
}) {
  const [selected, setSelected] = useState(() => new Set(initialSelected));
  const toggle = (id: string) =>
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <fieldset className={styles.picker}>
      <legend className={styles.legend}>{texts.competitions}</legend>
      <p className={styles.help}>{texts.competitionsAide}</p>
      <ul className={styles.list}>
        {choices.map((c) => (
          <li key={c.id}>
            <label className={styles.item}>
              <input
                type="checkbox"
                name="competition"
                value={c.id}
                checked={selected.has(c.id)}
                onChange={() => toggle(c.id)}
                className={styles.checkbox}
              />
              <span className={styles.text}>
                <span className={styles.name}>{c.name}</span>
                {c.country ? <span className={styles.country}>{c.country}</span> : null}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {selected.size > 0 ? (
        <p className={styles.count} aria-live="polite">
          {texts.selection(selected.size)}
        </p>
      ) : null}
    </fieldset>
  );
}
