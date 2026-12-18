// Admin sidebar: sections and the permission each item needs (see @luxe/shared/permissions).
// "module" items need read access to that module; "ownerOnly" items are for the store owner.
// The Configuration section also shows the Master Panel and store lists to pricing staff.
import {
  LayoutDashboard, BarChart3, Package, Layers, Boxes, Tag, FolderOpen, Image as ImageIcon, ShoppingCart, Truck, Ticket, Users, ShoppingBag, Star, MessageSquare, Shield, KeyRound, Activity, Mail, Settings, Newspaper, FileText, Inbox,
} from 'lucide-react';

export const NAV_SECTIONS = [
  { title: 'Overview', items: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', end: true, module: 'reports' },
    { icon: BarChart3, label: 'Analytics', path: '/admin/analytics', module: 'reports' },
  ] },
  { title: 'Configuration', config: true, items: [] },
  { title: 'Catalog', items: [
    { icon: Package, label: 'Products', path: '/admin/products', module: 'catalogue' },
    { icon: Layers, label: 'Kits', path: '/admin/kits', module: 'catalogue' },
    { icon: Boxes, label: 'Inventory', path: '/admin/inventory', module: 'inventory' },
    { icon: Tag, label: 'Categories', path: '/admin/categories', module: 'catalogue' },
    { icon: FolderOpen, label: 'Collections', path: '/admin/collections', module: 'catalogue' },
    { icon: ImageIcon, label: 'Banners', path: '/admin/banners', module: 'content' },
    { icon: FileText, label: 'Pages', path: '/admin/pages', module: 'content' },
  ] },
  { title: 'Sales', items: [
    { icon: ShoppingCart, label: 'Orders', path: '/admin/orders', module: 'orders' },
    { icon: Truck, label: 'Shipping', path: '/admin/shipping', module: 'orders' },
    { icon: Ticket, label: 'Coupons', path: '/admin/coupons', module: 'coupons' },
  ] },
  { title: 'Customers', items: [
    { icon: Users, label: 'Customers', path: '/admin/customers', module: 'customers' },
    { icon: ShoppingBag, label: 'Abandoned bags', path: '/admin/abandoned', module: 'customers' },
    { icon: Inbox, label: 'Messages', path: '/admin/messages', module: 'customers' },
    { icon: Newspaper, label: 'Newsletter', path: '/admin/newsletter', module: 'customers' },
    { icon: Star, label: 'Reviews', path: '/admin/reviews', module: 'reviews' },
    { icon: MessageSquare, label: 'Chat History', path: '/admin/chat-history', module: 'chat' },
  ] },
  { title: 'System', items: [
    { icon: Shield, label: 'Staff', path: '/admin/staff', ownerOnly: true },
    { icon: KeyRound, label: 'Roles', path: '/admin/roles', ownerOnly: true },
    { icon: Activity, label: 'Activity Log', path: '/admin/activity', module: 'activity' },
    { icon: Mail, label: 'Email Log', path: '/admin/emails', module: 'customers' },
    { icon: Settings, label: 'Settings', path: '/admin/settings', module: 'settings' },
  ] },
];


/** First page the staff member may open, for when the dashboard is not part of their role. */
export function firstAllowedPath(visible, canPricing) {
  for (const section of NAV_SECTIONS) {
    if (section.config && canPricing) return '/admin/pricing';
    const item = section.items.find(visible);
    if (item) return item.path;
  }
  return null;
}
