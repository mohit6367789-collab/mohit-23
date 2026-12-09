import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <div className="bg-zinc-50 py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-zinc-200 bg-white p-8 sm:p-10">
          <p className="text-xs font-medium text-indigo-900 mb-2">Storefront Policy</p>
          <h1 className="font-display text-3xl font-bold text-zinc-900">Privacy Policy</h1>
          <p className="mt-2 text-xs text-zinc-500">Effective Date: December 1, 2026</p>

          <div className="mt-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                1. Information We Collect
              </h2>
              <p>
                Mohit Textile collects account details you provide during registration (name,
                email address, boutique or company name), garment order or sample requests saved in
                your buyer account, and showroom messages sent through our contact page.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                2. How We Use Information
              </h2>
              <p>
                We use stored records solely to confirm garment availability, coordinate fabric
                swatches and custom sizing, fulfill retail or wholesale orders, and protect buyer
                accounts against unauthorized access.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                3. Data Security &amp; Retention
              </h2>
              <p>
                Passwords are salted and hashed server-side using scrypt, authentication
                sessions are verified cryptographically on every request, and database access
                is restricted to authorized server routes. You may update your profile details
                at any time from Account Settings or request deletion via heerakanwar772@gmail.com
                or +91 6367789774.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                4. Third-Party Authentication
              </h2>
              <p>
                When you choose Google Sign-In, authentication is processed by Google and
                Firebase Authentication. Mohit Textile receives only your verified identity token,
                name, and email address to provision your buyer profile.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="bg-zinc-50 py-14 lg:py-20">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-zinc-200 bg-white p-8 sm:p-10">
          <p className="text-xs font-medium text-indigo-900 mb-2">Storefront Policy</p>
          <h1 className="font-display text-3xl font-bold text-zinc-900">
            Terms and Conditions
          </h1>
          <p className="mt-2 text-xs text-zinc-500">Effective Date: December 1, 2026</p>

          <div className="mt-8 space-y-6 text-sm text-zinc-700 leading-relaxed">
            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                1. Buyer Accounts &amp; Inquiries
              </h2>
              <p>
                By creating an account or submitting a garment or fabric order inquiry on Mohit
                Textile, you agree to provide accurate contact and delivery information and keep
                your account credentials secure.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                2. Product Pricing, Handloom Variations &amp; Dispatch
              </h2>
              <p>
                Catalog prices reflect standard retail piece or per-meter rates. Natural indigo
                vat dyeing and handloom weaving may display subtle artisanal variations in weave
                texture; bulk wholesale rates and exact dispatch schedules are confirmed upon order
                review.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                3. Account Suspension &amp; Fair Use
              </h2>
              <p>
                Store administrators reserve the right to suspend accounts that engage in
                unauthorized automated scraping, credential abuse, or fraudulent order submissions.
              </p>
            </section>

            <section>
              <h2 className="font-display text-lg font-semibold text-zinc-900 mb-2">
                4. Contact &amp; Governing Law
              </h2>
              <p>
                Questions regarding these terms or product returns may be directed to
                heerakanwar772@gmail.com, +91 6367789774, or our Jaipur showroom at 48, Alankar
                Vihar, Bajri Mandi, Pachywala, Jaipur. These terms are governed by applicable
                commercial law.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="bg-zinc-50 py-20 lg:py-28">
      <div className="max-w-xl mx-auto px-4 text-center">
        <p className="font-mono text-sm font-semibold text-indigo-900 tabular-nums">404</p>
        <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900">
          Page not found
        </h1>
        <p className="mt-3 text-base text-zinc-600">
          The page or garment you requested does not exist or may have been moved.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            to="/"
            className="rounded-lg bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 transition-colors"
          >
            Return Home
          </Link>
          <Link
            to="/products"
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors"
          >
            Browse Products
          </Link>
        </div>
      </div>
    </div>
  );
}
