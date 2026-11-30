import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const PUBLIC_GROUPS = new Set(['site', 'contacts', 'social']);

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  list(group?: string) {
    return this.prisma.setting.findMany({
      where: group ? { group } : undefined,
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });
  }

  async get(key: string) {
    const setting = await this.prisma.setting.findUnique({ where: { key } });
    if (!setting) throw new NotFoundException('Setting not found');
    return setting;
  }

  upsert(key: string, value: unknown, group?: string) {
    const resolvedGroup = group ?? key.split('.')[0] ?? 'site';
    return this.prisma.setting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue, group: resolvedGroup },
      create: { key, group: resolvedGroup, value: value as Prisma.InputJsonValue },
    });
  }

  async upsertGroup(group: string, values: Record<string, unknown>) {
    const results = [];
    for (const [rawKey, value] of Object.entries(values)) {
      const key = rawKey.includes('.') ? rawKey : `${group}.${rawKey}`;
      results.push(await this.upsert(key, value, group));
    }
    return results;
  }

  listPublic(group?: string) {
    if (group && !PUBLIC_GROUPS.has(group)) {
      return [];
    }
    return this.prisma.setting.findMany({
      where: {
        group: group ?? { in: [...PUBLIC_GROUPS] },
      },
      orderBy: [{ group: 'asc' }, { key: 'asc' }],
    });
  }
}
