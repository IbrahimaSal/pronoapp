import {
  Controller,
  Get,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth-guard';
import { UsersService } from './users.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { CheckEmailResponseDto } from './dto/check-email.response.dto';

/**
 * Controller Users
 * 
 * Endpoints:
 * - GET /users → Liste tous les utilisateurs
 * - GET /users/:id → Utilisateur par ID
 * - GET /users/email/:email → Utilisateur par email
 * - GET /users/username/:username → Utilisateur par username
 * - PATCH /users/:id → Mettre à jour un utilisateur
 * - DELETE /users/:id → Supprimer un utilisateur
 * 
 * Note: La création d'utilisateurs se fait via /auth/register
 */
@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}


  /**
   * Trouver un utilisateur par ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Trouver un utilisateur par ID' })
  @ApiParam({ name: 'id', description: 'ID de l\'utilisateur' })
  @ApiResponse({
    status: 200,
    description: 'Utilisateur trouvé',
    schema: {
      example: {
        id: 'uuid',
        email: 'john.doe@example.com',
        username: 'johndoe',
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1990-01-15',
        createdAt: '2025-01-14T10:00:00Z',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async findById(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  /**
   * Trouver un utilisateur par email
   */
  @Get('email/:email')
  @ApiOperation({ summary: 'Trouver un utilisateur par email' })
  @ApiParam({ name: 'email', description: 'Email de l\'utilisateur' })
  @ApiResponse({ status: 200, description: 'Utilisateur trouvé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async findByEmail(@Param('email') email: string) {
    return this.usersService.findByEmail(email);
  }

  /**
   * Trouver un utilisateur par username
   */
  @Get('username/:username')
  @ApiOperation({ summary: 'Trouver un utilisateur par username' })
  @ApiParam({ name: 'username', description: 'Username de l\'utilisateur' })
  @ApiResponse({ status: 200, description: 'Utilisateur trouvé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  async findByUsername(@Param('username') username: string) {
    return this.usersService.findByUsername(username);
  }

  /**
   * Vérifier si un email existe
   */
  @Public()
  @Get('check/email')
  @ApiOperation({ summary: 'Vérifier si un email existe' })
  @ApiQuery({ name: 'email', description: 'Email à vérifier' })
  @ApiResponse({
    status: 200,
    description: 'Résultat de la vérification',
    type: CheckEmailResponseDto,
  })
  async checkEmail(@Query('email') email: string): Promise<CheckEmailResponseDto> {
    return this.usersService.checkEmail(email);
  }

  /**
   * Vérifier si un username existe
   */
  @Get('check/username')
  @ApiOperation({ summary: 'Vérifier si un username existe' })
  @ApiQuery({ name: 'username', description: 'Username à vérifier' })
  @ApiResponse({
    status: 200,
    description: 'Résultat de la vérification',
    schema: { example: { exists: true } },
  })
  async checkUsername(@Query('username') username: string) {
    const exists = await this.usersService.existsByUsername(username);
    return { exists };
  }

  /**
   * Mettre à jour un utilisateur
   */
  @Patch(':id')
  @ApiOperation({ summary: 'Mettre à jour un utilisateur' })
  @ApiParam({ name: 'id', description: 'ID de l\'utilisateur' })
  @ApiResponse({ status: 200, description: 'Utilisateur mis à jour' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiResponse({ status: 403, description: 'Non autorisé (vous ne pouvez modifier que votre propre profil)' })
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser('sub') currentUserId: string,
  ) {
    // Vérifier que l'utilisateur modifie son propre profil
    // (Sauf si admin, mais on n'a pas encore de gestion de rôles)
    if (id !== currentUserId) {
      throw new Error('Vous ne pouvez modifier que votre propre profil');
    }

    return this.usersService.update(id, {
      ...updateUserDto,
      ...(updateUserDto.dateOfBirth && { dateOfBirth: new Date(updateUserDto.dateOfBirth) }),
    });
  }

  /**
   * Supprimer un utilisateur
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Supprimer un utilisateur' })
  @ApiParam({ name: 'id', description: 'ID de l\'utilisateur' })
  @ApiResponse({ status: 204, description: 'Utilisateur supprimé' })
  @ApiResponse({ status: 404, description: 'Utilisateur non trouvé' })
  @ApiResponse({ status: 403, description: 'Non autorisé' })
  async remove(
    @Param('id') id: string,
    @CurrentUser('sub') currentUserId: string,
  ) {
    // Vérifier que l'utilisateur supprime son propre compte
    if (id !== currentUserId) {
      throw new Error('Vous ne pouvez supprimer que votre propre compte');
    }

    await this.usersService.remove(id);
  }
}