import { IsString, IsEmail, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';


/**
 * DTO pour rechercher un utilisateur par email
 */
export class FindUserByEmailDto {
    @ApiProperty({ example: 'john.doe@example.com' })
    @IsEmail()
    email: string;
  }
  
  /**
   * DTO pour rechercher un utilisateur par username
   */
  export class FindUserByUsernameDto {
    @ApiProperty({ example: 'johndoe' })
    @IsString()
    @MinLength(3)
    username: string;
  }