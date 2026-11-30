import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PublishStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SchedulerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SchedulerService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    const enabled = (process.env.SCHEDULER_ENABLED ?? 'true') !== 'false';
    if (!enabled) return;
    const intervalMs = Number(process.env.SCHEDULER_INTERVAL_MS ?? 60_000);
    this.timer = setInterval(() => {
      void this.publishDue();
    }, intervalMs);
    this.logger.log(`Content scheduler started (every ${intervalMs}ms)`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async publishDue() {
    const now = new Date();
    const pages = await this.prisma.page.updateMany({
      where: {
        deletedAt: null,
        status: PublishStatus.SCHEDULED,
        scheduledAt: { lte: now },
      },
      data: {
        status: PublishStatus.PUBLISHED,
        publishedAt: now,
        scheduledAt: null,
      },
    });
    const entries = await this.prisma.contentEntry.updateMany({
      where: {
        deletedAt: null,
        status: PublishStatus.SCHEDULED,
        scheduledAt: { lte: now },
      },
      data: {
        status: PublishStatus.PUBLISHED,
        publishedAt: now,
        scheduledAt: null,
      },
    });
    if (pages.count || entries.count) {
      this.logger.log(
        `Published scheduled content: pages=${pages.count} entries=${entries.count}`,
      );
    }
    return { pages: pages.count, entries: entries.count };
  }
}
