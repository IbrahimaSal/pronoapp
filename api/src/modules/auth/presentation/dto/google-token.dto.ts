import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * DTO pour l'authentification Google via idToken (mobile)
 */
export class GoogleTokenDto {
  @ApiProperty({
    description: 'Google ID Token obtenu depuis le SDK mobile',
    example: 'eyJhbGciOiJSUzI1NiIsImtpZCI6IjE4MmU0M...',
  })
  @IsNotEmpty()
  @IsString()
  idToken: string;
}
