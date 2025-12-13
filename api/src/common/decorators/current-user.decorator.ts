import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * Decorator @CurrentUser()
 * 
 * Récupère l'utilisateur connecté depuis le JWT
 * 
 * Usage:
 * @Get('me')
 * @UseGuards(JwtAuthGuard)
 * async getMe(@CurrentUser() user) {
 *   // user contient le payload JWT { sub, email, username }
 * }
 * 
 * @Get('profile')
 * @UseGuards(JwtAuthGuard)
 * async getProfile(@CurrentUser('sub') userId: string) {
 *   // userId contient directement l'ID
 * }
 */
export const CurrentUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user;

    // Si un champ spécifique est demandé (ex: 'sub')
    if (data) {
      return user?.[data];
    }

    // Sinon retourner l'utilisateur complet
    return user;
  },
);