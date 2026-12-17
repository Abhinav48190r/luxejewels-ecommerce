import { Outlet, Link } from 'react-router-dom';
import { Gem, ArrowLeft, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useSeo } from '../hooks/useSeo';

const AuthLayout = () => {
  useSeo({ title: 'Sign in', noindex: true });
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <div className="min-h-screen bg-obsidian-900 flex relative overflow-hidden">
      {/* Ambient glow orbs */}
      <div className="glow-orb w-[600px] h-[600px] bg-gold-500/10 top-0 -left-40" aria-hidden="true" />
      <div className="glow-orb w-[500px] h-[500px] bg-gold-600/8 bottom-0 -right-40" aria-hidden="true" />

      {/* Left — Editorial Branding (ALWAYS DARK in both themes) */}
      <div className="on-dark hidden lg:flex lg:w-1/2 relative overflow-hidden border-r border-white/5 bg-black">
        <img
          src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&q=90"
          alt="Fine Jewellery"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        {/* Always-dark overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-black/90 via-black/70 to-black/95" />

        <div className="relative flex flex-col justify-between p-12 lg:p-16 w-full">
          {/* Logo */}
          <Link to="/" className="inline-flex items-center gap-2 group">
            <Gem size={24} className="text-gold-400 group-hover:rotate-12 transition-transform duration-500" />
            <span className="text-2xl font-serif font-bold">
              <span className="text-white">Luxe</span>
              <span className="text-gold-300">Jewels</span>
            </span>
          </Link>

          {/* Editorial copy */}
          <div className="max-w-md">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gold-200 mb-6">
              The Art of Fine Jewellery
            </p>
            <p className="font-serif text-5xl xl:text-6xl text-white leading-[1.05] mb-8">
              Where moments
              <br />
              become <span className="text-gold-300">memories.</span>
            </p>
            <p className="text-white/70 leading-relaxed">
              Join thousands of clients who've entrusted us with their most precious moments — engagements,
              anniversaries, and everyday celebrations.
            </p>
          </div>

          {/* Trust stats */}
          <div className="grid grid-cols-3 gap-6">
            {[
              { n: '30+', l: 'Years' },
              { n: '50k+', l: 'Clients' },
              { n: '100%', l: 'Certified' }
            ].map((s) => (
              <div key={s.l}>
                <p className="font-serif text-3xl text-gold-300">{s.n}</p>
                <p className="text-xs uppercase tracking-[0.24em] text-white/55 mt-1">
                  {s.l}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form (theme-aware) */}
      <div className="w-full lg:w-1/2 flex flex-col relative z-10">
        {/* Mobile header */}
        <div className="lg:hidden px-6 py-5 border-b border-obsidian-700/30 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2">
            <Gem size={20} className="text-gold-400" />
            <span className="text-xl font-serif font-bold">
              <span className="text-obsidian-50">Luxe</span>
              <span className="text-gradient-gold">Jewels</span>
            </span>
          </Link>

          {/* Mobile theme toggle */}
          <button
            onClick={toggleTheme}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-obsidian-300 hover:text-gold-500 transition-colors"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun size={18} strokeWidth={1.5} /> : <Moon size={18} strokeWidth={1.5} />}
          </button>
        </div>

        {/* Desktop top bar — back link + theme toggle */}
        <div className="hidden lg:flex items-center justify-between p-8">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-obsidian-400 hover:text-gold-500 transition-colors"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            Back to Store
          </Link>

          {/* Desktop theme toggle */}
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.24em] text-obsidian-400 hover:text-gold-500 transition-colors"
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? (
              <>
                <Sun size={14} strokeWidth={1.75} />
                Light Mode
              </>
            ) : (
              <>
                <Moon size={14} strokeWidth={1.75} />
                Dark Mode
              </>
            )}
          </button>
        </div>

        {/* Form area */}
        <div className="flex-1 flex items-center justify-center px-6 sm:px-12 lg:px-16 py-12">
          <div className="w-full max-w-md">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;