// Plus de session valable (absente, ou renouvellement refusé par l'API) : il faut se reconnecter.
export class SessionExpiredError extends Error {
  constructor() {
    super('Session expirée');
    this.name = 'SessionExpiredError';
  }
}

// Redis ou l'API ne répond pas. Distinct de SessionExpiredError : ne jamais renvoyer vers /connexion dans ce cas,
// sous peine de boucle de redirection.
export class ServiceUnavailableError extends Error {
  constructor(cause?: unknown) {
    super('Service indisponible', { cause });
    this.name = 'ServiceUnavailableError';
  }
}

// Réponse en erreur de l'API sur un appel authentifié, à traiter par l'appelant.
export class ApiRequestError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Réponse ${status} de l'API`);
    this.name = 'ApiRequestError';
  }
}
