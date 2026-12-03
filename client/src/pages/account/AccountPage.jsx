import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authService } from '../../services/authService';
import Loader from '../../components/common/Loader';
import Breadcrumb from '../../components/common/Breadcrumb';
import {
  User, Package, MapPin, Heart, LogOut,
  Edit3, Mail, Phone, Calendar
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
    <div className="min-h-screen relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/8 -top-40 -right-40" aria-hidden="true" />

      <div className="container-lux py-8 lg:py-12 relative">
        <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'My Account' }]} />

        <div className="mt-6 mb-12">
          <p className="eyebrow mb-3">Your Account</p>
          <h1 className="font-serif text-5xl md:text-6xl font-bold text-obsidian-50">
            {profile?.name?.split(' ')[0] || 'Welcome'}
            <span className="text-gradient-gold italic font-normal">.</span>
          </h1>
        </div>

        <div className="flex flex-col lg:flex-row gap-10">

          {/* SIDEBAR */}
          <aside className="lg:w-72">
            <div className="lg:sticky lg:top-28 space-y-6">

              {/* User card */}
              <div className="glass-panel p-6">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 flex items-center justify-center flex-shrink-0 shadow-gold-glow">
                    <span className="font-serif text-2xl text-[#0A0A0A] font-bold">
                      {profile?.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-obsidian-50 truncate">
                      {profile?.name}
                    </p>
                    <p className="text-xs text-obsidian-400 truncate mt-0.5">
                      {profile?.email}
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation */}
              <nav className="glass-panel overflow-hidden">
                {navItems.map((item) => {
                  const active = isActive(item.path, item.exact);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-3 px-6 py-4 text-sm transition-all duration-300 border-l-2 ${
                        active
                          ? 'bg-gold-400/10 text-gold-600 border-gold-400 shadow-[inset_0_0_20px_rgba(212,175,55,0.08)]'
                          : 'text-obsidian-300 border-transparent hover:bg-obsidian-700/30 hover:text-obsidian-100 hover:border-gold-400/30'
                      }`}
                    >
                      <item.icon size={16} strokeWidth={1.75} />
                      {item.label}
                    </Link>
                  );
                })}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-3 px-6 py-4 text-sm text-ruby-500 hover:bg-ruby-500/10 w-full text-left border-l-2 border-transparent transition-all duration-300"
                >
                  <LogOut size={16} strokeWidth={1.75} />
                  Sign Out
                </button>
              </nav>
            </div>
          </aside>

          {/* MAIN CONTENT */}
          <div className="flex-1">
            {/* Quick stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
              {[
                { label: 'Orders', value: profile?._count?.orders || 0, path: '/account/orders' },
                { label: 'Addresses', value: profile?._count?.addresses || 0, path: '/account/addresses' },
                { label: 'Wishlist', value: profile?._count?.wishlist || 0, path: '/wishlist' },
                { label: 'Reviews', value: profile?._count?.reviews || 0, path: '#' }
              ].map((stat) => (
                <Link key={stat.label} to={stat.path} className="glass-card p-5 group">
                  <p className="font-serif text-3xl text-gradient-gold mb-1 tabular-nums group-hover:scale-105 transition-transform origin-left">
                    {stat.value}
                  </p>
                  <p className="text-[10px] uppercase tracking-[0.24em] text-obsidian-400">
                    {stat.label}
                  </p>
                </Link>
              ))}
            </div>

            {/* Profile details */}
            <div className="glass-panel p-8 lg:p-10 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

              <div className="flex items-start justify-between mb-8 flex-wrap gap-4">
                <div>
                  <h2 className="font-serif text-2xl text-obsidian-50">
                    Profile <span className="text-gradient-gold italic font-normal">Details</span>
                  </h2>
                  <p className="text-sm text-obsidian-400 mt-1">
                    Manage your personal information
                  </p>
                </div>
                {!editing && (
                  <button
                    onClick={() => setEditing(true)}
                    className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-gold-500 hover:text-gold-400 transition-colors"
                  >
                    <Edit3 size={12} />
                    Edit
                  </button>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input-glass"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="input-glass"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={profile?.email || ''}
                      disabled
                      className="input-glass opacity-50 cursor-not-allowed"
                    />
                    <p className="mt-2 text-xs text-obsidian-500">
                      Contact support to change your email
                    </p>
                  </div>

                  <div className="flex gap-3 pt-6 border-t border-obsidian-700/30">
                    <button type="submit" disabled={saving} className="btn-liquid-gold">
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(false);
                        setForm({ name: profile.name, phone: profile.phone || '' });
                      }}
                      className="btn-glass"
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
  <div className="flex items-start gap-4 pb-6 border-b border-obsidian-700/30 last:border-b-0 last:pb-0">
    <div className="w-11 h-11 rounded-xl bg-obsidian-700/20 border border-obsidian-700/40 flex items-center justify-center flex-shrink-0">
      <Icon size={16} className="text-gold-400" strokeWidth={1.75} />
    </div>
    <div className="flex-1">
      <p className="text-[10px] uppercase tracking-[0.24em] text-gold-500/80 mb-1.5">
        {label}
      </p>
      <p className="text-obsidian-100">{value}</p>
    </div>
  </div>
);

export default AccountPage;