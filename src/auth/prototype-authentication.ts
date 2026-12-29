import type { UserRole } from './session';

export function getDashboardRoute(role: UserRole): '/admin/dashboard' | '/(employee)/home' {
  return role === 'admin' ? '/admin/dashboard' : '/(employee)/home';
}
