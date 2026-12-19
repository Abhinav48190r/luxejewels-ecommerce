// Admin → Customers → one customer: profile, what they have bought, their addresses, and switching
// the account off or on (they are signed out on their next request).
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiGet, apiPut, errorMessage } from '../../lib/api';
import { adminOrderBadge, formatDateTime, inr, statusBadgeClass } from '../../utils/format';
import { useAccess } from '../../hooks/useAccess';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import Modal from '../../components/common/Modal';

interface Customer {
  id: string; name: string; email: string; phone: string | null; isActive: boolean; createdAt: string;
  addresses: { id: string; fullName: string; phone: string; addressLine1: string; addressLine2: string | null; city: string; state: string; postalCode: string; country: string; isDefault: boolean }[];
  orders: { id: string; orderNumber: string; status: string; paymentStatus: string; paymentMethod: string; total: number | string; createdAt: string; _count: { orderItems: number } }[];
  stats: { orders: number; paidOrders: number; spent: number; reviews: number; wishlist: number };
}

export default function AdminCustomerDetail() {
  const { id } = useParams();
  const { can } = useAccess();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setCustomer((await apiGet<Customer>(`/admin/customers/${id}`)).data);
    } catch (e) {
      setError(errorMessage(e, 'Could not load this customer'));
    }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="p-6 lg:p-10"><ErrorState title="Couldn't load this customer" message={error} onRetry={load} /></div>;
  if (!customer) return <div className="flex justify-center py-24"><Loader size="lg" /></div>;

  const toggle = async () => {
    setSaving(true);
    try {
      await apiPut(`/admin/customers/${customer.id}/status`, { isActive: !customer.isActive });
      toast.success(customer.isActive ? 'Account deactivated' : 'Account activated');
      setAsking(false);
      await load();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not change the account'));
    } finally {
      setSaving(false);
    }
  };

  const tiles: [string, string | number][] = [
    ['Orders', customer.stats.orders], ['Paid orders', customer.stats.paidOrders], ['Total paid', inr(customer.stats.spent)],
    ['Reviews', customer.stats.reviews], ['Wishlist', customer.stats.wishlist],
  ];
  const canOpenOrders = can('orders', 'read');

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1200px] mx-auto">
      <Link to="/admin/customers" className="inline-flex items-center gap-2 min-h-[44px] text-sm text-obsidian-300 hover:text-gold-500 mb-4"><ArrowLeft size={16} /> All customers</Link>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div className="min-w-0">
          <h1 className="font-serif text-4xl font-bold text-obsidian-50 break-words">{customer.name}</h1>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-obsidian-300">
            <a href={`mailto:${customer.email}`} className="inline-flex items-center gap-2 break-all hover:text-gold-500"><Mail size={14} aria-hidden="true" />{customer.email}</a>
            {customer.phone && <a href={`tel:${customer.phone}`} className="inline-flex items-center gap-2 hover:text-gold-500"><Phone size={14} aria-hidden="true" />{customer.phone}</a>}
            <span className="text-obsidian-400">Joined {formatDateTime(customer.createdAt)}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span data-testid="account-state" className={`px-3 py-1 rounded-full border text-xs font-semibold ${statusBadgeClass(customer.isActive ? 'jade' : 'ruby')}`}>{customer.isActive ? 'Active' : 'Deactivated'}</span>
          {can('customers', 'write') && <button type="button" onClick={() => setAsking(true)} className="btn-glass !py-2.5 !px-4 !text-xs">{customer.isActive ? 'Deactivate' : 'Activate'}</button>}
        </div>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {tiles.map(([k, v]) => (
          <div key={k} className="glass-card p-5"><dt className="text-xs uppercase tracking-[0.18em] text-obsidian-400">{k}</dt><dd className="font-serif text-2xl text-obsidian-50 tabular-nums mt-1">{v}</dd></div>
        ))}
      </dl>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 items-start">
        <section className="glass-panel p-5 md:p-6" aria-labelledby="cust-orders">
          <h2 id="cust-orders" className="font-serif text-xl text-obsidian-50 mb-4">Orders{customer.stats.orders > customer.orders.length && <span className="text-sm text-obsidian-400 font-sans"> · latest {customer.orders.length} of {customer.stats.orders}</span>}</h2>
          {customer.orders.length === 0 ? <p className="text-obsidian-400">No orders yet.</p> : (
            <ul className="divide-y divide-obsidian-700/30" data-testid="customer-orders">
              {customer.orders.map((o) => {
                const badge = adminOrderBadge(o);
                return (
                  <li key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      {canOpenOrders ? <Link to={`/admin/orders/${o.id}`} className="font-mono text-sm text-gold-500 hover:underline">{o.orderNumber}</Link> : <span className="font-mono text-sm text-obsidian-100">{o.orderNumber}</span>}
                      <p className="text-xs text-obsidian-400">{formatDateTime(o.createdAt)} · {o._count.orderItems} {o._count.orderItems === 1 ? 'item' : 'items'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${statusBadgeClass(badge.tone)}`}>{badge.label}</span>
                      <span className="text-sm font-semibold text-obsidian-50 tabular-nums">{inr(o.total)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="glass-panel p-5 md:p-6" aria-labelledby="cust-addresses">
          <h2 id="cust-addresses" className="font-serif text-xl text-obsidian-50 mb-4">Addresses</h2>
          {customer.addresses.length === 0 ? <p className="text-obsidian-400">No saved addresses.</p> : (
            <ul className="space-y-4">
              {customer.addresses.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm text-obsidian-300">
                  <MapPin size={15} className="text-gold-500 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-obsidian-100 font-medium">{a.fullName}{a.isDefault && <span className="ml-2 text-xs text-gold-500">Default</span>}</p>
                    <p>{[a.addressLine1, a.addressLine2, a.city, `${a.state} ${a.postalCode}`].filter(Boolean).join(', ')}</p>
                    <p className="text-obsidian-400">{a.phone}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <Modal isOpen={asking} onClose={() => setAsking(false)} title={customer.isActive ? 'Deactivate this account?' : 'Activate this account?'} size="sm">
        <p className="text-obsidian-300 mb-6">{customer.isActive ? `${customer.name} will be signed out and won't be able to sign in or order. Their orders stay as they are.` : `${customer.name} will be able to sign in and order again.`}</p>
        <div className="flex gap-3 justify-end">
          <button type="button" onClick={() => setAsking(false)} className="btn-glass">Cancel</button>
          <button type="button" onClick={toggle} disabled={saving} className="btn-liquid-gold">{saving ? 'Saving…' : customer.isActive ? 'Deactivate' : 'Activate'}</button>
        </div>
      </Modal>
    </div>
  );
}
