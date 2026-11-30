import { Controller, Get, Header, NotFoundException, Query, Res } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { PublishStatus, RedirectType } from '@prisma/client';
import { Response } from 'express';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('public/seo')
@Public()
@Controller()
export class PublicSeoController {
  constructor(private readonly prisma: PrismaService) {}

  private siteUrl() {
    return (process.env.SITE_URL ?? process.env.PUBLIC_SITE_URL ?? 'http://localhost:5174').replace(
      /\/$/,
      '',
    );
  }

  @Get('seo/robots.txt')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  async robots(@Res() res: Response) {
    const global = await this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'global', entityId: '' } },
    });
    const extra = (global?.extra as Record<string, unknown> | null) ?? {};
    const custom = typeof extra.robotsTxt === 'string' ? extra.robotsTxt : null;
    if (custom) {
      res.send(custom);
      return;
    }
    const disallowAll = global?.noindex === true;
    const apiPublic = (process.env.API_PUBLIC_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    const body = [
      'User-agent: *',
      disallowAll ? 'Disallow: /' : 'Allow: /',
      `Sitemap: ${apiPublic}/api/v1/seo/sitemap.xml`,
      '',
    ].join('\n');
    res.send(body);
  }

  @Get('seo/sitemap.xml')
  @Header('Content-Type', 'application/xml; charset=utf-8')
  async sitemap(@Res() res: Response) {
    const site = this.siteUrl();
    const pages = await this.prisma.page.findMany({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
      orderBy: { path: 'asc' },
      select: { id: true, path: true, updatedAt: true, publishedAt: true },
    });
    const pageSeo = await this.prisma.seoMeta.findMany({
      where: {
        entityType: 'page',
        entityId: { in: pages.map((p) => p.id) },
      },
      select: { entityId: true, noindex: true },
    });
    const pageNoindex = new Set(pageSeo.filter((s) => s.noindex).map((s) => s.entityId));

    const entries = await this.prisma.contentEntry.findMany({
      where: { deletedAt: null, status: PublishStatus.PUBLISHED },
      include: { contentType: { select: { key: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    const entrySeo = await this.prisma.seoMeta.findMany({
      where: {
        entityType: 'entry',
        entityId: { in: entries.map((e) => e.id) },
      },
      select: { entityId: true, noindex: true },
    });
    const entryNoindex = new Set(entrySeo.filter((s) => s.noindex).map((s) => s.entityId));

    const urls: Array<{ loc: string; lastmod: string }> = [];
    for (const page of pages) {
      if (pageNoindex.has(page.id)) continue;
      urls.push({
        loc: `${site}${page.path === '/' ? '/' : page.path}`,
        lastmod: (page.publishedAt ?? page.updatedAt).toISOString(),
      });
    }
    for (const entry of entries) {
      if (entryNoindex.has(entry.id)) continue;
      urls.push({
        loc: `${site}/${entry.contentType.key}/${entry.slug}`,
        lastmod: (entry.publishedAt ?? entry.updatedAt).toISOString(),
      });
    }

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls.map(
        (u) => `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`,
      ),
      '</urlset>',
      '',
    ].join('\n');
    res.send(xml);
  }

  @Get('redirects/match')
  async matchRedirect(@Query('path') path?: string) {
    if (!path) throw new NotFoundException('path required');
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const redirect = await this.prisma.redirect.findFirst({
      where: { fromPath: normalized, isActive: true },
    });
    if (!redirect) throw new NotFoundException('No redirect');
    return {
      fromPath: redirect.fromPath,
      toPath: redirect.toPath,
      type: redirect.type,
      statusCode: redirect.type === RedirectType.PERMANENT ? 301 : 302,
      isActive: redirect.isActive,
    };
  }
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
