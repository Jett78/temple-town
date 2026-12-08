import { IsString, IsNotEmpty, IsOptional, IsEmail, IsArray, ValidateNested, IsNumber, Min, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateOrderItemDto } from './create-order.dto';

/**
 * Dashboard order edit. The item list replaces the order's items wholesale;
 * the service reconciles variant stock (restores removed/reduced units,
 * decrements added/increased ones) and recomputes totals. Any coupon or
 * manual discount already on the order is preserved as a fixed amount —
 * only per-item discounts are re-derived from the submitted lines.
 */
export class UpdateAdminOrderDto {
  @ApiProperty({ type: CreateOrderItemDto, isArray: true })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @ApiProperty({ example: 'cod', enum: ['cod', 'khalti', 'stripe', 'cash'] })
  @IsString()
  @IsNotEmpty()
  @IsIn(['cod', 'khalti', 'stripe', 'cash'])
  paymentMethod: string;

  @ApiPropertyOptional({ example: 'pending', enum: ['pending', 'paid'] })
  @IsOptional()
  @IsString()
  @IsIn(['pending', 'paid'])
  paymentStatus?: string;

  @ApiProperty({ example: 'Ram Sharma' })
  @IsString()
  @IsNotEmpty()
  customerName: string;

  @ApiPropertyOptional({ example: 'ram.sharma@example.com' })
  @IsOptional()
  @IsEmail()
  customerEmail?: string;

  @ApiPropertyOptional({ example: '+977 9800000000' })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ example: 'Baluwatar, Kathmandu, Nepal' })
  @IsString()
  @IsNotEmpty()
  shippingAddress: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryCharge?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;
}
