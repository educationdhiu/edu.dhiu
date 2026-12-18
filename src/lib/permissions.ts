import type { AdminRole } from '../types';

export type AdminPermission =
  | 'view_dashboard'
  | 'manage_posts'
  | 'manage_updates'
  | 'manage_gallery'
  | 'manage_faculty'
  | 'manage_home_content'
  | 'manage_pages'
  | 'manage_media'
  | 'manage_messages'
  | 'manage_site_settings'
  | 'manage_admins'
  | 'view_audit_logs'
  | 'run_seed';

const ROLE_PERMISSIONS: Record<AdminRole, ReadonlySet<AdminPermission>> = {
  superadmin: new Set<AdminPermission>([
    'view_dashboard',
    'manage_posts',
    'manage_updates',
    'manage_gallery',
    'manage_faculty',
    'manage_home_content',
    'manage_pages',
    'manage_media',
    'manage_messages',
    'manage_site_settings',
    'manage_admins',
    'view_audit_logs',
    'run_seed',
  ]),
  editor: new Set<AdminPermission>([
    'view_dashboard',
    'manage_posts',
    'manage_updates',
    'manage_gallery',
    'manage_faculty',
    'manage_home_content',
    'manage_pages',
    'manage_media',
    'manage_messages',
  ]),
};

/**
 * Normalizes both 'superadmin' and legacy 'super_admin' role values into canonical AdminRole.
 */
export function normalizeAdminRole(raw: unknown): AdminRole | null {
  if (raw === 'superadmin' || raw === 'super_admin') return 'superadmin';
  if (raw === 'editor') return 'editor';
  return null;
}

export function getRoleLabel(role: AdminRole | null): string {
  if (role === 'superadmin') return 'Superadmin';
  if (role === 'editor') return 'Editor';
  return 'Unauthorized';
}

/**
 * Shared RBAC permission check used across both UI controls and Firestore service mutations.
 */
export function hasPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission,
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.has(permission) ?? false;
}

export function assertPermission(
  role: AdminRole | null | undefined,
  permission: AdminPermission,
): void {
  if (!hasPermission(role, permission)) {
    throw new Error('Insufficient permissions to perform this administrative action.');
  }
}
