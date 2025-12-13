import { IsString, IsDateString, IsOptional, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO pour mettre à jour un utilisateur
 */
export class UpdateUserDto {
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