import { useState } from 'react';
import {
  Store, Truck, CreditCard, Bell, Save, MapPin, Mail, Phone, Percent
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
    gstPercent: 3
  });

  const [shipping, setShipping] = useState({
    freeShippingThreshold: 5000,
    standardFee: 100,
    estimatedDays: '3-5'
  });

  const [payment, setPayment] = useState({
    razorpayEnabled: true,
    codEnabled: true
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
    { key: 'notifications', label: 'Notifications', icon: Bell }
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1200px] mx-auto">
      {/* Header */}
      <div className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          System
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
          Settings
        </h1>
        <p className="text-taupe-500 mt-2">Manage your store configuration</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 overflow-x-auto no-scrollbar pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-[11px] uppercase tracking-[0.15em] font-semibold whitespace-nowrap transition-colors ${
              activeTab === tab.key
                ? 'bg-ink-900 text-ivory-100'
                : 'bg-white text-taupe-600 hover:text-ink-900'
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
        <div className="bg-white p-8 lg:p-10">
          <div className="mb-8">
            <h2 className="font-serif text-2xl text-ink-900 mb-1">Store Information</h2>
            <p className="text-sm text-taupe-500">
              Basic details that appear across your storefront
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div>
              <label className="label-lux">Store Name</label>
              <input
                type="text"
                value={store.storeName}
                onChange={(e) => setStore({ ...store, storeName: e.target.value })}
                className="input-lux"
              />
            </div>

            <div>
              <label className="label-lux">Contact Email</label>
              <input
                type="email"
                value={store.email}
                onChange={(e) => setStore({ ...store, email: e.target.value })}
                className="input-lux"
              />
            </div>

            <div>
              <label className="label-lux">Phone</label>
              <input
                type="tel"
                value={store.phone}
                onChange={(e) => setStore({ ...store, phone: e.target.value })}
                className="input-lux"
              />
            </div>

            <div>
              <label className="label-lux">GST Percentage (%)</label>
              <input
                type="number"
                value={store.gstPercent}
                onChange={(e) => setStore({ ...store, gstPercent: e.target.value })}
                className="input-lux"
                step="0.01"
              />
            </div>

            <div className="md:col-span-2">
              <label className="label-lux">Business Address</label>
              <textarea
                value={store.address}
                onChange={(e) => setStore({ ...store, address: e.target.value })}
                rows={2}
                className="input-lux resize-none"
              />
            </div>
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-taupe-200">
            <button
              onClick={() => handleSave('Store')}
              disabled={saving}
              className="btn btn-primary"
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
        <div className="bg-white p-8 lg:p-10">
          <div className="mb-8">
            <h2 className="font-serif text-2xl text-ink-900 mb-1">Shipping Configuration</h2>
            <p className="text-sm text-taupe-500">
              Set your shipping fees and delivery estimates
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            <div>
              <label className="label-lux">Free Shipping Threshold (₹)</label>
              <input
                type="number"
                value={shipping.freeShippingThreshold}
                onChange={(e) => setShipping({ ...shipping, freeShippingThreshold: e.target.value })}
                className="input-lux"
              />
              <p className="text-xs text-taupe-500 mt-2">
                Orders above this amount ship free
              </p>
            </div>

            <div>
              <label className="label-lux">Standard Shipping Fee (₹)</label>
              <input
                type="number"
                value={shipping.standardFee}
                onChange={(e) => setShipping({ ...shipping, standardFee: e.target.value })}
                className="input-lux"
              />
            </div>

            <div>
              <label className="label-lux">Estimated Delivery (days)</label>
              <input
                type="text"
                value={shipping.estimatedDays}
                onChange={(e) => setShipping({ ...shipping, estimatedDays: e.target.value })}
                placeholder="3-5"
                className="input-lux"
              />
            </div>
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-taupe-200">
            <button
              onClick={() => handleSave('Shipping')}
              disabled={saving}
              className="btn btn-primary"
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
        <div className="bg-white p-8 lg:p-10">
          <div className="mb-8">
            <h2 className="font-serif text-2xl text-ink-900 mb-1">Payment Methods</h2>
            <p className="text-sm text-taupe-500">
              Enable or disable payment options at checkout
            </p>
          </div>

          <div className="space-y-4">
            {[
              { key: 'razorpayEnabled', title: 'Razorpay', desc: 'Accept Credit/Debit Cards, UPI, Net Banking' },
              { key: 'codEnabled', title: 'Cash on Delivery', desc: 'Allow customers to pay on delivery' }
            ].map((method) => (
              <label
                key={method.key}
                className="flex items-center justify-between p-6 border border-taupe-200 cursor-pointer hover:border-gold-500 transition-colors"
              >
                <div>
                  <p className="font-medium text-ink-900 mb-1">{method.title}</p>
                  <p className="text-xs text-taupe-500">{method.desc}</p>
                </div>
                <span className={`w-11 h-6 rounded-full transition-colors relative ${
                  payment[method.key] ? 'bg-gold-500' : 'bg-taupe-300'
                }`}>
                  <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                    payment[method.key] ? 'translate-x-5' : 'translate-x-0.5'
                  }`} />
                </span>
                <input
                  type="checkbox"
                  checked={payment[method.key]}
                  onChange={(e) => setPayment({ ...payment, [method.key]: e.target.checked })}
                  className="hidden"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-taupe-200">
            <button
              onClick={() => handleSave('Payment')}
              disabled={saving}
              className="btn btn-primary"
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
        <div className="bg-white p-8 lg:p-10">
          <div className="mb-8">
            <h2 className="font-serif text-2xl text-ink-900 mb-1">Notification Preferences</h2>
            <p className="text-sm text-taupe-500">
              Choose which events trigger admin notifications
            </p>
          </div>

          <div className="space-y-3">
            {[
              { label: 'New Order', desc: 'When a customer places a new order' },
              { label: 'Order Cancellation', desc: 'When an order is cancelled' },
              { label: 'Low Stock Alert', desc: 'When product stock drops below threshold' },
              { label: 'New Customer', desc: 'When a new customer registers' },
              { label: 'New Review', desc: 'When a customer leaves a review' }
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between p-5 border border-taupe-200 cursor-pointer hover:border-gold-500 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-ink-900 mb-0.5">{item.label}</p>
                  <p className="text-xs text-taupe-500">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-4 h-4 accent-gold-500"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end mt-10 pt-6 border-t border-taupe-200">
            <button
              onClick={() => handleSave('Notification')}
              disabled={saving}
              className="btn btn-primary"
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