import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Loader2, AlertCircle, ShieldCheck, Gem, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const adminLoginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

const AdminLoginPage = () => {
  const { adminLogin, user, loading } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(adminLoginSchema) });

  // Already signed in as admin → go straight to the dashboard
  if (!loading && user?.role === 'ADMIN') {
    return <Navigate to="/admin" replace />;
  }

  const onSubmit = async (data) => {
    setIsLoading(true);
    setServerError('');
    try {
      const result = await adminLogin(data);
      if (result.success) {
        toast.success(`Welcome, ${result.data.user.name}`);
        navigate('/admin', { replace: true });
      } else {
        setServerError(result.message || 'Sign in failed');
      }
    } catch {
      setServerError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-900 flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/10 -top-40 -left-40" aria-hidden="true" />

      <div className="relative w-full max-w-md animate-fade-up">
        {/* Brand */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <Gem size={22} className="text-gold-400" />
          <span className="text-xl font-serif font-bold">
            <span className="text-obsidian-50">Luxe</span>
            <span className="text-gold-300">Jewels</span>
          </span>
        </div>

        <div className="p-8 sm:p-10 rounded-3xl bg-white/[0.03] border border-white/10 backdrop-blur">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-gold-500/10 border border-gold-500/30 flex items-center justify-center">
              <ShieldCheck size={22} className="text-gold-400" strokeWidth={1.75} />
            </div>
            <p className="eyebrow mb-2">Admin Portal</p>
            <h1 className="font-serif text-3xl font-bold text-obsidian-50">
              Staff <span className="text-gradient-gold italic font-normal">Sign In</span>
            </h1>
            <p className="text-sm text-obsidian-400 mt-2">
              Authorized personnel only.
            </p>
          </div>

          {serverError && (
            <div className="mb-6 p-4 rounded-xl bg-ruby-500/10 border border-ruby-500/30 flex items-start gap-3">
              <AlertCircle size={18} className="text-ruby-400 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
              <p className="text-sm text-ruby-300">{serverError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Admin Email
              </label>
              <input
                type="email"
                placeholder="admin@luxejewels.com"
                autoComplete="username"
                {...register('email')}
                className={`input-glass ${errors.email ? '!border-ruby-500/50' : ''}`}
              />
              {errors.email && <p className="mt-2 text-xs text-ruby-400">{errors.email.message}</p>}
            </div>

            <div>
              <label className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  {...register('password')}
                  className={`input-glass pr-12 ${errors.password ? '!border-ruby-500/50' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-obsidian-400 hover:text-gold-300 transition-colors"
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="mt-2 text-xs text-ruby-400">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isLoading} className="w-full btn-liquid-gold justify-center !py-4">
              {isLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In to Admin'
              )}
            </button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-obsidian-400 hover:text-gold-300 transition-colors"
          >
            <ArrowLeft size={14} />
            Back to Store
          </Link>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
