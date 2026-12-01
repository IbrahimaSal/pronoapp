import {
    Controller,
    Post,
    Patch,
    Body,
    HttpCode,
    HttpStatus,
    UseGuards,
    Get
  } from '@nestjs/common';
  import {
    ApiTags,
    ApiOperation,
    ApiResponse,
    ApiBearerAuth,
  } from '@nestjs/swagger';
  import { AuthService } from '../application/auth.service';
  import { RegisterDto } from './dto/register.dto';
  import { LoginDto } from './dto/login.dto';
  import { RefreshTokenDto } from './dto/refresh-token.dto';
  import { GoogleTokenDto } from './dto/google-token.dto';
  import { MicrosoftTokenDto } from './dto/microsoft-token.dto';
import { JwtAuthGuard } from '../guards/jwt-auth-guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { UsersService } from '../../users/users.service';
import { UpdateUserDto } from '../../users/dto/update-user.dto';
  
  /**
   * Controller Auth
   * 
   * Endpoints:
   * - POST /auth/register → Inscription
   * - POST /auth/login → Connexion
   * - POST /auth/refresh → Rafraîchir le token
   * - POST /auth/logout → Déconnexion
   * - GET /auth/me → Utilisateur connecté
   */
  @ApiTags('Authentication')
  @Controller('auth')
  export class AuthController {
    constructor(
      private readonly authService: AuthService,
      private readonly usersService: UsersService,
    ) {}
  
    /**
     * Inscription d'un nouvel utilisateur
     */
    @Public()
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Inscrire un nouvel utilisateur' })
    @ApiResponse({
      status: 201,
      description: 'Utilisateur créé avec succès',
      schema: {
        example: {
          user: {
            id: 'uuid',
            email: 'john.doe@example.com',
            username: 'johndoe',
            firstName: 'John',
            lastName: 'Doe',
            dateOfBirth: '1990-01-15',
            createdAt: '2025-01-14T10:00:00Z',
          },
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          expiresIn: 7200,
        },
      },
    })
    @ApiResponse({ status: 409, description: 'Email ou username déjà utilisé' })
    @ApiResponse({ status: 400, description: 'Données invalides' })
    async register(@Body() registerDto: RegisterDto) {
      return this.authService.register({
        ...registerDto,
        dateOfBirth: registerDto.dateOfBirth ? new Date(registerDto.dateOfBirth) : undefined,
      });
    }
  
    /**
     * Connexion d'un utilisateur
     */
    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Se connecter' })
    @ApiResponse({
      status: 200,
      description: 'Connexion réussie',
      schema: {
        example: {
          user: {
            id: 'uuid',
            email: 'john.doe@example.com',
            username: 'johndoe',
            firstName: 'John',
            lastName: 'Doe',
          },
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          expiresIn: 7200,
        },
      },
    })
    @ApiResponse({ status: 401, description: 'Email ou mot de passe incorrect' })
    async login(@Body() loginDto: LoginDto) {
      return this.authService.login(loginDto);
    }
  
    /**
     * Rafraîchir l'access token
     */
    @Public()
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Rafraîchir l\'access token' })
    @ApiResponse({
      status: 200,
      description: 'Token rafraîchi avec succès',
    })
    @ApiResponse({ status: 401, description: 'Refresh token invalide ou expiré' })
    async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
      return this.authService.refreshToken(refreshTokenDto.refreshToken);
    }
  
    /**
     * Déconnexion (supprime le refresh token)
     */
    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Se déconnecter' })
    @ApiResponse({ status: 204, description: 'Déconnexion réussie' })
    async logout(@Body() refreshTokenDto: RefreshTokenDto) {
      await this.authService.logout(refreshTokenDto.refreshToken);
    }
  
    /**
     * Déconnexion de tous les appareils
     */
    @Post('logout-all')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Se déconnecter de tous les appareils' })
    @ApiResponse({ status: 204, description: 'Déconnexion de tous les appareils réussie' })
    async logoutAll(@CurrentUser('sub') userId: string) {
      await this.authService.logoutAll(userId);
    }
  
    /**
     * Authentification Google (mobile)
     */
    @Public()
    @Post('google')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Se connecter avec Google (mobile SDK)' })
    @ApiResponse({
      status: 200,
      description: 'Connexion Google réussie',
      schema: {
        example: {
          user: {
            id: 'uuid',
            email: 'john.doe@gmail.com',
            username: 'johndoe_abc123',
            firstName: 'John',
            lastName: 'Doe',
          },
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          expiresIn: 7200,
        },
      },
    })
    @ApiResponse({ status: 401, description: 'Token Google invalide' })
    async googleLogin(@Body() googleTokenDto: GoogleTokenDto) {
      return this.authService.googleLogin(googleTokenDto.idToken);
    }

    /**
     * Se connecter avec Microsoft (mobile)
     */
    @Public()
    @Post('microsoft')
    @HttpCode(HttpStatus.OK)
    @ApiOperation({ summary: 'Se connecter avec Microsoft (mobile SDK MSAL)' })
    @ApiResponse({
      status: 200,
      description: 'Connexion Microsoft réussie',
      schema: {
        example: {
          user: {
            id: 'uuid',
            email: 'john.doe@outlook.com',
            username: 'johndoe_abc123',
            firstName: 'John',
            lastName: 'Doe',
          },
          accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
          expiresIn: 7200,
        },
      },
    })
    @ApiResponse({ status: 401, description: 'Token Microsoft invalide' })
    async microsoftLogin(@Body() microsoftTokenDto: MicrosoftTokenDto) {
      return this.authService.microsoftLogin(microsoftTokenDto.idToken);
    }

    /**
     * Obtenir l'utilisateur connecté
     */
    @Get('me')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Obtenir l\'utilisateur connecté' })
    @ApiResponse({
      status: 200,
      description: 'Utilisateur connecté',
      schema: {
        example: {
          id: 'uuid',
          email: 'john.doe@example.com',
          username: 'johndoe',
          firstName: 'John',
          lastName: 'Doe',
        },
      },
    })
    async getCurrentUser(@CurrentUser('sub') userId: string) {
      return this.authService.getCurrentUser(userId);
    }

    @Patch('me')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Mettre à jour son profil (avatar, username…)' })
    @ApiResponse({ status: 200, description: 'Profil mis à jour' })
    async updateMe(
      @CurrentUser('sub') userId: string,
      @Body() dto: UpdateUserDto,
    ) {
      return this.usersService.update(userId, {
        ...dto,
        ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }),
      });
    }
  }