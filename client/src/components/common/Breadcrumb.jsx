import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const Breadcrumb = ({ items }) => {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center flex-wrap gap-x-3 gap-y-1.5 text-xs mb-8"
    >
      {items.map((item, index) => {
        const isLast = index === items.length - 1;

        return (
          <div key={index} className="flex items-center gap-3">
            {index > 0 && (
              <ChevronRight
                size={12}
                className="text-obsidian-600 flex-shrink-0"
                strokeWidth={1.75}
              />
            )}

            {item.link && !isLast ? (
              <Link
                to={item.link}
                className="inline-flex items-center min-h-[44px] text-xs uppercase tracking-[0.2em] font-medium text-obsidian-400 hover:text-gold-300 transition-colors duration-300"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={`text-xs uppercase tracking-[0.24em] font-semibold ${
                  isLast ? 'text-gold-300' : 'text-obsidian-400'
                }`}
              >
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
};

export default Breadcrumb;