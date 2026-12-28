import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { ProductRepository } from './product.repository';
import { VariantRepository } from './variant.repository';
import { ReviewRepository } from './review.repository';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreateVariantDto } from './dto/create-variant.dto';
import { UpdateVariantDto } from './dto/update-variant.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { CreateReviewReplyDto } from './dto/create-review-reply.dto';
import { GetProductsQueryDto } from './dto/get-products-query.dto';
import { GetReviewsQueryDto } from './dto/get-reviews-query.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { StockNotificationService } from '../stock-notification/stock-notification.service';

@Injectable()
export class ProductService {
  private readonly logger = new Logger(ProductService.name);

  private readonly variantFields = ['price', 'compareAtPrice', 'costPrice', 'stockQuantity', 'allowBackorder', 'lowStockThreshold', 'weight', 'barcode'];

  // Normalise admin-entered quantity tiers: integers only, minQty >= 2,
  // price > 0, one entry per minQty (the cheapest wins), sorted ascending,
  // capped at 10 tiers. Empty result is stored as null (feature off).
  private sanitizeQuantityTiers(raw?: { minQty: number; price: number }[] | null) {
    if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
    const byQty = new Map<number, number>();
    for (const t of raw) {
      const minQty = Math.floor(Number(t?.minQty));
      const price = Math.floor(Number(t?.price));
      if (!Number.isFinite(minQty) || !Number.isFinite(price)) continue;
      if (minQty < 2 || price <= 0) continue;
      const prev = byQty.get(minQty);
      if (prev === undefined || price < prev) byQty.set(minQty, price);
    }
    const tiers = [...byQty.entries()]
      .map(([minQty, price]) => ({ minQty, price }))
      .sort((a, b) => a.minQty - b.minQty)
      .slice(0, 10);
    return tiers.length > 0 ? tiers : null;
  }

