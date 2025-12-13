import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';

/**
 * JWT Strategy - Valide le JWT sur chaque requête protégée
 * 
 * Utilisé automatiquement par le JwtAuthGuard
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  /**
   * Valider le payload JWT
   * 
   * Cette méthode est appelée automatiquement après validation du token
   * Le résultat est attaché à req.user
   */
  async validate(payload: any) {
    if (!payload.sub) {
      throw new UnauthorizedException('Token invalide');
    }

    // Le payload est attaché à req.user
    return {
      sub: payload.sub,      // User ID
      email: payload.email,
      username: payload.username,
    };
  }
}