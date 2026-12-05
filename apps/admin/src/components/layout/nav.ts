import {
  BarChart3,
  Boxes,
  FolderTree,
  LayoutDashboard,
  type LucideIcon,
  Package,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  TicketPercent,
  Users,
} from 'lucide-react';
import type { Permission } from '@avenzo/shared';

/** Modules up to this phase are built; later ones show a "Soon" tag. */
export const BUILT_PHASE = 2;

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  permission: Permission;
  phase: number;
}

export const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Overview',
    items: [
      {
        to: '/',
        label: 'Dashboard',
        icon: LayoutDashboard,
        permission: 'dashboard.read',
        phase: 9,
      },
      { to: '/reports', label: 'Reports', icon: BarChart3, permission: 'reports.read', phase: 9 },
    ],
  },
  {
    title: 'Commerce',
    items: [
      { to: '/orders', label: 'Orders', icon: ShoppingCart, permission: 'orders.read', phase: 6 },
      { to: '/products', label: 'Products', icon: Package, permission: 'products.read', phase: 2 },
      {
        to: '/categories',
        label: 'Categories',
        icon: FolderTree,
        permission: 'catalog.write',
        phase: 2,
      },
      { to: '/inventory', label: 'Inventory', icon: Boxes, permission: 'inventory.read', phase: 7 },
      {
        to: '/promotions',
        label: 'Promotions',
        icon: TicketPercent,
        permission: 'promotions.write',
        phase: 7,
      },
    ],
  },
  {
    title: 'People',
    items: [
      { to: '/customers', label: 'Customers', icon: Users, permission: 'customers.read', phase: 8 },
      { to: '/reviews', label: 'Reviews', icon: Star, permission: 'reviews.write', phase: 8 },
    ],
  },
  {
    title: 'Admin',
    items: [
      {
        to: '/team',
        label: 'Team & roles',
        icon: ShieldCheck,
        permission: 'admins.manage',
        phase: 1,
      },
      {
        to: '/activity',
        label: 'Activity log',
        icon: ScrollText,
        permission: 'logs.read',
        phase: 1,
      },
      {
        to: '/settings',
        label: 'Settings',
        icon: Settings,
        permission: 'settings.write',
        phase: 9,
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);
