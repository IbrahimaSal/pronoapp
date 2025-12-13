import { SetMetadata } from '@nestjs/common';

/**
 * Decorator @Public()
 * 
 * Marque une route comme publique (pas besoin d'authentification)
 * 
 * Usage:
 * @Public()
 * @Post('register')
 * async register() { }
 */
export const IS_PUBLIC_KEY = 'isPublic';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);