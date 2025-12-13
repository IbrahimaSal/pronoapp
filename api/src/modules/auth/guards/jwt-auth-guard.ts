import {
    ExecutionContext,
    Injectable,
    UnauthorizedException,
  } from '@nestjs/common';
  import { AuthGuard } from '@nestjs/passport';
  import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

  
  /**
   * Guard JWT pour protéger les routes
   * 
   * Usage:
   * - @UseGuards(JwtAuthGuard) sur les routes protégées
   * - @Public() sur les routes publiques (register, login)
   */
  @Injectable()
  export class JwtAuthGuard extends AuthGuard('jwt') {
    constructor(private reflector: Reflector) {
      super();
    }
  
    canActivate(context: ExecutionContext) {
      // Vérifier si la route est publique
      const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
        context.getHandler(),
        context.getClass(),
      ]);
  
      if (isPublic) {
        return true; // Route publique, pas besoin d'auth
      }
  
      // Sinon, vérifier le JWT
      return super.canActivate(context);
    }
  
    handleRequest(err: any, user: any, info: any) {
      // Gérer les erreurs de validation JWT
      if (err || !user) {
        throw err || new UnauthorizedException('Token invalide ou expiré');
      }
      return user;
    }
  }