// "Certification" tab on the product page: the lab, certificate number and date, and a
// download link when the admin has uploaded the certificate.
import { FileCheck, Download } from 'lucide-react';

export interface CertificateInfo {
  certification?: string | null;
  certificationNo?: string | null;
  certificationDate?: string | null;
  certificationUrl?: string | null;
}

// only real web links, never javascript: or data: URLs typed into the admin form
const safeUrl = (u?: string | null): string | null => {
  if (!u) return null;
  try {
    const url = new URL(u, window.location.origin);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
};

export default function CertificatePanel({ product }: { product: CertificateInfo }) {
  if (!product.certification) {
    return (
      <div className="text-center py-16">
        <FileCheck size={40} className="text-obsidian-600 mx-auto mb-4" strokeWidth={1.5} />
        <p className="text-obsidian-400">This piece includes LuxeJewels' authenticity guarantee.</p>
      </div>
    );
  }
  const download = safeUrl(product.certificationUrl);
  return (
    <div className="glass-card p-10">
      <div className="flex items-start gap-6">
        <div className="w-16 h-16 rounded-2xl bg-obsidian-50 flex items-center justify-center flex-shrink-0 shadow-gold-glow-strong">
          <FileCheck size={28} className="text-obsidian-950" strokeWidth={1.5} />
        </div>
        <div className="flex-1">
          <p className="text-xs uppercase tracking-[0.28em] text-gold-500 font-semibold mb-2">Certified Authentic</p>
          <h3 className="font-serif text-3xl text-obsidian-50 mb-4">{product.certification} Certified</h3>
          <p className="text-obsidian-300 leading-relaxed mb-8">
            Each piece has been independently verified and certified by {product.certification}, one of the world's most trusted gemological institutes.
          </p>
          <div className="grid sm:grid-cols-2 gap-6 pt-6 border-t border-obsidian-700/30">
            <div>
              <p className="text-xs uppercase tracking-[0.24em] text-obsidian-500 mb-1">Certificate No.</p>
              <p className="font-mono text-obsidian-100">{product.certificationNo || '—'}</p>
            </div>
            {product.certificationDate && (
              <div>
                <p className="text-xs uppercase tracking-[0.24em] text-obsidian-500 mb-1">Issued</p>
                <p className="text-obsidian-100">
                  {new Date(product.certificationDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </p>
              </div>
            )}
          </div>
          {download && (
            <a href={download} target="_blank" rel="noopener noreferrer" className="btn-glass mt-8 inline-flex" data-testid="certificate-download">
              <Download size={16} aria-hidden="true" /> Download certificate
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
