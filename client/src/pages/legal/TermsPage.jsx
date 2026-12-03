import { Link } from 'react-router-dom';
import { ScrollText, ArrowLeft, Mail } from 'lucide-react';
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

const TermsPage = () => {
  const lastUpdated = 'January 15, 2026';

  return (
    <div className="container-lux py-12 lg:py-20 max-w-4xl mx-auto">
      <Breadcrumb
        items={[
          { label: 'Home', link: '/' },
          { label: 'Terms & Conditions' },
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
              <ScrollText size={18} className="text-gold-400" strokeWidth={1.75} />
            </div>
            <p className="eyebrow">Legal</p>
          </div>

          <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold text-obsidian-50 mb-4">
            Terms &{' '}
            <span className="text-gradient-gold italic font-normal">Conditions</span>
          </h1>
          <p className="text-obsidian-400">
            Last updated: <span className="text-obsidian-200">{lastUpdated}</span>
          </p>
        </div>
      </div>

      {/* Content */}
      <div className="glass-panel p-8 lg:p-12 space-y-12">
        <div className="pb-8 border-b border-white/5">
          <p className="text-obsidian-200 leading-relaxed text-lg">
            Welcome to LuxeJewels. These Terms & Conditions ("Terms") govern your
            access to and use of our website, products, and services. By accessing
            or using our platform, you agree to be bound by these Terms. If you do
            not agree, please discontinue use of the site.
          </p>
        </div>

        <Section number={1} title="Acceptance of Terms">
          <p>
            By visiting luxejewels.com, creating an account, or placing an order,
            you confirm that:
          </p>
          <BulletList
            items={[
              'You are at least 18 years of age (or have parental consent)',
              'You have the legal capacity to enter into a binding contract',
              'All information you provide is accurate, current, and complete',
              'You will comply with all applicable laws and regulations',
            ]}
          />
        </Section>

        <Section number={2} title="Use of the Site">
          <p>You agree to use our website only for lawful purposes. You may not:</p>
          <BulletList
            items={[
              'Reproduce, duplicate, copy, or resell any part of our site',
              'Use automated systems (bots, scrapers) to access or extract data',
              'Attempt to gain unauthorized access to our systems or user accounts',
              'Upload viruses, malware, or any malicious code',
              'Interfere with the proper working of the site or its security features',
              'Impersonate any person or entity, or misrepresent your affiliation',
              'Engage in any conduct that restricts other users from using the site',
            ]}
          />
        </Section>

        <Section number={3} title="Account Registration">
          <p>
            To access certain features (wishlist, order history, faster checkout),
            you may be required to create an account. You are responsible for:
          </p>
          <BulletList
            items={[
              'Maintaining the confidentiality of your password',
              'All activities that occur under your account',
              'Notifying us immediately of any unauthorized use',
              'Ensuring your account information remains accurate and up to date',
            ]}
          />
          <p className="mt-4">
            We reserve the right to suspend or terminate accounts that violate these
            Terms or that we reasonably believe are being used fraudulently.
          </p>
        </Section>

        <Section number={4} title="Product Information & Pricing">
          <p>
            We strive to display accurate product descriptions, images, and pricing.
            However, please note:
          </p>
          <BulletList
            items={[
              'Product images are for illustration. Actual colors may vary slightly due to photography, lighting, or screen calibration',
              'Gemstone characteristics (color, clarity, inclusions) are natural and may vary between individual pieces',
              'Handcrafted items may have minor variations from the displayed image',
              'All prices are listed in Indian Rupees (INR) and include GST unless stated otherwise',
              'Prices are subject to change without notice; the price at the time of order confirmation is final',
              'We reserve the right to correct pricing errors and cancel orders affected by such errors',
            ]}
          />
        </Section>

        <Section number={5} title="Orders & Payment">
          <p>
            When you place an order on LuxeJewels, you are making an offer to purchase
            our products subject to these Terms.
          </p>
          <BulletList
            items={[
              'Order confirmation — you will receive an email confirming your order details',
              'Order acceptance — we reserve the right to accept or decline any order',
              'Order cancellation — you may cancel before the order ships; see our Shipping Policy',
              'Payment — processed securely via Razorpay. We accept UPI, credit/debit cards, net banking, wallets, and Cash on Delivery (COD) for eligible pin codes',
              'Payment security — we do not store card details. All transactions are encrypted and PCI-DSS compliant',
            ]}
          />
          <p className="mt-4">
            Orders may be cancelled by us in cases of suspected fraud, pricing errors,
            stock unavailability, or non-serviceable pin codes. In such cases, a full
            refund will be processed within 5-7 business days.
          </p>
        </Section>

        <Section number={6} title="Shipping & Delivery">
          <p>
            Shipping timelines, costs, and terms are detailed in our{' '}
            <Link
              to="/shipping"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              Shipping Policy
            </Link>
            . Key points:
          </p>
          <BulletList
            items={[
              'Free shipping on orders above ₹5,000 within India',
              'Standard delivery: 3-5 business days',
              'Express delivery available at checkout',
              'All orders are insured during transit',
              'Delivery timelines may vary based on pin code and external factors',
            ]}
          />
        </Section>

        <Section number={7} title="Returns & Refunds">
          <p>
            We want you to be completely satisfied with your purchase. Our return
            policy:
          </p>
          <BulletList
            items={[
              '15-day return window from date of delivery for unworn items with original packaging',
              'Full refund to the original payment method within 7-10 business days of return receipt',
              'Custom-made, engraved, or personalized pieces are non-returnable',
              'Return shipping is free for defective or incorrect items',
              'Products must be in original condition with all tags, certificates, and packaging intact',
              'A 2% restocking fee may apply to high-value returns',
            ]}
          />
          <p className="mt-4">
            To initiate a return, email{' '}
            <a
              href="mailto:returns@luxejewels.com"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              returns@luxejewels.com
            </a>{' '}
            with your order number and reason for return.
          </p>
        </Section>

        <Section number={8} title="Intellectual Property">
          <p>
            All content on this website — including text, images, logos, designs,
            product photography, and code — is the property of LuxeJewels or its
            licensors and is protected by Indian and international copyright laws.
          </p>
          <p className="mt-4">
            You may not reproduce, distribute, modify, or use any content for commercial
            purposes without our prior written consent. Personal, non-commercial use
            of the site is permitted.
          </p>
        </Section>

        <Section number={9} title="Prohibited Conduct">
          <p>You agree not to:</p>
          <BulletList
            items={[
              'Use the site for any illegal or unauthorized purpose',
              'Post or transmit offensive, defamatory, or harmful content',
              'Harass, threaten, or intimidate other users or staff',
              'Post fake reviews or manipulate ratings',
              'Sublicense, resell, or exploit our services for commercial gain',
              'Use our trademarks, logos, or branding without written permission',
            ]}
          />
          <p className="mt-4">
            Violation of these terms may result in immediate account termination and
            legal action where applicable.
          </p>
        </Section>

        <Section number={10} title="Limitation of Liability">
          <p>
            To the maximum extent permitted by law, LuxeJewels shall not be liable for
            any indirect, incidental, special, consequential, or punitive damages
            arising from:
          </p>
          <BulletList
            items={[
              'Your use or inability to use the website',
              'Unauthorized access to or alteration of your data',
              'Statements or conduct of third parties on the site',
              'Delays or failures beyond our reasonable control',
              'Product delays caused by shipping partners',
            ]}
          />
          <p className="mt-4">
            Our total liability for any claim shall not exceed the amount you paid
            for the specific product or service in question.
          </p>
        </Section>

        <Section number={11} title="Governing Law & Dispute Resolution">
          <p>
            These Terms are governed by and construed in accordance with the laws
            of India. Any disputes arising shall be subject to the exclusive
            jurisdiction of the courts in Bengaluru, Karnataka.
          </p>
          <p className="mt-4">
            Before pursuing legal action, we encourage you to contact us at{' '}
            <a
              href="mailto:legal@luxejewels.com"
              className="text-gold-400 hover:text-gold-300 underline underline-offset-4"
            >
              legal@luxejewels.com
            </a>{' '}
            so we can attempt to resolve the matter amicably.
          </p>
        </Section>

        <Section number={12} title="Changes to Terms">
          <p>
            We may revise these Terms at any time. The updated version will be
            posted on this page with a revised "Last updated" date. Your continued
            use of the site after changes constitutes acceptance of the new Terms.
            We recommend reviewing this page periodically.
          </p>
        </Section>

        <Section number={13} title="Contact Us">
          <p>For any questions regarding these Terms, please contact us:</p>
          <div className="glass-card p-6 mt-4">
            <div className="flex items-start gap-3">
              <Mail size={18} className="text-gold-400 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-obsidian-50 font-medium mb-1">LuxeJewels Legal Team</p>
                <p className="text-sm">
                  Email:{' '}
                  <a
                    href="mailto:legal@luxejewels.com"
                    className="text-gold-400 hover:text-gold-300"
                  >
                    legal@luxejewels.com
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
          { label: 'Privacy Policy', to: '/privacy' },
          { label: 'Shipping Policy', to: '/shipping' },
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

export default TermsPage;