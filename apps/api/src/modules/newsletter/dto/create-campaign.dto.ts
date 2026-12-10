import { IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCampaignDto {
  @ApiProperty({ example: 'New Season Drop — Up to 30% Off' })
  @IsString()
  @MinLength(3)
  @MaxLength(300)
  subject: string;

  @ApiProperty({ example: '<p>Hello! Our new hoodies just landed…</p>', description: 'HTML or plain text body' })
  @IsString()
  @MinLength(3)
  content: string;
}
