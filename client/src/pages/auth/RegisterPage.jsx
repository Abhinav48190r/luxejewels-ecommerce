import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, Loader2, Check, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Include one uppercase letter')
    .regex(/[0-9]/, 'Include one number'),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
});

const checkPasswordStrength = (password) => ({
  length: password.length >= 8,
  uppercase: /[A-Z]/.test(password),
  number: /[0-9]/.test(password)
});

const RegisterPage = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm({ resolver: zodResolver(registerSchema) });

  const password = watch('password') || '';
  const strength = checkPasswordStrength(password);

  const onSubmit = async (data) => {
    setIsLoading(true);
    setServerError('');
    try {
      const { confirmPassword, ...userData } = data;
      const result = await registerUser(userData);
      if (result.success) {
        toast.success(`Welcome, ${result.data.user.name}`);
        setTimeout(() => navigate('/account/addresses?firstTime=true'), 500);
      } else {
        setServerError(result.message || 'Registration failed');
      }
    } catch (error) {
      setServerError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <div className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-500 mb-3">
          Join Us
        </p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-ink-900 leading-tight mb-3">
          Create Account
        </h1>
        <p className="text-taupe-500">
          Begin your journey with timeless, handcrafted jewelry.
        </p>
      </div>

      {serverError && (
        <div className="mb-6 p-4 bg-blush-100/60 border-l-2 border-blush-400 flex items-start gap-3">
          <AlertCircle size={18} className="text-blush-500 flex-shrink-0 mt-0.5" strokeWidth={1.75} />
          <p className="text-sm text-blush-500">{serverError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div>
          <label className="label-lux">Full Name</label>
          <input
            type="text"
            placeholder="John Doe"
            autoComplete="name"
            {...register('name')}
            className={`input-lux ${errors.name ? 'border-blush-400' : ''}`}
          />
          {errors.name && <p className="mt-2 text-xs text-blush-500">{errors.name.message}</p>}
        </div>

        <div>
          <label className="label-lux">Email Address</label>
          <input
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            {...register('email')}
            className={`input-lux ${errors.email ? 'border-blush-400' : ''}`}
          />
          {errors.email && <p className="mt-2 text-xs text-blush-500">{errors.email.message}</p>}
        </div>

        <div>
          <label className="label-lux">Password</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a strong password"
              autoComplete="new-password"
              {...register('password')}
              className={`input-lux pr-10 ${errors.password ? 'border-blush-400' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-0 top-1/2 -translate-y-1/2 p-2 text-taupe-400 hover:text-ink-700"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {password && (
            <div className="mt-4 space-y-2">
              {[
                { met: strength.length, label: 'At least 8 characters' },
                { met: strength.uppercase, label: 'One uppercase letter' },
                { met: strength.number, label: 'One number' }
              ].map((rule) => (
                <div key={rule.label} className="flex items-center gap-2 text-xs">
                  <span className={`w-3.5 h-3.5 rounded-full flex items-center justify-center transition-colors ${
                    rule.met ? 'bg-sage-500' : 'bg-taupe-200'
                  }`}>
                    {rule.met && <Check size={9} className="text-white" strokeWidth={3} />}
                  </span>
                  <span className={rule.met ? 'text-sage-600' : 'text-taupe-500'}>
                    {rule.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="label-lux">Confirm Password</label>
          <input
            type="password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            className={`input-lux ${errors.confirmPassword ? 'border-blush-400' : ''}`}
          />
          {errors.confirmPassword && (
            <p className="mt-2 text-xs text-blush-500">{errors.confirmPassword.message}</p>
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
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <p className="mt-6 text-xs text-taupe-500 text-center leading-relaxed">
        By creating an account you agree to our{' '}
        <Link to="/terms" className="text-gold-600 hover:text-gold-700 underline underline-offset-2">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-gold-600 hover:text-gold-700 underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>

      <div className="mt-8 text-center text-sm text-taupe-500">
        Already have an account?{' '}
        <Link to="/login" className="text-gold-600 hover:text-gold-700 font-medium underline underline-offset-2">
          Sign in
        </Link>
      </div>
    </div>
  );
};

export default RegisterPage;