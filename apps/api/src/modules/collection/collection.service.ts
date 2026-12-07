import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { CollectionRepository } from './collection.repository';
import { CreateCollectionDto } from './dto/create-collection.dto';
import { UpdateCollectionDto } from './dto/update-collection.dto';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

@Injectable()
export class CollectionService {
  constructor(private readonly repository: CollectionRepository) {}

  async create(dto: CreateCollectionDto) {
    const slug = dto.slug ? slugify(dto.slug) : slugify(dto.name);

    if (await this.repository.slugExists(slug)) {
      throw new ConflictException(`A collection with slug "${slug}" already exists`);
    }

    const collection = await this.repository.create(
      {
        name: dto.name,
        slug,
        isActive: dto.isActive ?? true,
        imageKey: dto.imageKey || null,
      },
      dto.productIds || [],
    );

    return this.findById(collection.id);
  }

  async findAll(page?: number, limit?: number, search?: string) {
    return this.repository.findAll(page, limit, search);
  }

  async findActive() {
    return this.repository.findActive();
  }

  async findActiveBySlug(slug: string) {
    const collection = await this.repository.findActiveBySlug(slug);
    if (!collection) {
      throw new NotFoundException(`Collection with slug "${slug}" not found`);
    }
    return collection;
  }

  async findById(id: string) {
    const collection = await this.repository.findById(id);
    if (!collection) {
      throw new NotFoundException(`Collection with id "${id}" not found`);
    }
    return collection;
  }

  async update(id: string, dto: UpdateCollectionDto) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Collection with id "${id}" not found`);
    }

    const updateData: Record<string, any> = {};
    if (dto.name !== undefined) updateData.name = dto.name;
    if (dto.slug !== undefined) updateData.slug = slugify(dto.slug);
    if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
    if (dto.sortOrder !== undefined) updateData.sortOrder = dto.sortOrder;
    if (dto.imageKey !== undefined) updateData.imageKey = dto.imageKey || null;

    if (updateData.slug && updateData.slug !== existing.slug) {
      if (await this.repository.slugExists(updateData.slug, id)) {
        throw new ConflictException(`A collection with slug "${updateData.slug}" already exists`);
      }
    }

    // Moving to a sort order another collection holds swaps the two.
    let swap: { otherId: string; otherSortOrder: number } | null = null;
    if (dto.sortOrder !== undefined && dto.sortOrder !== existing.sortOrder) {
      const other = await this.repository.findBySortOrder(dto.sortOrder, id);
      if (other) {
        swap = { otherId: other.id, otherSortOrder: existing.sortOrder };
      }
    }

    await this.repository.updateWithProducts(id, updateData, dto.productIds, swap);

    return this.findById(id);
  }

  async delete(id: string) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Collection with id "${id}" not found`);
    }
    return this.repository.delete(id);
  }

  async addProducts(id: string, productIds: string[]) {
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new NotFoundException(`Collection with id "${id}" not found`);
    }
    await this.repository.addProducts(id, productIds);
    return this.findById(id);
  }

  async removeProduct(id: string, productId: string) {
    const removed = await this.repository.removeProduct(id, productId);
    if (!removed) {
      throw new NotFoundException(`Product "${productId}" is not in collection "${id}"`);
    }
    return { message: 'Product removed from collection' };
  }
}
