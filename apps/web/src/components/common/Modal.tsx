// Dialog rendered into <body> through a portal, so it always sits above the page: a modal
// opened from inside a card (Quick Add) would otherwise share the card's stacking context
// and the card's full-size link would catch clicks meant for the dialog.
import { X } from 'lucide-react';
import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
} as const;

interface ModalProps {
  isOpen: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children?: ReactNode;
  size?: keyof typeof SIZES;
}

const Modal = ({ isOpen, onClose, title, children, size = 'md' }: ModalProps) => {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isOpen]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-obsidian-950/85 animate-fade-in" onClick={onClose} />

      <div
        className={`relative w-full ${SIZES[size]} max-h-[90vh] overflow-hidden glass-panel rounded-3xl shadow-float animate-scale-in`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
      >
        <div className="flex items-center justify-between p-6 border-b border-white/5 relative">
          <h3 id={titleId} className="font-serif text-xl md:text-2xl text-obsidian-50">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-11 h-11 rounded-full flex items-center justify-center text-obsidian-400 hover:text-gold-300 hover:bg-white/5 transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-88px)]">{children}</div>
      </div>
    </div>,
    document.body,
  );
};

export default Modal;
