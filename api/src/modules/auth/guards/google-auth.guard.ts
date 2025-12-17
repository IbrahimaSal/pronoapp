import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Google OAuth Guard
 */
@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {}
