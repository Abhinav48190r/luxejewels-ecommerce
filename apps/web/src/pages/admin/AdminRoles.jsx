// Owner-only: staff roles and what each may do (none / view / edit per module).
// The API applies a change on the staff member's next request.
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Plus, Save, Trash2, Lock, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { MODULES, MODULE_KEYS } from '@luxe/shared/permissions';
import { adminService } from '../../services/adminService';
import Loader from '../../components/common/Loader';

const LEVELS = [
  { value: '', label: 'None' },
  { value: 'read', label: 'View' },
  { value: 'write', label: 'Edit' },
];
const blankRole = () => ({ id: null, name: '', description: '', permissions: {}, isSystem: false, isOwner: false, staffCount: 0 });

export default function AdminRoles() {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async (keepId) => {
    try {
      const r = await adminService.getRoles();
      if (!r.success) return;
      setRoles(r.data.roles);
      const pick = r.data.roles.find((x) => x.id === keepId) || r.data.roles[0];
      setSelectedId(pick?.id ?? null);
      setDraft(pick ? structuredClone(pick) : null);
    } catch {
      toast.error('Could not load roles');
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  const original = useMemo(() => roles.find((r) => r.id === selectedId) || null, [roles, selectedId]);
  const dirty = draft && (!draft.id || JSON.stringify({ n: draft.name, d: draft.description, p: draft.permissions })
    !== JSON.stringify({ n: original?.name, d: original?.description, p: original?.permissions }));

  const select = (role) => {
    if (dirty && !window.confirm('Discard the unsaved changes to this role?')) return;
    setSelectedId(role.id);
    setDraft(structuredClone(role));
  };
  const startNew = () => {
    if (dirty && !window.confirm('Discard the unsaved changes to this role?')) return;
    setSelectedId(null);
    setDraft(blankRole());
  };
  const setLevel = (module, level) => {
    setDraft((d) => {
      const permissions = { ...d.permissions };
      if (level) permissions[module] = level; else delete permissions[module];
      return { ...d, permissions };
    });
  };

  const save = async () => {
    if (draft.name.trim().length < 2) return toast.error('Give the role a name');
    setSaving(true);
    try {
      const body = { name: draft.name.trim(), description: draft.description.trim(), permissions: draft.permissions };
      const r = draft.id ? await adminService.updateRole(draft.id, body) : await adminService.createRole(body);
      if (r.success) {
        toast.success(draft.id ? 'Role saved' : 'Role created');
        await load(r.data.id);
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not save the role');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Delete the role "${draft.name}"?`)) return;
    try {
      const r = await adminService.deleteRole(draft.id);
      if (r.success) {
        toast.success('Role deleted');
        await load();
      }
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not delete the role');
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Loader size="lg" /></div>;

  const locked = !!draft?.isOwner;
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Link to="/admin/staff" className="inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 mb-4">
        <ArrowLeft size={12} /> Staff
      </Link>
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-8">
        <div>
          <p className="eyebrow mb-3">System</p>
          <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">Roles</h1>
          <p className="text-obsidian-400 mt-2">Choose what each role can view and edit. Changes apply on the staff member&apos;s next click.</p>
        </div>
        <button type="button" onClick={startNew} className="btn-liquid-gold self-start md:self-auto">
          <Plus size={16} /> New role
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
        <ul className="glass-panel p-2 space-y-1 self-start" aria-label="Roles">
          {roles.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => select(r)}
                aria-current={r.id === selectedId ? 'true' : undefined}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors ${r.id === selectedId ? 'bg-gold-500/10 text-gold-600' : 'hover:bg-obsidian-700/40'}`}
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  {r.isOwner ? <Lock size={13} aria-hidden="true" /> : <KeyRound size={13} aria-hidden="true" />}
                  {r.name}
                </span>
                <span className="block text-xs text-obsidian-400 mt-0.5 tabular-nums">
                  {r.staffCount} staff{r.isSystem ? ' · built-in' : ''}
                </span>
              </button>
            </li>
          ))}
          {!selectedId && draft && (
            <li className="px-3 py-2.5 rounded-lg bg-gold-500/10 text-gold-600 text-sm font-medium">New role</li>
          )}
        </ul>

        {draft && (
          <section className="glass-panel p-6 lg:p-8" aria-label={draft.name || 'New role'}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
              <div>
                <label htmlFor="role-name" className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">Name</label>
                <input id="role-name" className="input-glass" value={draft.name} disabled={locked} maxLength={60}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Packing staff" />
              </div>
              <div>
                <label htmlFor="role-desc" className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-500/80 mb-2">Description</label>
                <input id="role-desc" className="input-glass" value={draft.description} disabled={locked} maxLength={200}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="What this role is for" />
              </div>
            </div>

            {locked ? (
              <p className="text-sm text-obsidian-300 glass-card p-4 flex items-start gap-3">
                <Lock size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                The owner role always has full access, including staff and roles, and can&apos;t be changed.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">Access per module</caption>
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-[0.12em] text-obsidian-400 border-b border-obsidian-700/40">
                      <th scope="col" className="py-2 pr-4 font-semibold">Module</th>
                      {LEVELS.map((l) => <th key={l.label} scope="col" className="py-2 px-3 font-semibold text-center">{l.label}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {MODULE_KEYS.map((m) => {
                      const current = draft.permissions[m] || '';
                      return (
                        <tr key={m} className="border-b border-obsidian-700/20">
                          <th scope="row" className="py-3 pr-4 text-left font-normal">
                            <span className="font-medium">{MODULES[m].label}</span>
                            <span className="block text-xs text-obsidian-400">{MODULES[m].hint}</span>
                          </th>
                          {LEVELS.map((l) => (
                            <td key={l.label} className="py-3 px-3 text-center">
                              <input
                                type="radio"
                                name={`perm-${m}`}
                                value={l.value}
                                checked={current === l.value}
                                onChange={() => setLevel(m, l.value)}
                                aria-label={`${MODULES[m].label}: ${l.label}`}
                                className="w-4 h-4 accent-[var(--color-accent)] cursor-pointer"
                              />
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-xs text-obsidian-400 mt-3">Edit includes view. Staff and role management is for owners only.</p>
              </div>
            )}

            {!locked && (
              <div className="flex flex-col sm:flex-row justify-between gap-3 mt-8">
                <div>
                  {draft.id && !draft.isSystem && (
                    <button type="button" onClick={remove} disabled={draft.staffCount > 0}
                      title={draft.staffCount > 0 ? 'Move its staff to another role first' : undefined}
                      className="btn-glass text-ruby-400 disabled:opacity-40">
                      <Trash2 size={14} /> Delete role
                    </button>
                  )}
                </div>
                <button type="button" onClick={save} disabled={saving || !dirty} className="btn-liquid-gold justify-center">
                  <Save size={14} /> {saving ? 'Saving…' : draft.id ? 'Save changes' : 'Create role'}
                </button>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
