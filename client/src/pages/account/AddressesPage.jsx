import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { MapPin, Plus, Trash2, Edit3, Check, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AccountNav from '../../components/account/AccountNav';

const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
];
const digits = (v) => String(v || '').replace(/\D/g, '');
// accepts 98765 43210, +91 98765 43210, 098765 43210
const tenDigitPhone = (v) => { const d = digits(v); return d.length === 12 && d.startsWith('91') ? d.slice(2) : d.length === 11 && d.startsWith('0') ? d.slice(1) : d; };

const Field = ({ id, label, required, error, hint, className = '', children }) => (
  <div className={className}>
    <label htmlFor={id} className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
      {label}{required ? ' *' : ''}
    </label>
    {children}
    {error ? <p id={`${id}-err`} className="text-xs text-ruby-400 mt-1.5 break-words" role="alert">{error}</p>
      : hint ? <p className="text-xs text-obsidian-400 mt-1.5">{hint}</p> : null}
  </div>
);

const AddressesPage = () => {
  const [searchParams] = useSearchParams();
  const isFirstTime = searchParams.get('firstTime') === 'true';
  // e.g. ?return=/checkout — go back there after saving (internal paths only)
  const returnTo = (() => { const r = searchParams.get('return'); return r && r.startsWith('/') && !r.startsWith('//') ? r : null; })();

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(isFirstTime || searchParams.get('new') === '1');
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const emptyForm = {
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: false
  };

  const [form, setForm] = useState(emptyForm);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: window.location.pathname + window.location.search } });
      return;
    }
    loadAddresses();
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    if (isFirstTime && user && !form.fullName) {
      setForm((f) => ({ ...f, fullName: user.name || '' }));
    }
  }, [isFirstTime, user]);

  const loadAddresses = async () => {
    try {
      setLoading(true);
      const response = await authService.getAddresses();
      if (response.success) {
        setAddresses(response.data);
        if (response.data.length > 0 && isFirstTime) setShowForm(false);
      }
    } catch (error) {
      toast.error('Failed to load addresses');
    } finally {
      setLoading(false);
    }
  };

  const isIndia = (form.country || '').trim().toLowerCase() === 'india';
  const validate = () => {
    const e = {};
    if ((form.fullName || '').trim().length < 2) e.fullName = 'Please enter the full name of the person receiving the order.';
    if (isIndia ? !/^[6-9]\d{9}$/.test(tenDigitPhone(form.phone)) : digits(form.phone).length < 8) e.phone = isIndia ? 'Enter a 10-digit mobile number, e.g. 98765 43210.' : 'Enter a valid phone number.';
    if ((form.addressLine1 || '').trim().length < 3) e.addressLine1 = 'Please enter the house / flat number and street.';
    if ((form.city || '').trim().length < 2) e.city = 'Please enter the city.';
    if ((form.state || '').trim().length < 2) e.state = 'Please choose the state.';
    if (isIndia ? !/^[1-9]\d{5}$/.test((form.postalCode || '').trim()) : (form.postalCode || '').trim().length < 3) e.postalCode = isIndia ? 'PIN code must be 6 digits.' : 'Please enter the postal code.';
    if ((form.country || '').trim().length < 2) e.country = 'Please enter the country.';
    return e;
  };
  const set = (k) => (ev) => { setForm({ ...form, [k]: ev.target.value }); if (errors[k]) setErrors({ ...errors, [k]: undefined }); };
  const invalid = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `addr-${k}-err` } : {});

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`addr-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: isIndia ? tenDigitPhone(form.phone) : form.phone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2?.trim() || null,
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country.trim(),
        // the first address is always the default
        isDefault: form.isDefault || addresses.length === 0 || (editingAddress && addresses.length === 1)
      };

      const response = editingAddress
        ? await authService.updateAddress(editingAddress.id, payload)
        : await authService.createAddress(payload);

      if (response.success) {
        toast.success(editingAddress ? 'Address updated' : 'Address added');
        setShowForm(false);
        setEditingAddress(null);
        setForm(emptyForm);
        await loadAddresses();

        if (returnTo && !editingAddress) {
          navigate(returnTo);
          return;
        }
        if (isFirstTime) {
          setTimeout(() => {
            toast.success("You're all set! Start shopping.");
            navigate('/products');
          }, 800);
        }
      } else {
        toast.error(response.message || 'Failed to save');
      }
    } catch (error) {
      const msg = error.response?.data?.errors?.[0]?.message
        || error.response?.data?.message
        || 'Failed to save address';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this address?')) return;
    try {
      const response = await authService.deleteAddress(id);
      if (response.success) {
        toast.success('Address removed');
        loadAddresses();
      }
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const handleEdit = (address) => {
    setEditingAddress(address);
    setForm({
      fullName: address.fullName || '',
      phone: address.phone || '',
      addressLine1: address.addressLine1 || '',
      addressLine2: address.addressLine2 || '',
      city: address.city || '',
      state: address.state || '',
      postalCode: address.postalCode || '',
      country: address.country || 'India',
      isDefault: address.isDefault || false
    });
    setErrors({});
    setShowForm(true);
  };

  const openNew = () => {
    setEditingAddress(null);
    setErrors({});
    setForm({ ...emptyForm, fullName: addresses.length === 0 ? user?.name || '' : '', isDefault: addresses.length === 0 });
    setShowForm(true);
  };

  const handleCancel = () => {
    setErrors({});
    setShowForm(false);
    setEditingAddress(null);
    setForm(emptyForm);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40" aria-hidden="true" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'My Account', link: '/account' }, { label: 'Addresses' }]} />

        <div className="mt-6 mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">Shipping</p>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-obsidian-50">
              {isFirstTime ? 'Add Your ' : 'Saved '}
              <span className="text-gradient-gold italic font-normal">
                {isFirstTime ? 'Address' : 'Addresses'}
              </span>
            </h1>
            <p className="text-obsidian-400 mt-2">
              {isFirstTime
                ? 'Add a shipping address to complete your checkout quickly.'
                : `${addresses.length} address${addresses.length !== 1 ? 'es' : ''} saved`}
            </p>
          </div>
          {!showForm && addresses.length > 0 && (
            <button
              onClick={openNew}
              className="btn-liquid-gold self-start md:self-auto"
            >
              <Plus size={16} />
              Add New Address
            </button>
          )}
        </div>

        {!isFirstTime && !returnTo && <AccountNav className="-mt-4 mb-8" />}

        {/* First-time welcome banner */}
        {isFirstTime && !showForm && addresses.length === 0 && (
          <div className="glass-card p-6 mb-8 border-l-2 !border-l-gold-400">
            <p className="font-serif text-lg text-obsidian-50 mb-1">Welcome to LuxeJewels</p>
            <p className="text-sm text-obsidian-300">
              Add your shipping details to enable checkout.
            </p>
          </div>
        )}

        {/* FORM */}
        {showForm && (
          <div className="glass-panel p-8 lg:p-10 mb-10 animate-fade-up relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

            <div className="flex items-center justify-between mb-8">
              <h2 className="font-serif text-2xl text-obsidian-50">
                {editingAddress ? (
                  <>Edit <span className="text-gradient-gold italic font-normal">Address</span></>
                ) : (
                  <>New <span className="text-gradient-gold italic font-normal">Address</span></>
                )}
              </h2>
              {!isFirstTime && (
                <button
                  onClick={handleCancel}
                  aria-label="Close the address form"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-obsidian-400 hover:text-obsidian-100 hover:bg-obsidian-700/30 transition-colors"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
              <Field id="addr-fullName" label="Full name" required error={errors.fullName} className="md:col-span-2">
                <input id="addr-fullName" type="text" autoComplete="name" value={form.fullName} onChange={set('fullName')} className="input-glass" {...invalid('fullName')} />
              </Field>

              <Field id="addr-phone" label="Mobile number" required error={errors.phone} hint={isIndia ? 'For delivery updates — 10 digits' : null}>
                <input id="addr-phone" type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="98765 43210" className="input-glass" {...invalid('phone')} />
              </Field>

              <Field id="addr-country" label="Country" required error={errors.country}>
                <input id="addr-country" type="text" autoComplete="country-name" value={form.country} onChange={set('country')} className="input-glass" {...invalid('country')} />
              </Field>

              <Field id="addr-addressLine1" label="Address line 1" required error={errors.addressLine1} className="md:col-span-2">
                <input id="addr-addressLine1" type="text" autoComplete="address-line1" value={form.addressLine1} onChange={set('addressLine1')} placeholder="House / flat number, street" className="input-glass" {...invalid('addressLine1')} />
              </Field>

              <Field id="addr-addressLine2" label="Address line 2" className="md:col-span-2">
                <input id="addr-addressLine2" type="text" autoComplete="address-line2" value={form.addressLine2} onChange={set('addressLine2')} placeholder="Landmark, area (optional)" className="input-glass" />
              </Field>

              <Field id="addr-postalCode" label={isIndia ? 'PIN code' : 'Postal code'} required error={errors.postalCode}>
                <input id="addr-postalCode" type="text" inputMode={isIndia ? 'numeric' : 'text'} maxLength={isIndia ? 6 : 12} autoComplete="postal-code" value={form.postalCode}
                  onChange={(e) => set('postalCode')({ target: { value: isIndia ? digits(e.target.value) : e.target.value } })} className="input-glass" {...invalid('postalCode')} />
              </Field>

              <Field id="addr-city" label="City" required error={errors.city}>
                <input id="addr-city" type="text" autoComplete="address-level2" value={form.city} onChange={set('city')} className="input-glass" {...invalid('city')} />
              </Field>

              <Field id="addr-state" label="State" required error={errors.state} className="md:col-span-2">
                {isIndia ? (
                  <select id="addr-state" autoComplete="address-level1" value={INDIAN_STATES.includes(form.state) ? form.state : ''} onChange={set('state')} className="input-glass cursor-pointer" {...invalid('state')}>
                    <option value="" className="bg-obsidian-800">Choose a state</option>
                    {INDIAN_STATES.map((st) => <option key={st} value={st} className="bg-obsidian-800">{st}</option>)}
                  </select>
                ) : (
                  <input id="addr-state" type="text" autoComplete="address-level1" value={form.state} onChange={set('state')} className="input-glass" {...invalid('state')} />
                )}
              </Field>

              {(addresses.length > 0 && !(editingAddress && addresses.length === 1)) && (
                <label className="flex items-center gap-3 cursor-pointer md:col-span-2 pt-2 rounded focus-within:ring-2 focus-within:ring-gold-400/60">
                  <span className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${form.isDefault ? 'border-gold-400 bg-gold-400/20 shadow-gold-glow' : 'border-obsidian-600'}`}>
                    {form.isDefault && <Check size={11} className="text-gold-400" strokeWidth={3} />}
                  </span>
                  <input type="checkbox" checked={form.isDefault} onChange={(e) => setForm({ ...form, isDefault: e.target.checked })} className="sr-only" />
                  <span className="text-sm text-obsidian-200">Make this my default shipping address</span>
                </label>
              )}

              <div className="md:col-span-2 flex flex-wrap gap-3 pt-6 border-t border-obsidian-700/30">
                <button type="submit" disabled={saving} className="btn-liquid-gold">
                  {saving ? 'Saving...' : editingAddress ? 'Update Address' : returnTo ? 'Save and continue' : 'Save Address'}
                </button>
                {!isFirstTime && (
                  <button type="button" onClick={handleCancel} className="btn-glass">Cancel</button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ADDRESS LIST */}
        {!showForm && addresses.length === 0 ? (
          <div className="glass-panel p-16 text-center">
            <div className="relative mb-6 inline-block">
              <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
                <MapPin size={32} className="text-gold-400" strokeWidth={1.5} />
              </div>
            </div>
            <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No addresses yet</h2>
            <p className="text-obsidian-400 mb-8 max-w-md mx-auto">
              Add a shipping address to speed up checkout.
            </p>
            <button onClick={openNew} className="btn-liquid-gold inline-flex">
              <Plus size={16} />
              Add Address
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {addresses.map((address) => (
              <div key={address.id} className="glass-card p-6 relative group">
                {address.isDefault && (
                  <span className="absolute top-5 right-5 badge-gold">
                    Default
                  </span>
                )}

                <MapPin size={18} className="text-gold-400 mb-4" strokeWidth={1.5} />

                <h3 className="font-serif text-lg text-obsidian-50 mb-3 pr-16">
                  {address.fullName}
                </h3>

                <div className="text-sm text-obsidian-300 space-y-0.5 leading-relaxed">
                  <p>{address.addressLine1}</p>
                  {address.addressLine2 && <p>{address.addressLine2}</p>}
                  <p>{address.city}, {address.state} {address.postalCode}</p>
                  <p>{address.country}</p>
                </div>

                <p className="text-xs text-obsidian-500 mt-3 pt-3 border-t border-obsidian-700/30">
                  {address.phone}
                </p>

                <div className="flex gap-2 mt-5 pt-4 border-t border-obsidian-700/30">
                  <button
                    onClick={() => handleEdit(address)}
                    aria-label={`Edit address of ${address.fullName}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-gold-500 transition-colors rounded-lg hover:bg-gold-400/5"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(address.id)}
                    aria-label={`Remove address of ${address.fullName}`}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-[10px] uppercase tracking-[0.2em] font-semibold text-obsidian-300 hover:text-ruby-500 transition-colors rounded-lg hover:bg-ruby-500/5"
                  >
                    <Trash2 size={12} />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AddressesPage;