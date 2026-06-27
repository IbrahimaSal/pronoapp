import { IsString, IsDateString, IsOptional, MinLength, MaxLength, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserDto {
    @ApiProperty({ example: 'ibra_sall', required: false })
    @IsOptional()
    @IsString()
    @Matches(/^[a-zA-Z0-9_]{3,30}$/, { message: 'Le pseudo doit contenir 3 à 30 caractères (lettres, chiffres, underscore)' })
    username?: string;

    @ApiProperty({ example: 'John', required: false })
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    firstName?: string;

    @ApiProperty({ example: 'Doe', required: false })
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(100)
    lastName?: string;

    @ApiProperty({ example: '1990-01-15', required: false })
    @IsOptional()
    @IsDateString()
    dateOfBirth?: string;
  }