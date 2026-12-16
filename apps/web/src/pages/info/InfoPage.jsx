// About, Contact, Size guide, Care, Sustainability, Certifications, Press — one template.
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Mail, Phone, MapPin, Clock, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import Breadcrumb from '../../components/common/Breadcrumb';
import SizeGuideContent from '../../components/common/SizeGuideContent';
import { useStoreSettings } from '../../hooks/useStoreSettings';
import { useSeo } from '../../hooks/useSeo';

const P = ({ children }) => <p className="text-obsidian-300 leading-relaxed">{children}</p>;
const H = ({ children }) => <h2 className="font-serif text-2xl md:text-3xl text-obsidian-50 font-bold mt-10 mb-3">{children}</h2>;
const List = ({ items }) => (
  <ul className="space-y-2.5">
    {items.map((t) => <li key={t} className="flex gap-3 text-obsidian-300"><span className="w-1.5 h-1.5 rounded-full bg-gold-400 mt-2.5 shrink-0" />{t}</li>)}
  </ul>
);

// contact details come from Admin → Settings → Store
function ContactDetails() {
  const { store } = useStoreSettings();
  const rows = [
    [Mail, store.email, store.email && `mailto:${store.email}`],
    [Phone, store.phone, store.phone && `tel:${store.phone.replace(/[^+0-9]/g, '')}`],
    [MapPin, store.address],
    [Clock, store.hours],
  ].filter(([, t]) => t);
  return rows.map(([I, t, href]) => (
    <div key={t} className="flex items-center gap-3 text-obsidian-200">
      <I size={18} className="text-gold-400 shrink-0" aria-hidden="true" />
      {href ? <a href={href} className="hover:text-gold-400 break-all">{t}</a> : <span>{t}</span>}
    </div>
  ));
}

function ContactForm() {
  const [f, setF] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (!f.name.trim() || !/^\S+@\S+\.\S+$/.test(f.email) || f.message.trim().length < 10) return toast.error('Please add your name, a valid email and a short message');
    setSent(true);
    toast.success('Thank you — we will reply within one working day');
  };
  if (sent) return <div className="glass-card p-6 text-obsidian-200">Thanks, {f.name.split(' ')[0]}! Your message has been received. Our concierge team will write back to <b>{f.email}</b> within one working day.</div>;
  return (
    <form onSubmit={submit} className="glass-card p-6 space-y-4" noValidate>
      {[['name', 'Your name', 'text', 'name'], ['email', 'Email', 'email', 'email']].map(([k, l, t, ac]) => (
        <div key={k}>
          <label htmlFor={`c-${k}`} className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">{l}</label>
          <input id={`c-${k}`} type={t} autoComplete={ac} className="input-glass" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        </div>
      ))}
      <div>
        <label htmlFor="c-message" className="block text-xs font-semibold uppercase tracking-[0.2em] text-gold-400/80 mb-2">How can we help?</label>
        <textarea id="c-message" rows={5} className="input-glass" value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
      </div>
      <button type="submit" className="btn-liquid-gold w-full justify-center"><Send size={14} /> Send message</button>
    </form>
  );
}

