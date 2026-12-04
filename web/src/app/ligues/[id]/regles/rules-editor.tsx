'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { updateRulesAction, type RulesState } from './actions';
import styles from './regles.module.css';

const texts = webTexts.regles;

export interface EditableRuleView {
  ruleId: string;
  sport: string;
  label: string;
  minPoints: number;
  maxPoints: number;
  effectivePoints: number;
  effectiveIsActive: boolean;
  isEnabledGlobally: boolean;
}

// Mêmes groupes que la consultation : sans eux, « Vainqueur correct » apparaît une fois par sport sans distinction.
function bySport(rules: EditableRuleView[]): Map<string, EditableRuleView[]> {
  const groups = new Map<string, EditableRuleView[]>();
  for (const rule of rules) groups.set(rule.sport, [...(groups.get(rule.sport) ?? []), rule]);
  return groups;
}

// Édition des règles d'un onglet (créateur) : points et activation par règle, l'action enregistre les changements.
export function RulesEditor({
  leagueId,
  category,
  rules,
  cancelHref,
}: {
  leagueId: string;
  category: string;
  rules: EditableRuleView[];
  cancelHref: string;
}) {
  const [state, formAction, pending] = useActionState<RulesState, FormData>(updateRulesAction, {
    title: null,
    message: null,
  });

  return (
    <form action={formAction} className={styles.editor}>
      <h2 className={styles.editorTitle}>{texts.modifierTitre}</h2>
      <input type="hidden" name="ligue" value={leagueId} />
      <input type="hidden" name="categorie" value={category} />
      {state.message ? (
        <div role="alert" className={styles.error}>
          {state.title ? <strong>{state.title}</strong> : null}
          <p>{state.message}</p>
        </div>
      ) : null}
      {[...bySport(rules)].map(([sport, sportRules]) => (
        <section key={sport} className={styles.sport}>
          <h3 className={styles.sportTitle}>{texts.sports[sport] ?? sport}</h3>
          <ul className={styles.list}>
            {sportRules.map((rule) => (
              <li key={rule.ruleId} className={`${styles.card} ${rule.isEnabledGlobally ? '' : styles.inactive}`}>
                <label className={styles.toggle}>
                  <input
                    type="checkbox"
                    name={`actif-${rule.ruleId}`}
                    defaultChecked={rule.effectiveIsActive}
                    disabled={!rule.isEnabledGlobally}
                    className={styles.checkbox}
                  />
                  <span className={styles.label}>{rule.label}</span>
                </label>
                <label className={styles.pointsField}>
                  <span className="visually-hidden">{texts.champPoints(rule.label, rule.minPoints, rule.maxPoints)}</span>
                  <input
                    name={`points-${rule.ruleId}`}
                    defaultValue={rule.effectivePoints}
                    inputMode="numeric"
                    className={styles.pointsInput}
                    autoComplete="off"
                  />
                  <span className={styles.bounds} aria-hidden="true">
                    {rule.minPoints} – {rule.maxPoints}
                  </span>
                </label>
                {rule.isEnabledGlobally ? null : <p className={styles.hint}>{texts.desactivee}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className={styles.actions}>
        <Link href={cancelHref} className="btn-secondary">
          {texts.annuler}
        </Link>
        <button type="submit" className="btn-primary" disabled={pending}>
          {texts.enregistrer}
        </button>
      </div>
    </form>
  );
}
