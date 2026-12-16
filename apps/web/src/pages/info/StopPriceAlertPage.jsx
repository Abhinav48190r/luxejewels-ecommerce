// Landing page for the "Stop alerts like this" link in a price-alert email.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Loader from '../../components/common/Loader';
import { priceAlertService } from '../../services/priceAlertService';

export default function StopPriceAlertPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true, ok: false, msg: '' });

  useEffect(() => {
    priceAlertService.cancelByLink(params.get('id') || '', params.get('t') || '')
      .then((r) => setState({ loading: false, ok: true, msg: r.message }))
      .catch((e) => setState({ loading: false, ok: false, msg: e.response?.data?.message || 'This link is not valid' }));
  }, [params]);

  return (
    <div className="container-lux py-24 min-h-[60vh] flex items-center justify-center text-center">
      {state.loading ? <Loader size="lg" /> : (
        <div className="max-w-md">
          <h1 className="font-serif text-4xl font-bold text-obsidian-50 mb-4">{state.ok ? 'Alert stopped' : 'Link not valid'}</h1>
          <p className="text-obsidian-300 mb-8">{state.ok ? 'We won’t email you about this price any more.' : state.msg}</p>
          <Link to="/products" className="btn-liquid-gold">Keep browsing</Link>
        </div>
      )}
    </div>
  );
}
