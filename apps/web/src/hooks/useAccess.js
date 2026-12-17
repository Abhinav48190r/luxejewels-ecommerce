// What the signed-in staff member may see and do in the admin panel.
// The API enforces the same rules on every request; this only hides what would be refused.
import { can as canDo } from '@luxe/shared/permissions';
import { useAuth } from '../context/AuthContext';

export function useAccess() {
  const { user } = useAuth();
  const access = user?.role === 'ADMIN' ? user.access : null;
  return {
    access,
    isOwner: !!access?.isOwner,
    roleName: access?.roleName || '',
    /** can('orders') for read, can('orders', 'write') to change */
    can: (module, level = 'read') => canDo(access, module, level),
  };
}
