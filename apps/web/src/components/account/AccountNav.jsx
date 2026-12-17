// Small tab strip shown on every account page, so customers can move between
// profile, orders, addresses and wishlist without going back to /account.
import { NavLink } from 'react-router-dom';
import { User, Package, MapPin, Heart } from 'lucide-react';
import { useSeo } from '../../hooks/useSeo';

const ITEMS = [
  { icon: User, label: 'Profile', to: '/account', end: true },
  { icon: Package, label: 'Orders', to: '/account/orders' },
  { icon: MapPin, label: 'Addresses', to: '/account/addresses' },
  { icon: Heart, label: 'Wishlist', to: '/wishlist' },
];

export default function AccountNav({ className = '' }) {
  useSeo({ title: 'My account', noindex: true });
  return (
    <nav aria-label="My account" className={`flex gap-2 overflow-x-auto no-scrollbar pb-1 ${className}`}>
      {ITEMS.map(({ icon: Icon, label, to, end }) => (
        <NavLink key={to} to={to} end={end}
          className={({ isActive }) => `inline-flex items-center gap-2 px-4 py-2 min-h-[44px] rounded-full border text-xs uppercase tracking-[0.18em] font-semibold whitespace-nowrap transition-all ${isActive ? 'bg-gold-400/15 text-gold-600 border-gold-400/50' : 'text-obsidian-300 border-obsidian-700/40 hover:text-obsidian-50 hover:border-obsidian-600/60'}`}>
          <Icon size={13} strokeWidth={1.75} /> {label}
        </NavLink>
      ))}
    </nav>
  );
}
