import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import type { CaseStudyItem, ServiceItem } from '../types/models';
import { formatCurrencyCents } from '../utils/validation';

export function HomePage() {
  const [products, setProducts] = useState<ServiceItem[]>([]);
  const [collections, setCollections] = useState<CaseStudyItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetch('/api/services'), fetch('/api/case-studies')])
      .then(async ([prodRes, colRes]) => {
        if (!active) return;
        if (prodRes.ok) {
          const prodData = (await prodRes.json()) as { services: ServiceItem[] };
          setProducts(prodData.services);
        }
        if (colRes.ok) {
          const colData = (await colRes.json()) as { caseStudies: CaseStudyItem[] };
          setCollections(colData.caseStudies);
        }
      })
      .catch(() => {
        // Keep graceful empty state if network fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const featuredProducts = products.slice(0, 3);

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wide text-indigo-900 mb-4">
                Jaipur Traditional &amp; Fine Textile House
              </p>
              <h1
                className="font-display font-bold tracking-tight text-zinc-900 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)', textWrap: 'balance' }}
              >
                Royal Rajputi poshaks &amp; woven garments tailored in Jaipur.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl">
                Explore Mohit Textile&apos;s curated display of traditional Rajputi Poshaks, Gota
                Patti &amp; Bandhej jods, Achkan-Safa sets, handloom linen shirts, mulberry silk
                sarees, and woven fabric yardage.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-950 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-900 focus-visible:ring-offset-2"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex items-center justify-center rounded-lg border border-zinc-300 bg-white px-6 py-3 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-900"
                >
                  Wholesale &amp; Custom Orders
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] lg:min-h-[420px] rounded-xl overflow-hidden border border-zinc-200 bg-zinc-100">
                <ResilientImage
                  src="/src/assets/images/hero_mohit_textile_atelier_1796841798464.jpg"
                  alt="Mohit Textile showroom displaying tailored indigo linen shirts and folded fine fabrics"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column Craft & Supply Strip below Hero Split */}
          <div className="mt-12 pt-10 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-900 tabular-nums">
                100%
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                Natural European flax, combed cotton &amp; Silk Mark certified weaves
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-900 tabular-nums">
                40+
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                Ready-stock garments &amp; seasonal handloom fabric colorways
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-900 tabular-nums">
                48 hr
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                Standard dispatch window for in-stock clothing &amp; sample cuts
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-zinc-900 tabular-nums">
                MOQ 1
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                Open for single-piece retail orders as well as boutique wholesale lots
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Clothing & Fabric Showcase */}
      <section className="py-16 lg:py-24 bg-zinc-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900"
                style={{ textWrap: 'balance' }}
              >
                Featured Rajputi &amp; Handloom Showcase
              </h2>
              <p className="mt-3 text-base text-zinc-600 max-w-2xl">
                Signature Rajputi Poshaks, Achkans, and handwoven garments crafted in small
                batches. Click any item to inspect fabric details, sizing, and request an order.
              </p>
            </div>
            <Link
              to="/products"
              className="text-sm font-medium text-indigo-900 hover:text-indigo-950 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>View all products</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="rounded-xl border border-zinc-200 bg-white p-6 h-80 animate-pulse"
                >
                  <div className="h-36 bg-zinc-100 rounded-lg mb-4" />
                  <div className="h-5 bg-zinc-100 rounded w-3/4 mb-3" />
                  <div className="h-4 bg-zinc-100 rounded w-full mb-2" />
                  <div className="h-4 bg-zinc-100 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {featuredProducts.map((product, idx) => (
                <article
                  key={product.id}
                  className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col hover:border-zinc-300 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div className="aspect-[4/3] bg-zinc-100 border-b border-zinc-200 overflow-hidden">
                    <ResilientImage
                      src={product.imageUrl}
                      alt={product.title}
                      fallbackTitle={product.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-zinc-500">
                      <span>0{idx + 1}. {product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.deliveryTimeline}</span>
                    </div>
                    <h3 className="mt-2 font-display text-lg font-semibold text-zinc-900">
                      {product.title}
                    </h3>
                    <p className="mt-2 text-sm text-zinc-600 leading-relaxed flex-1">
                      {product.summary}
                    </p>
                    <ul className="mt-4 space-y-1.5 border-t border-zinc-100 pt-4">
                      {product.deliverables.slice(0, 2).map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 text-xs text-zinc-600"
                        >
                          <Check className="h-3.5 w-3.5 text-indigo-900 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center justify-between gap-4">
                      <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                        {formatCurrencyCents(product.priceCents)}{' '}
                        <span className="font-sans font-normal text-xs text-zinc-500">
                          / {product.billingCycle}
                        </span>
                      </span>
                      <Link
                        to={`/products?selected=${product.id}`}
                        className="text-sm font-medium text-indigo-900 hover:text-indigo-950 whitespace-nowrap shrink-0"
                      >
                        View Product
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Curated Textile Collections */}
      <section className="py-16 lg:py-24 bg-white border-y border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900"
              style={{ textWrap: 'balance' }}
            >
              Seasonal Lookbook &amp; Fabric Programs
            </h2>
            <p className="mt-3 text-base text-zinc-600">
              Every garment at Mohit Textile starts with honest yarn selection, natural dye
              consistency, and clean tailoring built for repeat wear.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {collections.map((col) => (
              <article
                key={col.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <span>{col.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{col.category}</span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-semibold text-zinc-900 leading-snug">
                    {col.title}
                  </h3>
                  <p className="mt-3 text-sm text-zinc-600 leading-relaxed">{col.summary}</p>
                </div>
                <div className="mt-6 pt-4 border-t border-zinc-200">
                  <p className="text-xs text-zinc-500">Weave Specification</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                    {col.metricLabel}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Conversion Band */}
      <section className="py-16 lg:py-20 bg-zinc-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2
              className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              Sourcing garments or fabric bolts for your wardrobe or boutique?
            </h2>
            <p className="mt-3 text-base text-zinc-300 leading-relaxed">
              Browse the full Mohit Textile catalog, create a buyer account to track sample and
              order requests, or contact our showroom directly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <Link
              to="/products"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-700 px-6 py-3 text-sm font-medium text-white hover:bg-indigo-600 transition-colors whitespace-nowrap shrink-0"
            >
              Browse Full Catalog
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900 px-6 py-3 text-sm font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0"
            >
              Contact Showroom
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
