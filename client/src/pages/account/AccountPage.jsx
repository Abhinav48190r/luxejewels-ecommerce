import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  User, Package, MapPin, Heart, LogOut,
  Edit3, Save, X, Mail, Phone, Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';

const AccountPage = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const response = await authService.getCurrentUser();
      if (response.success) {
        setProfile(response.data);
        setForm({
          name: response.data.name || '',
          phone: response.data.phone || ''
        });
      }
    } catch (error) {
      toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const response = await authService.updateProfile(form);
      if (response.success) {
        updateUser(response.data);
        setProfile(response.data);
        setEditing(false);
        toast.success('Profile updated');
      }
    } catch (error) {
      toast.error('Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { icon: User, label: 'Profile', path: '/account', exact: true },
    { icon: Package, label: 'Orders', path: '/account/orders' },
    { icon: MapPin, label: 'Addresses', path: '/account/addresses' },
    { icon: Heart, label: 'Wishlist', path: '/wishlist' }
  ];

  const isActive = (path, exact) => {
    if (exact) return location.pathname === path;
    return location.pathname.startsWith(path);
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
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'My Account' }]} />

        <div className="mt-6 mb-12">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            Your Account
          </p>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-ink-900">
            {profile?.name?.split(' ')[0] || 'Welcome'}
          </h1>
        </div>

        <div className="flex flex-col lg:flex-row gap-10">
          {/* ==========================================
              SIDEBAR
          ========================================== */}
          <aside className="lg:w-72">
            <div className="lg:sticky lg:top-28">
              {/* User card */}
              <div className="bg-white p-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-gold-500 flex items-center justify-center flex-shrink-0">
                    <span className="font-serif text-2xl text-white">
                      {profile?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-ink-900 truncate">
                      {profile?.name}
                    </p>
                    <p className="text-xs text-taupe-500 truncate">
                      {profile?.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <nav className="bg-white divide-y divide-taupe-100">
                {navItems.map((item) => {
                  const active = isActive(item.path, item.exact);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-3 px-6 py-4 text-sm transition-colors ${
                        active
                          ? 'bg-gold-50 text-gold-600 font-medium border-l-2 border-gold-500'
                          : 'text-taupe-600 hover:bg-ivory-100 hover:text-ink-900'
                      }`}
                    >
                      <item.icon size={16} strokeWidth={1.75} />
                      {item.label}
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-6 py-4 text-sm text-blush-500 hover:bg-blush-100/40 w-full text-left"
                >
                  <LogOut size={16} strokeWidth={1.75} />
                  Sign Out
                </button>
              </nav>
            </div>
          </aside>

          {/* ==========================================
              MAIN CONTENT
          ========================================== */}
          <div className="flex-1">
            {/* Quick stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {[
                { label: 'Orders', value: profile?._count?.orders || 0, path: '/account/orders' },
                { label: 'Addresses', value: profile?._count?.addresses || 0, path: '/account/addresses' },
                { label: 'Wishlist', value: profile?._count?.wishlist || 0, path: '/wishlist' },
                { label: 'Reviews', value: profile?._count?.reviews || 0, path: '#' }
              ].map((stat) => (
                <Link
                  key={stat.label}
                  to={stat.path}
                  className="bg-white p-5 hover:shadow-lux-sm transition-shadow"
                >
                  <p className="font-serif text-3xl text-ink-900 mb-1">
                    {stat.value}
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500">
                    {stat.label}
                  </p>
                </Link>
              ))}
            </div>

            {/* Profile details */}
            <div className="bg-white p-8 lg:p-10">
              <div className="flex items-start justify-between mb-8">
                <div>
                  <h2 className="font-serif text-2xl text-ink-900">Profile Details</h2>
                  <p className="text-sm text-taupe-500 mt-1">
                    Manage your personal information
                  </p>
                </div>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="group inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.15em] font-semibold text-gold-600 hover:text-gold-700 transition-colors"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div>
                    <label className="label-lux">Full Name</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input-lux"
                      required
                    />
                  </div>

                  <div>
                    <label className="label-lux">Phone Number</label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="input-lux"
                    />
                  </div>

                  <div>
                    <label className="label-lux">Email Address</label>
                    <input
                      type="email"
                      value={profile?.email || ''}
                      disabled
                      className="input-lux opacity-60 cursor-not-allowed"
                    />
                    <p className="mt-2 text-xs text-taupe-400">
                      Contact support to change your email
                    </p>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-taupe-200">
                    <button type="submit" disabled={saving} className="btn btn-primary">
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setForm({ name: profile.name, phone: profile.phone || '' });
                      }}
                      className="btn btn-outline"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6">
                  <InfoRow icon={User} label="Full Name" value={profile?.name} />
                  <InfoRow icon={Mail} label="Email Address" value={profile?.email} />
                  <InfoRow icon={Phone} label="Phone Number" value={profile?.phone || 'Not provided'} />
                  <InfoRow
                    icon={Calendar}
                    label="Member Since"
                    value={new Date(profile?.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric'
                    })}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ icon: Icon, label, value }) => (
  <div className="flex items-start gap-4 pb-6 border-b border-taupe-100 last:border-b-0 last:pb-0">
    <div className="w-10 h-10 bg-ivory-200 flex items-center justify-center flex-shrink-0">
      <Icon size={16} className="text-taupe-500" strokeWidth={1.75} />
    </div>
    <div className="flex-1">
      <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 mb-1">
        {label}
      </p>
      <p className="text-ink-900">{value}</p>
    </div>
  </div>
);

export default AccountPage;