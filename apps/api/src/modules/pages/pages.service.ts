import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BlockEntityType, Prisma, PublishStatus } from '@prisma/client';
import { createHmac, randomBytes } from 'crypto';
import { buildPaginated, parseSort } from '../../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePageDto,
  ListPagesQueryDto,
  SchedulePageDto,
  SeoInputDto,
  UpdatePageDto,
} from './dto/page.dto';

@Injectable()
export class PagesService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeSlug(slug: string) {
    return slug.trim().toLowerCase();
  }

  private joinPath(parentPath: string | null, slug: string) {
    if (!slug) return '/';
    if (!parentPath || parentPath === '/') return `/${slug}`;
    return `${parentPath.replace(/\/$/, '')}/${slug}`;
  }

  private async assertUniquePath(path: string, excludeId?: string) {
    const existing = await this.prisma.page.findFirst({
      where: {
        path,
        deletedAt: null,
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
    if (existing) throw new ConflictException(`Path already exists: ${path}`);
  }

  private async upsertSeo(entityId: string, seo?: SeoInputDto) {
    if (!seo) return;
    await this.prisma.seoMeta.upsert({
      where: { entityType_entityId: { entityType: 'page', entityId } },
      update: {
        metaTitle: seo.metaTitle,
        metaDescription: seo.metaDescription,
        ogImageId: seo.ogImageId,
        canonicalUrl: seo.canonicalUrl,
        noindex: seo.noindex ?? false,
        extra: seo.extra as Prisma.InputJsonValue | undefined,
      },
      create: {
        entityType: 'page',
        entityId,
        metaTitle: seo.metaTitle,
        metaDescription: seo.metaDescription,
        ogImageId: seo.ogImageId,
        canonicalUrl: seo.canonicalUrl,
        noindex: seo.noindex ?? false,
        extra: seo.extra as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async getSeo(entityId: string) {
    return this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'page', entityId } },
    });
  }

  async getBlocks(pageId: string) {
    return this.prisma.block.findMany({
      where: { entityType: BlockEntityType.PAGE, entityId: pageId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async list(query: ListPagesQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const { field, direction } = parseSort(query.sort);
    const allowed = new Set(['title', 'slug', 'path', 'status', 'sortOrder', 'updatedAt', 'createdAt']);
    const orderField = allowed.has(field) ? field : 'updatedAt';

    const where: Prisma.PageWhereInput = { deletedAt: null };
    if (query.status) where.status = query.status;
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { slug: { contains: query.q, mode: 'insensitive' } },
        { path: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    if (query.parentId === 'null') where.parentId = null;
    else if (query.parentId) where.parentId = query.parentId;

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.page.count({ where }),
      this.prisma.page.findMany({
        where,
        orderBy: { [orderField]: direction },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return buildPaginated(rows, total, page, pageSize);
  }

  async getById(id: string) {
    const page = await this.prisma.page.findFirst({ where: { id, deletedAt: null } });
    if (!page) throw new NotFoundException('Page not found');
    const [blocks, seo] = await Promise.all([this.getBlocks(id), this.getSeo(id)]);
    return { ...page, blocks, seo };
  }

  async create(dto: CreatePageDto, userId: string) {
    const slug = this.normalizeSlug(dto.slug);
    let parentPath: string | null = null;
    if (dto.parentId) {
      const parent = await this.prisma.page.findFirst({
        where: { id: dto.parentId, deletedAt: null },
      });
      if (!parent) throw new BadRequestException('Parent page not found');
      parentPath = parent.path;
    }
    const path = this.joinPath(parentPath, slug);
    await this.assertUniquePath(path);

    const page = await this.prisma.page.create({
      data: {
        title: dto.title,
        slug,
        path,
        parentId: dto.parentId ?? null,
        status: dto.status ?? PublishStatus.DRAFT,
        templateKey: dto.templateKey,
        sortOrder: dto.sortOrder ?? 0,
        createdById: userId,
        updatedById: userId,
        publishedAt: dto.status === PublishStatus.PUBLISHED ? new Date() : null,
      },
    });

    await this.upsertSeo(page.id, dto.seo);
    return this.getById(page.id);
  }

  async update(id: string, dto: UpdatePageDto, userId: string) {
    const page = await this.prisma.page.findFirst({ where: { id, deletedAt: null } });
    if (!page) throw new NotFoundException('Page not found');

    const slug = dto.slug !== undefined ? this.normalizeSlug(dto.slug) : page.slug;
    const parentId = dto.parentId !== undefined ? dto.parentId : page.parentId;

    let parentPath: string | null = null;
    if (parentId) {
      if (parentId === id) throw new BadRequestException('Page cannot be its own parent');
      const parent = await this.prisma.page.findFirst({
        where: { id: parentId, deletedAt: null },
      });
      if (!parent) throw new BadRequestException('Parent page not found');
      parentPath = parent.path;
    }

    const path = this.joinPath(parentPath, slug);
    await this.assertUniquePath(path, id);

    const oldPath = page.path;
    await this.prisma.$transaction(async (tx) => {
      await tx.page.update({
        where: { id },
        data: {
          title: dto.title ?? page.title,
          slug,
          path,
          parentId: parentId ?? null,
          templateKey: dto.templateKey !== undefined ? dto.templateKey : page.templateKey,
          sortOrder: dto.sortOrder ?? page.sortOrder,
          status: dto.status ?? page.status,
          updatedById: userId,
          ...(dto.status === PublishStatus.PUBLISHED && !page.publishedAt
            ? { publishedAt: new Date() }
            : {}),
        },
      });

      if (oldPath !== path && oldPath !== '/') {
        const descendants = await tx.page.findMany({
          where: { path: { startsWith: `${oldPath}/` }, deletedAt: null },
        });
        for (const d of descendants) {
          const newDescPath = `${path}${d.path.slice(oldPath.length)}`;
          await tx.page.update({ where: { id: d.id }, data: { path: newDescPath } });
        }
      }
    });

    if (dto.seo) await this.upsertSeo(id, dto.seo);
    return this.getById(id);
  }

  async softDelete(id: string) {
    const page = await this.prisma.page.findFirst({ where: { id, deletedAt: null } });
    if (!page) throw new NotFoundException('Page not found');
    await this.prisma.page.update({
      where: { id },
      data: { deletedAt: new Date(), status: PublishStatus.ARCHIVED },
    });
    return { ok: true };
  }

  async publish(id: string, userId: string) {
    const page = await this.getById(id);
    const snapshot = {
      page: {
        id: page.id,
        title: page.title,
        slug: page.slug,
        path: page.path,
        templateKey: page.templateKey,
      },
      blocks: page.blocks,
      seo: page.seo,
    };

    await this.prisma.$transaction([
      this.prisma.page.update({
        where: { id },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          scheduledAt: null,
          updatedById: userId,
        },
      }),
      this.prisma.revision.create({
        data: {
          entityType: 'page',
          entityId: id,
          snapshot,
          label: 'publish',
          createdById: userId,
        },
      }),
    ]);

    return this.getById(id);
  }

  async schedule(id: string, dto: SchedulePageDto, userId: string) {
    const page = await this.prisma.page.findFirst({ where: { id, deletedAt: null } });
    if (!page) throw new NotFoundException('Page not found');
    const scheduledAt = new Date(dto.scheduledAt);
    if (scheduledAt <= new Date()) {
      throw new BadRequestException('scheduledAt must be in the future');
    }
    await this.prisma.page.update({
      where: { id },
      data: {
        status: PublishStatus.SCHEDULED,
        scheduledAt,
        updatedById: userId,
      },
    });
    return this.getById(id);
  }

  async duplicate(id: string, userId: string) {
    const source = await this.getById(id);
    const baseSlug = `${source.slug || 'page'}-copy`;
    let slug = baseSlug;
    let n = 1;
    let path = this.joinPath(
      source.parentId
        ? (await this.prisma.page.findUnique({ where: { id: source.parentId } }))?.path ?? null
        : null,
      slug,
    );
    while (await this.prisma.page.findFirst({ where: { path, deletedAt: null } })) {
      slug = `${baseSlug}-${n++}`;
      path = this.joinPath(
        source.parentId
          ? (await this.prisma.page.findUnique({ where: { id: source.parentId } }))?.path ?? null
          : null,
        slug,
      );
    }

    const page = await this.prisma.page.create({
      data: {
        title: `${source.title} (copy)`,
        slug,
        path,
        parentId: source.parentId,
        status: PublishStatus.DRAFT,
        templateKey: source.templateKey,
        sortOrder: source.sortOrder,
        createdById: userId,
        updatedById: userId,
      },
    });

    if (source.blocks.length) {
      await this.prisma.block.createMany({
        data: source.blocks.map((b) => ({
          entityType: BlockEntityType.PAGE,
          entityId: page.id,
          type: b.type,
          data: b.data as Prisma.InputJsonValue,
          sortOrder: b.sortOrder,
          isVisible: b.isVisible,
        })),
      });
    }

    if (source.seo) {
      await this.upsertSeo(page.id, {
        metaTitle: source.seo.metaTitle ?? undefined,
        metaDescription: source.seo.metaDescription ?? undefined,
        ogImageId: source.seo.ogImageId ?? undefined,
        canonicalUrl: source.seo.canonicalUrl ?? undefined,
        noindex: source.seo.noindex,
        extra: (source.seo.extra as Record<string, unknown>) ?? undefined,
      });
    }

    return this.getById(page.id);
  }

  createPreviewToken(pageId: string) {
    const secret = process.env.JWT_ACCESS_SECRET ?? 'dev';
    const nonce = randomBytes(8).toString('hex');
    const exp = Math.floor(Date.now() / 1000) + 60 * 60; // 1h
    const payload = `${pageId}.${exp}.${nonce}`;
    const sig = createHmac('sha256', secret).update(payload).digest('hex');
    return { previewToken: `${payload}.${sig}`, expiresAt: new Date(exp * 1000).toISOString() };
  }

  verifyPreviewToken(pageId: string, token: string): boolean {
    try {
      const secret = process.env.JWT_ACCESS_SECRET ?? 'dev';
      const parts = token.split('.');
      if (parts.length !== 4) return false;
      const [id, expStr, nonce, sig] = parts;
      if (id !== pageId) return false;
      const exp = Number(expStr);
      if (!exp || exp * 1000 < Date.now()) return false;
      const payload = `${id}.${expStr}.${nonce}`;
      const expected = createHmac('sha256', secret).update(payload).digest('hex');
      return expected === sig;
    } catch {
      return false;
    }
  }
}
