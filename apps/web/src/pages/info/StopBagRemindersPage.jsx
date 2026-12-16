// Landing page for the "Stop bag reminders" link in the reminder email.
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Loader from '../../components/common/Loader';
import api from '../../services/api';

export default function StopBagRemindersPage() {
  const [params] = useSearchParams();
  const [state, setState] = useState({ loading: true, ok: false, msg: '' });

  useEffect(() => {
    api.post('/bag-reminders/stop', { u: params.get('u') || '', t: params.get('t') || '' })
      .then(() => setState({ loading: false, ok: true, msg: '' }))
      .catch((e) => setState({ loading: false, ok: false, msg: e.response?.data?.message || 'This link is not valid' }));
  }, [params]);

  return (
    <div className="container-lux py-24 min-h-[60vh] flex items-center justify-center text-center">
      {state.loading ? <Loader size="lg" /> : (
        <div className="max-w-md">
          <h1 className="font-serif text-4xl font-bold text-obsidian-50 mb-4">{state.ok ? 'Reminders turned off' : 'Link not valid'}</h1>
          <p className="text-obsidian-300 mb-8">{state.ok ? 'We won’t email you about items left in your bag any more. Your bag is still saved.' : state.msg}</p>
          <Link to="/cart" className="btn-liquid-gold">Go to my bag</Link>
        </div>
      )}
    </div>
  );
}
