import { Package } from 'lucide-react';

const EmptyState = ({
  icon: Icon = Package,
  title = 'No items found',
  description = 'Try adjusting your search or filters.',
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      {/* Icon with gold glow halo */}
      <div className="relative mb-6">
        <div className="absolute inset-0 rounded-full bg-gold-400/20 blur-2xl" />
        <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-gold-500/15 to-gold-700/5 border border-gold-400/25 flex items-center justify-center shadow-gold-glow">
          <Icon size={32} className="text-gold-400" strokeWidth={1.5} />
        </div>
      </div>

      <h3 className="font-serif text-2xl md:text-3xl text-obsidian-50 mb-3">
        {title}
      </h3>

      <p className="text-obsidian-400 mb-8 max-w-md leading-relaxed">
        {description}
      </p>

      {action}
    </div>
  );
};

export default EmptyState;