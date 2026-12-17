import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BannerEntity {
  @ApiProperty()
  id: string;

  @ApiPropertyOptional()
  title?: string;

  @ApiPropertyOptional()
  imageUrl?: string;

  @ApiPropertyOptional()
  videoUrl?: string;

  @ApiProperty()
  type: string;

  @ApiPropertyOptional()
  link?: string;

  @ApiPropertyOptional()
  buttonText?: string;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  constructor(partial: Record<string, any>) {
    this.id = partial.id;
    this.title = partial.title ?? undefined;
    this.imageUrl = partial.imageUrl ?? undefined;
    this.videoUrl = partial.videoUrl ?? undefined;
    this.type = partial.type;
    this.link = partial.link ?? undefined;
    this.buttonText = partial.buttonText ?? undefined;
    this.sortOrder = partial.sortOrder;
    this.isActive = partial.isActive;
    this.createdAt = partial.createdAt;
    this.updatedAt = partial.updatedAt;
  }
}
