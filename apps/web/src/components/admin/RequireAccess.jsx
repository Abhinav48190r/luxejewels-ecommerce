// Wraps an admin page: shows a short notice instead of the page when the staff
// member's role does not include the module (or the page is for owners only).
import { Link } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { MODULES } from '@luxe/shared/permissions';
import { useAccess } from '../../hooks/useAccess';

/**
 * @param {{ module?: import('@luxe/shared/permissions').ModuleKey, level?: 'read' | 'write', ownerOnly?: boolean, children: import('react').ReactNode }} props
 */
export default function RequireAccess({ module, level = 'read', ownerOnly = false, children }) {
  const { can, isOwner, roleName } = useAccess();
  const allowed = ownerOnly ? isOwner : can(module, level);
  if (allowed) return children;
  const what = ownerOnly ? 'This page is for the store owner.' : `Your role does not include ${MODULES[module]?.label || module}.`;
  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-md mx-auto mt-16 text-center glass-card p-8">
        <ShieldOff className="mx-auto mb-4 text-obsidian-400" size={32} aria-hidden="true" />
        <h1 className="text-lg font-semibold mb-2">No access</h1>
        <p className="text-sm text-obsidian-300">{what}</p>
        {roleName && <p className="text-xs text-obsidian-400 mt-2">Your role: {roleName}. Ask the store owner if you need it.</p>}
        <Link to="/admin" className="btn-glass inline-block mt-6">Back to the admin home</Link>
      </div>
    </div>
  );
}
