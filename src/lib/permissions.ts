import { Permission, UserRole } from '../types';

const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  owner: [
    'dashboard:view',
    'employees:read',
    'employees:write',
    'attendance:read',
    'attendance:write',
    'payroll:read',
    'payroll:write',
    'reports:read',
    'reports:write',
    'audit:read',
    'users:read',
    'users:write',
    'tenant:manage',
    'billing:manage',
  ],
  admin: [
    'dashboard:view',
    'employees:read',
    'employees:write',
    'attendance:read',
    'attendance:write',
    'payroll:read',
    'payroll:write',
    'reports:read',
    'reports:write',
    'audit:read',
    'users:read',
    'users:write',
  ],
  user: [
    'dashboard:view',
    'employees:read',
    'employees:write',
    'attendance:read',
    'attendance:write',
    'payroll:read',
    'payroll:write',
    'reports:read',
    'reports:write',
  ],
  capturista: [
    'dashboard:view',
    'employees:read',
    'attendance:read',
    'attendance:write',
    'reports:read',
  ],
  consulta: [
    'dashboard:view',
    'employees:read',
    'attendance:read',
    'payroll:read',
    'reports:read',
    'audit:read',
  ],
  empleado: ['dashboard:view'],
};

export const getPermissionsForRole = (role?: UserRole): Permission[] =>
  role ? ROLE_PERMISSIONS[role] || [] : [];

export const can = (role: UserRole | undefined, permission: Permission) =>
  getPermissionsForRole(role).includes(permission);
