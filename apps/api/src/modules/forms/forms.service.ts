import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { buildPaginated } from '../../common/dto/pagination.dto';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateFormDto,
  FormFieldInputDto,
  UpdateFormDto,
} from './dto/form.dto';

@Injectable()
export class FormsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.form.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { fields: true, submissions: true } },
      },
    });
  }

  async get(id: string) {
    const form = await this.prisma.form.findUnique({
      where: { id },
      include: {
        fields: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!form) throw new NotFoundException('Form not found');
    return form;
  }

  async create(dto: CreateFormDto) {
    try {
      return await this.prisma.form.create({
        data: {
          slug: dto.slug,
          name: dto.name,
          successMessage: dto.successMessage,
          notifyEmail: dto.notifyEmail,
          isActive: dto.isActive ?? true,
        },
      });
    } catch {
      throw new ConflictException('Form slug already exists');
    }
  }

  async update(id: string, dto: UpdateFormDto) {
    await this.get(id);
    try {
      return await this.prisma.form.update({ where: { id }, data: dto });
    } catch {
      throw new ConflictException('Form slug already exists');
    }
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.form.delete({ where: { id } });
    return { ok: true };
  }

  async replaceFields(id: string, fields: FormFieldInputDto[]) {
    await this.get(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.formField.deleteMany({ where: { formId: id } });
      if (fields.length) {
        await tx.formField.createMany({
          data: fields.map((f, index) => ({
            ...(f.id ? { id: f.id } : {}),
            formId: id,
            key: f.key,
            label: f.label,
            fieldType: f.fieldType,
            options: (f.options ?? undefined) as Prisma.InputJsonValue | undefined,
            validation: (f.validation ?? undefined) as Prisma.InputJsonValue | undefined,
            sortOrder: f.sortOrder ?? index,
            isRequired: f.isRequired ?? false,
          })),
        });
      }
    });
    return this.get(id);
  }

  async listSubmissions(formId: string, page = 1, pageSize = 20) {
    await this.get(formId);
    const where = { formId };
    const [total, rows] = await this.prisma.$transaction([
      this.prisma.formSubmission.count({ where }),
      this.prisma.formSubmission.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);
    return buildPaginated(rows, total, page, pageSize);
  }

  async updateSubmission(formId: string, sid: string, status: string) {
    const sub = await this.prisma.formSubmission.findFirst({
      where: { id: sid, formId },
    });
    if (!sub) throw new NotFoundException('Submission not found');
    return this.prisma.formSubmission.update({
      where: { id: sid },
      data: { status },
    });
  }

  async deleteSubmission(formId: string, sid: string) {
    const sub = await this.prisma.formSubmission.findFirst({
      where: { id: sid, formId },
    });
    if (!sub) throw new NotFoundException('Submission not found');
    await this.prisma.formSubmission.delete({ where: { id: sid } });
    return { ok: true };
  }
}
