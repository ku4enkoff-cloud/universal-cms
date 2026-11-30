import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { BlockEntityType, Prisma, PublishStatus } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { buildPaginated, parseSort } from '../../common/dto/pagination.dto';
import { PagesService } from '../pages/pages.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';

@ApiTags('public')
@Public()
@Controller()
export class PublicController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pages: PagesService,
    private readonly settings: SettingsService,
  ) {}

  private mapStatus(status: PublishStatus) {
    return status.toLowerCase();
  }

  private mediaPublicUrl(storageKey: string) {
    const apiBase = (process.env.API_PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    const root = process.env.MEDIA_PUBLIC_BASE ?? `${apiBase}/uploads`;
    return `${root.replace(/\/$/, '')}/${storageKey}`;
  }

  private async resolveMedia(id?: string | null) {
    if (!id) return null;
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, deletedAt: null },
    });
    if (!asset) return null;
    return {
      id: asset.id,
      url: this.mediaPublicUrl(asset.storageKey),
      alt: asset.alt,
      mimeType: asset.mimeType,
      width: asset.width,
      height: asset.height,
    };
  }

  private async pageDto(pageId: string) {
    const page = await this.pages.getById(pageId);
    const ogImage = await this.resolveMedia(page.seo?.ogImageId);
    const global = await this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'global', entityId: '' } },
    });
    const globalExtra = (global?.extra as Record<string, unknown> | null) ?? {};
    return {
      id: page.id,
      title: page.title,
      slug: page.slug,
      path: page.path,
      status: this.mapStatus(page.status),
      publishedAt: page.publishedAt,
      templateKey: page.templateKey,
      seo: {
        metaTitle: page.seo?.metaTitle ?? global?.metaTitle ?? page.title,
        metaDescription: page.seo?.metaDescription ?? global?.metaDescription ?? null,
        ogImageId: page.seo?.ogImageId ?? null,
        ogImage,
        canonicalUrl: page.seo?.canonicalUrl ?? null,
        noindex: page.seo?.noindex ?? global?.noindex ?? false,
        verification: {
          googleSiteVerification:
            (globalExtra.googleSiteVerification as string | undefined) ?? null,
          yandexVerification: (globalExtra.yandexVerification as string | undefined) ?? null,
        },
        extra: page.seo?.extra ?? null,
      },
      blocks: page.blocks
        .filter((b) => b.isVisible)
        .map((b) => ({
          id: b.id,
          type: b.type,
          sortOrder: b.sortOrder,
          data: b.data,
        })),
    };
  }

  @Get('pages')
  async listPages(
    @Query('tree') tree?: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
  ) {
    const where = {
      deletedAt: null,
      status: PublishStatus.PUBLISHED,
    };

    if (tree === '1') {
      const all = await this.prisma.page.findMany({
        where,
        orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
        select: {
          id: true,
          parentId: true,
          title: true,
          slug: true,
          path: true,
          sortOrder: true,
        },
      });
      return { data: all };
    }

    const p = Math.max(1, Number(page) || 1);
    const ps = Math.min(100, Math.max(1, Number(pageSize) || 20));
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.page.count({ where }),
      this.prisma.page.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (p - 1) * ps,
        take: ps,
        select: {
          id: true,
          title: true,
          slug: true,
          path: true,
          publishedAt: true,
          templateKey: true,
        },
      }),
    ]);
    return buildPaginated(rows, total, p, ps);
  }

  @Get('pages/by-id/:id')
  async pageById(@Param('id') id: string) {
    const page = await this.prisma.page.findFirst({
      where: { id, deletedAt: null, status: PublishStatus.PUBLISHED },
    });
    if (!page) throw new NotFoundException('Page not found');
    return this.pageDto(page.id);
  }

  /**
   * Catch-all page by path. Registered as pages/* via middleware-style route.
   * Nest path: pages/*path — use a wildcard param.
   */
  @Get('pages/*path')
  async pageByPath(@Param('path') pathParam: string, @Req() req: Request) {
    // Nest may pass path with or without leading slash depending on version
    const raw = pathParam ?? '';
    const path = raw.startsWith('/') ? raw : `/${raw}`;
    const normalized = path === '/' ? '/' : path.replace(/\/$/, '') || '/';

    const page = await this.prisma.page.findFirst({
      where: {
        path: normalized,
        deletedAt: null,
        status: PublishStatus.PUBLISHED,
      },
    });
    if (!page) throw new NotFoundException(`Page not found: ${normalized}`);
    // silence unused
    void req;
    return this.pageDto(page.id);
  }

  @Get('content/:type')
  async listContent(
    @Param('type') typeKey: string,
    @Query('page') page = '1',
    @Query('pageSize') pageSize = '20',
    @Query('sort') sort = '-publishedAt',
  ) {
    const type = await this.prisma.contentType.findUnique({ where: { key: typeKey } });
    if (!type) throw new NotFoundException('Content type not found');

    const p = Math.max(1, Number(page) || 1);
    const ps = Math.min(100, Math.max(1, Number(pageSize) || 20));
    const { field, direction } = parseSort(sort);
    const allowed = new Set(['title', 'slug', 'publishedAt', 'updatedAt', 'sortOrder']);
    const orderField = allowed.has(field) ? field : 'publishedAt';

    const where = {
      contentTypeId: type.id,
      deletedAt: null,
      status: PublishStatus.PUBLISHED,
    };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.contentEntry.count({ where }),
      this.prisma.contentEntry.findMany({
        where,
        orderBy: { [orderField]: direction },
        skip: (p - 1) * ps,
        take: ps,
      }),
    ]);

    return buildPaginated(rows, total, p, ps);
  }

  @Get('content/:type/:slug')
  async getContent(@Param('type') typeKey: string, @Param('slug') slug: string) {
    const type = await this.prisma.contentType.findUnique({ where: { key: typeKey } });
    if (!type) throw new NotFoundException('Content type not found');

    const entry = await this.prisma.contentEntry.findFirst({
      where: {
        contentTypeId: type.id,
        slug,
        deletedAt: null,
        status: PublishStatus.PUBLISHED,
      },
    });
    if (!entry) throw new NotFoundException('Entry not found');

    const blocks = await this.prisma.block.findMany({
      where: {
        entityType: BlockEntityType.ENTRY,
        entityId: entry.id,
        isVisible: true,
      },
      orderBy: { sortOrder: 'asc' },
    });
    const seo = await this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'entry', entityId: entry.id } },
    });

    return {
      ...entry,
      status: this.mapStatus(entry.status),
      blocks: blocks.map((b) => ({
        id: b.id,
        type: b.type,
        sortOrder: b.sortOrder,
        data: b.data,
      })),
      seo,
      contentType: { key: type.key, name: type.name },
    };
  }

  @Get('menus/:location')
  async getMenu(@Param('location') location: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { key: location },
      include: {
        items: {
          where: { isVisible: true },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  @Get('settings')
  listSettings(@Query('group') group?: string) {
    return this.settings.listPublic(group);
  }

  @Get('settings/:key')
  async getSetting(@Param('key') key: string) {
    const setting = await this.settings.get(key);
    const publicGroups = new Set(['site', 'contacts', 'social']);
    if (!publicGroups.has(setting.group)) {
      throw new NotFoundException('Setting not found');
    }
    return setting;
  }

  @Get('preview/pages/*path')
  async previewPage(
    @Param('path') pathParam: string,
    @Query('previewToken') previewToken?: string,
  ) {
    const raw = pathParam ?? '';
    const path = raw.startsWith('/') ? raw : `/${raw}`;
    const normalized = path === '/' ? '/' : path.replace(/\/$/, '') || '/';

    const page = await this.prisma.page.findFirst({
      where: { path: normalized, deletedAt: null },
    });
    if (!page) throw new NotFoundException('Page not found');
    if (!previewToken || !this.pages.verifyPreviewToken(page.id, previewToken)) {
      throw new NotFoundException('Invalid or missing preview token');
    }
    return this.pageDto(page.id);
  }

  @Get('forms/:slug')
  async getForm(@Param('slug') slug: string) {
    const form = await this.prisma.form.findUnique({
      where: { slug },
      include: { fields: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!form || !form.isActive) throw new NotFoundException('Form not found');
    return {
      id: form.id,
      slug: form.slug,
      name: form.name,
      successMessage: form.successMessage,
      fields: form.fields.map((f) => ({
        key: f.key,
        label: f.label,
        fieldType: f.fieldType,
        options: f.options,
        validation: f.validation,
        sortOrder: f.sortOrder,
        isRequired: f.isRequired,
      })),
    };
  }

  @Post('forms/:slug/submit')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async submitForm(
    @Param('slug') slug: string,
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
  ) {
    const form = await this.prisma.form.findUnique({
      where: { slug },
      include: { fields: true },
    });
    if (!form || !form.isActive) throw new NotFoundException('Form not found');
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Invalid payload');
    }
    const submission = await this.prisma.formSubmission.create({
      data: {
        formId: form.id,
        payload: body as Prisma.InputJsonValue,
        meta: {
          ip: req.ip,
          ua: req.headers['user-agent'] ?? null,
        },
        status: 'new',
      },
    });
    return {
      ok: true,
      id: submission.id,
      successMessage: form.successMessage ?? 'Thank you',
    };
  }
}
