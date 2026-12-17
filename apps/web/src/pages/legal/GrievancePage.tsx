// Grievance officer and seller details (Consumer Protection (E-Commerce) Rules 2020).
// All details come from Admin → Settings, so the page never goes out of date.
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import type { ReactNode } from 'react';
import Breadcrumb from '../../components/common/Breadcrumb';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { useSeo } from '../../hooks/useSeo';

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 text-obsidian-200">
      <span className="text-gold-400 mt-0.5 shrink-0" aria-hidden="true">{icon}</span>
      <span>{children}</span>
    </li>
  );
}

export default function GrievancePage() {
  useSeo({ title: 'Grievance officer', description: 'How to raise a complaint with LuxeJewels and how quickly we respond.' });
  const { store, grievance } = useStoreSettings();

  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: 'Grievance officer' }]} />
      <h1 className="font-serif text-4xl md:text-5xl font-bold text-obsidian-50 mt-6 mb-4">Grievance officer</h1>
      <p className="text-obsidian-300 leading-relaxed mb-10 max-w-2xl">
        If something went wrong with an order, a payment, a return or the way we handled your data, write to our grievance officer.
        Please include your order number if you have one.
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        <section className="glass-panel p-6" aria-labelledby="officer">
          <h2 id="officer" className="eyebrow mb-4">Contact</h2>
          {grievance?.name ? (
            <>
              <p className="font-serif text-2xl text-obsidian-50" data-testid="grievance-name">{grievance.name}</p>
              <p className="text-sm text-obsidian-400 mb-4">{grievance.designation || 'Grievance Officer'}</p>
              <ul className="space-y-3 text-sm">
                {grievance.email && <Row icon={<Mail size={16} />}><a href={`mailto:${grievance.email}`} className="hover:text-gold-400 underline underline-offset-4">{grievance.email}</a></Row>}
                {grievance.phone && <Row icon={<Phone size={16} />}>{grievance.phone}</Row>}
                {grievance.address && <Row icon={<MapPin size={16} />}>{grievance.address}</Row>}
                {grievance.hours && <Row icon={<Clock size={16} />}>{grievance.hours}</Row>}
              </ul>
            </>
          ) : (
            <p className="text-sm text-obsidian-300">Write to <a href={`mailto:${store.email}`} className="underline underline-offset-4">{store.email}</a>.</p>
          )}
        </section>

        <section className="glass-panel p-6" aria-labelledby="timeline">
          <h2 id="timeline" className="eyebrow mb-4">What happens next</h2>
          <ol className="space-y-3 text-sm text-obsidian-200 list-decimal pl-5">
            <li>We acknowledge your complaint within <strong>48 hours</strong> of receiving it.</li>
            <li>We look into it and keep you updated by email.</li>
            <li>We resolve it within <strong>one month</strong> of receiving it.</li>
          </ol>
        </section>
      </div>

      <section className="mt-10" aria-labelledby="seller">
        <h2 id="seller" className="font-serif text-2xl text-obsidian-50 font-bold mb-4">Seller details</h2>
        <ul className="space-y-2 text-sm text-obsidian-300">
          <li><span className="text-obsidian-500">Name:</span> {store.storeName}</li>
          {store.address && <li><span className="text-obsidian-500">Address:</span> {store.address}</li>}
          {store.email && <li><span className="text-obsidian-500">Email:</span> {store.email}</li>}
          {store.phone && <li><span className="text-obsidian-500">Phone:</span> {store.phone}</li>}
          {'gstin' in store && store.gstin ? <li><span className="text-obsidian-500">GSTIN:</span> {String(store.gstin)}</li> : null}
        </ul>
      </section>
    </div>
  );
}
