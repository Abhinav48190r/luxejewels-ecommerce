import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import { MapPin, Plus, Trash2, Edit3, Check, X, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const AddressesPage = () => {
  const [searchParams] = useSearchParams();
  const isFirstTime = searchParams.get('firstTime') === 'true';

  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(isFirstTime);
  const [editingAddress, setEditingAddress] = useState(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    fullName: '',
    phone: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true
  };

  const [form, setForm] = useState(emptyForm);
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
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

  const validate = () => {
    if (!form.fullName?.trim() || form.fullName.trim().length < 2) return 'Full name is required';
    if (!form.phone?.trim() || form.phone.replace(/\D/g, '').length < 8) return 'Valid phone is required';
    if (!form.addressLine1?.trim() || form.addressLine1.trim().length < 3) return 'Address line 1 is required';
    if (!form.city?.trim() || form.city.trim().length < 2) return 'City is required';
    if (!form.state?.trim() || form.state.trim().length < 2) return 'State is required';
    if (!form.postalCode?.trim() || form.postalCode.trim().length < 3) return 'Postal code is required';
    if (!form.country?.trim() || form.country.trim().length < 2) return 'Country is required';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validate();
    if (error) return toast.error(error);

    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2?.trim() || null,
        city: form.city.trim(),
        state: form.state.trim(),
        postalCode: form.postalCode.trim(),
        country: form.country.trim(),
        isDefault: form.isDefault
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

        if (isFirstTime) {
          setTimeout(() => {
            toast.success('You\'re all set! Start shopping.');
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
    setShowForm(true);
  };

  const handleCancel = () => {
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
    <div className="bg-ivory-100 min-h-screen">
      <div className="container-lux py-8 lg:py-12">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Addresses' }]} />

        <div className="mt-6 mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
              Shipping
            </p>
            <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
              {isFirstTime ? 'Add Your Address' : 'Saved Addresses'}
            </h1>
            <p className="text-taupe-500 mt-2">
              {isFirstTime
                ? 'Add a shipping address to complete your checkout quickly.'
                : `${addresses.length} address${addresses.length !== 1 ? 'es' : ''} saved`}
            </p>
          </div>
          {!showForm && addresses.length > 0 && (
            <button onClick={() => setShowForm(true)} className="btn btn-primary self-start md:self-auto">
              <Plus size={16} />
              Add New Address
            </button>
          )}
        </div>

        {/* First-time welcome banner */}
        {isFirstTime && !showForm && addresses.length === 0 && (
          <div className="bg-gold-50 border-l-2 border-gold-500 p-6 mb-8">
            <p className="font-serif text-lg text-ink-900 mb-1">Welcome to LuxeJewels</p>
            <p className="text-sm text-taupe-600">
              Add your shipping details to enable checkout.
            </p>
          </div>
        )}

        {/* ==========================================
            FORM
        ========================================== */}
        {showForm && (
          <div className="bg-white p-8 lg:p-10 mb-10 animate-fade-up">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-serif text-2xl text-ink-900">
                {editingAddress ? 'Edit Address' : 'New Address'}
              </h2>
              {!isFirstTime && (
                <button onClick={handleCancel} className="p-2 text-taupe-400 hover:text-ink-700">
                  <X size={20} />
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-6">
              <div className="md:col-span-2">
                <label className="label-lux">Full Name *</label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="input-lux"
                  required
                />
              </div>

              <div>
                <label className="label-lux">Phone Number *</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="input-lux"
                  required
                />
              </div>

              <div>
                <label className="label-lux">Country *</label>
                <input
                  type="text"
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="input-lux"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="label-lux">Address Line 1 *</label>
                <input
                  type="text"
                  value={form.addressLine1}
                  onChange={(e) => setForm({ ...form, addressLine1: e.target.value })}
                  placeholder="House / Flat number, Street"
                  className="input-lux"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="label-lux">Address Line 2</label>
                <input
                  type="text"
                  value={form.addressLine2}
                  onChange={(e) => setForm({ ...form, addressLine2: e.target.value })}
                  placeholder="Landmark, Area (optional)"
                  className="input-lux"
                />
              </div>

              <div>
                <label className="label-lux">City *</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="input-lux"
                  required
                />
              </div>

              <div>
                <label className="label-lux">State *</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm({ ...form, state: e.target.value })}
                  className="input-lux"
                  required
                />
              </div>

              <div>
                <label className="label-lux">Postal Code *</label>
                <input
                  type="text"
                  value={form.postalCode}
                  onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                  className="input-lux"
                  required
                />
              </div>

              <label className="flex items-center gap-3 cursor-pointer md:col-span-2 pt-2">
                <span className={`w-4 h-4 border flex items-center justify-center transition-colors ${
                  form.isDefault ? 'border-gold-500 bg-gold-500' : 'border-taupe-300'
                }`}>
                  {form.isDefault && <Check size={12} className="text-white" />}
                </span>
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                  className="hidden"
                />
                <span className="text-sm text-taupe-600">Set as default shipping address</span>
              </label>

              <div className="md:col-span-2 flex flex-wrap gap-3 pt-6 border-t border-taupe-200">
                <button type="submit" disabled={saving} className="btn btn-primary">
                  {saving ? 'Saving...' : editingAddress ? 'Update Address' : 'Save Address'}
                </button>
                {!isFirstTime && (
                  <button type="button" onClick={handleCancel} className="btn btn-outline">
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {/* ==========================================
            ADDRESS LIST
        ========================================== */}
        {!showForm && addresses.length === 0 ? (
          <div className="bg-white p-16 text-center">
            <MapPin size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
            <h2 className="font-serif text-2xl text-ink-900 mb-3">No addresses yet</h2>
            <p className="text-taupe-500 mb-8 max-w-md mx-auto">
              Add a shipping address to speed up checkout.
            </p>
            <button onClick={() => setShowForm(true)} className="btn btn-primary inline-flex">
              <Plus size={16} />
              Add Address
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {addresses.map((address) => (
              <div key={address.id} className="bg-white p-6 relative group">
                {address.isDefault && (
                  <span className="absolute top-5 right-5 text-[9px] bg-gold-500 text-white px-2.5 py-1 uppercase tracking-[0.2em] font-semibold">
                    Default
                  </span>
                )}

                <MapPin size={18} className="text-taupe-400 mb-4" strokeWidth={1.5} />

                <h3 className="font-serif text-lg text-ink-900 mb-3 pr-16">
                  {address.fullName}
                </h3>

                <div className="text-sm text-taupe-600 space-y-0.5 leading-relaxed">
                  <p>{address.addressLine1}</p>
                  {address.addressLine2 && <p>{address.addressLine2}</p>}
                  <p>{address.city}, {address.state} {address.postalCode}</p>
                  <p>{address.country}</p>
                </div>

                <p className="text-xs text-taupe-500 mt-3 pt-3 border-t border-taupe-100">
                  {address.phone}
                </p>

                <div className="flex gap-2 mt-5 pt-4 border-t border-taupe-100">
                  <button
                    onClick={() => handleEdit(address)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs uppercase tracking-[0.15em] font-semibold text-taupe-600 hover:text-gold-600 transition-colors"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(address.id)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-2 text-xs uppercase tracking-[0.15em] font-semibold text-taupe-600 hover:text-blush-500 transition-colors"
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