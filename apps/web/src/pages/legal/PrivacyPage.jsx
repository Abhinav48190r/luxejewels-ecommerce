import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Mail } from 'lucide-react';
import Breadcrumb from '../../components/common/Breadcrumb';

const Section = ({ number, title, children }) => (
  <section className="scroll-mt-32">
    <div className="flex items-baseline gap-3 mb-4">
      <span className="font-serif text-2xl text-gradient-gold">
        {String(number).padStart(2, '0')}
      </span>
      <h2 className="font-serif text-2xl md:text-3xl text-obsidian-50 font-bold">
        {title}
      </h2>
    </div>
    <div className="space-y-4 text-obsidian-300 leading-relaxed">
      {children}
    </div>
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

const PrivacyPage = () => {
  const lastUpdated = 'January 15, 2026';

  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb
        items={[
          { label: 'Home', link: '/' },
          { label: 'Privacy Policy' },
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
            className="group inline-flex items-center gap-2 min-h-[44px] text-xs uppercase tracking-[0.24em] font-semibold text-obsidian-400 hover:text-gold-500 transition-colors mb-6"
          >
            <ArrowLeft
              size={12}
              className="group-hover:-translate-x-1 transition-transform"
            />
            Back to Home
          </Link>

          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gold-500/10 border border-gold-400/30 flex items-center justify-center">
              <ShieldCheck size={18} className="text-gold-400" strokeWidth={1.75} />
            </div>
            <p className="eyebrow">Legal</p>
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-obsidian-50 mb-4">
            Privacy{' '}
            <span className="text-gradient-gold">Policy</span>
          </h1>
          <p className="text-obsidian-400">
            Last updated: <span className="text-obsidian-200">{lastUpdated}</span>
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="glass-panel p-8 lg:p-12 space-y-12">
        {/* Intro */}
        <div className="pb-8 border-b border-white/5">
          <p className="text-obsidian-200 leading-relaxed text-lg">
            At LuxeJewels, your privacy is a priority. This Privacy Policy explains
            how we collect, use, store, and protect your personal information when
            you visit our website, make a purchase, or interact with our services.
            We are committed to handling your data responsibly and transparently,
            in accordance with the <strong className="text-gold-300">Digital Personal Data Protection Act, 2023 (India)</strong>.
          </p>
        </div>

        <Section number={1} title="Information We Collect">
          <p>We collect information you provide directly to us, as well as data gathered automatically when you use our website.</p>

          <p className="text-obsidian-100 font-medium mt-6">Information you provide:</p>
          <BulletList
            items={[
              'Name, email address, phone number, and shipping/billing addresses',
              'Account credentials (encrypted password) when you register',
              'Payment information (processed securely by Razorpay — we never store card details)',
              'Order history, wishlist items, and product reviews',
              'Communications with our support team, including messages sent from our contact page (name, email, optional phone number and your message)',
              'Marketing preferences and newsletter subscriptions',
            ]}
          />

          <p className="text-obsidian-100 font-medium mt-6">Information collected automatically:</p>
          <BulletList
            items={[
              'IP address, browser type, device information, and operating system',
              'Pages viewed, time spent, and referring URLs',
              'Cookies and similar tracking technologies',
              'Approximate location derived from IP address',
            ]}
          />
        </Section>

        <Section number={2} title="How We Use Your Information">
          <p>Your data helps us provide a seamless, personalized shopping experience. Specifically, we use it to:</p>
          <BulletList
            items={[
              'Process and fulfill your orders, including shipping and delivery updates',
              'Send transactional emails (order confirmations, shipping notifications, invoices)',
              'Respond to your inquiries and provide customer support',
              'Send marketing communications (only with your explicit opt-in consent)',
              'Prevent fraud, secure our platform, and comply with legal obligations',
              'Improve our website, product selection, and user experience',
              'Personalize product recommendations based on your browsing and purchase history',
            ]}
          />
        </Section>

        <Section number={3} title="Cookies & Tracking Technologies">
          <p>
            We use cookies, web beacons, and similar technologies to enhance your
            browsing experience. Cookies are small text files stored on your device
            that help us remember your preferences and understand how you use our site.
          </p>
          <BulletList
            items={[
              'Necessary — always on: your sign-in session, your bag and wishlist before you sign in, recent searches, your theme and your cookie choice (kept in your browser), and our support chat',
              'Analytics — only if you allow it: helps us understand traffic and how pages are used',
              'Marketing — only if you allow it: measures our ads and shows relevant ones on other platforms',
            ]}
          />
          <p className="mt-4">
            Analytics and marketing tags are loaded through Google Tag Manager, and only after you
            allow them in the cookie banner. Until you choose, they stay off. You can change or
            withdraw your choice at any time from &quot;Cookie settings&quot; at the bottom of every page.
            Blocking necessary storage in your browser will stop the bag, wishlist and sign-in from working.
          </p>
        </Section>

        <Section number={4} title="Sharing Your Information">
          <p>
            We do not sell, rent, or trade your personal information. We only share
            your data with trusted third parties who help us operate our business:
          </p>
          <BulletList
            items={[
              'Payment processors (Razorpay) — to securely process transactions',
              'Shipping partners — to deliver your orders (name, address, phone)',
              'Cloud storage providers (Cloudinary) — to host product and user-uploaded images',
              'Email service providers — to send transactional and marketing emails',
              'Analytics platforms — to measure website performance (aggregated, anonymized)',
              'Law enforcement — when legally required, to protect our rights or comply with court orders',
            ]}
          />
          <p className="mt-4">
            All third-party partners are bound by confidentiality agreements and are
            required to protect your data in compliance with applicable laws.
          </p>
        </Section>

        <Section number={5} title="Data Security">
          <p>
            We take the security of your data seriously. Our safeguards include:
          </p>
          <BulletList
            items={[
              '256-bit SSL/TLS encryption for all data transmitted to and from our site',
              'Bcrypt password hashing — we never store passwords in plain text',
              'PCI-DSS compliant payment processing (we do not store card details)',
              'Regular security audits and vulnerability assessments',
              'Role-based access controls for internal systems',
              'Automatic session timeouts and brute-force login protection',
            ]}
          />
          <p className="mt-4">
            While no system is completely immune, we continuously monitor and update
            our security practices to protect your information.
          </p>
        </Section>

        <Section number={6} title="Your Rights">
          <p>Under the DPDP Act 2023 and general data protection principles, you have the right to:</p>
          <BulletList
            items={[
              'Access — request a copy of the personal data we hold about you',
              'Correction — update or correct inaccurate information',
              'Deletion — request deletion of your account and associated data',
              'Withdraw consent — opt out of marketing communications at any time',
              'Portability — receive your data in a structured, machine-readable format',
              'Grievance redressal — lodge a complaint with our Data Protection Officer',
            ]}
          />
          <p className="mt-4">
            To exercise any of these rights, email us at{' '}
            <a
              href="mailto:privacy@luxejewels.com"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              privacy@luxejewels.com
            </a>
            . We will respond within 30 days.
          </p>
        </Section>

        <Section number={7} title="Data Retention">
          <p>
            We retain your personal information only as long as necessary to fulfill
            the purposes outlined in this policy, unless a longer retention period
            is required by law:
          </p>
          <BulletList
            items={[
              'Account data — retained until you delete your account',
              'Order records — retained for 8 years (Indian tax and accounting requirements)',
              'Marketing preferences — retained until you unsubscribe',
              'Contact page messages — kept for up to 2 years after we answer, or deleted sooner if you ask us',
              'Analytics data — anonymized after 26 months',
            ]}
          />
        </Section>

        <Section number={8} title="Children's Privacy">
          <p>
            Our services are not intended for individuals under the age of 18. We do
            not knowingly collect personal information from children. If you believe
            we have inadvertently collected data from a minor, please contact us
            immediately and we will delete it.
          </p>
        </Section>

        <Section number={9} title="Third-Party Links">
          <p>
            Our website may contain links to external sites (social media, payment
            providers, etc.). We are not responsible for the privacy practices of
            these third parties. We encourage you to review their privacy policies
            before providing any personal information.
          </p>
        </Section>

        <Section number={10} title="Changes to This Policy">
          <p>
            We may update this Privacy Policy from time to time to reflect changes
            in our practices or legal requirements. When we make material changes,
            we will notify you via email or a prominent notice on our website. The
            "Last updated" date at the top of this page reflects the most recent revision.
          </p>
        </Section>

        <Section number={11} title="Contact Us">
          <p>
            For questions, concerns, or requests regarding this Privacy Policy,
            please contact our Data Protection Officer:
          </p>
          <div className="glass-card p-6 mt-4">
            <div className="flex items-start gap-3">
              <Mail size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-obsidian-50 font-medium mb-1">
                  LuxeJewels Privacy Team
                </p>
                <p className="text-sm">
                  Email:{' '}
                  <a
                    href="mailto:privacy@luxejewels.com"
                    className="text-gold-400 hover:text-gold-300"
                  >
                    privacy@luxejewels.com
                  </a>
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
          { label: 'Terms & Conditions', to: '/terms' },
          { label: 'Shipping Policy', to: '/shipping' },
          { label: 'Contact Support', to: '/contact' },
        ].map((link) => (
          <Link
            key={link.label}
            to={link.to}
            className="inline-flex items-center min-h-[44px] px-5 py-2.5 rounded-full text-xs uppercase tracking-[0.18em] font-semibold border border-white/10 text-obsidian-300 hover:border-gold-400/50 hover:text-gold-300 transition-all duration-300"
          >
            {link.label}
          </Link>
        ))}
      </div>
    </div>
  );
};

export default PrivacyPage;