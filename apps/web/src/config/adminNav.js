// Admin sidebar: sections and the permission each item needs (see @luxe/shared/permissions).
// "module" items need read access to that module; "ownerOnly" items are for the store owner.
// The Configuration section also shows the Master Panel and store lists to pricing staff.
import {
  LayoutDashboard, BarChart3, Package, Layers, Boxes, Tag, FolderOpen, Image as ImageIcon, ShoppingCart, Truck, Ticket, Users, ShoppingBag, Star, MessageSquare, Shield, KeyRound, Activity, Mail, Settings, Newspaper, FileText, Inbox,
  IndianRupee, Coins, Gem, Diamond, Hammer, Ruler, Shapes, ListTree, Percent, Calculator, History, Sparkles, Pentagon, Wrench, BadgeCheck, SpellCheck,
  Scale, PenTool, Brush, Stamp, Gift,
} from 'lucide-react';

export const NAV_SECTIONS = [
  { title: 'Overview', items: [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin', end: true, module: 'reports' },
    { icon: BarChart3, label: 'Analytics', path: '/admin/analytics', module: 'reports' },
  ] },
  { title: 'Configuration', config: true, items: [] },
  { title: 'Catalog', items: [
    { icon: Package, label: 'Products', path: '/admin/products', module: 'catalogue' },
    { icon: Layers, label: 'Jewellery sets', path: '/admin/kits', module: 'catalogue' },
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

/**
 * The Master Panel's sections: sidebar sub-items, each opening /admin/pricing?tab=<key>. A section with
 * `parts` opens a second list instead, each opening ?tab=<key>&part=<part>. The first is always the default.
 */
export const MASTER_PANEL_SECTIONS = [
  { key: 'rates', label: "Today's rates", icon: IndianRupee },
  { key: 'metals', label: 'Metals & purities', icon: Coins },
  { key: 'stones', label: 'Gemstone Master', icon: Gem, parts: [
    { key: 'types', icon: Sparkles, label: 'Stone types' },
    { key: 'shapes', icon: Pentagon, label: 'Shapes' },
    { key: 'scales', icon: Layers, label: 'Grades and sizes', short: 'Grades & sizes' },
    { key: 'settings', icon: Wrench, label: 'Setting styles and charges', short: 'Setting styles' },
    { key: 'labs', icon: BadgeCheck, label: 'Certificate labs' },
    { key: 'naming', icon: SpellCheck, label: 'Naming rules' },
  ] },
  { key: 'prices', label: 'Stone prices', icon: Diamond },
  { key: 'making', label: 'Making & charges', icon: Hammer, parts: [
    { key: 'rules', icon: Scale, label: 'Making charge rules', short: 'Charge rules' },
    { key: 'complexity', icon: PenTool, label: 'Design complexity' },
    { key: 'work', icon: Brush, label: 'Extra work' },
    { key: 'wastage', icon: Stamp, label: 'Wastage and hallmarking', short: 'Wastage & hallmark' },
    { key: 'addons', icon: Gift, label: 'Add-ons' },
  ] },
  { key: 'sizes', label: 'Sizes', icon: Ruler },
  { key: 'types', label: 'Jewellery types', icon: Shapes },
  { key: 'lists', label: 'Catalogue lists', icon: ListTree },
  { key: 'tax', label: 'Tax & rules', icon: Percent },
  { key: 'check', label: 'Price check', icon: Calculator },
  { key: 'history', label: 'Rate history', icon: History },
];
// parts that were merged into one: old links still open the right page
const OLD_PARTS = { grades: 'scales', groups: 'scales', mm: 'scales' };
export const masterPanelSection = (search) => {
  const q = new URLSearchParams(search);
  const section = MASTER_PANEL_SECTIONS.find((s) => s.key === q.get('tab')) || MASTER_PANEL_SECTIONS[0];
  const asked = OLD_PARTS[q.get('part')] || q.get('part');
  const part = section.parts ? section.parts.find((x) => x.key === asked) || section.parts[0] : null;
  return { section, part };
};

/** First page the staff member may open, for when the dashboard is not part of their role. */
export function firstAllowedPath(visible, canPricing) {
  for (const section of NAV_SECTIONS) {
    if (section.config && canPricing) return '/admin/pricing';
    const item = section.items.find(visible);
    if (item) return item.path;
  }
  return null;
}
