import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSeo } from '../hooks/useSeo';

/** 404 for unknown addresses. `admin` keeps the visitor inside the admin panel. */
export default function NotFoundPage({ admin = false }: { admin?: boolean }) {
  useSeo({ title: 'Page not found', noindex: true });

  if (admin) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center px-4 text-center">
        <p className="eyebrow mb-4">Error 404</p>
        <h1 className="font-serif text-3xl text-obsidian-50 mb-4">This admin page doesn't exist</h1>
        <p className="text-obsidian-400 mb-8 max-w-md">The address may be mistyped, or the page has moved.</p>
        <Link to="/admin" className="btn-liquid-gold">Go to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center relative">
      <div className="glow-orb w-[500px] h-[500px] bg-gold-500/10 top-1/4 left-1/2 -translate-x-1/2" aria-hidden="true" />
      <div className="relative">
        <p className="eyebrow mb-4">Error 404</p>
        <h1 className="font-serif text-7xl md:text-8xl lg:text-9xl font-bold text-gradient-gold leading-none mb-6">404</h1>
        <h2 className="font-serif text-2xl md:text-3xl text-obsidian-50 mb-4">Page not found</h2>
        <p className="text-obsidian-400 mb-10 max-w-md mx-auto leading-relaxed">
          The page you're looking for has wandered off. Let's get you back on track.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link to="/" className="btn-liquid-gold group">
            Return Home
            <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" aria-hidden="true" />
          </Link>
          <Link to="/products" className="btn-glass">Browse Jewellery</Link>
        </div>
      </div>
    </div>
  );
}
