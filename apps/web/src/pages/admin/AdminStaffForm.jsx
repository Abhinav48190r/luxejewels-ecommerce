import { useState, useEffect } from 'react';
import { MODULES } from '@luxe/shared/permissions';
import { useNavigate, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Breadcrumb from '../../components/common/Breadcrumb';
import { ArrowLeft, Check, RefreshCw, Shield, UserPlus } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminStaffForm = () => {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    staffRoleId: ''
  });
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    adminService.getRoles()
      .then((r) => { if (r.success) setRoles(r.data.roles); })
      .catch(() => toast.error('Could not load roles'));
  }, []);
  const chosen = roles.find((r) => r.id === form.staffRoleId);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.email || !form.password || !form.staffRoleId) {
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
        navigate('/admin/staff');
      } else {
        toast.error(response.message || 'Failed to add');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to add');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1200px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Staff', link: '/admin/staff' },
          { label: 'New' }
        ]}
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mt-6 mb-10">
        <div>
          <Link
            to="/admin/staff"
            className="group inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
          >
            <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
            Back to Staff
          </Link>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Add <span className="text-gradient-gold">Staff Member</span>
          </h1>
          <p className="text-obsidian-400 mt-2">
            Give a team member access to the admin panel
          </p>
        </div>

        <div className="hidden md:flex items-center justify-center w-20 h-20 rounded-2xl bg-gold-500/10 border border-gold-400/30 shadow-gold-glow">
          <UserPlus size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      {/* Info banner */}
      <div className="glass-card p-5 mb-6 border-l-2 !border-l-gold-400 flex items-start gap-4">
        <Shield size={20} className="text-gold-400 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
        <div>
          <p className="text-sm font-medium text-obsidian-50 mb-1">Access comes from the role</p>
          <p className="text-xs text-obsidian-300 leading-relaxed">
            The new staff member sees only the modules their role allows. Share the password securely.
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px hidden" />

          <h2 className="font-serif text-xl text-obsidian-50 mb-6">
            Account <span className="text-gradient-gold">Details</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Full Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Jane Doe"
                className="input-glass"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Email *
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jane@luxejewels.com"
                className="input-glass"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Phone
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+91 98765 43210"
                className="input-glass"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="staff-role" className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Role *
              </label>
              <select
                id="staff-role"
                value={form.staffRoleId}
                onChange={(e) => setForm({ ...form, staffRoleId: e.target.value })}
                className="input-glass"
                required
              >
                <option value="">Choose a role</option>
                {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
              {chosen && (
                <p className="text-xs text-obsidian-400 mt-2">
                  {chosen.isOwner
                    ? 'Full access, including staff and roles.'
                    : Object.entries(chosen.permissions).map(([m, l]) => `${MODULES[m]?.label || m} (${l === 'write' ? 'edit' : 'view'})`).join(', ') || 'No modules yet.'}
                </p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">
                Password *
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="8+ characters, one capital letter, one number"
                className="input-glass"
                required
              />
              <p className="text-xs text-obsidian-500 mt-2">
                The staff member can change this after first login
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-6 z-10">
          <button
            type="button"
            onClick={() => navigate('/admin/staff')}
            className="btn-glass justify-center order-2 sm:order-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-liquid-gold justify-center order-1 sm:order-2"
          >
            {saving ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Check size={14} />
                Add Staff Member
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminStaffForm;