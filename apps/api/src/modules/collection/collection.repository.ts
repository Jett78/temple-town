import { Inject, Injectable } from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { DB_CONNECTION } from '../../db/db.module';
import * as schema from '../../db/schema';
import { eq, ilike, or, and, sql, inArray, asc } from 'drizzle-orm';

@Injectable()
export class CollectionRepository {
  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async create(
    data: typeof schema.collections.$inferInsert,
    productIds: string[] = [],
  ) {
    return this.db.transaction(async (tx) => {
      // Sort order is assigned automatically: one past the current maximum
      // (first collection gets 0, the next 1, and so on).
      const [maxRow] = await tx
        .select({
          max: sql<number>`coalesce(max(${schema.collections.sortOrder}), -1)`,
        })
        .from(schema.collections);
      const sortOrder = Number(maxRow?.max ?? -1) + 1;

      const [collection] = await tx
        .insert(schema.collections)
        .values({ ...data, sortOrder })
        .returning();

      if (productIds.length > 0) {
        await tx.insert(schema.collectionProducts).values(
          productIds.map((productId, index) => ({
            collectionId: collection.id,
            productId,
            sortOrder: index,
          })),
        );
      }

      return collection;
    });
  }

  async findAll(page: number = 1, limit: number = 20, search?: string) {
    const conditions = [];

    if (search) {
      conditions.push(
        or(
          ilike(schema.collections.name, `%${search}%`),
          ilike(schema.collections.slug, `%${search}%`),
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    const offset = (page - 1) * limit;

    const [countResult] = await this.db
      .select({ count: sql<number>`count(*)` })
      .from(schema.collections)
      .where(whereClause);

    const totalCount = Number(countResult.count);

    const collections = await this.db
      .select({
        id: schema.collections.id,
        name: schema.collections.name,
        slug: schema.collections.slug,
        isActive: schema.collections.isActive,
        imageKey: schema.collections.imageKey,
        sortOrder: schema.collections.sortOrder,
        createdAt: schema.collections.createdAt,
        updatedAt: schema.collections.updatedAt,
        productsCount: sql<number>`count(${schema.collectionProducts.id})::integer`,
      })
      .from(schema.collections)
      .leftJoin(
        schema.collectionProducts,
        eq(schema.collectionProducts.collectionId, schema.collections.id),
      )
      .where(whereClause)
      .groupBy(schema.collections.id)
      .orderBy(asc(schema.collections.sortOrder), asc(schema.collections.createdAt))
      .limit(limit)
      .offset(offset);

    return {
      collections,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit),
    };
  }

  /** Collection with light product rows (for the dashboard edit screen). */
  async findById(id: string) {
    const [collection] = await this.db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.id, id));

    if (!collection) return null;

    const products = await this.db
      .select({
        id: schema.collectionProducts.id,
        productId: schema.collectionProducts.productId,
        sortOrder: schema.collectionProducts.sortOrder,
        name: schema.products.name,
        slug: schema.products.slug,
        status: schema.products.status,
        imageKey: schema.productImages.imageKey,
      })
      .from(schema.collectionProducts)
      .innerJoin(schema.products, eq(schema.collectionProducts.productId, schema.products.id))
      .leftJoin(
        schema.productImages,
        and(
          eq(schema.productImages.productId, schema.products.id),
          eq(schema.productImages.isPrimary, true),
        ),
      )
      .where(eq(schema.collectionProducts.collectionId, id))
      .orderBy(asc(schema.collectionProducts.sortOrder));

    return {
      ...collection,
      products: products.map((p) => ({
        ...p,
        imageUrl: p.imageKey ? this.buildImageUrl(p.imageKey) : null,
      })),
    };
  }

  private buildImageUrl(key: string): string {
    if (key.startsWith('http://') || key.startsWith('https://')) {
      return key;
    }
    const cloudfrontUrl = process.env.AWS_CLOUDFRONT_URL || '';
    const bucketName = process.env.S3_BUCKET_NAME || '';
    const region = process.env.AWS_REGION || 'ap-south-1';

    if (cloudfrontUrl) {
      return `https://${cloudfrontUrl}/${key}`;
    }
    return `https://${bucketName}.s3.${region}.amazonaws.com/${key}`;
  }

