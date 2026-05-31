import { useState, useEffect, useRef } from 'react';

export function useCountdown(startsAt: string): string {
  const [text, setText] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const tick = () => {
      const diff = new Date(startsAt).getTime() - Date.now();
      if (diff <= 0) { setText(''); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      setText(`${h}h ${m}min`);
    };
    tick();
    timerRef.current = setInterval(tick, 30000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startsAt]);

  return text;
}
