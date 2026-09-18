import { useState, useEffect } from 'react';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import Modal from '../../components/common/Modal';
import {
  Shield, UserPlus, Search, CheckCircle, XCircle,
  Trash2, Key, Mail, Phone, Calendar
} from 'lucide-react';
import toast from 'react-hot-toast';

const AdminStaff = () => {
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });

  useEffect(() => { loadStaff(); }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const response = await adminService.getStaff();
      if (response.success) setStaff(response.data);
    } catch {
      toast.error('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!form.name || !form.email || !form.password) {
      return toast.error('Please fill all required fields');
    }
    if (form.password.length < 8) {
      return toast.error('Password must be at least 8 characters');
    }
    setSaving(true);
    try {
      const response = await adminService.createStaff(form);
      if (response.success) {
        toast.success('Staff member added');
        setShowModal(false);
        setForm({ name: '', email: '', phone: '', password: '' });
        loadStaff();
      } else {
        toast.error(response.message || 'Failed to add');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (member) => {
    if (member.email === 'admin@luxejewels.com') {
      return toast.error('Cannot deactivate the primary admin');
    }
    if (!window.confirm(`${member.isActive ? 'Deactivate' : 'Activate'} ${member.email}?`)) return;
    try {
      const response = await adminService.updateStaff(member.id, {
        isActive: !member.isActive
      });
      if (response.success) {
        toast.success(member.isActive ? 'Deactivated' : 'Activated');
        loadStaff();
      }
    } catch {
      toast.error('Failed to update');
    }
  };

  const handleDelete = async (member) => {
    if (member.email === 'admin@luxejewels.com') {
      return toast.error('Cannot delete the primary admin');
    }
    if (!window.confirm(`Delete ${member.email}? This cannot be undone.`)) return;
    try {
      const response = await adminService.deleteStaff(member.id);
      if (response.success) {
        toast.success('Staff member removed');
        loadStaff();
      }
    } catch {
      toast.error('Failed to delete');
    }
  };

  const filtered = staff.filter((s) =>
    !search
    || s.name.toLowerCase().includes(search.toLowerCase())
    || s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
            System
          </p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900">
            Staff
          </h1>
          <p className="text-taupe-500 mt-2">
            {staff.length} admin {staff.length === 1 ? 'user' : 'users'}
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="btn btn-primary self-start md:self-auto"
        >
          <UserPlus size={16} />
          Add Staff
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-gold-50 border-l-2 border-gold-500 p-5 mb-8 flex items-start gap-4">
        <Shield size={20} className="text-gold-600 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
        <div>
          <p className="text-sm font-medium text-ink-900 mb-1">Admin Access</p>
          <p className="text-xs text-taupe-600 leading-relaxed">
            Staff members have full access to manage products, orders, and customers.
            The primary admin account cannot be deactivated or deleted.
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-taupe-400" size={16} />
          <input
            type="text"
            placeholder="Search staff..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-ivory-100 border border-taupe-200 text-sm
                       focus:outline-none focus:border-gold-500 transition-colors"
          />
        </div>
      </div>

      {/* Staff grid */}
      {loading ? (
        <div className="flex justify-center items-center py-20 bg-white">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white p-16 text-center">
          <Shield size={48} className="text-taupe-300 mx-auto mb-6" strokeWidth={1.5} />
          <h2 className="font-serif text-2xl text-ink-900 mb-3">No staff members</h2>
          <p className="text-taupe-500 mb-8">Add admin users to help manage your store.</p>
          <button onClick={() => setShowModal(true)} className="btn btn-primary inline-flex">
            <UserPlus size={16} />
            Add Staff
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((member) => {
            const isPrimary = member.email === 'admin@luxejewels.com';

            return (
              <div key={member.id} className="bg-white p-6 relative">
                {isPrimary && (
                  <span className="absolute top-5 right-5 text-[9px] bg-gold-500 text-white px-2.5 py-1 uppercase tracking-[0.2em] font-semibold">
                    Primary
                  </span>
                )}

                {/* Avatar + Name */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 bg-gold-500 flex items-center justify-center flex-shrink-0">
                    <span className="font-serif text-2xl text-white">
                      {member.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-ink-900 truncate pr-16">
                      {member.name}
                    </p>
                    <p className="text-xs text-taupe-500 truncate">{member.email}</p>
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-2.5 text-sm border-t border-taupe-100 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-taupe-500 flex items-center gap-2 text-xs">
                      <Shield size={12} />
                      Role
                    </span>
                    <span className="font-medium text-ink-900 text-xs uppercase tracking-wider">
                      Admin
                    </span>
                  </div>
                  {member.phone && (
                    <div className="flex items-center justify-between">
                      <span className="text-taupe-500 flex items-center gap-2 text-xs">
                        <Phone size={12} />
                        Phone
                      </span>
                      <span className="text-ink-800 text-xs">{member.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-taupe-500 flex items-center gap-2 text-xs">
                      <Calendar size={12} />
                      Joined
                    </span>
                    <span className="text-ink-800 text-xs">
                      {new Date(member.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-taupe-500 flex items-center gap-2 text-xs">
                      {member.isActive ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      Status
                    </span>
                    <span className={`text-[10px] uppercase tracking-[0.15em] font-semibold ${
                      member.isActive ? 'text-sage-600' : 'text-blush-500'
                    }`}>
                      {member.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-6 pt-4 border-t border-taupe-100">
                  <button
                    onClick={() => handleToggleActive(member)}
                    disabled={isPrimary}
                    className={`flex-1 py-2 text-[10px] uppercase tracking-[0.15em] font-semibold transition-colors ${
                      isPrimary
                        ? 'opacity-30 cursor-not-allowed bg-taupe-100 text-taupe-500'
                        : member.isActive
                        ? 'bg-blush-100 text-blush-500 hover:bg-blush-500 hover:text-white'
                        : 'bg-sage-100 text-sage-600 hover:bg-sage-500 hover:text-white'
                    }`}
                  >
                    {member.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(member)}
                    disabled={isPrimary}
                    className={`p-2 transition-colors ${
                      isPrimary
                        ? 'opacity-30 cursor-not-allowed text-taupe-400'
                        : 'text-taupe-500 hover:text-blush-500 hover:bg-blush-100/40'
                    }`}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Add Staff Member"
      >
        <div className="space-y-6">
          <div className="bg-gold-50 border border-gold-200 p-4">
            <p className="text-xs text-gold-800 flex items-start gap-2 leading-relaxed">
              <Shield size={13} className="mt-0.5 flex-shrink-0" />
              Staff members have full admin access. Share credentials securely.
            </p>
          </div>

          <div>
            <label className="label-lux">Full Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-lux"
            />
          </div>

          <div>
            <label className="label-lux">Email *</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input-lux"
            />
          </div>

          <div>
            <label className="label-lux">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="input-lux"
            />
          </div>

          <div>
            <label className="label-lux">Password *</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 8 characters"
              className="input-lux"
            />
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-taupe-200">
            <button onClick={() => setShowModal(false)} className="btn btn-outline">
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={saving}
              className="btn btn-primary"
            >
              <UserPlus size={14} />
              {saving ? 'Adding...' : 'Add Staff'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminStaff;