import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MediaStatus, Prisma } from '@prisma/client';
import { createWriteStream, existsSync, mkdirSync, unlinkSync } from 'fs';
import { extname, join } from 'path';
import { pipeline } from 'stream/promises';
import { Readable } from 'stream';
import { randomUUID } from 'crypto';
import { buildPaginated } from '../../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateFolderDto,
  ListMediaQueryDto,
  UpdateFolderDto,
  UpdateMediaDto,
} from './dto/media.dto';

const UPLOAD_ROOT = join(process.cwd(), 'uploads');
const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
]);

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {
    if (!existsSync(UPLOAD_ROOT)) mkdirSync(UPLOAD_ROOT, { recursive: true });
  }

  private publicUrl(storageKey: string) {
    const base = process.env.MEDIA_PUBLIC_BASE ?? '/uploads';
    return `${base.replace(/\/$/, '')}/${storageKey}`;
  }

  private mapAsset(asset: {
    id: string;
    filename: string;
    storageKey: string;
    mimeType: string;
    size: number;
    width: number | null;
    height: number | null;
    alt: string | null;
    title: string | null;
    status: MediaStatus;
    folderId: string | null;
    variants: Prisma.JsonValue | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      ...asset,
      url: this.publicUrl(asset.storageKey),
    };
  }

  async list(query: ListMediaQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 40;
    const where: Prisma.MediaAssetWhereInput = { deletedAt: null };
    if (query.folderId) where.folderId = query.folderId;
    if (query.q) {
      where.OR = [
        { filename: { contains: query.q, mode: 'insensitive' } },
        { alt: { contains: query.q, mode: 'insensitive' } },
        { title: { contains: query.q, mode: 'insensitive' } },
      ];
    }
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.mediaAsset.count({ where }),
      this.prisma.mediaAsset.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return buildPaginated(
      rows.map((r) => this.mapAsset(r)),
      total,
      page,
      pageSize,
    );
  }

  async upload(
    file: Express.Multer.File,
    userId: string,
    folderId?: string,
  ) {
    if (!file) throw new BadRequestException('File required');
    if (!ALLOWED_MIME.has(file.mimetype)) {
      throw new BadRequestException(`MIME not allowed: ${file.mimetype}`);
    }
    if (file.size > 15 * 1024 * 1024) {
      throw new BadRequestException('File too large (max 15MB)');
    }

    const id = randomUUID();
    const ext = extname(file.originalname) || '';
    const storageKey = `${id}/original${ext}`;
    const dir = join(UPLOAD_ROOT, id);
    mkdirSync(dir, { recursive: true });
    const dest = join(UPLOAD_ROOT, storageKey);
    await pipeline(Readable.from(file.buffer), createWriteStream(dest));

    const asset = await this.prisma.mediaAsset.create({
      data: {
        id,
        filename: file.originalname,
        storageKey,
        mimeType: file.mimetype,
        size: file.size,
        folderId: folderId || null,
        status: MediaStatus.READY,
        uploadedById: userId,
        variants: {
          original: this.publicUrl(storageKey),
        },
      },
    });
    return this.mapAsset(asset);
  }

  async update(id: string, dto: UpdateMediaDto) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, deletedAt: null },
    });
    if (!asset) throw new NotFoundException('Media not found');
    const updated = await this.prisma.mediaAsset.update({
      where: { id },
      data: {
        ...(dto.alt !== undefined ? { alt: dto.alt } : {}),
        ...(dto.title !== undefined ? { title: dto.title } : {}),
        ...(dto.folderId !== undefined ? { folderId: dto.folderId } : {}),
      },
    });
    return this.mapAsset(updated);
  }

  async remove(id: string) {
    const asset = await this.prisma.mediaAsset.findFirst({
      where: { id, deletedAt: null },
    });
    if (!asset) throw new NotFoundException('Media not found');
    await this.prisma.mediaAsset.update({
      where: { id },
      data: { deletedAt: new Date(), status: MediaStatus.DELETED },
    });
    try {
      unlinkSync(join(UPLOAD_ROOT, asset.storageKey));
    } catch {
      // ignore missing file
    }
    return { ok: true };
  }

  listFolders() {
    return this.prisma.mediaFolder.findMany({ orderBy: { name: 'asc' } });
  }

  createFolder(dto: CreateFolderDto) {
    return this.prisma.mediaFolder.create({
      data: { name: dto.name, parentId: dto.parentId ?? null },
    });
  }

  async updateFolder(id: string, dto: UpdateFolderDto) {
    const folder = await this.prisma.mediaFolder.findUnique({ where: { id } });
    if (!folder) throw new NotFoundException('Folder not found');
    return this.prisma.mediaFolder.update({
      where: { id },
      data: {
        ...(dto.name ? { name: dto.name } : {}),
        ...(dto.parentId !== undefined ? { parentId: dto.parentId } : {}),
      },
    });
  }

  async deleteFolder(id: string) {
    const folder = await this.prisma.mediaFolder.findUnique({ where: { id } });
    if (!folder) throw new NotFoundException('Folder not found');
    await this.prisma.mediaFolder.delete({ where: { id } });
    return { ok: true };
  }
}
