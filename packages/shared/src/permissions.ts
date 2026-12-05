/** Every admin permission. Routes check these with requirePermission(). */
export const PERMISSIONS = [
  'dashboard.read',
  'products.read',
  'products.write',
  'catalog.write',
  'inventory.read',
  'inventory.write',
  'orders.read',
  'orders.write',
  'orders.refund',
  'customers.read',
  'customers.write',
  'promotions.write',
  'reviews.write',
  'reports.read',
  'reports.export',
  'admins.manage',
  'settings.write',
  'logs.read',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const all = [...PERMISSIONS];
const readOnly = PERMISSIONS.filter((p) => p.endsWith('.read'));

/** Roles created by the seed script. The owner can add custom roles later. */
export const DEFAULT_ROLES: Readonly<
  Record<string, { description: string; permissions: Permission[] }>
> = {
  Owner: { description: 'Full access to everything', permissions: all },
  Manager: {
    description: 'Runs the store day to day; cannot manage admins or settings',
    permissions: all.filter((p) => p !== 'admins.manage' && p !== 'settings.write'),
  },
  Support: {
    description: 'Handles orders and customers; cannot refund',
    permissions: [
      'dashboard.read',
      'orders.read',
      'orders.write',
      'customers.read',
      'products.read',
    ],
  },
  Inventory: {
    description: 'Manages products and stock',
    permissions: [
      'dashboard.read',
      'products.read',
      'products.write',
      'catalog.write',
      'inventory.read',
      'inventory.write',
    ],
  },
  Viewer: { description: 'Read-only access', permissions: readOnly },
};
