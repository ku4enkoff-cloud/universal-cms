import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMenuDto, MenuItemInputDto, UpdateMenuDto } from './dto/menu.dto';

@Injectable()
export class MenusService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.menu.findMany({
      orderBy: { key: 'asc' },
      include: { _count: { select: { items: true } } },
    });
  }

  async get(id: string) {
    const menu = await this.prisma.menu.findUnique({
      where: { id },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!menu) throw new NotFoundException('Menu not found');
    return menu;
  }

  async create(dto: CreateMenuDto) {
    try {
      return await this.prisma.menu.create({ data: dto });
    } catch {
      throw new ConflictException('Menu key already exists');
    }
  }

  async update(id: string, dto: UpdateMenuDto) {
    await this.get(id);
    try {
      return await this.prisma.menu.update({ where: { id }, data: dto });
    } catch {
      throw new ConflictException('Menu key already exists');
    }
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.menu.delete({ where: { id } });
    return { ok: true };
  }

  async replaceItems(id: string, items: MenuItemInputDto[]) {
    await this.get(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.menuItem.deleteMany({ where: { menuId: id } });
      if (!items.length) return;
      // Create in order so parent refs can be remapped via temp client ids
      const idMap = new Map<string, string>();
      for (const [index, item] of items.entries()) {
        const created = await tx.menuItem.create({
          data: {
            menuId: id,
            label: item.label,
            type: item.type,
            pageId: item.pageId ?? null,
            entryId: item.entryId ?? null,
            url: item.url ?? null,
            target: item.target ?? null,
            sortOrder: item.sortOrder ?? index,
            isVisible: item.isVisible ?? true,
            parentId: null,
            ...(item.id ? { id: item.id } : {}),
          },
        });
        if (item.id) idMap.set(item.id, created.id);
      }
      for (const item of items) {
        if (!item.id || !item.parentId) continue;
        const newId = idMap.get(item.id);
        const newParent = idMap.get(item.parentId) ?? item.parentId;
        if (newId) {
          await tx.menuItem.update({
            where: { id: newId },
            data: { parentId: newParent },
          });
        }
      }
    });
    return this.get(id);
  }
}
