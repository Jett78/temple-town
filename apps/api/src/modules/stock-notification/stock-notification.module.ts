import { Module } from '@nestjs/common';
import { StockNotificationController } from './stock-notification.controller';
import { StockNotificationService } from './stock-notification.service';
import { DbModule } from '../../db/db.module';

@Module({
  imports: [DbModule],
  controllers: [StockNotificationController],
  providers: [StockNotificationService],
  exports: [StockNotificationService],
})
export class StockNotificationModule {}
