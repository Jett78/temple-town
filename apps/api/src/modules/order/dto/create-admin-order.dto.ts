import { IsString, IsNotEmpty, IsOptional, IsEmail, IsArray, ValidateNested, IsNumber, Min, IsIn } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CreateOrderItemDto } from './create-order.dto';

/**
 * Dashboard (manual) order creation. Mirrors CreateOrderDto, with two
 * differences for orders taken by phone / in person:
 * - the customer's email is optional (phone orders often have none)
 * - the payment can be marked as already paid (e.g. cash in hand)
 * The order source is forced to "dashboard" by the controller.
 */
export class CreateAdminOrderDto {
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
  billingAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiPropertyOptional({ example: 0, description: 'Manual order-level discount in Rs (in addition to any coupon)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  manualDiscount?: number;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  deliveryCharge?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  courierProvider?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  estimatedDeliveryDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  parcelWeightKg?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveryType?: string;
}
