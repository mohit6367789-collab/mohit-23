import { Link } from 'react-router-dom';
import { ResilientImage } from '../components/ResilientImage';

const CRAFT_PRINCIPLES = [
  {
    index: '01',
    title: 'Rajputi Craft & Pure Fibers',
    body: 'Every Mohit Textile garment begins with mulberry upada silk, Bikaneri cotton, European flax, and authentic zari & gota patti handwork.',
  },
  {
    index: '02',
    title: 'Bandhej & Vat Dyeing',
    body: 'Our signature indigo, saffron, crimson, and peacock Bandhani shades are hand-tied and dyed in small batches for lasting vibrancy.',
  },
  {
    index: '03',
    title: 'Tailored Poshak & Suit Discipline',
    body: 'Each Rajputi Poshak, Achkan, shirt, and bandhgala is cut on balanced Jaipur blocks with clean finishing and brass or shell buttons.',
  },
  {
    index: '04',
    title: 'Direct Jaipur Showroom Transparency',
    body: 'Visit us at 48, Alankar Vihar, Bajri Mandi, Pachywala, Jaipur or inquire at +91 6367789774 and heerakanwar772@gmail.com for retail or bulk orders.',
  },
];

const LEADERSHIP = [
  {
    name: 'Mohit Sharma',
    role: 'Founder & Textile Director',
    location: 'Jaipur',
    bio: 'Leads loom partnerships, seasonal shirting development, and wholesale textile quality assurance across India and export partners.',
  },
  {
    name: 'Ananya Deshmukh',
    role: 'Head of Handloom & Dyeing',
    location: 'Surat',
    bio: 'Oversees silk weaving clusters, natural indigo vat colorways, and colorfastness laboratory inspection before fabric bolts ship.',
  },
  {
    name: 'Vikramaditya Rao',
    role: 'Apparel & Boutique Operations',
    location: 'New Delhi',
    bio: 'Manages garment pattern grading, bespoke sizing requests, and fulfillment coordination for retail buyers and stockists.',
  },
];

export function AboutPage() {
  return (
    <div className="bg-zinc-50">
      {/* Header Split */}
      <section className="bg-white border-b border-zinc-200 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium text-indigo-900 mb-3">About Mohit Textile</p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                Woven craft and honest garment making under one roof.
              </h1>
              <p className="mt-5 text-base text-zinc-600 leading-relaxed">
                Based in Pachywala, Jaipur, Mohit Textile brings together master Rajputi Poshak
                karigars, Bandhej artisans, and modern handloom tailors. From royal gota patti
                wedding poshaks and cotton jods to crisp linen shirts and woven yardage, every
                piece is inspected by hand before it reaches your wardrobe or store floor.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center justify-center rounded-lg bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 transition-colors"
                >
                  Browse All Products
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors"
                >
                  Book Showroom Visit
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
                <ResilientImage
                  src="/src/assets/images/about_textile_atelier_1796841799509.jpg"
                  alt="Master artisan inspecting handloom indigo and ecru woven fabrics at Mohit Textile"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Craft Principles */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 mb-10">
            How We Weave &amp; Tailor
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CRAFT_PRINCIPLES.map((item) => (
              <div
                key={item.index}
                className="rounded-xl border border-zinc-200 bg-white p-6"
              >
                <p className="font-mono text-xs font-semibold text-indigo-900 tabular-nums">
                  {item.index}
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-zinc-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Leadership */}
      <section className="py-16 lg:py-20 bg-white border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              House Leadership
            </h2>
            <p className="mt-3 text-base text-zinc-600">
              Dedicated textile specialists overseeing loom sourcing, dyeing, and buyer fulfillment.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LEADERSHIP.map((leader) => (
              <article
                key={leader.name}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-6"
              >
                <h3 className="font-display text-lg font-semibold text-zinc-900">
                  {leader.name}
                </h3>
                <p className="mt-1 text-xs text-zinc-500">
                  {leader.role} <span aria-hidden="true">·</span> {leader.location}
                </p>
                <p className="mt-4 text-sm text-zinc-600 leading-relaxed">{leader.bio}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