  /** The collection currently holding a given sort order, if any. */
  async findBySortOrder(sortOrder: number, excludeId?: string) {
    const [row] = await this.db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.sortOrder, sortOrder))
      .limit(10);
    return row && row.id !== excludeId ? row : null;
  }

  async slugExists(slug: string, excludeId?: string) {
    const [row] = await this.db
      .select({ id: schema.collections.id })
      .from(schema.collections)
      .where(eq(schema.collections.slug, slug))
      .limit(1);
    return !!row && row.id !== excludeId;
  }

  /** Public: active collections with a product count and a cover image
   *  (the primary image of the first active product in the collection). */
  async findActive() {
    const collections = await this.db
      .select()
      .from(schema.collections)
      .where(eq(schema.collections.isActive, true))
      .orderBy(asc(schema.collections.sortOrder), asc(schema.collections.createdAt));

    if (collections.length === 0) return [];

    const rows = await this.db
      .select({
        collectionId: schema.collectionProducts.collectionId,
        productId: schema.collectionProducts.productId,
        imageKey: schema.productImages.imageKey,
      })
      .from(schema.collectionProducts)
      .innerJoin(schema.products, eq(schema.collectionProducts.productId, schema.products.id))
      .leftJoin(
        schema.productImages,
        and(
          eq(schema.productImages.productId, schema.products.id),
          eq(schema.productImages.isPrimary, true),
        ),
      )
      .where(
        and(
          inArray(schema.collectionProducts.collectionId, collections.map((c) => c.id)),
          eq(schema.products.status, 'active' as any),
        ),
      )
      .orderBy(asc(schema.collectionProducts.sortOrder));

    const counts = new Map<string, Set<string>>();
    const covers = new Map<string, string | null>();
    for (const row of rows) {
      if (!counts.has(row.collectionId)) counts.set(row.collectionId, new Set());
      counts.get(row.collectionId)!.add(row.productId);
      if (!covers.has(row.collectionId)) {
        covers.set(row.collectionId, row.imageKey ?? null);
      }
    }

    return collections.map((collection) => ({
      ...collection,
      productsCount: counts.get(collection.id)?.size ?? 0,
      coverImageKey:
        collection.imageKey ?? covers.get(collection.id) ?? null,
    }));
  }

  /** Public: one active collection with its full products (storefront shape). */
  async findActiveBySlug(slug: string) {
    const [collection] = await this.db
      .select()
      .from(schema.collections)
      .where(
        and(
          eq(schema.collections.slug, slug),
          eq(schema.collections.isActive, true),
        ),
      );

    if (!collection) return null;

    const rows = await this.db
      .select()
      .from(schema.collectionProducts)
      .innerJoin(schema.products, eq(schema.collectionProducts.productId, schema.products.id))
      .leftJoin(schema.categories, eq(schema.products.categoryId, schema.categories.id))
      .leftJoin(schema.subcategories, eq(schema.products.subcategoryId, schema.subcategories.id))
      .leftJoin(schema.brands, eq(schema.products.brandId, schema.brands.id))
      .where(
        and(
          eq(schema.collectionProducts.collectionId, collection.id),
          eq(schema.products.status, 'active' as any),
        ),
      )
      .orderBy(asc(schema.collectionProducts.sortOrder), asc(schema.products.name));

    const productIds = rows.map((row) => row.products.id).filter((id): id is string => id !== null);

    if (productIds.length === 0) {
      return { ...collection, products: [] };
    }

    const [allVariants, allImages, allSeoMetas] = await Promise.all([
      this.db
        .select()
        .from(schema.productVariants)
        .where(inArray(schema.productVariants.productId, productIds))
        .orderBy(schema.productVariants.sortOrder),
      this.db
        .select()
        .from(schema.productImages)
        .where(inArray(schema.productImages.productId, productIds))
        .orderBy(schema.productImages.sortOrder),
      this.db
        .select()
        .from(schema.seoMetas)
        .where(inArray(schema.seoMetas.productId, productIds)),
    ]);

    const variantIds = allVariants.map((v) => v.id);

    const allAttributes = variantIds.length > 0
      ? await this.db
          .select()
          .from(schema.variantAttributes)
          .where(inArray(schema.variantAttributes.variantId, variantIds))
          .orderBy(schema.variantAttributes.sortOrder)
      : [];

    const variantsByProduct = new Map<string, typeof allVariants>();
    const imagesByProduct = new Map<string, typeof allImages>();
    const seoMetaByProduct = new Map<string, typeof allSeoMetas>();
    const attributesByVariant = new Map<string, typeof allAttributes>();

    for (const variant of allVariants) {
      const list = variantsByProduct.get(variant.productId) || [];
      list.push(variant);
      variantsByProduct.set(variant.productId, list);
    }
    for (const image of allImages) {
      if (!image.productId) continue;
      const list = imagesByProduct.get(image.productId) || [];
      list.push(image);
      imagesByProduct.set(image.productId, list);
    }
    for (const seo of allSeoMetas) {
      if (!seo.productId) continue;
      seoMetaByProduct.set(seo.productId, [seo]);
    }
    for (const attr of allAttributes) {
      const list = attributesByVariant.get(attr.variantId) || [];
      list.push(attr);
      attributesByVariant.set(attr.variantId, list);
    }

    const products = rows.map((row) => {
      const productId = row.products.id;
      const variants = (variantsByProduct.get(productId) || []).map((v) => ({
        ...v,
        attributes: attributesByVariant.get(v.id) || [],
      }));

      return {
        ...row.products,
        category: row.categories,
        subcategory: row.subcategories,
        brand: row.brands,
        seoMeta: seoMetaByProduct.get(productId)?.[0] || null,
        variants,
        images: (imagesByProduct.get(productId) || []).map((img) => ({
          ...img,
          url: this.buildImageUrl(img.imageKey),
        })),
      };
    });

    return { ...collection, products };
  }

  async update(id: string, data: Partial<typeof schema.collections.$inferInsert>) {
    const [collection] = await this.db
      .update(schema.collections)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(schema.collections.id, id))
      .returning();

    return collection;
  }

  async updateWithProducts(
    id: string,
    data: Partial<typeof schema.collections.$inferInsert>,
    productIds?: string[],
    swap?: { otherId: string; otherSortOrder: number } | null,
  ) {
    return this.db.transaction(async (tx) => {
      // Sort-order swap: the collection that held the target position takes
      // this collection's old position, so the order stays a clean sequence.
      if (swap) {
        await tx
          .update(schema.collections)
          .set({ sortOrder: swap.otherSortOrder, updatedAt: new Date() })
          .where(eq(schema.collections.id, swap.otherId));
      }

      const [collection] = await tx
        .update(schema.collections)
        .set({ ...data, updatedAt: new Date() })
        .where(eq(schema.collections.id, id))
        .returning();

      if (productIds !== undefined) {
        await tx
          .delete(schema.collectionProducts)
          .where(eq(schema.collectionProducts.collectionId, id));

        if (productIds.length > 0) {
          await tx.insert(schema.collectionProducts).values(
            productIds.map((productId, index) => ({
              collectionId: id,
              productId,
              sortOrder: index,
            })),
          );
        }
      }

      return collection;
    });
  }

  async delete(id: string) {
    await this.db
      .delete(schema.collections)
      .where(eq(schema.collections.id, id));
  }

  async addProducts(collectionId: string, productIds: string[]) {
    if (productIds.length === 0) return;

    const existing = await this.db
      .select({ productId: schema.collectionProducts.productId, sortOrder: schema.collectionProducts.sortOrder })
      .from(schema.collectionProducts)
      .where(eq(schema.collectionProducts.collectionId, collectionId));

    const existingIds = new Set(existing.map((row) => row.productId));
    const nextSort = existing.reduce((max, row) => Math.max(max, row.sortOrder), -1) + 1;

    const toAdd = productIds.filter((productId) => !existingIds.has(productId));
    if (toAdd.length === 0) return;

    await this.db.insert(schema.collectionProducts).values(
      toAdd.map((productId, index) => ({
        collectionId,
        productId,
        sortOrder: nextSort + index,
      })),
    );
  }

  async removeProduct(collectionId: string, productId: string) {
    const deleted = await this.db
      .delete(schema.collectionProducts)
      .where(
        and(
          eq(schema.collectionProducts.collectionId, collectionId),
          eq(schema.collectionProducts.productId, productId),
        ),
      )
      .returning();
    return deleted[0] || null;
  }
}
