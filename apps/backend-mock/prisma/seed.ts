import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { MOCK_CODES, MOCK_MENU_LIST, MOCK_USERS } from '../utils/mock-data';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Clear existing data
  console.log('🧹 Clearing existing data...');
  await prisma.refreshToken.deleteMany();
  await prisma.userCode.deleteMany();
  await prisma.menu.deleteMany();
  await prisma.user.deleteMany();

  // Seed Users
  console.log('👥 Seeding users...');
  for (const mockUser of MOCK_USERS) {
    // Hash password
    const hashedPassword = await bcrypt.hash(mockUser.password, 12);

    const user = await prisma.user.create({
      data: {
        username: mockUser.username,
        password: hashedPassword,
        realName: mockUser.realName,
        roles: JSON.stringify(mockUser.roles),
        homePath: mockUser.homePath,
        status: 1,
      },
    });

    // Add user codes
    const userCodeData = MOCK_CODES.find(
      (codeData) => codeData.username === mockUser.username,
    );
    if (userCodeData && userCodeData.codes) {
      for (const code of userCodeData.codes) {
        await prisma.userCode.create({
          data: {
            userId: user.id,
            code,
          },
        });
      }
    }

    console.log(`✅ Created user: ${user.username}`);
  }

  // Seed Menus
  console.log('📋 Seeding menus...');

  // Create a map to store created menu IDs
  const menuIdMap = new Map<string, number>();

  // Function to create menu recursively
  async function createMenu(menuData: any, parentId?: number) {
    const menu = await prisma.menu.create({
      data: {
        pid: parentId || null,
        name: menuData.name,
        path: menuData.path || null,
        component: menuData.component || null,
        type: menuData.type || 'menu',
        status: menuData.status === undefined ? 1 : menuData.status,
        authCode: menuData.authCode || null,
        icon: menuData.icon || null,
        meta: menuData.meta ? JSON.stringify(menuData.meta) : null,
        order: menuData.order || 0,
      },
    });

    // Store the mapping for children reference
    if (menuData.id) {
      menuIdMap.set(menuData.id, menu.id);
    }

    // Create children if they exist
    if (menuData.children && Array.isArray(menuData.children)) {
      for (const child of menuData.children) {
        await createMenu(child, menu.id);
      }
    }

    return menu;
  }

  // Process MOCK_MENU_LIST
  for (const menuData of MOCK_MENU_LIST) {
    await createMenu(menuData);
    console.log(`✅ Created menu: ${menuData.name}`);
  }

  console.log('🎉 Database seeding completed successfully!');

  // Print summary
  const userCount = await prisma.user.count();
  const menuCount = await prisma.menu.count();
  const codeCount = await prisma.userCode.count();

  console.log(`📊 Summary:`);
  console.log(`   Users: ${userCount}`);
  console.log(`   Menus: ${menuCount}`);
  console.log(`   User Codes: ${codeCount}`);
}

main()
  .catch((error) => {
    console.error('❌ Seeding failed:', error);
    throw error;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
