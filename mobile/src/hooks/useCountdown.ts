import { useState, useEffect, useRef } from 'react';

function formatDiff(diff: number): string {
  if (diff <= 5 * 60_000) {
    const m = Math.floor(diff / 60_000);
    const s = Math.floor((diff % 60_000) / 1_000);
    return m > 0 ? `${m}min ${s}s` : `${s}s`;
  }
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff % 86_400_000) / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  if (d > 0) return `${d}j ${h}h`;
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

export function useCountdown(startsAt: string): string | null {
  const [text, setText] = useState<string | null>(() => {
    const diff = new Date(startsAt).getTime() - Date.now();
    return diff > 0 ? formatDiff(diff) : null;
  });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fineRef  = useRef(false);

  useEffect(() => {
    const diff0 = new Date(startsAt).getTime() - Date.now();
    if (diff0 <= 0) { setText(null); return; }

    const getInterval = (diff: number) => (diff <= 5 * 60_000 ? 1_000 : 60_000);

    fineRef.current = diff0 <= 5 * 60_000;

    const tick = () => {
      const diff = new Date(startsAt).getTime() - Date.now();
      if (diff <= 0) {
        setText(null);
        if (timerRef.current) clearInterval(timerRef.current);
        return;
      }
      setText(formatDiff(diff));
      const needsFine = diff <= 5 * 60_000;
      if (needsFine !== fineRef.current) {
        fineRef.current = needsFine;
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(tick, getInterval(diff));
      }
    };

    timerRef.current = setInterval(tick, getInterval(diff0));
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startsAt]);

  return text;
}
