/**
 * Seeds roles, permissions, the first owner admin, store settings and demo catalog data.
 * Safe to run more than once: existing rows are updated, not duplicated.
 * Run with: npm run db:seed
 */
import path from 'node:path';
import argon2 from 'argon2';
import { PrismaPg } from '@prisma/adapter-pg';
import { DEFAULT_ROLES, PERMISSIONS } from '@avenzo/shared';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedCatalog as seedCatalogData } from './seed-catalog.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl)
  throw new Error('DATABASE_URL is not set. Copy apps/api/.env.example to apps/api/.env');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl }) });

async function seedAccess() {
  for (const key of PERMISSIONS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  const permissions = await prisma.permission.findMany();
  const idByKey = new Map(permissions.map((p) => [p.key, p.id]));

  for (const [name, def] of Object.entries(DEFAULT_ROLES)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: def.description, isSystem: true },
      create: { name, description: def.description, isSystem: true },
    });
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: def.permissions.map((key) => ({ roleId: role.id, permissionId: idByKey.get(key)! })),
    });
  }

  const email = (process.env.SEED_OWNER_EMAIL ?? 'owner@avenzo.local').toLowerCase();
  const password = process.env.SEED_OWNER_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('Set SEED_OWNER_PASSWORD (8+ characters) in apps/api/.env before seeding');
  }
  const owner = await prisma.role.findUniqueOrThrow({ where: { name: 'Owner' } });
  const existing = await prisma.adminUser.findUnique({ where: { email } });
  if (!existing) {
    await prisma.adminUser.create({
      data: {
        name: 'Store Owner',
        email,
        passwordHash: await argon2.hash(password, { type: argon2.argon2id }),
        roleId: owner.id,
      },
    });
    console.log(`  Owner admin created: ${email}`);
  } else {
    // Re-running the seed unlocks the owner (handy after too many wrong passwords) but keeps their password.
    await prisma.adminUser.update({
      where: { email },
      data: { failedLogins: 0, lockedUntil: null, isActive: true },
    });
    console.log(`  Owner admin already exists (unlocked): ${email}`);
  }
}

async function seedSettings() {
  const settings: Record<string, unknown> = {
    store: { name: 'Avenzo', tagline: 'Considered pieces for everyday life', currency: 'INR' },
    tax: { gstPercent: 12, pricesIncludeTax: true },
    shipping: { flatFeePaise: 9900, freeShippingAbovePaise: 199900 },
    checkout: { codEnabled: true, codMaxOrderPaise: 1000000, paymentWindowMinutes: 30 },
    returns: { windowDays: 7 },
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.storeSetting.upsert({
      where: { key },
      update: { value: value as object },
      create: { key, value: value as object },
    });
  }
}

async function seedCatalog() {
  const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? 'uploads');
  const counts = await seedCatalogData(prisma, uploadDir);

  const featured = await prisma.product.findMany({
    where: { isFeatured: true, deletedAt: null },
    select: { id: true },
  });
  const collection = await prisma.collection.upsert({
    where: { slug: 'the-new-edit' },
    update: {},
    create: {
      name: 'The New Edit',
      slug: 'the-new-edit',
      description: 'Fresh arrivals, chosen by our team.',
    },
  });
  await prisma.collectionProduct.deleteMany({ where: { collectionId: collection.id } });
  for (const [i, p] of featured.entries()) {
    await prisma.collectionProduct.upsert({
      where: { collectionId_productId: { collectionId: collection.id, productId: p.id } },
      update: { position: i },
      create: { collectionId: collection.id, productId: p.id, position: i },
    });
  }

  await prisma.coupon.upsert({
    where: { code: 'WELCOME10' },
    update: {},
    create: {
      code: 'WELCOME10',
      description: '10% off your first order, up to ₹500',
      type: 'percent',
      value: 10,
      maxDiscountPaise: 50000,
      minOrderPaise: 99900,
      perUserLimit: 1,
    },
  });

  console.log(
    `  ${counts.categories} categories, ${counts.subcategories} subcategories, ${counts.products} products, 1 collection, 1 coupon`,
  );
}

async function main() {
  console.log('Seeding Avenzo database...');
  await seedAccess();
  await seedSettings();
  await seedCatalog();
  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
