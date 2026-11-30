import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BlockEntityType, Prisma, PublishStatus } from '@prisma/client';
import { buildPaginated, parseSort } from '../../common/dto/pagination.dto';
import { BlocksService } from '../blocks/blocks.service';
import { PrismaService } from '../prisma/prisma.service';
import { BlockInputDto } from '../blocks/dto/block.dto';
import {
  CreateContentTypeDto,
  CreateEntryDto,
  ListEntriesQueryDto,
  UpdateContentTypeDto,
  UpdateEntryDto,
} from './dto/content-type.dto';

@Injectable()
export class ContentTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly blocks: BlocksService,
  ) {}

  listTypes() {
    return this.prisma.contentType.findMany({ orderBy: { key: 'asc' } });
  }

  async getType(id: string) {
    const type = await this.prisma.contentType.findUnique({ where: { id } });
    if (!type) throw new NotFoundException('Content type not found');
    return type;
  }

  async getTypeByKey(key: string) {
    const type = await this.prisma.contentType.findUnique({ where: { key } });
    if (!type) throw new NotFoundException(`Content type "${key}" not found`);
    return type;
  }

  async createType(dto: CreateContentTypeDto) {
    try {
      return await this.prisma.contentType.create({
        data: {
          key: dto.key,
          name: dto.name,
          description: dto.description,
          fieldsSchema: dto.fieldsSchema as Prisma.InputJsonValue,
          hasBlocks: dto.hasBlocks ?? true,
          hasSeo: dto.hasSeo ?? true,
          isHierarchical: dto.isHierarchical ?? false,
        },
      });
    } catch {
      throw new ConflictException('Content type key already exists');
    }
  }

  async updateType(id: string, dto: UpdateContentTypeDto) {
    await this.getType(id);
    try {
      return await this.prisma.contentType.update({
        where: { id },
        data: {
          ...(dto.key ? { key: dto.key } : {}),
          ...(dto.name ? { name: dto.name } : {}),
          ...(dto.description !== undefined ? { description: dto.description } : {}),
          ...(dto.fieldsSchema
            ? { fieldsSchema: dto.fieldsSchema as Prisma.InputJsonValue }
            : {}),
          ...(dto.hasBlocks !== undefined ? { hasBlocks: dto.hasBlocks } : {}),
          ...(dto.hasSeo !== undefined ? { hasSeo: dto.hasSeo } : {}),
          ...(dto.isHierarchical !== undefined
            ? { isHierarchical: dto.isHierarchical }
            : {}),
        },
      });
    } catch {
      throw new ConflictException('Content type key already exists');
    }
  }

  async deleteType(id: string) {
    await this.getType(id);
    await this.prisma.contentType.delete({ where: { id } });
    return { ok: true };
  }

  async listEntries(key: string, query: ListEntriesQueryDto) {
    const type = await this.getTypeByKey(key);
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const { field, direction } = parseSort(query.sort);
    const allowed = new Set(['title', 'slug', 'status', 'sortOrder', 'updatedAt', 'createdAt']);
    const orderField = allowed.has(field) ? field : 'updatedAt';

    const where: Prisma.ContentEntryWhereInput = {
      contentTypeId: type.id,
      deletedAt: null,
    };
    if (query.status) where.status = query.status;
    if (query.q) {
      where.OR = [
        { title: { contains: query.q, mode: 'insensitive' } },
        { slug: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.contentEntry.count({ where }),
      this.prisma.contentEntry.findMany({
        where,
        orderBy: { [orderField]: direction },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return buildPaginated(rows, total, page, pageSize);
  }

  async getEntry(key: string, id: string) {
    const type = await this.getTypeByKey(key);
    const entry = await this.prisma.contentEntry.findFirst({
      where: { id, contentTypeId: type.id, deletedAt: null },
    });
    if (!entry) throw new NotFoundException('Entry not found');
    const blocks = await this.blocks.listForEntity(BlockEntityType.ENTRY, id);
    const seo = await this.prisma.seoMeta.findUnique({
      where: { entityType_entityId: { entityType: 'entry', entityId: id } },
    });
    return { ...entry, blocks, seo, contentType: type };
  }

  async createEntry(key: string, dto: CreateEntryDto) {
    const type = await this.getTypeByKey(key);
    try {
      const entry = await this.prisma.contentEntry.create({
        data: {
          contentTypeId: type.id,
          title: dto.title,
          slug: dto.slug,
          status: dto.status ?? PublishStatus.DRAFT,
          data: (dto.data ?? {}) as Prisma.InputJsonValue,
          parentId: dto.parentId,
          sortOrder: dto.sortOrder ?? 0,
          publishedAt: dto.status === PublishStatus.PUBLISHED ? new Date() : null,
        },
      });
      return this.getEntry(key, entry.id);
    } catch {
      throw new ConflictException('Slug already exists for this content type');
    }
  }

  async updateEntry(key: string, id: string, dto: UpdateEntryDto) {
    await this.getEntry(key, id);
    try {
      await this.prisma.contentEntry.update({
        where: { id },
        data: {
          ...(dto.title ? { title: dto.title } : {}),
          ...(dto.slug ? { slug: dto.slug } : {}),
          ...(dto.status ? { status: dto.status } : {}),
          ...(dto.data ? { data: dto.data as Prisma.InputJsonValue } : {}),
          ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
          ...(dto.status === PublishStatus.PUBLISHED ? { publishedAt: new Date() } : {}),
        },
      });
      return this.getEntry(key, id);
    } catch {
      throw new ConflictException('Slug already exists for this content type');
    }
  }

  async deleteEntry(key: string, id: string) {
    await this.getEntry(key, id);
    await this.prisma.contentEntry.update({
      where: { id },
      data: { deletedAt: new Date(), status: PublishStatus.ARCHIVED },
    });
    return { ok: true };
  }

  async replaceEntryBlocks(key: string, id: string, blocks: BlockInputDto[]) {
    await this.getEntry(key, id);
    return this.blocks.replaceForEntity(BlockEntityType.ENTRY, id, blocks);
  }

  async publishEntry(key: string, id: string, userId: string) {
    const entry = await this.getEntry(key, id);
    await this.prisma.$transaction([
      this.prisma.contentEntry.update({
        where: { id },
        data: {
          status: PublishStatus.PUBLISHED,
          publishedAt: new Date(),
          scheduledAt: null,
        },
      }),
      this.prisma.revision.create({
        data: {
          entityType: 'entry',
          entityId: id,
          snapshot: entry,
          label: 'publish',
          createdById: userId,
        },
      }),
    ]);
    return this.getEntry(key, id);
  }
}
