import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { DB_CONNECTION } from '../../db/db.module';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from '../../db/schema';
import { eq } from 'drizzle-orm';
import { UpdateCompanyProfileDto } from './dto/update-company-profile.dto';

@Injectable()
export class CompanyProfileService {
  private readonly logger = new Logger(CompanyProfileService.name);

  constructor(
    @Inject(DB_CONNECTION)
    private readonly db: NodePgDatabase<typeof schema>,
  ) {}

  async findOne() {
    const [profile] = await this.db
      .select()
      .from(schema.companyProfiles)
      .limit(1);

    return profile || null;
  }

  // Same normalisation as the product size guide: keep rows with a size
  // label and at least one valid range; inverted ranges are dropped.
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

  async create(dto: UpdateCompanyProfileDto) {
    const [profile] = await this.db
      .insert(schema.companyProfiles)
      .values({
        companyName: dto.companyName || 'My Company',
        ...dto,
        sizeGuide: this.sanitizeSizeGuide((dto as any).sizeGuide),
        sizeGuideImageUrl: (dto as any).sizeGuideImageUrl ? (dto as any).sizeGuideImageUrl : null,
      })
      .returning();

    return profile;
  }

  async update(dto: UpdateCompanyProfileDto) {
    const [existing] = await this.db
      .select()
      .from(schema.companyProfiles)
      .limit(1);

    if (!existing) {
      throw new NotFoundException('Company profile not found');
    }

    await this.db
      .update(schema.companyProfiles)
      .set({
        ...dto,
        ...((dto as any).sizeGuide !== undefined
          ? { sizeGuide: this.sanitizeSizeGuide((dto as any).sizeGuide) }
          : {}),
        ...((dto as any).sizeGuideImageUrl !== undefined
          ? { sizeGuideImageUrl: (dto as any).sizeGuideImageUrl ? (dto as any).sizeGuideImageUrl : null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(schema.companyProfiles.id, existing.id));

    return this.findOne();
  }
}
