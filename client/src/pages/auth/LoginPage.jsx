import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data) => {
    setIsLoading(true);
    setServerError('');
    try {
      const result = await login(data);
      if (result.success) {
        toast.success(`Welcome back, ${result.data.user.name}`);
        navigate('/');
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
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          Welcome Back
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900 leading-tight mb-3">
          Sign In
        </h1>
        <p className="text-taupe-500">
          Access your account to view orders, wishlist, and more.
        </p>
      </div>

      {/* Error banner */}
      {serverError && (
        <div className="mb-6 p-4 bg-blush-100/60 border-l-2 border-blush-400 flex items-start gap-3 animate-fade-in">
          <AlertCircle size={18} className="text-blush-500 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-sm text-blush-500">{serverError}</p>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="label-lux">Email Address</label>
          <input
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register('email')}
            className={`input-lux ${errors.email ? 'border-blush-400' : ''}`}
          />
          {errors.email && (
            <p className="mt-2 text-xs text-blush-500">{errors.email.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label-lux mb-0">Password</label>
            <Link
              to="/forgot-password"
              className="text-[11px] uppercase tracking-[0.15em] text-gold-600 hover:text-gold-700 font-medium"
            >
              Forgot?
            </Link>
          </div>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              autoComplete="current-password"
              {...register('password')}
              className={`input-lux pr-10 ${errors.password ? 'border-blush-400' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-taupe-400 hover:text-ink-700 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-2 text-xs text-blush-500">{errors.password.message}</p>
          )}
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn btn-primary justify-center mt-2"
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
        <div className="flex-1 h-px bg-taupe-200" />
        <span className="text-[10px] uppercase tracking-[0.24em] text-taupe-400">or</span>
        <div className="flex-1 h-px bg-taupe-200" />
      </div>

      {/* Register CTA */}
      <div className="mt-8 text-center">
        <p className="text-sm text-taupe-500 mb-4">
          New to LuxeJewels?
        </p>
        <Link to="/register" className="btn btn-outline w-full justify-center">
          Create an Account
        </Link>
      </div>

      {/* Demo credentials */}
      <div className="mt-10 p-5 bg-ivory-200/60 border border-taupe-200">
        <p className="text-[10px] uppercase tracking-[0.2em] text-taupe-500 font-semibold mb-3">
          Demo Credentials
        </p>
        <div className="space-y-2 text-xs text-taupe-600">
          <div className="flex items-center justify-between gap-4">
            <span className="uppercase tracking-wider">Admin</span>
            <code className="font-mono text-ink-800">admin@luxejewels.com / admin123</code>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="uppercase tracking-wider">Customer</span>
            <code className="font-mono text-ink-800">customer@example.com / customer123</code>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;