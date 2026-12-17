import { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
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
  const location = useLocation();
  const from = location.state?.from;
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(registerSchema),
    // details typed at checkout as a guest
    defaultValues: {
      name: location.state?.prefill?.name || '',
      email: location.state?.prefill?.email || '',
    },
  });

  const password = watch('password') || '';
  const strength = checkPasswordStrength(password);

  const onSubmit = async (data) => {
    setIsLoading(true);
    setServerError('');
    try {
      const { confirmPassword, ...userData } = data;
      // the mobile number typed at checkout goes onto the new account too
      const phone = location.state?.prefill?.phone;
      const result = await registerUser(phone && /^[0-9]{10}$/.test(phone) ? { ...userData, phone } : userData);
      if (result.success) {
        toast.success(`Welcome, ${result.data.user.name}`);
        // came from checkout/cart etc. → go back there; otherwise set up the first address
        const back = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : null;
        setTimeout(() => navigate(back || '/account/addresses?firstTime=true', { replace: true }), 500);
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
        <p className="eyebrow mb-3">Join Us</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50 leading-tight mb-3">
          Create <span className="text-gradient-gold">Account</span>
        </h1>
        <p className="text-obsidian-400">
          Begin your journey with timeless, handcrafted jewellery.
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
          <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
            Full Name
          </label>
          <input
            type="text"
            placeholder="John Doe"
            autoComplete="name"
            {...register('name')}
            className={`input-glass ${errors.name ? '!border-ruby-500/50' : ''}`}
          />
          {errors.name && <p className="mt-2 text-xs text-ruby-400">{errors.name.message}</p>}
        </div>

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
          {errors.email && <p className="mt-2 text-xs text-ruby-400">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a strong password"
              autoComplete="new-password"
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

          {password && (
            <div className="mt-4 space-y-2">
              {[
                { met: strength.length, label: 'At least 8 characters' },
                { met: strength.uppercase, label: 'One uppercase letter' },
                { met: strength.number, label: 'One number' }
              ].map((rule) => (
                <div key={rule.label} className="flex items-center gap-2 text-xs">
                  <span
                    className={`w-4 h-4 rounded-full flex items-center justify-center transition-all duration-300 ${
                      rule.met
                        ? 'bg-jade-500/20 border border-jade-500/50'
                        : 'bg-white/5 border border-white/10'
                    }`}
                  >
                    {rule.met && <Check size={9} className="text-jade-400" strokeWidth={3} />}
                  </span>
                  <span className={rule.met ? 'text-jade-400' : 'text-obsidian-400'}>
                    {rule.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-[0.24em] text-gold-400/80 mb-2">
            Confirm Password
          </label>
          <input
            type="password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            {...register('confirmPassword')}
            className={`input-glass ${errors.confirmPassword ? '!border-ruby-500/50' : ''}`}
          />
          {errors.confirmPassword && (
            <p className="mt-2 text-xs text-ruby-400">{errors.confirmPassword.message}</p>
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
              Creating account...
            </>
          ) : (
            'Create Account'
          )}
        </button>
      </form>

      <p className="mt-6 text-xs text-obsidian-500 text-center leading-relaxed">
        By creating an account you agree to our{' '}
        <Link to="/terms" className="text-gold-400 hover:text-gold-300 underline underline-offset-2">
          Terms
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="text-gold-400 hover:text-gold-300 underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </p>

      <div className="mt-8 text-center text-sm text-obsidian-400">
        Already have an account?{' '}
        <Link to="/login" className="text-gold-400 hover:text-gold-300 font-medium underline underline-offset-2">
          Sign in
        </Link>
      </div>
    </div>
  );
};

export default RegisterPage;