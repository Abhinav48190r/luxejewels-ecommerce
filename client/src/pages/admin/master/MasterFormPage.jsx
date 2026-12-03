import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Breadcrumb from '../../../components/common/Breadcrumb';
import Loader from '../../../components/common/Loader';
import MasterField from '../../../components/admin/master/MasterField';
import { masterService } from '../../../services/masterService';
import { getMasterConfig } from '../../../config/masterConfigs';
import { ArrowLeft, Check, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const MasterFormPage = () => {
  const { masterKey, id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const config = getMasterConfig(masterKey);

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({});

  // Initialize empty form from config
  useEffect(() => {
    if (!config) {
      toast.error('Unknown master');
      navigate('/admin/master');
      return;
    }

    const init = {};
    config.fields.forEach((f) => {
      init[f.name] = f.default ?? (f.type === 'boolean' ? false : '');
    });
    setFormData(init);

    if (isEdit) loadItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [masterKey, id]);

  const loadItem = async () => {
    try {
      setLoading(true);
      const api = masterService[config.serviceKey];
      const r = await api.getById(id);
      if (r.success && r.data) {
        const data = { ...r.data };
        // Convert dates for date inputs
        if (data.effectiveFrom) {
          data.effectiveFrom = data.effectiveFrom.split('T')[0];
        }
        setFormData((prev) => ({ ...prev, ...data }));
      }
    } catch (e) {
      toast.error('Failed to load');
      navigate(`/admin/master/${masterKey}`);
    } finally {
      setLoading(false);
    }
  };

  const setField = (name, value) =>
    setFormData((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Validate required fields
      const missing = config.fields
        .filter((f) => f.required && (formData[f.name] === undefined || formData[f.name] === null || String(formData[f.name]).trim() === ''))
        .map((f) => f.label);

      if (missing.length > 0) {
        toast.error(`Required: ${missing.join(', ')}`);
        setSaving(false);
        return;
      }

      // Build payload — only send config fields
      const payload = {};
      config.fields.forEach((f) => {
        let val = formData[f.name];
        if (f.type === 'number' && val !== '' && val != null) {
          val = parseFloat(val);
        }
        if (f.type === 'boolean') {
          val = !!val;
        }
        if (val === '' || val === undefined) {
          val = null;
        }
        payload[f.name] = val;
      });

      const api = masterService[config.serviceKey];
      const r = isEdit
        ? await api.update(id, payload)
        : await api.create(payload);

      if (r.success) {
        toast.success(isEdit ? 'Updated' : 'Created');
        navigate(`/admin/master/${masterKey}`);
      } else {
        toast.error(r.message || 'Operation failed');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Operation failed');
    } finally {
      setSaving(false);
    }
  };

  if (!config) return null;

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[70vh]">
        <Loader size="lg" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-[900px] mx-auto">
      <Breadcrumb
        items={[
          { label: 'Admin', link: '/admin' },
          { label: 'Master Panel', link: '/admin/master' },
          { label: config.title, link: `/admin/master/${masterKey}` },
          { label: isEdit ? 'Edit' : 'New' },
        ]}
      />

      <div className="mt-6 mb-10">
        <Link
          to={`/admin/master/${masterKey}`}
          className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-4"
        >
          <ArrowLeft size={12} className="group-hover:-translate-x-1 transition-transform" />
          Back to {config.title}
        </Link>

        <p className="eyebrow mb-3">{config.singular}</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50">
          {isEdit ? 'Edit ' : 'New '}
          <span className="text-gradient-gold italic font-normal">
            {config.singular}
          </span>
        </h1>
        <p className="text-obsidian-400 mt-2">{config.description}</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="glass-panel p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {config.fields.map((field) => (
              <div
                key={field.name}
                className={
                  field.type === "textarea" || field.hint
                    ? "md:col-span-2"
                    : ""
                }
              >
                <MasterField
                  field={field}
                  value={formData[field.name]}
                  onChange={(val) => setField(field.name, val)}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="glass-panel p-6 flex flex-col sm:flex-row justify-end gap-3 mt-6">
          <button
            type="button"
            onClick={() => navigate(`/admin/master/${masterKey}`)}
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
                Saving...
              </>
            ) : (
              <>
                <Check size={14} />
                {isEdit ? 'Update' : 'Create'} {config.singular}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default MasterFormPage;