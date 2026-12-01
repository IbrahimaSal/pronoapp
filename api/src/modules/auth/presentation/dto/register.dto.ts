import { IsEmail, IsString, MinLength, MaxLength, IsDateString, Matches, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RegisterDto {
  @ApiProperty({
    example: 'john.doe@example.com',
    description: 'Email de l\'utilisateur',
  })
  @IsEmail({}, { message: 'Email invalide' })
  email: string;

  @ApiPropertyOptional({
    example: 'johndoe',
    description: 'Nom d\'utilisateur unique (3-50 caractères, lettres, chiffres et underscore). Généré depuis l\'email si absent',
  })
  @IsOptional()
  @IsString()
  @MinLength(3, { message: 'Le nom d\'utilisateur doit contenir au moins 3 caractères' })
  @MaxLength(50, { message: 'Le nom d\'utilisateur ne peut pas dépasser 50 caractères' })
  @Matches(/^[a-zA-Z0-9_]+$/, {
    message: 'Le nom d\'utilisateur ne peut contenir que des lettres, chiffres et underscores',
  })
  username?: string;

  @ApiProperty({
    example: 'Password123!',
    description: 'Mot de passe (min 8 caractères, 1 majuscule, 1 minuscule, 1 chiffre)',
  })
  @IsString()
  @MinLength(8, { message: 'Le mot de passe doit contenir au moins 8 caractères' })
  @MaxLength(100, { message: 'Le mot de passe ne peut pas dépasser 100 caractères' })
  @Matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, {
    message: 'Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre',
  })
  password: string;

  @ApiPropertyOptional({
    example: 'John',
    description: 'Prénom',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Le prénom doit contenir au moins 2 caractères' })
  @MaxLength(100, { message: 'Le prénom ne peut pas dépasser 100 caractères' })
  firstName?: string;

  @ApiPropertyOptional({
    example: 'Doe',
    description: 'Nom de famille',
  })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Le nom doit contenir au moins 2 caractères' })
  @MaxLength(100, { message: 'Le nom ne peut pas dépasser 100 caractères' })
  lastName?: string;

  @ApiPropertyOptional({
    example: '1990-01-15',
    description: 'Date de naissance (format YYYY-MM-DD)',
  })
  @IsOptional()
  @IsDateString({}, { message: 'Date de naissance invalide (format: YYYY-MM-DD)' })
  dateOfBirth?: string;
}