// Réponse de l'API telle que le serveur web la voit : statut et corps JSON (ou null si vide ou illisible).
// Une erreur réseau n'est pas un ApiResult : elle lève ServiceUnavailableError.
export interface ApiResult {
  status: number;
  body: unknown;
}

export function apiMessage(body: unknown): string | null {
  if (body && typeof body === 'object' && 'message' in body) {
    const { message } = body as { message: unknown };
    if (typeof message === 'string') return message;
    if (Array.isArray(message) && typeof message[0] === 'string') return message[0];
  }
  return null;
}

export function apiErrorCode(body: unknown): string | null {
  if (body && typeof body === 'object' && 'error' in body) {
    const { error } = body as { error: unknown };
    return typeof error === 'string' ? error : null;
  }
  return null;
}
