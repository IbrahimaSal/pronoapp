import { apiService } from './api.service';
import { API_CONFIG } from '../config/api.config';

class PresenceService {
  wake(): void {
    apiService.post(API_CONFIG.ENDPOINTS.PRESENCE.WAKE).catch(() => null);
  }

  sleep(): void {
    apiService.post(API_CONFIG.ENDPOINTS.PRESENCE.SLEEP).catch(() => null);
  }
}

export const presenceService = new PresenceService();
