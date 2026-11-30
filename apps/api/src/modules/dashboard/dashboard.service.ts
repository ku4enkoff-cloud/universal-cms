import { Injectable } from '@nestjs/common';
import { PublishStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [
      pages,
      publishedPages,
      drafts,
      users,
      media,
      forms,
      submissions,
      contentTypes,
      entries,
      menus,
    ] = await Promise.all([
      this.prisma.page.count({ where: { deletedAt: null } }),
      this.prisma.page.count({
        where: { deletedAt: null, status: PublishStatus.PUBLISHED },
      }),
      this.prisma.page.count({
        where: { deletedAt: null, status: PublishStatus.DRAFT },
      }),
      this.prisma.user.count(),
      this.prisma.mediaAsset.count({ where: { deletedAt: null } }),
      this.prisma.form.count(),
      this.prisma.formSubmission.count({ where: { status: 'new' } }),
      this.prisma.contentType.count(),
      this.prisma.contentEntry.count({ where: { deletedAt: null } }),
      this.prisma.menu.count(),
    ]);

    return {
      pages,
      publishedPages,
      drafts,
      users,
      media,
      forms,
      newSubmissions: submissions,
      contentTypes,
      entries,
      menus,
    };
  }
}
