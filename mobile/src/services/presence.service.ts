import { apiService } from './api.service';
import { API_CONFIG } from '../config/api.config';
import { tokenStorage } from '../utils/tokenStorage';

class PresenceService {
  async wake(): Promise<void> {
    if (!(await tokenStorage.getAccessToken())) return;
    apiService.post(API_CONFIG.ENDPOINTS.PRESENCE.WAKE).catch(() => null);
  }

  async sleep(): Promise<void> {
    if (!(await tokenStorage.getAccessToken())) return;
    apiService.post(API_CONFIG.ENDPOINTS.PRESENCE.SLEEP).catch(() => null);
  }
}

export const presenceService = new PresenceService();
