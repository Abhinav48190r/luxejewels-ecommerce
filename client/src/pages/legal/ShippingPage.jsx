import { Link } from 'react-router-dom';
import { Truck, ArrowLeft, Mail, Package, Clock, MapPin, ShieldCheck } from 'lucide-react';
import Breadcrumb from '../../components/common/Breadcrumb';

const Section = ({ number, title, children }) => (
  <section className="scroll-mt-32">
    <div className="flex items-baseline gap-3 mb-4">
      <span className="font-serif text-2xl text-gradient-gold italic">
        {String(number).padStart(2, '0')}
      </span>
      <h2 className="font-serif text-2xl md:text-3xl text-obsidian-50 font-bold">
        {title}
      </h2>
    </div>
    <div className="space-y-4 text-obsidian-300 leading-relaxed">{children}</div>
  </section>
);

const BulletList = ({ items }) => (
  <ul className="space-y-2.5 pl-1">
    {items.map((item, i) => (
      <li key={i} className="flex items-start gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-gold-400 mt-2.5 flex-shrink-0" />
        <span>{item}</span>
      </li>
    ))}
  </ul>
);

const ShippingPage = () => {
  const lastUpdated = 'January 15, 2026';

  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb
        items={[
          { label: 'Home', link: '/' },
          { label: 'Shipping Policy' },
        ]}
      />

      {/* Header */}
      <div className="mt-10 mb-14 relative">
        <div
          className="glow-orb w-[400px] h-[400px] bg-gold-500/10 -top-20 -left-20"
          aria-hidden="true"
        />
        <div className="relative">
          <Link
            to="/"
            className="group inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-6"
          >
            <ArrowLeft
              size={12}
              className="group-hover:-translate-x-1 transition-transform"
            />
            Back to Home
          </Link>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
              <Truck size={18} className="text-gold-400" strokeWidth={1.75} />
            </div>
            <p className="eyebrow">Logistics</p>
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-obsidian-50 mb-4">
            Shipping{' '}
            <span className="text-gradient-gold italic font-normal">Policy</span>
          </h1>
          <p className="text-obsidian-400">
            Last updated: <span className="text-obsidian-200">{lastUpdated}</span>
          </p>
        </div>
      </div>

      {/* Highlights grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        {[
          { icon: Truck, label: 'Free Shipping', value: 'Above ₹5,000' },
          { icon: Clock, label: 'Standard', value: '3–5 days' },
          { icon: MapPin, label: 'Coverage', value: 'Pan-India' },
          { icon: ShieldCheck, label: 'Insured', value: '100%' },
        ].map((item) => (
          <div key={item.label} className="glass-card p-5 text-center">
            <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-gradient-to-br from-gold-500/20 to-gold-700/10 border border-gold-400/30 flex items-center justify-center">
              <item.icon size={18} className="text-gold-400" strokeWidth={1.75} />
            </div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-gold-400/80 mb-1">
              {item.label}
            </p>
            <p className="font-serif text-lg text-obsidian-50">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Content */}
      <div className="glass-panel p-8 lg:p-12 space-y-12">
        <div className="pb-8 border-b border-white/5">
          <p className="text-obsidian-200 leading-relaxed text-lg">
            LuxeJewels ships across India and to select international destinations.
            Every order is carefully packaged, fully insured, and dispatched via
            trusted courier partners. This page details our shipping timelines,
            costs, and delivery terms.
          </p>
        </div>

        <Section number={1} title="Domestic Shipping (India)">
          <p>
            We ship to all serviceable pin codes across India through reputed
            partners including Delhivery, BlueDart, and DTDC.
          </p>
          <div className="glass-card p-6 mt-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold-400/80 mb-2">
                  Standard Shipping
                </p>
                <p className="text-obsidian-100 font-medium mb-1">
                  3–5 business days
                </p>
                <p className="text-sm text-obsidian-400">FREE on orders above ₹5,000</p>
                <p className="text-sm text-obsidian-400">₹99 for orders below ₹5,000</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-gold-400/80 mb-2">
                  Express Shipping
                </p>
                <p className="text-obsidian-100 font-medium mb-1">
                  1–2 business days
                </p>
                <p className="text-sm text-obsidian-400">₹249 flat fee</p>
                <p className="text-sm text-obsidian-400">Available in select metros</p>
              </div>
            </div>
          </div>
        </Section>

        <Section number={2} title="Order Processing Time">
          <p>
            Orders are processed and dispatched from our Bengaluru warehouse. Our
            standard processing timeline:
          </p>
          <BulletList
            items={[
              'Standard products: dispatched within 24–48 hours of order confirmation',
              'Custom or engraved pieces: 5–7 business days for production before dispatch',
              'Orders placed on weekends or public holidays are processed on the next business day',
              'High-value orders (above ₹1,00,000) may require additional verification and take up to 3 business days to dispatch',
            ]}
          />
          <p className="mt-4">
            Processing time is separate from delivery time. Your total wait time =
            processing + transit.
          </p>
        </Section>

        <Section number={3} title="Delivery Timeline">
          <p>
            Once dispatched, delivery typically takes:
          </p>
          <div className="overflow-x-auto mt-4">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left py-3 pr-4 text-[10px] uppercase tracking-[0.2em] text-gold-400/80 font-semibold">
                    Region
                  </th>
                  <th className="text-left py-3 pr-4 text-[10px] uppercase tracking-[0.2em] text-gold-400/80 font-semibold">
                    Standard
                  </th>
                  <th className="text-left py-3 text-[10px] uppercase tracking-[0.2em] text-gold-400/80 font-semibold">
                    Express
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {[
                  ['Metro cities (Delhi, Mumbai, Bengaluru, Chennai, Kolkata)', '2–3 days', '1 day'],
                  ['Tier 2 cities', '3–5 days', '2 days'],
                  ['Tier 3 & rural areas', '5–7 days', '3–4 days'],
                  ['North-East & remote pin codes', '7–10 days', 'Not available'],
                ].map((row, i) => (
                  <tr key={i}>
                    <td className="py-3 pr-4 text-obsidian-200">{row[0]}</td>
                    <td className="py-3 pr-4 text-obsidian-300 tabular-nums">{row[1]}</td>
                    <td className="py-3 text-obsidian-300 tabular-nums">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-obsidian-400">
            Delivery timelines are estimates and may vary due to weather, festivals,
            or unforeseen logistics disruptions.
          </p>
        </Section>

        <Section number={4} title="Order Tracking">
          <p>
            Every order ships with a tracking number. You will receive:
          </p>
          <BulletList
            items={[
              'An SMS and email with the tracking number and courier name once your order is dispatched',
              'Live tracking link to monitor your package in real-time',
              'Delivery updates via SMS at key milestones',
              'A notification when the package is out for delivery',
              'Order delivered confirmation',
            ]}
          />
          <p className="mt-4">
            You can also track your order anytime by logging into your account and
            visiting{' '}
            <Link
              to="/account/orders"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              My Orders
            </Link>
            .
          </p>
        </Section>

        <Section number={5} title="International Shipping">
          <p>
            We ship to select international destinations including the USA, UK,
            Canada, UAE, Singapore, and Australia.
          </p>
          <BulletList
            items={[
              'Delivery time: 7–14 business days (varies by country)',
              'Shipping cost: calculated at checkout based on weight and destination',
              'Customs duties, import taxes, and clearance fees are the recipient\'s responsibility',
              'We declare accurate product values on customs forms — we cannot mark shipments as "gifts"',
              'Some countries restrict the import of certain gemstones or precious metals; please check your local regulations before ordering',
              'International orders are non-returnable unless defective',
            ]}
          />
        </Section>

        <Section number={6} title="Packaging & Insurance">
          <p>
            Every LuxeJewels order is packaged with the care your purchase deserves:
          </p>
          <BulletList
            items={[
              'Discreet outer packaging with no brand markings for security',
              'Signature LuxeJewels jewelry box with velvet interior',
              'Certificate of authenticity and care instructions included',
              'Tamper-evident security seal on the outer box',
              'Fully insured during transit for the full order value',
              'Real-time damage or loss protection',
            ]}
          />
          <p className="mt-4">
            If a package arrives with signs of tampering or damage, do not accept it.
            Refuse delivery and contact us immediately at{' '}
            <a
              href="mailto:support@luxejewels.com"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              support@luxejewels.com
            </a>
            .
          </p>
        </Section>

        <Section number={7} title="Shipping Delays">
          <p>
            While we strive for on-time delivery, delays may occasionally occur due to:
          </p>
          <BulletList
            items={[
              'Extreme weather conditions (monsoon, cyclones, heavy snowfall)',
              'National or regional holidays and festival seasons',
              'Customs clearance for international shipments',
              'Courier partner operational issues',
              'Incomplete or incorrect shipping address',
              'Failed delivery attempts due to recipient unavailability',
            ]}
          />
          <p className="mt-4">
            We will proactively notify you of significant delays and work with our
            courier partners to resolve issues quickly.
          </p>
        </Section>

        <Section number={8} title="Lost or Damaged Packages">
          <p>
            All shipments are insured. In the rare event of loss or damage:
          </p>
          <BulletList
            items={[
              'Report the issue within 48 hours of expected delivery for lost packages',
              'Report visible damage within 24 hours of receipt with photos of the package',
              'We will file a claim with the courier and process a replacement or refund',
              'Replacement or refund will be processed within 7–10 business days after investigation',
            ]}
          />
          <p className="mt-4">
            For claims, email{' '}
            <a
              href="mailto:support@luxejewels.com"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              support@luxejewels.com
            </a>{' '}
            with your order number and photos.
          </p>
        </Section>

        <Section number={9} title="Address Accuracy">
          <p>
            Please double-check your shipping address and phone number before
            completing checkout. We are not responsible for:
          </p>
          <BulletList
            items={[
              'Packages delivered to an incorrect address provided by the customer',
              'Failed deliveries due to absent recipient or locked premises',
              'Additional shipping costs for re-delivery after a failed attempt',
            ]}
          />
          <p className="mt-4">
            If you need to correct your address, contact us within 2 hours of placing
            the order. Once dispatched, we cannot modify the destination address.
          </p>
        </Section>

        <Section number={10} title="Contact Us">
          <p>Questions about your shipment? Our logistics team is here to help:</p>
          <div className="glass-card p-6 mt-4">
            <div className="flex items-start gap-3">
              <Mail size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-obsidian-50 font-medium mb-1">
                  LuxeJewels Shipping Support
                </p>
                <p className="text-sm">
                  Email:{' '}
                  <a
                    href="mailto:support@luxejewels.com"
                    className="text-gold-400 hover:text-gold-300"
                  >
                    support@luxejewels.com
                  </a>
                </p>
                <p className="text-sm mt-1">
                  Phone: +91 80 4567 8900 (Mon–Sat, 10 AM – 7 PM IST)
                </p>
                <p className="text-sm mt-1">
                  Address: 42 MG Road, Bengaluru, Karnataka 560001, India
                </p>
              </div>
            </div>
          </div>
        </Section>
      </div>

      {/* Bottom nav */}
      <div className="mt-10 flex flex-wrap gap-3 justify-center">
        {[
          { label: 'Privacy Policy', to: '/privacy' },
          { label: 'Terms & Conditions', to: '/terms' },
          { label: 'Contact Support', to: '/contact' },
        ].map((link) => (
          <Link
            key={link.label}
            to={link.to}
            className="px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-semibold border border-white/10 text-obsidian-300 hover:border-gold-400/50 hover:text-gold-300 transition-all duration-300"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default ShippingPage;