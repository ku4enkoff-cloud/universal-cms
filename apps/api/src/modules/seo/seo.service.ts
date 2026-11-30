import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRedirectDto, UpdateRedirectDto, UpsertSeoDto } from './dto/seo.dto';

@Injectable()
export class SeoService {
  constructor(private readonly prisma: PrismaService) {}

  getGlobal() {
    return this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'global', entityId: '' } },
    });
  }

  async patchGlobal(dto: UpsertSeoDto) {
    return this.prisma.seoMeta.upsert({
      where: { entityType_entityId: { entityType: 'global', entityId: '' } },
      update: {
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        ogImageId: dto.ogImageId ?? undefined,
        canonicalUrl: dto.canonicalUrl,
        noindex: dto.noindex ?? false,
        extra: dto.extra as Prisma.InputJsonValue | undefined,
      },
      create: {
        entityType: 'global',
        entityId: '',
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        ogImageId: dto.ogImageId ?? undefined,
        canonicalUrl: dto.canonicalUrl,
        noindex: dto.noindex ?? false,
        extra: dto.extra as Prisma.InputJsonValue | undefined,
      },
    });
  }

  getEntity(entityType: string, entityId: string) {
    return this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType, entityId } },
    });
  }

  upsertEntity(entityType: string, entityId: string, dto: UpsertSeoDto) {
    return this.prisma.seoMeta.upsert({
      where: { entityType_entityId: { entityType, entityId } },
      update: {
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        ogImageId: dto.ogImageId ?? undefined,
        canonicalUrl: dto.canonicalUrl,
        noindex: dto.noindex ?? false,
        extra: dto.extra as Prisma.InputJsonValue | undefined,
      },
      create: {
        entityType,
        entityId,
        metaTitle: dto.metaTitle,
        metaDescription: dto.metaDescription,
        ogImageId: dto.ogImageId ?? undefined,
        canonicalUrl: dto.canonicalUrl,
        noindex: dto.noindex ?? false,
        extra: dto.extra as Prisma.InputJsonValue | undefined,
      },
    });
  }

  listRedirects() {
    return this.prisma.redirect.findMany({ orderBy: { fromPath: 'asc' } });
  }

  async createRedirect(dto: CreateRedirectDto) {
    try {
      return await this.prisma.redirect.create({
        data: {
          fromPath: dto.fromPath,
          toPath: dto.toPath,
          type: dto.type,
          isActive: dto.isActive ?? true,
        },
      });
    } catch {
      throw new ConflictException('fromPath already exists');
    }
  }

  async updateRedirect(id: string, dto: UpdateRedirectDto) {
    const existing = await this.prisma.redirect.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Redirect not found');
    try {
      return await this.prisma.redirect.update({ where: { id }, data: dto });
    } catch {
      throw new ConflictException('fromPath already exists');
    }
  }

  async deleteRedirect(id: string) {
    const existing = await this.prisma.redirect.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Redirect not found');
    await this.prisma.redirect.delete({ where: { id } });
    return { ok: true };
  }
}