  // Normalise the admin's size guide: keep rows with a size label and at
  // least one valid range; numbers floored to 1 decimal; an inverted
  // range (min > max) is dropped, not the whole row. Empty -> null.
  private sanitizeSizeGuide(raw?: any[] | null) {
    if (!raw || !Array.isArray(raw) || raw.length === 0) return null;
    const num = (v: any) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : undefined;
    };
    const range = (min: any, max: any) => {
      const lo = num(min);
      const hi = num(max);
      if (lo !== undefined && hi !== undefined && lo > hi) return [undefined, undefined] as const;
      return [lo, hi] as const;
    };
    const rows: any[] = [];
    for (const r of raw.slice(0, 12)) {
      const size = typeof r?.size === 'string' ? r.size.trim().slice(0, 20) : '';
      if (!size) continue;
      const [chestMin, chestMax] = range(r.chestMin, r.chestMax);
      const [heightMin, heightMax] = range(r.heightMin, r.heightMax);
      const [weightMin, weightMax] = range(r.weightMin, r.weightMax);
      const shoulder = num(r.shoulder);
      const length = num(r.length);
      const sleeve = num(r.sleeve);
      if ([chestMin, chestMax, heightMin, heightMax, weightMin, weightMax, shoulder, length, sleeve].every((v) => v === undefined)) continue;
      const row: Record<string, any> = { size };
      if (chestMin !== undefined) row.chestMin = chestMin;
      if (chestMax !== undefined) row.chestMax = chestMax;
      if (heightMin !== undefined) row.heightMin = heightMin;
      if (heightMax !== undefined) row.heightMax = heightMax;
      if (weightMin !== undefined) row.weightMin = weightMin;
      if (weightMax !== undefined) row.weightMax = weightMax;
      if (shoulder !== undefined) row.shoulder = shoulder;
      if (length !== undefined) row.length = length;
      if (sleeve !== undefined) row.sleeve = sleeve;
      rows.push(row);
    }
    return rows.length > 0 ? rows : null;
  }

  private cleanProduct(product: any) {
    if (product.variants && product.variants.length > 0) {
      const cleaned = { ...product };
      for (const field of this.variantFields) {
        delete cleaned[field];
      }
      return cleaned;
    }
    return product;
  }

  constructor(
    private readonly productRepository: ProductRepository,
    private readonly variantRepository: VariantRepository,
    private readonly reviewRepository: ReviewRepository,
    private readonly stockNotifications: StockNotificationService,
  ) {}

  private notifyRestock(productId: string, variantIds: string[] = []) {
    this.stockNotifications
      .notifyRestocked(productId, variantIds)
      .catch((e) => this.logger.error(`Restock notify failed: ${e.message}`));
  }

  async createProduct(dto: CreateProductDto) {
    try {
      const existing = await this.productRepository.findProductBySlug(dto.slug);
      if (existing) {
        throw new ConflictException(`Product with slug "${dto.slug}" already exists`);
      }

      if (dto.sku) {
        const skuExists = await this.productRepository.findProductBySku(dto.sku);
        if (skuExists) {
          throw new ConflictException(`Product with SKU "${dto.sku}" already exists`);
        }
      }

      const product = await this.productRepository.createProduct({
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        categoryId: dto.categoryId,
        subcategoryId: dto.subcategoryId,
        brandId: dto.brandId,
        sku: dto.sku,
        status: dto.status as any || 'active',
        isFeatured: dto.isFeatured ?? false,
        sortOrder: dto.sortOrder ?? 0,
        tags: dto.tags,
        quantityTiers: this.sanitizeQuantityTiers(dto.quantityTiers),
        sizeGuide: this.sanitizeSizeGuide(dto.sizeGuide),
        isActive: dto.isActive ?? true,
        // Store variant fields directly on product (for no-variant products)
        price: dto.price ?? 0,
        compareAtPrice: dto.compareAtPrice,
        costPrice: dto.costPrice,
        stockQuantity: dto.stockQuantity ?? 0,
        allowBackorder: dto.allowBackorder ?? false,
        lowStockThreshold: dto.lowStockThreshold ?? 5,
        weight: dto.weight,
        barcode: dto.barcode,
      });

      let result: Record<string, any> = { ...product };

      // Auto-generate SEO meta from product name
      const seoMeta = await this.productRepository.createSeoMeta({
        metaTitle: dto.seoMeta?.metaTitle || dto.name,
        metaDescription: dto.seoMeta?.metaDescription || dto.name,
        ogTitle: dto.seoMeta?.ogTitle || dto.name,
        ogDescription: dto.seoMeta?.ogDescription || dto.name,
        ...(dto.seoMeta?.canonicalUrl && { canonicalUrl: dto.seoMeta.canonicalUrl }),
        ...(dto.seoMeta?.metaRobots && { metaRobots: dto.seoMeta.metaRobots }),
        ...(dto.seoMeta?.ogImageKey && { ogImageKey: dto.seoMeta.ogImageKey }),
        productId: product.id,
      });
      result.seoMeta = seoMeta;

      // Only create product_variants when explicit variants are provided
      if (dto.variants && dto.variants.length > 0) {
        const createdVariants = [];
        for (let i = 0; i < dto.variants.length; i++) {
          const v = dto.variants[i];
          const variantSku = v.sku;
          
          // Only check SKU uniqueness if SKU is provided
          if (variantSku) {
            const skuExists = await this.variantRepository.findVariantBySku(variantSku);
            if (skuExists) {
              throw new ConflictException(`Variant with SKU "${variantSku}" already exists`);
            }
          }

          const variant = await this.variantRepository.createVariant({
            productId: product.id,
            sku: variantSku || null,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            costPrice: v.costPrice,
            stockQuantity: v.stockQuantity ?? 0,
            allowBackorder: v.allowBackorder ?? false,
            lowStockThreshold: v.lowStockThreshold ?? 5,
            weight: v.weight,
            barcode: v.barcode,
            isActive: v.isActive ?? true,
            sortOrder: v.sortOrder ?? i,
          });

          if (v.attributes && v.attributes.length > 0) {
            await this.variantRepository.upsertAttributes(variant.id, v.attributes);
          }

          const createdVariant = await this.variantRepository.findVariantById(variant.id);
          createdVariants.push(createdVariant);
        }
        result.variants = createdVariants;
      } else {
        // Auto-create a default variant for simple products (no variants)
        const defaultVariant = await this.variantRepository.createVariant({
          productId: product.id,
          sku: dto.sku || null,
          price: dto.price ?? 0,
          compareAtPrice: dto.compareAtPrice,
          costPrice: dto.costPrice,
          stockQuantity: dto.stockQuantity ?? 0,
          allowBackorder: dto.allowBackorder ?? false,
          lowStockThreshold: dto.lowStockThreshold ?? 5,
          weight: dto.weight,
          barcode: dto.barcode,
          isActive: true,
          sortOrder: 0,
        });
        result.variants = [defaultVariant];
      }

      if (dto.images?.length) {
        result.images = await this.productRepository.createProductImages(
          product.id,
          dto.images,
        );
      }

      return this.cleanProduct(result);
    } catch (error) {
      this.logger.error(`Failed to create product: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAllProducts(query: GetProductsQueryDto) {
    try {
      const { skip = 0, take = 10, search, status, categoryId, subcategoryId, brandId, isFeatured, minPrice, maxPrice, minRating, sortBy, stockStatus } = query;

      const [products, total] = await Promise.all([
        this.productRepository.findAllProducts({ skip, take, search, status, categoryId, subcategoryId, brandId, isFeatured, minPrice, maxPrice, minRating, sortBy, stockStatus }),
        this.productRepository.countProducts({ search, status, categoryId, subcategoryId, brandId, isFeatured, minPrice, maxPrice, minRating, stockStatus }),
      ]);

      const hasMore = skip + take < total;

      return {
        data: products.map((p) => this.cleanProduct(p)),
        total,
        skip,
        take,
        hasMore,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch products: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOneProduct(id: string) {
    try {
      const product = await this.productRepository.findProductById(id);
      if (!product) {
        throw new NotFoundException(`Product with id "${id}" not found`);
      }
      return this.cleanProduct(product);
    } catch (error) {
      this.logger.error(`Failed to fetch product: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findProductBySlug(slug: string) {
    try {
      const product = await this.productRepository.findProductBySlug(slug);
      if (!product) {
        throw new NotFoundException(`Product with slug "${slug}" not found`);
      }
      return this.cleanProduct(product);
    } catch (error) {
      this.logger.error(`Failed to fetch product by slug: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findProductByBarcode(barcode: string) {
    try {
      const product = await this.productRepository.findProductByBarcode(barcode);
      if (!product) {
        throw new NotFoundException(`Product with barcode "${barcode}" not found`);
      }
      return this.cleanProduct(product);
    } catch (error) {
      this.logger.error(`Failed to fetch product by barcode: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateProduct(id: string, dto: UpdateProductDto) {
    try {
      const existing = await this.productRepository.findProductById(id);
      if (!existing) {
        throw new NotFoundException(`Product with id "${id}" not found`);
      }

      if (dto.slug && dto.slug !== existing.slug) {
        const slugExists = await this.productRepository.findProductBySlug(dto.slug);
        if (slugExists) {
          throw new ConflictException(`Product with slug "${dto.slug}" already exists`);
        }
      }

      // Determine if variants are being added
      const hasVariants = dto.variants && dto.variants.length > 0;

      const updated = await this.productRepository.updateProduct(id, {
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        categoryId: dto.categoryId,
        subcategoryId: dto.subcategoryId,
        brandId: dto.brandId,
        sku: dto.sku,
        status: dto.status as any,
        isFeatured: dto.isFeatured,
        sortOrder: dto.sortOrder,
        tags: dto.tags,
        quantityTiers:
          dto.quantityTiers === undefined ? undefined : this.sanitizeQuantityTiers(dto.quantityTiers),
        sizeGuide:
          dto.sizeGuide === undefined ? undefined : this.sanitizeSizeGuide(dto.sizeGuide),
        isActive: dto.isActive,
        // With variants, the product-level price/compare-at are kept as the
        // product's BASE price (new variants inherit it in the dashboard
        // form); the other product-level variant fields reset to defaults
        // because the real values live on the variants themselves.
        price: hasVariants ? (dto.price ?? existing.price ?? 0) : dto.price,
        compareAtPrice: hasVariants ? (dto.compareAtPrice ?? existing.compareAtPrice ?? null) : dto.compareAtPrice,
        costPrice: hasVariants ? null : dto.costPrice,
        stockQuantity: hasVariants ? 0 : dto.stockQuantity,
        allowBackorder: hasVariants ? false : dto.allowBackorder,
        lowStockThreshold: hasVariants ? 5 : dto.lowStockThreshold,
        weight: hasVariants ? null : dto.weight,
        barcode: hasVariants ? null : dto.barcode,
      });

      if (dto.seoMeta) {
        if (existing.seoMeta) {
          await this.productRepository.updateSeoMeta(id, dto.seoMeta);
        } else {
          await this.productRepository.createSeoMeta({
            ...dto.seoMeta,
            productId: id,
          });
        }
      }

      if (dto.images !== undefined) {
        await this.productRepository.deleteProductImages(id);
        if (dto.images.length) {
          await this.productRepository.createProductImages(id, dto.images);
        }
      }

      // If variants are provided, sync them by attribute combination:
      // a combination that already exists keeps its variant row (same id,
      // so order history and the stock ledger stay linked) and is updated
      // in place; new combinations are created; combinations that are no
      // longer submitted are deleted.
      if (hasVariants) {
        const comboKey = (attrs?: { attributeName: string; attributeValue: string }[]) =>
          (attrs || [])
            .map((a) => `${a.attributeName.trim().toLowerCase()}=${a.attributeValue.trim().toLowerCase()}`)
            .sort()
            .join("|");

        const existingVariants = await this.variantRepository.findAllVariantsByProductId(id);
        const existingByCombo = new Map<string, any>();
        for (const ev of existingVariants) {
          const key = comboKey(ev.attributes);
          if (key && !existingByCombo.has(key)) existingByCombo.set(key, ev);
        }
        const matchedIds = new Set<string>();
        const restockedVariantIds: string[] = [];
        const syncedVariants: any[] = [];

        for (let i = 0; i < dto.variants!.length; i++) {
          const v = dto.variants![i];
          const key = comboKey(v.attributes);
          const match = key ? existingByCombo.get(key) : undefined;

          if (match && !matchedIds.has(match.id)) {
            matchedIds.add(match.id);
            if (v.sku && v.sku !== match.sku) {
              const skuExists = await this.variantRepository.findVariantBySku(v.sku);
              if (skuExists && skuExists.id !== match.id) {
                throw new ConflictException(`Variant with SKU "${v.sku}" already exists`);
              }
            }
            await this.variantRepository.updateVariant(match.id, {
              sku: v.sku || null,
              price: v.price,
              compareAtPrice: v.compareAtPrice,
              costPrice: v.costPrice,
              stockQuantity: v.stockQuantity ?? 0,
              allowBackorder: v.allowBackorder ?? false,
              lowStockThreshold: v.lowStockThreshold ?? 5,
              weight: v.weight,
              barcode: v.barcode,
              isActive: v.isActive ?? true,
              sortOrder: v.sortOrder ?? i,
            });
            if ((match.stockQuantity ?? 0) <= 0 && (v.stockQuantity ?? 0) > 0) {
              restockedVariantIds.push(match.id);
            }
            syncedVariants.push(await this.variantRepository.findVariantById(match.id));
            continue;
          }

          // Only check SKU uniqueness if SKU is provided
          if (v.sku) {
            const skuExists = await this.variantRepository.findVariantBySku(v.sku);
            if (skuExists) {
              throw new ConflictException(`Variant with SKU "${v.sku}" already exists`);
            }
          }

          const variant = await this.variantRepository.createVariant({
            productId: id,
            sku: v.sku || null,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            costPrice: v.costPrice,
            stockQuantity: v.stockQuantity ?? 0,
            allowBackorder: v.allowBackorder ?? false,
            lowStockThreshold: v.lowStockThreshold ?? 5,
            weight: v.weight,
            barcode: v.barcode,
            isActive: v.isActive ?? true,
            sortOrder: v.sortOrder ?? i,
          });

          if (v.attributes && v.attributes.length > 0) {
            await this.variantRepository.upsertAttributes(variant.id, v.attributes);
          }

          syncedVariants.push(await this.variantRepository.findVariantById(variant.id));
        }

        // Delete existing variants whose combination was not submitted
        for (const ev of existingVariants) {
          if (!matchedIds.has(ev.id)) {
            await this.variantRepository.deleteVariant(ev.id);
          }
        }

        // Return updated product with variants
        const result = await this.productRepository.findProductById(id);
        if (!result) {
          throw new NotFoundException(`Product with id "${id}" not found after update`);
        }
        result.variants = syncedVariants;
        if (restockedVariantIds.length > 0) this.notifyRestock(id, restockedVariantIds);
        return this.cleanProduct(result);
      }

      // If no variants provided but product previously had variants, delete them
      // (user switched from variants to no-variants mode)
      if (existing.variants && existing.variants.length > 0) {
        await this.variantRepository.deleteVariantsByProductId(id);
      }

      // Auto-create default variant if product has no variants
      const updatedProduct = await this.productRepository.findProductById(id);
      if (updatedProduct && (!updatedProduct.variants || updatedProduct.variants.length === 0)) {
        await this.variantRepository.createVariant({
          productId: id,
          sku: dto.sku || null,
          price: dto.price ?? 0,
          compareAtPrice: dto.compareAtPrice,
          costPrice: dto.costPrice,
          stockQuantity: dto.stockQuantity ?? 0,
          allowBackorder: dto.allowBackorder ?? false,
          lowStockThreshold: dto.lowStockThreshold ?? 5,
          weight: dto.weight,
          barcode: dto.barcode,
          isActive: true,
          sortOrder: 0,
        });
      }

      if ((existing.stockQuantity ?? 0) <= 0 && (dto.stockQuantity ?? 0) > 0) {
        this.notifyRestock(id);
      }
      return this.cleanProduct(updated);
    } catch (error) {
      this.logger.error(`Failed to update product: ${error.message}`, error.stack);
      throw error;
    }
  }

  async removeProduct(id: string) {
    try {
      const product = await this.productRepository.findProductById(id);
      if (!product) {
        throw new NotFoundException(`Product with id "${id}" not found`);
      }

      await this.productRepository.deleteProduct(id);
      return { message: 'Product deleted successfully' };
    } catch (error) {
      this.logger.error(`Failed to delete product: ${error.message}`, error.stack);
      throw error;
    }
  }

  async softDeleteProduct(id: string) {
    try {
      const product = await this.productRepository.findProductById(id);
      if (!product) {
        throw new NotFoundException(`Product with id "${id}" not found`);
      }

      await this.productRepository.softDeleteProduct(id);
      return { message: 'Product archived successfully' };
    } catch (error) {
      this.logger.error(`Failed to archive product: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Variants
  async createVariant(productId: string, dto: CreateVariantDto) {
    try {
      const product = await this.productRepository.findProductById(productId);
      if (!product) {
        throw new NotFoundException(`Product with id "${productId}" not found`);
      }

      // Only check SKU uniqueness if SKU is provided
      if (dto.sku) {
        const skuExists = await this.variantRepository.findVariantBySku(dto.sku);
        if (skuExists) {
          throw new ConflictException(`Variant with SKU "${dto.sku}" already exists`);
        }
      }

      const variant = await this.variantRepository.createVariant({
        productId,
        sku: dto.sku || null,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
        costPrice: dto.costPrice,
        stockQuantity: dto.stockQuantity ?? 0,
        allowBackorder: dto.allowBackorder ?? false,
        lowStockThreshold: dto.lowStockThreshold ?? 5,
        weight: dto.weight,
        barcode: dto.barcode,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      });

      if (dto.attributes && dto.attributes.length > 0) {
        await this.variantRepository.upsertAttributes(variant.id, dto.attributes);
      }

      const createdVariant = await this.variantRepository.findVariantById(variant.id);
      if (!createdVariant) {
        throw new NotFoundException(`Failed to retrieve created variant`);
      }
      return createdVariant;
    } catch (error) {
      this.logger.error(`Failed to create variant: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAllVariantsByProductId(productId: string) {
    try {
      const product = await this.productRepository.findProductById(productId);
      if (!product) {
        throw new NotFoundException(`Product with id "${productId}" not found`);
      }

      return await this.variantRepository.findAllVariantsByProductId(productId);
    } catch (error) {
      this.logger.error(`Failed to fetch variants: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findVariantById(variantId: string) {
    try {
      const variant = await this.variantRepository.findVariantById(variantId);
      if (!variant) {
        throw new NotFoundException(`Variant with id "${variantId}" not found`);
      }
      return variant;
    } catch (error) {
      this.logger.error(`Failed to fetch variant: ${error.message}`, error.stack);
      throw error;
    }
  }

  async updateVariant(variantId: string, dto: UpdateVariantDto) {
    try {
      const existing = await this.variantRepository.findVariantById(variantId);
      if (!existing) {
        throw new NotFoundException(`Variant with id "${variantId}" not found`);
      }

      if (dto.sku && dto.sku !== existing.sku) {
        const skuExists = await this.variantRepository.findVariantBySku(dto.sku);
        if (skuExists) {
          throw new ConflictException(`Variant with SKU "${dto.sku}" already exists`);
        }
      }

      const updated = await this.variantRepository.updateVariant(variantId, {
        sku: dto.sku || null,
        price: dto.price,
        compareAtPrice: dto.compareAtPrice,
        costPrice: dto.costPrice,
        stockQuantity: dto.stockQuantity,
        allowBackorder: dto.allowBackorder,
        lowStockThreshold: dto.lowStockThreshold,
        weight: dto.weight,
        barcode: dto.barcode,
        isActive: dto.isActive,
        sortOrder: dto.sortOrder,
      });

      if (dto.attributes) {
        await this.variantRepository.upsertAttributes(variantId, dto.attributes);
      }

      const updatedVariant = await this.variantRepository.findVariantById(variantId);
      if (!updatedVariant) {
        throw new NotFoundException(`Failed to retrieve updated variant`);
      }
      if ((existing.stockQuantity ?? 0) <= 0 && (dto.stockQuantity ?? 0) > 0) {
        this.notifyRestock(updatedVariant.productId, [variantId]);
      }
      return updatedVariant;
    } catch (error) {
      this.logger.error(`Failed to update variant: ${error.message}`, error.stack);
      throw error;
    }
  }

  async removeVariant(variantId: string) {
    try {
      const variant = await this.variantRepository.findVariantById(variantId);
      if (!variant) {
        throw new NotFoundException(`Variant with id "${variantId}" not found`);
      }

      await this.variantRepository.deleteVariant(variantId);
      return { message: 'Variant deleted successfully' };
    } catch (error) {
      this.logger.error(`Failed to delete variant: ${error.message}`, error.stack);
      throw error;
    }
  }

  async adjustStock(variantId: string, dto: AdjustStockDto, userId?: string) {
    try {
      const variant = await this.variantRepository.findVariantById(variantId);
      if (!variant) {
        throw new NotFoundException(`Variant with id "${variantId}" not found`);
      }

      if (!variant.allowBackorder && dto.quantity < 0 && variant.stockQuantity + dto.quantity < 0) {
        throw new BadRequestException(`Insufficient stock. Available: ${variant.stockQuantity}, Requested: ${Math.abs(dto.quantity)}`);
      }

      const adjusted = await this.variantRepository.adjustStock(variantId, dto.quantity, dto.reference, dto.notes, userId);
      if ((variant.stockQuantity ?? 0) <= 0 && dto.quantity > 0) {
        this.notifyRestock(variant.productId, [variantId]);
      }
      return adjusted;
    } catch (error) {
      this.logger.error(`Failed to adjust stock: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Reviews
  async createReview(productId: string, userId: string, dto: CreateReviewDto) {
    try {
      const product = await this.productRepository.findProductById(productId);
      if (!product) {
        throw new NotFoundException(`Product with id "${productId}" not found`);
      }

      const hasPurchased = await this.reviewRepository.hasUserPurchasedProduct(userId, productId);

      const review = await this.reviewRepository.createReview({
        productId,
        userId,
        rating: dto.rating,
        title: dto.title,
        comment: dto.comment,
        images: dto.images || [],
        isVerifiedPurchase: hasPurchased,
        isApproved: false,
        helpfulCount: 0,
      });

      return review;
    } catch (error) {
      this.logger.error(`Failed to create review: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAllVariants() {
    try {
      return await this.productRepository.findAllVariants();
    } catch (error) {
      this.logger.error(`Failed to fetch variants: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAllReviewsByProductId(productId: string, query: GetReviewsQueryDto) {
    try {
      const { skip = 0, take = 10, rating, isApproved } = query;

      const [reviews, total] = await Promise.all([
        this.reviewRepository.findAllReviewsByProductId(productId, { skip, take, rating, isApproved }),
        this.reviewRepository.countReviewsByProductId(productId, { rating, isApproved }),
      ]);

      const avgRating = await this.reviewRepository.getAverageRating(productId);

      const hasMore = skip + take < total;

      return {
        data: reviews,
        total,
        skip,
        take,
        hasMore,
        avgRating: avgRating.avgRating,
        totalReviews: avgRating.totalReviews,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch reviews: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getRatingBreakdown(productId: string) {
    try {
      const product = await this.productRepository.findProductById(productId);
      if (!product) {
        throw new NotFoundException(`Product with id "${productId}" not found`);
      }

      const breakdown = await this.reviewRepository.getRatingBreakdown(productId);
      const avgRating = await this.reviewRepository.getAverageRating(productId);

      return {
        averageRating: avgRating.avgRating,
        totalReviews: avgRating.totalReviews,
        breakdown,
      };
    } catch (error) {
      this.logger.error(`Failed to get rating breakdown: ${error.message}`, error.stack);
      throw error;
    }
  }

  async approveReview(reviewId: string) {
    try {
      const review = await this.reviewRepository.findReviewById(reviewId);
      if (!review) {
        throw new NotFoundException(`Review with id "${reviewId}" not found`);
      }

      const updatedReview = await this.reviewRepository.updateReview(reviewId, { isApproved: true });
      
      // Update product's denormalized rating fields
      await this.reviewRepository.updateProductRating(review.productId);
      
      return updatedReview;
    } catch (error) {
      this.logger.error(`Failed to approve review: ${error.message}`, error.stack);
      throw error;
    }
  }

  async removeReview(reviewId: string) {
    try {
      const review = await this.reviewRepository.findReviewById(reviewId);
      if (!review) {
        throw new NotFoundException(`Review with id "${reviewId}" not found`);
      }

      const productId = review.productId;
      await this.reviewRepository.deleteReview(reviewId);
      
      // Update product's denormalized rating fields
      await this.reviewRepository.updateProductRating(productId);
      
      return { message: 'Review deleted successfully' };
    } catch (error) {
      this.logger.error(`Failed to delete review: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAllReviewsForAdmin(query: GetReviewsQueryDto) {
    try {
      const { skip = 0, take = 10, rating, isApproved } = query;

      const [reviews, total] = await Promise.all([
        this.reviewRepository.findAllReviews(undefined, { skip, take, rating, isApproved }),
        this.reviewRepository.countReviews(undefined, { rating, isApproved }),
      ]);

      const hasMore = skip + take < total;

      return {
        data: reviews,
        total,
        skip,
        take,
        hasMore,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch reviews for admin: ${error.message}`, error.stack);
      throw error;
    }
  }

  async markReviewHelpful(reviewId: string) {
    try {
      const review = await this.reviewRepository.findReviewById(reviewId);
      if (!review) {
        throw new NotFoundException(`Review with id "${reviewId}" not found`);
      }

      return await this.reviewRepository.incrementHelpfulCount(reviewId);
    } catch (error) {
      this.logger.error(`Failed to mark review helpful: ${error.message}`, error.stack);
      throw error;
    }
  }

  // ============================================================
  // REVIEW REPLIES
  // ============================================================

  async createReviewReply(reviewId: string, userId: string, dto: CreateReviewReplyDto, userRole: string) {
    try {
      const review = await this.reviewRepository.findReviewById(reviewId);
      if (!review) {
        throw new NotFoundException(`Review with id "${reviewId}" not found`);
      }

      const isAdmin = ['super_admin', 'admin', 'manager', 'editor'].includes(userRole);
      const isOwner = review.userId === userId;

      if (!isAdmin && !isOwner) {
        throw new BadRequestException('You can only reply to your own reviews');
      }

      // If replying to another reply, validate parent exists
      if (dto.parentId) {
        const parentReply = await this.reviewRepository.findReplyById(dto.parentId);
        if (!parentReply) {
          throw new NotFoundException(`Parent reply with id "${dto.parentId}" not found`);
        }
        if (parentReply.reviewId !== reviewId) {
          throw new BadRequestException('Parent reply does not belong to this review');
        }
      }

      const reply = await this.reviewRepository.createReply({
        reviewId,
        parentId: dto.parentId || null,
        userId,
        comment: dto.comment,
        isAdminReply: isAdmin,
      });

      return reply;
    } catch (error) {
      this.logger.error(`Failed to create review reply: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getReviewReplies(reviewId: string) {
    try {
      const review = await this.reviewRepository.findReviewById(reviewId);
      if (!review) {
        throw new NotFoundException(`Review with id "${reviewId}" not found`);
      }

      return await this.reviewRepository.findRepliesByReviewId(reviewId);
    } catch (error) {
      this.logger.error(`Failed to fetch review replies: ${error.message}`, error.stack);
      throw error;
    }
  }

  async deleteReviewReply(replyId: string, userId: string, userRole: string) {
    try {
      const reply = await this.reviewRepository.findReplyById(replyId);
      if (!reply) {
        throw new NotFoundException(`Reply with id "${replyId}" not found`);
      }

      const isAdmin = ['super_admin', 'admin', 'manager', 'editor'].includes(userRole);
      const isOwner = reply.userId === userId;

      if (!isAdmin && !isOwner) {
        throw new BadRequestException('You can only delete your own replies');
      }

      return await this.reviewRepository.deleteReply(replyId);
    } catch (error) {
      this.logger.error(`Failed to delete review reply: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findRelatedProducts(productId: string, limit: number = 8) {
    try {
      const product = await this.productRepository.findProductById(productId);
      if (!product) {
        throw new NotFoundException(`Product with id "${productId}" not found`);
      }

      const related = await this.productRepository.findRelatedProducts(productId, limit);
      return related.map((p) => this.cleanProduct(p));
    } catch (error) {
      this.logger.error(`Failed to fetch related products: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findBestSellers(limit: number = 10) {
    try {
      const products = await this.productRepository.findBestSellers(limit);
      return products.map((p) => this.cleanProduct(p));
    } catch (error) {
      this.logger.error(`Failed to fetch featured products: ${error.message}`, error.stack);
      throw error;
    }
  }
}
