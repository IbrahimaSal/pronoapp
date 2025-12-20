import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * DTO pour l'authentification Microsoft via idToken (mobile)
 */
export class MicrosoftTokenDto {
  @ApiProperty({
    description: 'Microsoft ID Token obtenu depuis le SDK mobile MSAL',
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjE4MmU0M...',
  })
  @IsNotEmpty()
  @IsString()
  idToken: string;
}
