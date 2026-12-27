import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { Reflector } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DbModule } from './db/db.module';
import { BlogModule } from './modules/blog/blog.module';
import { AuthModule } from './modules/auth/auth.module';
import { UploadModule } from './modules/upload/upload.module';
import { CompanyProfileModule } from './modules/company-profile/company-profile.module';
import { TestimonialModule } from './modules/testimonial/testimonial.module';
import { InquiryModule } from './modules/inquiry/inquiry.module';
import { SeoModule } from './modules/seo/seo.module';
import { PageSeoModule } from './modules/page-seo/page-seo.module';
import { FaqModule } from './modules/faq/faq.module';
import { DashboardStatsModule } from './modules/dashboard/dashboard-stats.module';
import { PaymentSettingsModule } from './modules/payment-settings/payment-settings.module';
import { KhaltiModule } from './modules/khalti/khalti.module';
import { DomainModule } from './modules/domain/domain.module';
import { TeamModule } from './modules/team/team.module';
import { RedirectModule } from './modules/redirect/redirect.module';
import { PermissionModule } from './modules/permission/permission.module';
import { NavigationModule } from './modules/navigation/navigation.module';
import { BrandModule } from './modules/brand/brand.module';
import { CategoryModule } from './modules/category/category.module';
import { ProductModule } from './modules/product/product.module';
import { CartModule } from './modules/cart/cart.module';
import { OrderModule } from './modules/order/order.module';
import { ShippingAddressModule } from './modules/shipping-address/shipping-address.module';
import { DiscountModule } from './modules/discount/discount.module';
import { CourierModule } from './modules/courier/courier.module';
import { BannerModule } from './modules/banner/banner.module';
import { FlashSaleModule } from './modules/flash-sale/flash-sale.module';
import { CollectionModule } from './modules/collection/collection.module';
import { NewsletterModule } from './modules/newsletter/newsletter.module';
import { StockNotificationModule } from './modules/stock-notification/stock-notification.module';
import { PageViewsModule } from './modules/page-views/page-views.module';
import { PermissionGuard } from './guards/permission.guard';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    DbModule,
    BlogModule,
    AuthModule,
    UploadModule,
    CompanyProfileModule,
    TestimonialModule,
    InquiryModule,
    SeoModule,
    PageSeoModule,
    FaqModule,
    DashboardStatsModule,
    PaymentSettingsModule,
    KhaltiModule,
    DomainModule,
    TeamModule,
    RedirectModule,
    PermissionModule,
    NavigationModule,
    BrandModule,
    CategoryModule,
    ProductModule,
    CartModule,
    OrderModule,
    ShippingAddressModule,
    DiscountModule,
    CourierModule,
    BannerModule,
    FlashSaleModule,
    CollectionModule,
    NewsletterModule,
    StockNotificationModule,
    PageViewsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    Reflector,
    {
      provide: APP_GUARD,
      useClass: PermissionGuard,
    },
  ],
})
export class AppModule {}
