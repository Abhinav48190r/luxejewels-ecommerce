import { useState } from 'react';
import {
  Store, Truck, CreditCard, Bell, Save,
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminSettings = () => {
  const [activeTab, setActiveTab] = useState('store');
  const [saving, setSaving] = useState(false);

  const [store, setStore] = useState({
    storeName: 'LuxeJewels',
    email: 'care@luxejewels.com',
    phone: '+1 (555) 123-4567',
    address: '123 Luxury Avenue, New York, NY 10001',
    currency: 'INR',
    gstPercent: 3,
  });

  const [shipping, setShipping] = useState({
    freeShippingThreshold: 5000,
    standardFee: 100,
    estimatedDays: '3-5',
  });

  const [payment, setPayment] = useState({
    razorpayEnabled: true,
    codEnabled: true,
  });

  const handleSave = async (section) => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 800));
    toast.success(`${section} settings saved`);
    setSaving(false);
  };

  const tabs = [
    { key: 'store', label: 'Store', icon: Store },
    { key: 'shipping', label: 'Shipping', icon: Truck },
    { key: 'payment', label: 'Payment', icon: CreditCard },
    { key: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">System</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          Set<span className="text-gradient-gold italic font-normal">tings</span>
        </h1>
        <p className="text-obsidian-400 mt-2">Manage your store configuration</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-[10px] uppercase tracking-[0.24em] font-semibold whitespace-nowrap rounded-full border transition-all duration-300 ${
              activeTab === tab.key
                ? 'bg-gold-400/10 text-gold-300 border-gold-400/40 shadow-gold-glow'
                : 'bg-white/[0.02] text-obsidian-400 border-white/8 hover:text-obsidian-100 hover:border-white/20'
            }`}
          >
            <tab.icon size={13} />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ==========================================
          STORE
      ========================================== */}
      {activeTab === 'store' && (
        <div className="glass-panel p-8 lg:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="mb-8">
            <h2 className="font-serif text-2xl text-obsidian-50 mb-1">
              Store <span className="text-gradient-gold italic font-normal">Information</span>
            </h2>
            <p className="text-sm text-obsidian-400">
              Basic details that appear across your storefront
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Store Name
              </label>
              <input
                type="text"
                value={store.storeName}
                onChange={(e) => setStore({ ...store, storeName: e.target.value })}
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Contact Email
              </label>
              <input
                type="email"
                value={store.email}
                onChange={(e) => setStore({ ...store, email: e.target.value })}
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Phone
              </label>
              <input
                type="tel"
                value={store.phone}
                onChange={(e) => setStore({ ...store, phone: e.target.value })}
                className="input-glass"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                GST Percentage (%)
              </label>
              <input
                type="number"
                value={store.gstPercent}
                onChange={(e) => setStore({ ...store, gstPercent: e.target.value })}
                className="input-glass tabular-nums"
                step="0.01"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Business Address
              </label>
              <textarea
                value={store.address}
                onChange={(e) => setStore({ ...store, address: e.target.value })}
                rows={2}
                className="input-glass resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-white/5">
            <button
              onClick={() => handleSave('Store')}
              disabled={saving}
              className="btn-liquid-gold"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          SHIPPING
      ========================================== */}
      {activeTab === 'shipping' && (
        <div className="glass-panel p-8 lg:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="mb-8">
            <h2 className="font-serif text-2xl text-obsidian-50 mb-1">
              Shipping <span className="text-gradient-gold italic font-normal">Configuration</span>
            </h2>
            <p className="text-sm text-obsidian-400">
              Set your shipping fees and delivery estimates
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                value={shipping.freeShippingThreshold}
                onChange={(e) =>
                  setShipping({ ...shipping, freeShippingThreshold: e.target.value })
                }
                className="input-glass tabular-nums"
              />
              <p className="text-xs text-obsidian-500 mt-2">
                Orders above this amount ship free
              </p>
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Standard Shipping Fee (₹)
              </label>
              <input
                type="number"
                value={shipping.standardFee}
                onChange={(e) =>
                  setShipping({ ...shipping, standardFee: e.target.value })
                }
                className="input-glass tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Estimated Delivery (days)
              </label>
              <input
                type="text"
                value={shipping.estimatedDays}
                onChange={(e) =>
                  setShipping({ ...shipping, estimatedDays: e.target.value })
                }
                placeholder="3-5"
                className="input-glass"
              />
            </div>
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-white/5">
            <button
              onClick={() => handleSave('Shipping')}
              disabled={saving}
              className="btn-liquid-gold"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          PAYMENT
      ========================================== */}
      {activeTab === 'payment' && (
        <div className="glass-panel p-8 lg:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="mb-8">
            <h2 className="font-serif text-2xl text-obsidian-50 mb-1">
              Payment <span className="text-gradient-gold italic font-normal">Methods</span>
            </h2>
            <p className="text-sm text-obsidian-400">
              Enable or disable payment options at checkout
            </p>
          </div>

          <div className="space-y-3">
            {[
              {
                key: 'razorpayEnabled',
                title: 'Razorpay',
                desc: 'Accept Credit/Debit Cards, UPI, Net Banking',
              },
              {
                key: 'codEnabled',
                title: 'Cash on Delivery',
                desc: 'Allow customers to pay on delivery',
              },
            ].map((method) => {
              const enabled = payment[method.key];
              return (
                <label
                  key={method.key}
                  className={`flex items-center justify-between p-6 rounded-2xl cursor-pointer transition-all duration-300 border ${
                    enabled
                      ? 'border-gold-400/40 bg-gold-400/5 shadow-gold-glow'
                      : 'border-white/8 bg-white/[0.02] hover:border-white/20'
                  }`}
                >
                  <div>
                    <p className="font-medium text-obsidian-50 mb-1">
                      {method.title}
                    </p>
                    <p className="text-xs text-obsidian-400">{method.desc}</p>
                  </div>
                  <span
                    className={`w-11 h-6 rounded-full relative transition-colors flex-shrink-0 ${
                      enabled
                        ? 'bg-gradient-to-r from-gold-500 to-gold-400 shadow-gold-glow'
                        : 'bg-white/10'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform duration-300 ${
                        enabled ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </span>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) =>
                      setPayment({ ...payment, [method.key]: e.target.checked })
                    }
                    className="hidden"
                  />
                </label>
              );
            })}
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-white/5">
            <button
              onClick={() => handleSave('Payment')}
              disabled={saving}
              className="btn-liquid-gold"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          NOTIFICATIONS
      ========================================== */}
      {activeTab === 'notifications' && (
        <div className="glass-panel p-8 lg:p-10 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="mb-8">
            <h2 className="font-serif text-2xl text-obsidian-50 mb-1">
              Notification <span className="text-gradient-gold italic font-normal">Preferences</span>
            </h2>
            <p className="text-sm text-obsidian-400">
              Choose which events trigger admin notifications
            </p>
          </div>

          <div className="space-y-3">
            {[
              { label: 'New Order', desc: 'When a customer places a new order' },
              { label: 'Order Cancellation', desc: 'When an order is cancelled' },
              { label: 'Low Stock Alert', desc: 'When product stock drops below threshold' },
              { label: 'New Customer', desc: 'When a new customer registers' },
              { label: 'New Review', desc: 'When a customer leaves a review' },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between p-5 rounded-2xl cursor-pointer border border-white/8 bg-white/[0.02] hover:border-gold-400/40 hover:bg-gold-400/5 transition-all duration-300"
              >
                <div>
                  <p className="text-sm font-medium text-obsidian-50 mb-0.5">
                    {item.label}
                  </p>
                  <p className="text-xs text-obsidian-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-4 h-4 accent-gold-400 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-white/5">
            <button
              onClick={() => handleSave('Notification')}
              disabled={saving}
              className="btn-liquid-gold"
            >
              <Save size={14} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;