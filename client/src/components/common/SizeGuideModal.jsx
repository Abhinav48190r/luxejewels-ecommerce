import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import SizeGuideContent from './SizeGuideContent';

// Which chart fits which jewellery type
export const guideKindFor = (cat = '') => {
  if (/ring/.test(cat)) return 'ring';
  if (/bangle|kada/.test(cat)) return 'bangle';
  if (/chain|necklace|mangalsutra/.test(cat)) return 'chain';
  if (/bracelet|anklet/.test(cat)) return 'bracelet';
  return undefined;
};

export default function SizeGuideModal({ open, onClose, kind }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-6" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="size-guide-title">
      <div className="glass-panel w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-6">
          <h2 id="size-guide-title" className="font-serif text-3xl text-obsidian-50">Size <span className="text-gradient-gold italic font-normal">Guide</span></h2>
          <button ref={closeRef} type="button" onClick={onClose} className="p-2 rounded-full hover:bg-white/10 text-obsidian-200" aria-label="Close size guide"><X size={20} /></button>
        </div>
        <SizeGuideContent only={kind} />
        <p className="text-xs text-obsidian-400 mt-8">Between two sizes? Pick the larger one — resizing within 30 days is free. <Link to="/size-guide" className="text-gold-400 underline" onClick={onClose}>Full size guide</Link></p>
      </div>
    </div>
  );
}
