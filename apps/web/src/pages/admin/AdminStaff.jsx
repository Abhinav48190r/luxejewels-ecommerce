import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';
import { Shield, UserPlus, Search, CheckCircle, XCircle, Trash2, Phone, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const AdminStaff = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roles, setRoles] = useState([]);

  useEffect(() => {
    loadStaff();
  }, []);

  const loadStaff = async () => {
    try {
      setLoading(true);
      const [response, roleRes] = await Promise.all([adminService.getStaff(), adminService.getRoles()]);
      if (response.success) setStaff(response.data);
      if (roleRes.success) setRoles(roleRes.data.roles);
    } catch {
      toast.error('Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleActive = async (member) => {
    if (member.id === user?.id && member.isActive) {
      return toast.error("You can't deactivate your own account");
    }
    if (!window.confirm(`${member.isActive ? 'Deactivate' : 'Activate'} ${member.email}?`)) return;
    try {
      const response = await adminService.updateStaff(member.id, { isActive: !member.isActive });
      if (response.success) {
        toast.success(member.isActive ? 'Deactivated' : 'Activated');
        loadStaff();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to update');
    }
  };

  const handleDelete = async (member) => {
    if (member.id === user?.id) {
      return toast.error("You can't remove your own account");
    }
    if (!window.confirm(`Delete ${member.email}? This cannot be undone.`)) return;
    try {
      const response = await adminService.deleteStaff(member.id);
      if (response.success) {
        toast.success('Staff member removed');
        loadStaff();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete');
    }
  };

  const handleRole = async (member, staffRoleId) => {
    const role = roles.find((r) => r.id === staffRoleId);
    if (!role || staffRoleId === member.staffRole?.id) return;
    if (!window.confirm(`Give ${member.email} the role "${role.name}"?`)) return;
    try {
      const response = await adminService.updateStaff(member.id, { staffRoleId });
      if (response.success) {
        toast.success(`Role changed to ${role.name}`);
        loadStaff();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to change the role');
    }
  };

  const filtered = staff.filter(
    (s) =>
      !search ||
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">
        <div>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
            Staff
          </h1>
          <p className="text-obsidian-400 mt-2 tabular-nums">
            {staff.length} staff {staff.length === 1 ? 'member' : 'members'}
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/staff/new')}
          className="btn-liquid-gold self-start md:self-auto"
        >
          <UserPlus size={16} />
          Add Staff
        </button>
      </div>

      {/* Info banner */}
      <div className="glass-card p-5 mb-8 border-l-2 !border-l-gold-400 flex items-start gap-4">
        <Shield size={20} className="text-gold-400 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
        <div>
          <p className="text-sm font-medium text-obsidian-50 mb-1">Roles decide access</p>
          <p className="text-xs text-obsidian-300 leading-relaxed">
            Each staff member sees only the modules their role allows. Owners can do everything,
            including managing staff, and at least one active owner must remain.{' '}
            <Link to="/admin/roles" className="underline hover:text-gold-500">Edit roles</Link>
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="glass-panel p-5 mb-6">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-obsidian-500" size={16} />
          <input
            type="text"
            placeholder="Search staff..."
              aria-label="Search staff"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-glass pl-11"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-20 glass-panel">
          <Loader size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel p-16 text-center">
          <div className="relative mb-6 inline-block">
            <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
            <div className="relative w-20 h-20 rounded-full bg-gold-500/10 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
              <Shield size={32} className="text-gold-400" strokeWidth={1.5} />
            </div>
          </div>
          <h2 className="font-serif text-2xl text-obsidian-50 mb-3">No staff members</h2>
          <p className="text-obsidian-400 mb-8">Add admin users to help manage your store.</p>
          <button
            onClick={() => navigate('/admin/staff/new')}
            className="btn-liquid-gold inline-flex"
          >
            <UserPlus size={16} />
            Add Staff
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((member) => {
            const isSelf = member.id === user?.id;
            return (
              <div key={member.id} className="glass-card p-6 relative">
                {isSelf && (
                  <span className="absolute top-5 right-5 badge-gold">You</span>
                )}

                <div className="flex items-center gap-4 mb-6">
                  <div className="w-14 h-14 rounded-2xl bg-obsidian-50 flex items-center justify-center flex-shrink-0 shadow-gold-glow">
                    <span className="font-serif text-2xl text-obsidian-950 font-bold">
                      {member.name?.charAt(0).toUpperCase()}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-obsidian-50 truncate pr-16">
                      {member.name}
                    </p>
                    <p className="text-xs text-obsidian-500 truncate">{member.email}</p>
                  </div>
                </div>

                <div className="space-y-2.5 text-sm border-t border-obsidian-700/30 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-obsidian-400 flex items-center gap-2 text-xs">
                      <Shield size={12} className="text-gold-400/60" />
                      Role
                    </span>
                    {isSelf ? (
                      <span className="font-medium text-obsidian-100 text-xs">{member.staffRole?.name || 'No role'}</span>
                    ) : (
                      <select
                        value={member.staffRole?.id || ''}
                        onChange={(e) => handleRole(member, e.target.value)}
                        aria-label={`Role of ${member.name || member.email}`}
                        className="input-glass !w-auto !py-1 !px-2 text-xs"
                      >
                        {!member.staffRole && <option value="">No role</option>}
                        {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                      </select>
                    )}
                  </div>
                  {member.phone && (
                    <div className="flex items-center justify-between">
                      <span className="text-obsidian-400 flex items-center gap-2 text-xs">
                        <Phone size={12} className="text-gold-400/60" />
                        Phone
                      </span>
                      <span className="text-obsidian-200 text-xs">{member.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-obsidian-400 flex items-center gap-2 text-xs">
                      <Calendar size={12} className="text-gold-400/60" />
                      Joined
                    </span>
                    <span className="text-obsidian-200 text-xs tabular-nums">
                      {new Date(member.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric', month: 'short', year: 'numeric'
                      })}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-obsidian-400 flex items-center gap-2 text-xs">
                      {member.isActive ? (
                        <CheckCircle size={12} className="text-jade-400" />
                      ) : (
                        <XCircle size={12} className="text-ruby-400" />
                      )}
                      Status
                    </span>
                    <span className={member.isActive ? 'badge-jade' : 'badge-ruby'}>
                      {member.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="flex gap-2 mt-6 pt-4 border-t border-obsidian-700/30">
                  <button
                    onClick={() => handleToggleActive(member)}
                    disabled={isSelf}
                    className={`flex-1 py-2 text-xs uppercase tracking-[0.2em] font-semibold rounded-full border transition-all ${
                      isSelf
                        ? 'opacity-30 cursor-not-allowed border-obsidian-700/30 text-obsidian-500'
                        : member.isActive
                        ? 'border-ruby-400/30 text-ruby-400 hover:bg-ruby-500/10 hover:border-ruby-400/60'
                        : 'border-jade-400/30 text-jade-400 hover:bg-jade-500/10 hover:border-jade-400/60'
                    }`}
                  >
                    {member.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    onClick={() => handleDelete(member)}
                    aria-label={`Remove ${member.name || member.email}`}
                    title="Remove"
                    disabled={isSelf}
                    className={`p-2 rounded-lg transition-colors ${
                      isSelf
                        ? 'opacity-30 cursor-not-allowed text-obsidian-500'
                        : 'text-obsidian-400 hover:text-ruby-400 hover:bg-ruby-500/10'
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
    </div>
  );
};

export default AdminStaff;