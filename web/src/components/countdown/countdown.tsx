'use client';

import { useEffect, useState } from 'react';
import { webTexts } from '@matchflair/i18n/web';
import { FINE_COUNTDOWN_MS, formatCountdown } from '../../lib/matches/countdown';

// Durée avant le coup d'envoi. Le rendu serveur et le premier rendu client affichent `fallback` ; la durée n'apparaît
// qu'après le montage, ce qui évite tout écart d'hydratation.
export function Countdown({
  startsAt,
  fallback,
  variant,
}: {
  startsAt: string;
  fallback: string;
  variant: 'carte' | 'formulaire';
}) {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    const kickoff = Date.parse(startsAt);
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const remaining = kickoff - Date.now();
      setText(formatCountdown(remaining));
      if (remaining > 0) timer = setTimeout(tick, remaining <= FINE_COUNTDOWN_MS ? 1_000 : 30_000);
    };
    tick();
    return () => clearTimeout(timer);
  }, [startsAt]);

  if (text === null) return <>{fallback}</>;
  return <>{variant === 'formulaire' ? webTexts.pronostic.modifiable(text) : webTexts.carteMatch.restant(text)}</>;
}
