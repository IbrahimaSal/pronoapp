'use client';

import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { RESEND_COOLDOWN_S } from '@matchflair/shared-types/auth.types';
import type { AuthReply, AuthStep } from '../../server/auth/auth-step';
import { Brand } from '../../components/brand/brand';
import { GoogleButton } from '../../components/google-button/google-button';
import {
  checkEmailAction,
  googleAction,
  loginAction,
  registerAction,
  resendCodeAction,
  verifyCodeAction,
} from './actions';
import styles from './connexion.module.css';

const texts = webTexts.connexion;

const HEADINGS: Record<AuthStep, { titre: string; sousTitre: string; bouton?: string }> = {
  email: texts.email,
  motDePasse: texts.motDePasse,
  compteGoogle: texts.compteGoogle,
  nouveau: texts.nouveau,
  nouveauGmail: texts.nouveau,
  code: texts.code,
};

// Écran unique de connexion, même parcours que le mobile : email, puis l'étape adaptée au compte.
export function ConnexionForm({
  retour,
  expiree,
  googleClientId,
}: {
  retour: string;
  expiree: boolean;
  googleClientId: string;
}) {
  const [step, setStep] = useState<AuthStep>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState<{ role: 'alert' | 'status'; text: string } | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [pending, startTransition] = useTransition();
  const submitButton = useRef<HTMLButtonElement>(null);

  // Clavier virtuel ouvert : le navigateur montre le champ, pas forcément le bouton d'envoi juste en dessous.
  const revealSubmit = useCallback(() => {
    if (document.activeElement instanceof HTMLInputElement) {
      submitButton.current?.scrollIntoView({ block: 'nearest' });
    }
  }, []);

  useEffect(() => {
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', revealSubmit);
    return () => viewport?.removeEventListener('resize', revealSubmit);
  }, [revealSubmit]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendIn]);

  const apply = useCallback((reply: AuthReply) => {
    if ('step' in reply) {
      setStep(reply.step);
      setPassword('');
      setConfirmation('');
      if (reply.step === 'code') {
        setCode('');
        setResendIn(RESEND_COOLDOWN_S);
      }
    } else if ('message' in reply) {
      setNotice({ role: 'alert', text: reply.message });
    } else if ('attendre' in reply) {
      setResendIn(reply.attendre);
    } else {
      setCode('');
      setNotice({ role: 'status', text: texts.code.renvoye });
      setResendIn(RESEND_COOLDOWN_S);
    }
  }, []);

  const run = useCallback(
    (action: () => Promise<AuthReply>) => {
      setNotice(null);
      startTransition(async () => apply(await action()));
    },
    [apply],
  );

  const onGoogle = useCallback((idToken: string) => run(() => googleAction(idToken, retour)), [run, retour]);

  const editEmail = () => {
    setStep('email');
    setPassword('');
    setConfirmation('');
    setAccepted(false);
    setCode('');
    setNotice(null);
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    switch (step) {
      case 'email':
        return run(() => checkEmailAction(email));
      case 'motDePasse':
        return run(() => loginAction(email, password, retour));
      case 'nouveau':
      case 'nouveauGmail':
        if (password !== confirmation) {
          setNotice({ role: 'alert', text: texts.erreurs.motsDePasseDifferents });
          return;
        }
        return run(() => registerAction(email, password, confirmation, accepted));
      case 'code':
        return run(() => verifyCodeAction(email, code, retour));
    }
  };

  const google = googleClientId ? (
    <GoogleButton clientId={googleClientId} label={texts.google} onIdToken={onGoogle} />
  ) : null;
  const heading = HEADINGS[step];
  const isNew = step === 'nouveau' || step === 'nouveauGmail';
  const noticeBlock = notice ? (
    <p role={notice.role} className={notice.role === 'alert' ? styles.error : styles.info}>
      {notice.text}
    </p>
  ) : null;

  return (
    <main className={styles.page}>
      <div className={styles.panel}>
        <Brand />

        {expiree && step === 'email' ? (
          <p role="status" className={styles.notice}>
            {texts.sessionExpiree}
          </p>
        ) : null}

        <div className={styles.heading}>
          <h1 className={styles.title}>{heading.titre}</h1>
          <p className={styles.subtitle}>{heading.sousTitre}</p>
        </div>

        {step !== 'email' ? (
          <div className={styles.emailRow}>
            <p className={styles.emailText}>
              {step === 'code' ? <span className={styles.emailLabel}>{texts.code.envoyeA} </span> : null}
              <span className={styles.email}>{email}</span>
            </p>
            <button type="button" className={styles.link} onClick={editEmail}>
              {texts.modifier}
            </button>
          </div>
        ) : null}

        {step === 'nouveauGmail' && google ? (
          <>
            <section className={styles.callout} aria-labelledby="gmail-titre">
              <h2 id="gmail-titre" className={styles.calloutTitle}>
                {texts.gmail.titre}
              </h2>
              <p className={styles.calloutText}>{texts.gmail.texte}</p>
              {google}
            </section>
            <Separator label={texts.gmail.separateur} />
          </>
        ) : null}

        {step === 'compteGoogle' ? (
          <div className={styles.stack}>
            <p className={styles.subtitle}>{texts.compteGoogle.texte}</p>
            {google}
            {noticeBlock}
          </div>
        ) : (
          <form className={styles.form} onSubmit={submit} onFocus={() => setTimeout(revealSubmit, 300)} noValidate>
            {step === 'email' ? (
              <Field label={texts.email.champ}>
                <input
                  className={styles.input}
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  autoFocus
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
            ) : null}

            {step === 'motDePasse' ? (
              <Field label={texts.motDePasse.champ}>
                <input
                  className={styles.input}
                  type="password"
                  name="password"
                  autoComplete="current-password"
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            ) : null}

            {isNew ? (
              <>
                <Field label={texts.nouveau.champ} hint={texts.nouveau.regle} hintId="regle-mot-de-passe">
                  <input
                    className={styles.input}
                    type="password"
                    name="new-password"
                    autoComplete="new-password"
                    aria-describedby="regle-mot-de-passe"
                    autoFocus={step === 'nouveau'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
                <Field label={texts.nouveau.confirmation}>
                  <input
                    className={styles.input}
                    type="password"
                    name="confirm-password"
                    autoComplete="new-password"
                    value={confirmation}
                    onChange={(e) => setConfirmation(e.target.value)}
                  />
                </Field>
                <label className={styles.checkbox}>
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                  <span>{texts.nouveau.conditions}</span>
                </label>
              </>
            ) : null}

            {step === 'code' ? (
              <Field label={texts.code.champ} hint={texts.code.expiration} hintId="expiration-code">
                <input
                  className={`${styles.input} ${styles.code}`}
                  type="text"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  aria-describedby="expiration-code"
                  autoFocus
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                />
              </Field>
            ) : null}

            {noticeBlock}

            <button
              ref={submitButton}
              type="submit"
              className={`btn-primary ${styles.submit}`}
              disabled={pending || (isNew && !accepted) || (step === 'code' && code.length !== 6)}
            >
              {heading.bouton}
            </button>

            {step === 'code' ? (
              <button
                type="button"
                className={styles.link}
                disabled={pending || resendIn > 0}
                onClick={() => run(() => resendCodeAction(email))}
              >
                {resendIn > 0 ? texts.code.renvoyerDans(resendIn) : texts.code.renvoyer}
              </button>
            ) : null}
          </form>
        )}

        {step === 'email' && google ? (
          <>
            <Separator label={texts.ou} />
            {google}
          </>
        ) : null}
      </div>
    </main>
  );
}

function Field({
  label,
  hint,
  hintId,
  children,
}: {
  label: string;
  hint?: string;
  hintId?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint ? (
        <span id={hintId} className={styles.hint}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

function Separator({ label }: { label: string }) {
  return (
    <div className={styles.separator} role="separator" aria-label={label}>
      <span aria-hidden="true">{label}</span>
    </div>
  );
}
