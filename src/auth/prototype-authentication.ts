import type { UserRole } from './session';

export function getDashboardRoute(role: UserRole): '/admin/dashboard' | '/(employee)/dashboard' {
  return role === 'admin' ? '/admin/dashboard' : '/(employee)/dashboard';
}
