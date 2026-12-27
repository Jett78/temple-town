import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';
import { RequirePermissions } from '../../decorators/require-permissions.decorator';
import { StockNotificationService } from './stock-notification.service';
import { CreateStockNotificationDto } from './dto/create-stock-notification.dto';

@ApiTags('Stock Notifications')
@Controller('stock-notifications')
export class StockNotificationController {
  constructor(private readonly service: StockNotificationService) {}

  @AllowAnonymous()
  @Post()
  @ApiOperation({ summary: 'Notify me when available (public, product page)' })
  async create(@Body() dto: CreateStockNotificationDto) {
    const data = await this.service.create(dto);
    return { success: true, statusCode: 201, message: 'We will notify you when it is back', data };
  }

  @Get()
  @RequirePermissions('newsletter.read')
  @ApiOperation({ summary: 'List stock notification requests (admin)' })
  async list(@Query('skip') skip?: string, @Query('take') take?: string, @Query('search') search?: string) {
    const data = await this.service.list(skip ? parseInt(skip, 10) : 0, take ? parseInt(take, 10) : 50, search);
    return { success: true, statusCode: 200, message: 'Stock notifications fetched successfully', data };
  }

  @Patch(':id/notified')
  @RequirePermissions('newsletter.read')
  async markNotified(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.service.markNotified(id);
    return { success: true, statusCode: 200, message: 'Marked as notified', data };
  }

  @Delete(':id')
  @RequirePermissions('newsletter.read')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    const data = await this.service.remove(id);
    return { success: true, statusCode: 200, message: 'Request deleted', data };
  }
}
