import { eventHandler } from 'h3';
import { prisma } from '~/utils/database';
import { verifyAccessToken } from '~/utils/jwt-utils';
import {
  unAuthorizedResponse,
  useResponseError,
  useResponseSuccess,
} from '~/utils/response';

// Helper function to build menu tree
function buildMenuTree(menus: any[]): any[] {
  const menuMap = new Map();
  const rootMenus: any[] = [];

  // First pass: create all menu objects
  menus.forEach((menu) => {
    menuMap.set(menu.id, {
      ...menu,
      meta: menu.meta ? JSON.parse(menu.meta) : null,
      children: [],
    });
  });

  // Second pass: build the tree structure
  menus.forEach((menu) => {
    const menuItem = menuMap.get(menu.id);
    if (menu.pid && menuMap.has(menu.pid)) {
      const parent = menuMap.get(menu.pid);
      parent.children.push(menuItem);
    } else {
      rootMenus.push(menuItem);
    }
  });

  return rootMenus;
}

export default eventHandler(async (event) => {
  const userinfo = verifyAccessToken(event);
  if (!userinfo) {
    return unAuthorizedResponse(event);
  }

  try {
    // Get all active menus from database
    const menus = await prisma.menu.findMany({
      where: {
        status: 1, // Only active menus
      },
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    });

    // Build menu tree structure
    const menuTree = buildMenuTree(menus);

    return useResponseSuccess(menuTree);
  } catch (error) {
    console.error('Menu fetch error:', error);
    return useResponseError('InternalServerError', 'Failed to fetch menus');
  }
});
