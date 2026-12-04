'use client';

import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { parseLiveMessage, type LiveScore } from '../../lib/live/live-protocol';
import { LIVE_URL } from '../../lib/live/live-url';

const LiveScores = createContext<Record<string, LiveScore>>({});
// Points provisoires recalculés côté API à chaque but : rafraîchir la page au plus une fois par fenêtre.
const SCORE_REFRESH_MS = 10_000;

// Suit en direct les matchs donnés (5 au plus) sur une connexion socket.io chargée en différé. La passerelle coupe
// une connexion après 60 s sans nouvel abonnement et le client ne se reconnecte pas seul : on se reconnecte et on se
// réabonne, aussi au retour au premier plan (téléphone sorti de veille), en rafraîchissant la page.
export function LiveProvider({ fixtureIds, children }: { fixtureIds: string[]; children: ReactNode }) {
  const router = useRouter();
  const [scores, setScores] = useState<Record<string, LiveScore>>({});
  const key = fixtureIds.join(',');

  useEffect(() => {
    const ids = key ? key.split(',') : [];
    if (ids.length === 0) return;
    let socket: import('socket.io-client').Socket | null = null;
    let closed = false;
    let lastRefresh = 0;
    let pending: ReturnType<typeof setTimeout> | undefined;

    const refreshSoon = () => {
      const wait = Math.max(0, lastRefresh + SCORE_REFRESH_MS - Date.now());
      if (pending) return;
      pending = setTimeout(() => {
        pending = undefined;
        lastRefresh = Date.now();
        router.refresh();
      }, wait);
    };
    const visible = () => document.visibilityState === 'visible';

    import('socket.io-client').then(({ io }) => {
      if (closed) return;
      socket = io(`${LIVE_URL}/live`, { path: '/socket.io', transports: ['websocket'] });
      socket.on('connect', () => ids.forEach((fixtureId) => socket?.emit('subscribe', { fixtureId })));
      socket.on('disconnect', (reason) => {
        if (reason === 'io server disconnect' && visible()) socket?.connect();
      });
      const handle = (kind: 'snapshot' | 'update') => (payload: unknown) => {
        const message = parseLiveMessage(kind, payload);
        if (!message || !ids.includes(message.fixtureId)) return;
        const { score } = message;
        if (score) setScores((previous) => ({ ...previous, [message.fixtureId]: score }));
        if (message.event === 'SCORE_UPDATE') refreshSoon();
        else if (message.event) router.refresh();
      };
      socket.on('snapshot', handle('snapshot'));
      socket.on('update', handle('update'));
    });

    const onVisibility = () => {
      if (!visible()) return;
      router.refresh();
      if (socket && !socket.connected) socket.connect();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimeout(pending);
      socket?.disconnect();
    };
  }, [key, router]);

  return <LiveScores.Provider value={scores}>{children}</LiveScores.Provider>;
}

// Score d'un match : celui du direct s'il est arrivé, sinon celui du rendu serveur (rendu identique à l'hydratation).
export function LiveScoreText({ fixtureId, home, away }: { fixtureId: string; home: number | null | undefined; away: number | null | undefined }) {
  const live = useContext(LiveScores)[fixtureId];
  const homeScore = live?.homeScore ?? home;
  const awayScore = live?.awayScore ?? away;
  return <>{`${homeScore ?? 0} – ${awayScore ?? 0}`}</>;
}