const PAGES = {
  about: {
    title: ['Our', 'Story'], eyebrow: 'About LuxeJewels',
    body: (
      <>
        <P>LuxeJewels began with a simple idea: fine jewellery should be honest. Every piece is priced live from the day's metal rate, its exact weight, and the stones you choose — so you always see what you are paying for.</P>
        <H>Crafted by hand</H>
        <P>Our karigars combine traditional techniques — kundan, filigree, temple work — with modern precision setting. Each design is made to order in your chosen metal, colour and size.</P>
        <H>What we promise</H>
        <List items={['BIS hallmarked gold and silver, with HUID on every piece', 'Certified diamonds and gemstones from IGI, GIA and SGL', 'A transparent price breakdown: metal, making, stones and GST', 'Lifetime cleaning and a 30-day return window']} />
      </>
    ),
  },
  contact: {
    title: ['Contact', 'Us'], eyebrow: 'Concierge',
    body: (
      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-5">
          <P>Questions about a design, sizing, an order or a custom piece? Our concierge team is happy to help.</P>
          <ContactDetails />
        </div>
        <ContactForm />
      </div>
    ),
  },
  'size-guide': {
    title: ['Size', 'Guide'], eyebrow: 'Find your fit',
    body: (<><P>Not sure of your size? Use the charts below. If you are between two sizes, choose the larger one — resizing within 30 days is free.</P><div className="mt-8"><SizeGuideContent /></div></>),
  },
  care: {
    title: ['Jewellery', 'Care'], eyebrow: 'Keep it brilliant',
    body: (
      <>
        <H>Everyday care</H>
        <List items={['Put jewellery on last — after perfume, lotion and hairspray', 'Take it off before swimming, the gym, or cleaning', 'Store each piece separately in its pouch so stones do not scratch metal']} />
        <H>Cleaning at home</H>
        <List items={['Gold & platinum: warm water, a drop of mild soap and a soft toothbrush', 'Silver: a silver polishing cloth; avoid dips on oxidised or plated pieces', 'Pearls & emeralds: wipe with a soft dry cloth only']} />
        <H>Professional care</H>
        <P>Bring your piece to us once a year for a free clean, prong check and polish.</P>
      </>
    ),
  },
  sustainability: {
    title: ['Responsible', 'Luxury'], eyebrow: 'Sustainability',
    body: (
      <>
        <P>We make to order, so nothing is produced that no one wants. Laboratory-grown diamonds are offered on every diamond design as an alternative to mined stones.</P>
        <H>Our commitments</H>
        <List items={['Recycled gold and silver wherever possible', 'Conflict-free natural diamonds under the Kimberley Process', 'Plastic-free, recyclable packaging', 'Old-gold exchange at today\'s rate']} />
      </>
    ),
  },
  certifications: {
    title: ['Certified', 'Quality'], eyebrow: 'Certifications',
    body: (
      <>
        <H>BIS hallmark &amp; HUID</H>
        <P>Every gold piece carries the BIS hallmark and a unique 6-digit HUID that you can verify on the BIS CARE app.</P>
        <H>Diamond &amp; gemstone certificates</H>
        <P>Larger stones come with an independent certificate from IGI, GIA, SGL or GII stating carat, colour, clarity and cut. Laboratory-grown diamonds are always disclosed as such.</P>
      </>
    ),
  },
  press: {
    title: ['In the', 'Press'], eyebrow: 'Press',
    body: (<><P>For press and collaboration enquiries, write to <a className="text-gold-400 underline" href="mailto:press@luxejewels.in">press@luxejewels.in</a>. Product images and brand assets are available on request.</P></>),
  },
};

export default function InfoPage() {
  const { pathname } = useLocation();
  const slug = pathname.replace(/^\//, '').split('/')[0];
  const page = PAGES[slug] || PAGES.about;
  useSeo({ title: page.title.join(' '), description: `${page.eyebrow} — LuxeJewels` });
  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb items={[{ label: 'Home', link: '/' }, { label: page.title.join(' ') }]} />
      <p className="eyebrow mt-8 mb-3">{page.eyebrow}</p>
      <h1 className="font-serif text-4xl md:text-6xl font-bold text-obsidian-50 mb-8">
        {page.title[0]} <span className="text-gradient-gold">{page.title[1]}</span>
      </h1>
      <div className="space-y-4">{page.body}</div>
      <div className="mt-14 pt-8 border-t border-white/5 flex flex-wrap gap-3">
        <Link to="/products" className="btn-liquid-gold">Shop the collection</Link>
        {slug !== 'contact' && <Link to="/contact" className="btn-glass">Contact us</Link>}
      </div>
    </div>
  );
}
