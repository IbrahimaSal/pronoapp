import { ApiProperty } from '@nestjs/swagger';

export class CheckEmailResponseDto {
  @ApiProperty({ example: true, description: 'Un compte existe pour cet email' })
  exists: boolean;

  @ApiProperty({ example: true, description: 'Le compte a un mot de passe (false si créé via Google ou inexistant)' })
  hasPassword: boolean;
}
