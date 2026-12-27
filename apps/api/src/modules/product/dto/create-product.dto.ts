import { IsString, IsOptional, IsBoolean, IsNumber, IsEnum, IsArray, MaxLength, MinLength, Min, IsInt, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CreateVariantDto } from './create-variant.dto';

export class QuantityTierDto {
  @ApiProperty({ example: 10, description: 'Pooled quantity of the product at which this price kicks in' })
  @IsInt()
  @Min(2)
  minQty: number;

  @ApiProperty({ example: 1000, description: 'Unit price (Rs) at this quantity' })
  @IsNumber()
  @Min(1)
  price: number;
}

export class SizeGuideRowDto {
  @ApiProperty({ example: 'L' })
  @IsString()
  @MaxLength(20)
  size: string;

  @ApiPropertyOptional({ example: 40, description: 'Chest range start, inches' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  chestMin?: number;

  @ApiPropertyOptional({ example: 42 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  chestMax?: number;

  @ApiPropertyOptional({ example: 165, description: 'Height range start, cm' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  heightMin?: number;

  @ApiPropertyOptional({ example: 180 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  heightMax?: number;

  @ApiPropertyOptional({ example: 60, description: 'Weight range start, kg' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weightMin?: number;

  @ApiPropertyOptional({ example: 75 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weightMax?: number;

  @ApiPropertyOptional({ example: 18, description: 'Shoulder measurement, inches' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  shoulder?: number;

  @ApiPropertyOptional({ example: 26, description: 'Length measurement, inches' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  length?: number;

  @ApiPropertyOptional({ example: 24, description: 'Sleeve measurement, inches' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sleeve?: number;
}

export class CreateProductSeoMetaDto {
  @ApiPropertyOptional({ example: 'iPhone 15 Pro - Best Price' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  metaTitle?: string;

  @ApiPropertyOptional({ example: 'Buy iPhone 15 Pro with best price and free shipping' })
  @IsOptional()
  @IsString()
  metaDescription?: string;

  @ApiPropertyOptional({ example: 'https://example.com/products/iphone-15-pro' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  canonicalUrl?: string;

  @ApiPropertyOptional({ example: 'index, follow', default: 'index, follow' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  metaRobots?: string;

  @ApiPropertyOptional({ example: 'iPhone 15 Pro - Share' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  ogTitle?: string;

  @ApiPropertyOptional({ example: 'Check out the new iPhone 15 Pro' })
  @IsOptional()
  @IsString()
  ogDescription?: string;

  @ApiPropertyOptional({ example: 'products/og-image.jpg' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  ogImageKey?: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'iPhone 15 Pro' })
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  name: string;

  @ApiProperty({ example: 'iphone-15-pro' })
  @IsString()
  @MinLength(2)
  @MaxLength(500)
  slug: string;

  @ApiPropertyOptional({ example: 'Latest iPhone with A17 Pro chip' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subcategoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  brandId?: string;

  @ApiPropertyOptional({ example: 'APL-IP15P-128' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sku?: string;

  @ApiPropertyOptional({ enum: ['draft', 'active', 'archived'], default: 'draft' })
  @IsOptional()
  @IsEnum(['draft', 'active', 'archived'])
  status?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional({ example: ['smartphone', 'apple', '5g'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ type: [QuantityTierDto], description: 'Quantity price breaks; pooled across variants of the product' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuantityTierDto)
  quantityTiers?: QuantityTierDto[];

  @ApiPropertyOptional({ type: [SizeGuideRowDto], description: 'Know-Your-Size measurement ranges per size (chest inches, height cm, weight kg)' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SizeGuideRowDto)
  sizeGuide?: SizeGuideRowDto[];

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  // Base variant fields — used to auto-create a default variant when no explicit variants are provided.
  // This keeps stock/pricing consistent on product_variants for simple (variant-less) products.
  @ApiPropertyOptional({ example: 99999, description: 'Base price. Used to auto-create a default variant when no variants are provided.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  price?: number;

  @ApiPropertyOptional({ example: 109999 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  compareAtPrice?: number;

  @ApiPropertyOptional({ example: 50000 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  costPrice?: number;

  @ApiPropertyOptional({ description: 'Initial stock. Used to auto-create a default variant when no variants are provided.', default: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  stockQuantity?: number;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  allowBackorder?: boolean;

  @ApiPropertyOptional({ default: 5 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  lowStockThreshold?: number;

  @ApiPropertyOptional({ example: 200 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  weight?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  barcode?: string;

  @ApiPropertyOptional({ type: CreateProductSeoMetaDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => CreateProductSeoMetaDto)
  seoMeta?: CreateProductSeoMetaDto;

  @ApiPropertyOptional({ type: [String], example: ['products/iphone-front.jpg'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({
    type: [CreateVariantDto],
    description: 'Explicit variants. If provided, these are used instead of auto-creating a default variant from base fields.',
    example: [
      {
        sku: 'APL-IP15P-128-BLU',
        name: '128GB - Blue',
        price: 99999,
        compareAtPrice: 109999,
        costPrice: 50000,
        stockQuantity: 25,
        weight: 200,
        attributes: [
          { attributeName: 'Color', attributeValue: 'Blue', sortOrder: 0 },
          { attributeName: 'Storage', attributeValue: '128GB', sortOrder: 1 },
        ],
      },
      {
        sku: 'APL-IP15P-256-BLU',
        name: '256GB - Blue',
        price: 109999,
        stockQuantity: 15,
        attributes: [
          { attributeName: 'Color', attributeValue: 'Blue', sortOrder: 0 },
          { attributeName: 'Storage', attributeValue: '256GB', sortOrder: 1 },
        ],
      },
    ],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateVariantDto)
  variants?: CreateVariantDto[];
}
