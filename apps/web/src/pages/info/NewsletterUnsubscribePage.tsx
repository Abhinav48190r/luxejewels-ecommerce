// Landing page for the "Unsubscribe" link in newsletter emails.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Loader from '../../components/common/Loader';
import { newsletterService } from '../../services/newsletterService';
import { errorMessage } from '../../lib/api';
import { useSeo } from '../../hooks/useSeo';

type State = { loading: true } | { loading: false; ok: true; email: string } | { loading: false; ok: false; msg: string };

export default function NewsletterUnsubscribePage() {
  useSeo({ title: 'Unsubscribe', noindex: true });
  const [params] = useSearchParams();
  const [state, setState] = useState<State>({ loading: true });

  useEffect(() => {
    newsletterService.unsubscribe(params.get('id') || '', params.get('t') || '')
      .then((r) => setState({ loading: false, ok: true, email: r.data.email }))
      .catch((e) => setState({ loading: false, ok: false, msg: errorMessage(e, 'This link is not valid') }));
  }, [params]);

  return (
    <div className="container-lux py-24 min-h-[60vh] flex items-center justify-center text-center">
      {state.loading ? <Loader size="lg" /> : (
        <div className="max-w-md">
          <h1 className="font-serif text-4xl font-bold text-obsidian-50 mb-4">{state.ok ? "You're unsubscribed" : 'Link not valid'}</h1>
          <p className="text-obsidian-300 mb-8">
            {state.ok ? `We won't send newsletters to ${state.email} any more. Order emails still arrive as usual.` : state.msg}
          </p>
          <Link to="/products" className="btn-liquid-gold">Keep browsing</Link>
        </div>
      )}
    </div>
  );
}
