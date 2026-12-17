interface LoaderProps {
  size?: 'sm' | 'md' | 'lg';
  text?: string;
  fullScreen?: boolean;
}

const Loader = ({ size = 'md', text, fullScreen = false }: LoaderProps) => {
  const sizes = {
    sm: 'w-6 h-6 border-2',
    md: 'w-10 h-10 border-2',
    lg: 'w-16 h-16 border-[3px]',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-4">
      {/* Glowing gold spinner */}
      <div className="relative">
        <div
          className={`${sizes[size]} rounded-full border border-gold-400/20`}
          aria-hidden="true"
        />
        <div
          className={`${sizes[size]} rounded-full border-t-gold-400 border-r-transparent border-b-transparent border-l-transparent animate-spin absolute inset-0`}
          role="status"
          aria-label="Loading"
        />
        {/* Soft glow behind the spinner */}
        <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-xl -z-10" />
      </div>

      {text && (
        <p className="text-xs uppercase tracking-[0.28em] text-gold-400/70 font-semibold">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 bg-obsidian-950/95 flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return <div className="flex items-center justify-center p-8">{spinner}</div>;
};

export default Loader;