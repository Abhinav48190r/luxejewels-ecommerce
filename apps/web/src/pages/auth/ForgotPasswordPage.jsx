// Forgot password: 1) email → we send a 6-digit code, 2) code + new password → signed in.
import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Loader2, AlertCircle, Eye, EyeOff, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';

const RULES = [
  [(p) => p.length >= 8, 'At least 8 characters'],
  [(p) => /[A-Z]/.test(p), 'One capital letter'],
  [(p) => /[0-9]/.test(p), 'One number'],
];

const ForgotPasswordPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { startSession } = useAuth();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sentAt, setSentAt] = useState(0);

  const msg = (e, fallback) => e.response?.data?.errors?.[0]?.message || e.response?.data?.message || fallback;

  const sendCode = async (e) => {
    e?.preventDefault();
    setError('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setError('Enter the email you signed up with'); return; }
    setBusy(true);
    try {
      const r = await authService.forgotPassword(email.trim());
      toast.success(r.message || 'Check your email for the code');
      setStep(2);
      setSentAt(Date.now());
    } catch (err) {
      setError(msg(err, 'We could not send the code. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const reset = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^[0-9]{6}$/.test(code)) { setError('Enter the 6-digit code from the email'); return; }
    if (!RULES.every(([ok]) => ok(pw))) { setError('Choose a stronger password'); return; }
    setBusy(true);
    try {
      const r = await authService.resetPassword({ email: email.trim(), code, newPassword: pw });
      startSession(r.data);
      toast.success('Password updated — welcome back');
      navigate('/account', { replace: true });
    } catch (err) {
      setError(msg(err, 'That code is wrong or has expired.'));
    } finally {
      setBusy(false);
    }
  };

  const canResend = Date.now() - sentAt > 60000;

  return (
    <div className="animate-fade-up">
      <div className="mb-10">
        <p className="eyebrow mb-4">Account help</p>
        <h1 className="font-serif text-4xl lg:text-5xl font-bold text-obsidian-50 leading-tight mb-3">Reset password</h1>
        <p className="text-obsidian-300">
          {step === 1 ? 'Enter your email and we will send you a 6-digit code.' : <>We sent a code to <b className="text-obsidian-50">{email}</b> if it has an account.</>}
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl border border-ruby-500/30 bg-ruby-500/10 flex items-start gap-3" role="alert">
          <AlertCircle size={18} className="text-ruby-400 shrink-0 mt-0.5" />
          <p className="text-sm text-ruby-400">{error}</p>
        </div>
      )}

      {step === 1 ? (
        <form onSubmit={sendCode} className="space-y-6" noValidate>
          <div>
            <label htmlFor="fp-email" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">Email</label>
            <input id="fp-email" type="email" autoComplete="email" className="input-glass" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoFocus />
          </div>
          <button type="submit" disabled={busy} className="btn-liquid-gold w-full">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : 'Send code'}
          </button>
        </form>
      ) : (
        <form onSubmit={reset} className="space-y-6" noValidate>
          <div className="p-4 rounded-xl border border-[var(--color-border)] flex gap-3 text-sm text-obsidian-300">
            <MailCheck size={18} className="text-gold-500 shrink-0" />
            <span>The code works for 10 minutes. Check spam if you can't see it.</span>
          </div>
          <div>
            <label htmlFor="fp-code" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">6-digit code</label>
            <input id="fp-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="input-glass tracking-[0.5em] font-mono text-lg"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} autoFocus />
          </div>
          <div>
            <label htmlFor="fp-pw" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">New password</label>
            <div className="relative">
              <input id="fp-pw" type={show ? 'text' : 'password'} autoComplete="new-password" className="input-glass pr-12" value={pw} onChange={(e) => setPw(e.target.value)} />
              <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
                className="absolute right-1 top-1/2 -translate-y-1/2 w-11 h-11 inline-flex items-center justify-center text-obsidian-400 hover:text-gold-300">
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <ul className="mt-3 grid gap-1 text-xs">
              {RULES.map(([ok, label]) => (
                <li key={label} className={ok(pw) ? 'text-jade-400' : 'text-obsidian-400'}>{ok(pw) ? '✓' : '•'} {label}</li>
              ))}
            </ul>
          </div>
          <button type="submit" disabled={busy} className="btn-liquid-gold w-full">
            {busy ? <><Loader2 size={16} className="animate-spin" /> Saving…</> : 'Set new password'}
          </button>
          <div className="flex justify-between text-sm">
            <button type="button" onClick={() => { setStep(1); setCode(''); setError(''); }} className="min-h-[44px] text-obsidian-400 hover:text-gold-500 underline underline-offset-4">Use another email</button>
            <button type="button" disabled={busy || !canResend} onClick={sendCode} className="min-h-[44px] text-obsidian-400 hover:text-gold-500 underline underline-offset-4 disabled:opacity-40 disabled:no-underline"
              title={canResend ? '' : 'You can ask for a new code after a minute'}>Send a new code</button>
          </div>
        </form>
      )}

      <p className="mt-10 text-sm text-obsidian-400">
        Remembered it? <Link to="/login" className="text-gold-500 hover:underline underline-offset-4">Sign in</Link>
      </p>
    </div>
  );
};

export default ForgotPasswordPage;
