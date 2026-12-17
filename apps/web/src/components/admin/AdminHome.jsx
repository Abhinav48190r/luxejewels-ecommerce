// /admin: the dashboard for staff who can see reports; everyone else goes to the
// first page their role allows.
import { Navigate } from 'react-router-dom';
import { useAccess } from '../../hooks/useAccess';
import { firstAllowedPath } from '../../config/adminNav';
import RequireAccess from './RequireAccess';

export default function AdminHome({ dashboard }) {
  const { can, isOwner } = useAccess();
  if (can('reports')) return dashboard;
  const path = firstAllowedPath((item) => (item.ownerOnly ? isOwner : can(item.module)), can('pricing'));
  if (path && path !== '/admin') return <Navigate to={path} replace />;
  return <RequireAccess module="reports">{dashboard}</RequireAccess>;
}
