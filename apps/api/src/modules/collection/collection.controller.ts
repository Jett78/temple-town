import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam, ApiQuery } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RequirePermissions } from '../../decorators/require-permissions.decorator';
import { CollectionService } from './collection.service';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';
import { AddCollectionProductsDto } from './dto/add-collection-products.dto';

@ApiTags('Collections')
@Controller('collections')
export class CollectionController {
  constructor(private readonly collectionService: CollectionService) {}

  @Get()
  @RequirePermissions('collection.read')
  @ApiOperation({ summary: 'List all collections (admin)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  async findAll(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('search') search?: string,
  ) {
    const result = await this.collectionService.findAll(
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 20,
      search,
    );
    return {
      success: true,
      statusCode: 200,
      message: 'Collections fetched successfully',
      data: result.collections,
      total: result.totalCount,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @Get('active')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Get active collections with cover images (public)' })
  async findActive() {
    const collections = await this.collectionService.findActive();
    return {
      success: true,
      statusCode: 200,
      message: 'Active collections fetched successfully',
      data: collections,
    };
  }

  @Get('active/:slug')
  @AllowAnonymous()
  @ApiOperation({ summary: 'Get an active collection with its products by slug (public)' })
  @ApiParam({ name: 'slug', description: 'Collection slug' })
  async findActiveBySlug(@Param('slug') slug: string) {
    const collection = await this.collectionService.findActiveBySlug(slug);
    return {
      success: true,
      statusCode: 200,
      message: 'Collection fetched successfully',
      data: collection,
    };
  }

  @Get(':id')
  @RequirePermissions('collection.read')
  @ApiOperation({ summary: 'Get a collection by ID (admin)' })
  @ApiParam({ name: 'id', description: 'Collection ID' })
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const collection = await this.collectionService.findById(id);
    return {
      success: true,
      statusCode: 200,
      message: 'Collection fetched successfully',
      data: collection,
    };
  }

  @Post()
  @RequirePermissions('collection.create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new collection (admin)' })
  async create(@Body() dto: CreateCollectionDto) {
    const collection = await this.collectionService.create(dto);
    return {
      success: true,
      statusCode: 201,
      message: 'Collection created successfully',
      data: collection,
    };
  }

  @Put(':id')
  @RequirePermissions('collection.edit')
  @ApiOperation({ summary: 'Update a collection (admin)' })
  @ApiParam({ name: 'id', description: 'Collection ID' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCollectionDto,
  ) {
    const collection = await this.collectionService.update(id, dto);
    return {
      success: true,
      statusCode: 200,
      message: 'Collection updated successfully',
      data: collection,
    };
  }

  @Delete(':id')
  @RequirePermissions('collection.delete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a collection (admin)' })
  @ApiParam({ name: 'id', description: 'Collection ID' })
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.collectionService.delete(id);
    return {
      success: true,
      statusCode: 200,
      message: 'Collection deleted successfully',
    };
  }

  @Post(':id/products')
  @RequirePermissions('collection.edit')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add products to a collection (admin)' })
  @ApiParam({ name: 'id', description: 'Collection ID' })
  async addProducts(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddCollectionProductsDto,
  ) {
    const collection = await this.collectionService.addProducts(id, dto.productIds);
    return {
      success: true,
      statusCode: 201,
      message: 'Products added to collection',
      data: collection,
    };
  }

  @Delete(':id/products/:productId')
  @RequirePermissions('collection.edit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove a product from a collection (admin)' })
  @ApiParam({ name: 'id', description: 'Collection ID' })
  @ApiParam({ name: 'productId', description: 'Product ID' })
  async removeProduct(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('productId', ParseUUIDPipe) productId: string,
  ) {
    const result = await this.collectionService.removeProduct(id, productId);
    return {
      success: true,
      statusCode: 200,
      message: result.message,
    };
  }
}
