import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required')
});

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  // arriving from checkout as a guest: explain why, and carry their details to sign-up
  const fromCheckout = location.state?.reason === 'checkout';
  const prefill = location.state?.prefill || null;
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: location.state?.prefill?.email || '' } });

  const onSubmit = async (data) => {
    setIsLoading(true);
    setServerError('');
    try {
      const result = await login(data);
      if (result.success) {
        toast.success(`Welcome back, ${result.data.user.name}`);
        navigate(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/', { replace: true });
      } else {
        setServerError(result.message || 'Sign in failed');
      }
    } catch (error) {
      setServerError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-up">
      {/* Header */}
      <div className="mb-10">
        <p className="eyebrow mb-3">Welcome Back</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50 leading-tight mb-3">
          Sign <span className="text-gradient-gold">In</span>
        </h1>
        <p className="text-obsidian-400">
          Access your account to view orders, wishlist, and more.
        </p>
      </div>

      {fromCheckout && (
        <div className="mb-6 p-4 glass-card border-l-2 !border-l-gold-400 text-sm text-obsidian-200" role="status">
          <b className="text-obsidian-50">Almost there.</b> Sign in to pay — your bag and delivery details are saved.
          New here? <Link to="/register" state={{ from, prefill, reason: 'checkout' }} className="underline underline-offset-4 text-obsidian-50">Create an account</Link> with the details you just entered.
        </div>
      )}

      {/* Error banner */}
      {serverError && (
        <div className="mb-6 p-4 rounded-xl bg-ruby-500/10 border border-ruby-500/30 flex items-start gap-3 animate-fade-in">
          <AlertCircle size={18} className="text-ruby-400 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-sm text-ruby-300">{serverError}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
            Email Address
          </label>
          <input
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register('email')}
            className={`input-glass ${errors.email ? '!border-ruby-500/50' : ''}`}
          />
          {errors.email && (
            <p className="mt-2 text-xs text-ruby-400">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80">
              Password
            </label>
            <Link
              to="/forgot-password"
              state={{ email: watch('email') || '' }}
              className="inline-flex items-center min-h-[44px] text-xs uppercase tracking-[0.2em] text-gold-400 hover:text-gold-300 font-medium transition-colors"
            >
              Forgot password?
            </Link>
          </div>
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
              className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-obsidian-400 hover:text-gold-300 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-2 text-xs text-ruby-400">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn-liquid-gold justify-center !py-4 mt-2"
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Signing in...
            </>
          ) : (
            'Sign In'
          )}
        </button>
      </form>

      {/* Divider */}
      <div className="mt-10 flex items-center gap-4">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent to-white/10" />
        <span className="text-xs uppercase tracking-[0.28em] text-obsidian-500">or</span>
        <div className="flex-1 h-px bg-gradient-to-l from-transparent to-white/10" />
      </div>

      {/* Register CTA */}
      <div className="mt-8 text-center">
        <p className="text-sm text-obsidian-400 mb-4">
          New to LuxeJewels?
        </p>
        <Link to="/register" state={{ from, prefill, reason: location.state?.reason }} className="btn-glass w-full justify-center !py-4">
          Create an Account
        </Link>
      </div>

    </div>
  );
};

export default LoginPage;