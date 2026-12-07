import { IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddCollectionProductsDto {
  @ApiProperty({ type: [String], description: 'Product IDs to add to the collection' })
  @IsArray()
  @IsUUID('all', { each: true })
  productIds: string[];
}
