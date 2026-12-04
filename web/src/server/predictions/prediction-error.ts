import { apiMessage } from '../api/api-result';

export type PredictionErrorKind = 'ferme' | 'introuvable' | 'erreur';

// Messages de CreatePredictionUseCase quand le match n'accepte plus de pronostic.
const CLOSED_MESSAGES = new Set([
  'Can only predict on scheduled fixtures',
  'Cannot predict after the fixture has started',
]);

export function predictionErrorKind(status: number, body: unknown): PredictionErrorKind {
  if (status === 404) return 'introuvable';
  if (status === 400 && CLOSED_MESSAGES.has(apiMessage(body) ?? '')) return 'ferme';
  return 'erreur';
}
