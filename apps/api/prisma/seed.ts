import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@example.com';
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
  const name = process.env.SEED_ADMIN_NAME ?? 'Super Admin';

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      passwordHash,
      name,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      email,
      passwordHash,
      name,
      role: UserRole.SUPER_ADMIN,
      isActive: true,
    },
  });

  await prisma.menu.upsert({
    where: { key: 'header' },
    update: { name: 'Header' },
    create: { key: 'header', name: 'Header' },
  });

  await prisma.menu.upsert({
    where: { key: 'footer' },
    update: { name: 'Footer' },
    create: { key: 'footer', name: 'Footer' },
  });

  await prisma.seoMeta.upsert({
    where: { entityType_entityId: { entityType: 'global', entityId: '' } },
    update: {
      metaTitle: 'Universal CMS',
      metaDescription: 'Universal content management system',
      noindex: false,
    },
    create: {
      entityType: 'global',
      entityId: '',
      metaTitle: 'Universal CMS',
      metaDescription: 'Universal content management system',
      noindex: false,
    },
  });

  const settings: Array<{ key: string; group: string; value: unknown }> = [
    { key: 'site.name', group: 'site', value: 'Universal CMS' },
    { key: 'site.url', group: 'site', value: 'http://localhost:3000' },
    { key: 'site.locale', group: 'site', value: 'ru' },
    { key: 'contacts.email', group: 'contacts', value: 'hello@example.com' },
    { key: 'contacts.phone', group: 'contacts', value: '+7 (000) 000-00-00' },
    { key: 'social.telegram', group: 'social', value: '' },
  ];

  for (const s of settings) {
    await prisma.setting.upsert({
      where: { key: s.key },
      update: { value: s.value as object, group: s.group },
      create: { key: s.key, group: s.group, value: s.value as object },
    });
  }

  await prisma.contentType.upsert({
    where: { key: 'services' },
    update: { name: 'Services' },
    create: {
      key: 'services',
      name: 'Services',
      description: 'Service offerings',
      fieldsSchema: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          priceFrom: { type: 'string' },
        },
      },
      hasBlocks: true,
      hasSeo: true,
    },
  });

  await prisma.contentType.upsert({
    where: { key: 'news' },
    update: { name: 'News' },
    create: {
      key: 'news',
      name: 'News',
      description: 'News and articles',
      fieldsSchema: {
        type: 'object',
        properties: {
          excerpt: { type: 'string' },
          coverImageId: { type: ['string', 'null'] },
        },
      },
      hasBlocks: true,
      hasSeo: true,
    },
  });

  // Demo home page (draft) for smoke tests
  const home = await prisma.page.findUnique({ where: { path: '/' } });
  if (!home) {
    const page = await prisma.page.create({
      data: {
        title: 'Home',
        slug: '',
        path: '/',
        status: 'DRAFT',
        sortOrder: 0,
        createdById: admin.id,
        updatedById: admin.id,
        templateKey: 'default',
      },
    });

    await prisma.block.create({
      data: {
        entityType: 'PAGE',
        entityId: page.id,
        type: 'hero',
        sortOrder: 0,
        data: {
          heading: 'Welcome to Universal CMS',
          subheading: 'Stage 2 CMS Core is ready',
          ctaLabel: 'Get started',
          ctaHref: '/admin',
          align: 'center',
        },
      },
    });

    await prisma.seoMeta.create({
      data: {
        entityType: 'page',
        entityId: page.id,
        metaTitle: 'Home — Universal CMS',
        metaDescription: 'Demo home page',
      },
    });
  }

  console.log('Seed complete');
  console.log(`  Super Admin: ${email}`);
  console.log(`  Password:    ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
