import { Outlet, Link } from 'react-router-dom';
import { Gem, ArrowLeft } from 'lucide-react';

const AuthLayout = () => {
  return (
    <div className="min-h-screen bg-ivory-100 flex">
      {/* Left — Editorial Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-ink-900 relative overflow-hidden">
        <img
          src="https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=1200&q=90"
          alt="Fine Jewelry"
          className="absolute inset-0 w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-ink-900/70 via-ink-900/50 to-ink-900/90" />

        <div className="relative flex flex-col justify-between p-12 lg:p-16 w-full">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <Gem size={24} className="text-gold-400 group-hover:rotate-12 transition-transform duration-500" />
            <span className="text-2xl font-serif font-bold text-ivory-100">
              Luxe<span className="text-gold-400">Jewels</span>
            </span>
          </Link>

          {/* Editorial copy */}
          <div className="max-w-md">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-400 mb-6">
              The Art of Fine Jewelry
            </p>
            <h1 className="font-serif text-5xl xl:text-6xl text-ivory-100 leading-[1.1] mb-8">
              Where moments
              <br />
              become <span className="italic font-normal text-gold-300">memories.</span>
            </h1>
            <p className="text-ivory-200/70 leading-relaxed">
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
                <p className="font-serif text-3xl text-gold-400">{s.n}</p>
                <p className="text-[10px] uppercase tracking-[0.24em] text-ivory-200/60 mt-1">
                  {s.l}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right — Form */}
      <div className="w-full lg:w-1/2 flex flex-col">
        {/* Mobile header */}
        <div className="lg:hidden px-6 py-5 border-b border-taupe-200 bg-ivory-100">
          <Link to="/" className="flex items-center gap-2">
            <Gem size={20} className="text-gold-500" />
            <span className="text-xl font-serif font-bold text-ink-900">
              Luxe<span className="text-gold-500">Jewels</span>
            </span>
          </Link>
        </div>

        {/* Back link */}
        <div className="hidden lg:block p-8">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-taupe-500 hover:text-ink-900 transition-colors"
          >
            <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
            Back to Store
          </Link>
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