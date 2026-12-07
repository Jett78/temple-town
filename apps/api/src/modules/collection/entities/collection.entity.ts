import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CollectionEntity {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  slug: string;

  @ApiProperty()
  isActive: boolean;

  @ApiProperty()
  sortOrder: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiPropertyOptional()
  products?: any[];

  @ApiPropertyOptional()
  productsCount?: number;

  constructor(partial: Record<string, any>) {
    this.id = partial.id;
    this.name = partial.name;
    this.slug = partial.slug;
    this.isActive = partial.isActive;
    this.sortOrder = partial.sortOrder;
    this.createdAt = partial.createdAt;
    this.updatedAt = partial.updatedAt;
    this.products = partial.products ?? undefined;
    this.productsCount = partial.productsCount ?? undefined;
  }
}
