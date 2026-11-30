import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import {
  buildPaginated,
  PaginationQueryDto,
  parseSort,
} from '../../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from './dto/user.dto';

const userSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const { field, direction } = parseSort(query.sort);
    const allowed = new Set(['email', 'name', 'role', 'createdAt', 'updatedAt']);
    const orderField = allowed.has(field) ? field : 'updatedAt';

    const [total, data] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.user.findMany({
        select: userSelect,
        orderBy: { [orderField]: direction },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return buildPaginated(data, total, page, pageSize);
  }

  async create(dto: CreateUserDto, actorRole: UserRole) {
    if (dto.role === UserRole.SUPER_ADMIN && actorRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Only Super Admin can create Super Admin');
    }
    const email = dto.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    return this.prisma.user.create({
      data: {
        email,
        passwordHash,
        name: dto.name,
        role: dto.role,
        isActive: dto.isActive ?? true,
      },
      select: userSelect,
    });
  }

  async update(id: string, dto: UpdateUserDto, actorRole: UserRole, actorId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    if (user.role === UserRole.SUPER_ADMIN && actorRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot modify Super Admin');
    }
    if (dto.role === UserRole.SUPER_ADMIN && actorRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Only Super Admin can assign Super Admin');
    }
    if (dto.role && user.id === actorId && dto.role !== user.role) {
      throw new ForbiddenException('Cannot change own role');
    }

    const data: Record<string, unknown> = {};
    if (dto.email) data.email = dto.email.toLowerCase();
    if (dto.name) data.name = dto.name;
    if (dto.role) data.role = dto.role;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 12);

    try {
      return await this.prisma.user.update({
        where: { id },
        data,
        select: userSelect,
      });
    } catch {
      throw new ConflictException('Email already in use');
    }
  }

  async remove(id: string, actorRole: UserRole, actorId: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    if (user.id === actorId) throw new ForbiddenException('Cannot delete yourself');
    if (user.role === UserRole.SUPER_ADMIN && actorRole !== UserRole.SUPER_ADMIN) {
      throw new ForbiddenException('Cannot delete Super Admin');
    }
    await this.prisma.user.delete({ where: { id } });
    return { ok: true };
  }
}
