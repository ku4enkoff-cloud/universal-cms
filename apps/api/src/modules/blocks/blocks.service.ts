import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BlockEntityType, Prisma } from '@prisma/client';
import { validateBlockData } from '@universal-cms/schemas';
import { PrismaService } from '../prisma/prisma.service';
import { BlockInputDto, CreateBlockDto, UpdateBlockDto } from './dto/block.dto';

@Injectable()
export class BlocksService {
  constructor(private readonly prisma: PrismaService) {}

  private validate(type: string, data: unknown) {
    const result = validateBlockData(type, data);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Block validation failed',
        details: result.errors.map((message) => ({ path: 'data', message })),
      });
    }
    return result;
  }

  private async assertEntityExists(entityType: BlockEntityType, entityId: string) {
    if (entityType === BlockEntityType.PAGE) {
      const page = await this.prisma.page.findFirst({
        where: { id: entityId, deletedAt: null },
      });
      if (!page) throw new NotFoundException('Page not found');
      return;
    }
    const entry = await this.prisma.contentEntry.findFirst({
      where: { id: entityId, deletedAt: null },
    });
    if (!entry) throw new NotFoundException('Content entry not found');
  }

  async listForEntity(entityType: BlockEntityType, entityId: string) {
    return this.prisma.block.findMany({
      where: { entityType, entityId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async replaceForEntity(
    entityType: BlockEntityType | 'PAGE' | 'ENTRY',
    entityId: string,
    blocks: BlockInputDto[],
  ) {
    const type = entityType as BlockEntityType;
    await this.assertEntityExists(type, entityId);

    const validated = blocks.map((b, index) => {
      const result = this.validate(b.type, b.data);
      return {
        id: b.id,
        type: b.type,
        data: result.data as Prisma.InputJsonValue,
        sortOrder: b.sortOrder ?? index,
        isVisible: b.isVisible ?? true,
        warning: 'warning' in result ? result.warning : undefined,
      };
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.block.deleteMany({ where: { entityType: type, entityId } });
      if (validated.length) {
        await tx.block.createMany({
          data: validated.map((b) => ({
            ...(b.id ? { id: b.id } : {}),
            entityType: type,
            entityId,
            type: b.type,
            data: b.data,
            sortOrder: b.sortOrder,
            isVisible: b.isVisible,
          })),
        });
      }
    });

    const saved = await this.listForEntity(type, entityId);
    const warnings = validated.filter((b) => b.warning).map((b) => b.warning);
    return { data: saved, ...(warnings.length ? { warnings } : {}) };
  }

  async reorder(entityType: BlockEntityType | 'PAGE' | 'ENTRY', entityId: string, ids: string[]) {
    const type = entityType as BlockEntityType;
    await this.assertEntityExists(type, entityId);
    const existing = await this.listForEntity(type, entityId);
    const existingIds = new Set(existing.map((b) => b.id));
    if (ids.length !== existing.length || ids.some((id) => !existingIds.has(id))) {
      throw new BadRequestException('ids must include every block exactly once');
    }

    await this.prisma.$transaction(
      ids.map((id, sortOrder) =>
        this.prisma.block.update({ where: { id }, data: { sortOrder } }),
      ),
    );
    return this.listForEntity(type, entityId);
  }

  async create(dto: CreateBlockDto) {
    await this.assertEntityExists(dto.entityType, dto.entityId);
    const result = this.validate(dto.type, dto.data);
    return this.prisma.block.create({
      data: {
        entityType: dto.entityType,
        entityId: dto.entityId,
        type: dto.type,
        data: result.data as Prisma.InputJsonValue,
        sortOrder: dto.sortOrder ?? 0,
        isVisible: dto.isVisible ?? true,
      },
    });
  }

  async update(id: string, dto: UpdateBlockDto) {
    const block = await this.prisma.block.findUnique({ where: { id } });
    if (!block) throw new NotFoundException('Block not found');

    const type = dto.type ?? block.type;
    const data = dto.data ?? (block.data as Record<string, unknown>);
    const result = this.validate(type, data);

    return this.prisma.block.update({
      where: { id },
      data: {
        type,
        data: result.data as Prisma.InputJsonValue,
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.isVisible !== undefined ? { isVisible: dto.isVisible } : {}),
      },
    });
  }

  async remove(id: string) {
    const block = await this.prisma.block.findUnique({ where: { id } });
    if (!block) throw new NotFoundException('Block not found');
    await this.prisma.block.delete({ where: { id } });
    return { ok: true };
  }
}
