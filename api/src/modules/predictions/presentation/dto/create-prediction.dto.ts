import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsObject, IsUUID } from 'class-validator';

export class CreatePredictionDto {
  @ApiProperty({ description: 'Event ID' })
  @IsUUID()
  @IsNotEmpty()
  eventId: string;

  @ApiProperty({
    description: 'Sport-specific prediction JSON',
    example: { homeScore: 2, awayScore: 1 },
  })
  @IsObject()
  @IsNotEmpty()
  prediction: Record<string, any>;
}
