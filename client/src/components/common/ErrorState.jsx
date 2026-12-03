import { AlertCircle } from 'lucide-react';

const ErrorState = ({
  title = 'Something went wrong',
  message = 'Please try again later.',
  onRetry,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {/* Icon with ruby glow halo */}
      <div className="relative mb-6">
        <div className="absolute inset-0 rounded-full bg-ruby-500/20 blur-2xl" />
        <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-ruby-500/15 to-ruby-700/5 border border-ruby-400/30 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.3)]">
          <AlertCircle size={32} className="text-ruby-400" strokeWidth={1.5} />
        </div>
      </div>

      <h3 className="font-serif text-2xl md:text-3xl text-obsidian-50 mb-3">
        {title}
      </h3>

      <p className="text-obsidian-400 mb-8 max-w-md leading-relaxed">
        {message}
      </p>

      {onRetry && (
        <button onClick={onRetry} className="btn-liquid-gold">
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorState;