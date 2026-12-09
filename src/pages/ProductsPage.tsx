import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Minus, Plus, Search, X } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ServiceItem } from '../types/models';
import {
  filterAndSortServices,
  formatCurrencyCents,
  validateServiceRequestInput,
} from '../utils/validation';

const CATEGORIES = [
  'All',
  'Rajputi Traditional',
  'Menswear',
  'Womenswear',
  'Ethnic Wear',
  'Fabrics & Loom',
];
const GARMENT_SIZES = ['S', 'M', 'L', 'XL', 'Custom'];
const RAJPUTI_SIZES = ['Unstitched Set', 'S', 'M', 'L', 'XL', 'Custom Tailoring'];
const FABRIC_CUTS = ['2 Meters', '5 Meters', '10 Meters', '25m Bolt'];

export function ProductsPage() {
  const { user, authFetch } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [products, setProducts] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<'featured' | 'price_asc' | 'price_desc'>('featured');
  const [selectedProduct, setSelectedProduct] = useState<ServiceItem | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);

  // Order / Sample Request Modal State
  const [requestTarget, setRequestTarget] = useState<ServiceItem | null>(null);
  const [orderTitle, setOrderTitle] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderTier, setOrderTier] = useState('Single Piece (1–5 pcs)');
  const [targetDate, setTargetDate] = useState('2027-02-15');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch('/api/services')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load clothing catalog.');
        const data = (await res.json()) as { services: ServiceItem[] };
        if (active) {
          setProducts(data.services);
          const preselectedId = Number(searchParams.get('selected'));
          if (preselectedId) {
            const match = data.services.find((p) => p.id === preselectedId);
            if (match) {
              setSelectedProduct(match);
              setSelectedSize(
                match.category === 'Fabrics & Loom'
                  ? '2 Meters'
                  : match.category === 'Rajputi Traditional'
                    ? 'Unstitched Set'
                    : 'M',
              );
              setQuantity(1);
            }
          }
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to fetch products.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

  const filteredProducts = useMemo(
    () => filterAndSortServices(products, { query, category, sort }),
    [products, query, category, sort],
  );

  const openProductDetail = (product: ServiceItem) => {
    setSelectedProduct(product);
    setSelectedSize(
      product.category === 'Fabrics & Loom'
        ? '2 Meters'
        : product.category === 'Rajputi Traditional'
          ? 'Unstitched Set'
          : 'M',
    );
    setQuantity(1);
  };

  const openOrderModal = (product: ServiceItem, chosenSize?: string, chosenQty = 1) => {
    if (!user) {
      showToast('Please sign in to place an order or sample inquiry for this product.', 'error');
      navigate(`/login?redirect=/products?selected=${product.id}`);
      return;
    }
    const sizeLabel =
      chosenSize ||
      (product.category === 'Fabrics & Loom'
        ? '2 Meters'
        : product.category === 'Rajputi Traditional'
          ? 'Unstitched Set'
          : 'M');
    setSelectedProduct(null);
    setRequestTarget(product);
    setOrderTitle(`${chosenQty}x ${product.title} (${sizeLabel})`);
    setOrderNotes(
      `Product: ${product.title} · Variant/Size: ${sizeLabel} · Quantity: ${chosenQty}. Please confirm stock availability and dispatch details.`,
    );
    setOrderTier(
      chosenQty >= 26
        ? 'Wholesale (26–100 pcs)'
        : chosenQty >= 6
          ? 'Boutique Lot (6–25 pcs)'
          : 'Single Piece (1–5 pcs)',
    );
    setFormErrors({});
  };

  const handleSubmitOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!requestTarget) return;

    const errors = validateServiceRequestInput({
      serviceId: requestTarget.id,
      projectTitle: orderTitle,
      scopeNotes: orderNotes,
      budgetTier: orderTier,
      targetDate,
    });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await authFetch('/api/requests', {
        method: 'POST',
        body: JSON.stringify({
          serviceId: requestTarget.id,
          projectTitle: orderTitle,
          scopeNotes: orderNotes,
          budgetTier: orderTier,
          targetDate,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not submit order request.');

      showToast('Order inquiry submitted and saved to My Orders.');
      setRequestTarget(null);
      navigate('/dashboard');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Submission failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-zinc-50 min-h-[calc(100vh-8rem)]">
      {/* Page Header */}
      <section className="bg-white border-b border-zinc-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-medium text-indigo-900 mb-2">Mohit Textile Catalog</p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900"
                style={{ textWrap: 'balance' }}
              >
                Rajputi Traditional &amp; Handloom Showcase
              </h1>
              <p className="mt-3 text-base text-zinc-600 max-w-2xl">
                Browse royal Rajputi Poshaks, Bandhej cotton jods, Achkan-Safa sets, handloom shirts,
                silk sarees, and woven fabric yardage—all priced in Indian Rupees.
              </p>
            </div>
            {!loading && (
              <p className="text-xs font-mono text-zinc-500 tabular-nums shrink-0">
                Showing {filteredProducts.length} of {products.length} items
              </p>
            )}
          </div>

          {/* Search, Category Filter & Sort Toolbar */}
          <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    category === cat
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search
                  className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <label htmlFor="product-search" className="sr-only">
                  Search clothing and fabrics
                </label>
                <input
                  id="product-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search poshak, bandhej, saree, shirt..."
                  className="w-full sm:w-64 rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
              </div>

              <div>
                <label htmlFor="product-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="product-sort"
                  value={sort}
                  onChange={(e) =>
                    setSort(e.target.value as 'featured' | 'price_asc' | 'price_desc')
                  }
                  className="w-full sm:w-auto rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                >
                  <option value="featured">Featured First</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Display Grid */}
      <section className="py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {error && (
            <div
              role="alert"
              className="mb-8 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-zinc-200 bg-white p-6 h-96 animate-pulse"
                >
                  <div className="h-44 bg-zinc-100 rounded-lg mb-4" />
                  <div className="h-5 bg-zinc-100 rounded w-3/4 mb-3" />
                  <div className="h-4 bg-zinc-100 rounded w-full mb-2" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center">
              <h2 className="font-display text-lg font-semibold text-zinc-900">
                No matching products found
              </h2>
              <p className="mt-2 text-sm text-zinc-600">
                Try clearing your search filter or switching to All categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="mt-5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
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
                      <span>{product.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.deliveryTimeline}</span>
                    </div>

                    <h2 className="mt-2 font-display text-lg font-semibold text-zinc-900">
                      {product.title}
                    </h2>
                    <p className="mt-2 text-sm text-zinc-600 leading-relaxed flex-1">
                      {product.summary}
                    </p>

                    <div className="mt-5 pt-4 border-t border-zinc-100 flex items-center justify-between gap-3">
                      <span className="font-mono text-base font-semibold text-zinc-900 tabular-nums">
                        {formatCurrencyCents(product.priceCents)}
                        <span className="font-sans text-xs font-normal text-zinc-500">
                          {' '}
                          / {product.billingCycle}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openProductDetail(product)}
                          className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openOrderModal(product)}
                          className="rounded-lg bg-indigo-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-950 transition-colors whitespace-nowrap shrink-0"
                        >
                          Order / Inquire
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Product Detail Display Dialog (PDP) */}
      {selectedProduct && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="w-full max-w-3xl rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-500">
                  {selectedProduct.category} <span aria-hidden="true">·</span>{' '}
                  {selectedProduct.deliveryTimeline}
                </p>
                <h2
                  id="product-detail-title"
                  className="font-display text-xl font-bold text-zinc-900"
                >
                  {selectedProduct.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close product details"
                onClick={() => {
                  setSelectedProduct(null);
                  if (searchParams.has('selected')) {
                    setSearchParams({});
                  }
                }}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-5">
                <div className="aspect-[4/3] md:aspect-[3/4] rounded-lg border border-zinc-200 bg-zinc-100 overflow-hidden">
                  <ResilientImage
                    src={selectedProduct.imageUrl}
                    alt={selectedProduct.title}
                    fallbackTitle={selectedProduct.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="md:col-span-7 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between gap-4 border-b border-zinc-100 pb-3">
                    <span className="font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
                      {formatCurrencyCents(selectedProduct.priceCents)}{' '}
                      <span className="font-sans text-xs font-normal text-zinc-500">
                        / {selectedProduct.billingCycle}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-emerald-700">
                      {selectedProduct.deliveryTimeline}
                    </span>
                  </div>

                  <p className="text-sm text-zinc-600 leading-relaxed">
                    {selectedProduct.description}
                  </p>

                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-zinc-900 mb-2">
                      {selectedProduct.category === 'Fabrics & Loom'
                        ? 'Select Cut Length'
                        : 'Select Garment Size'}
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {(selectedProduct.category === 'Fabrics & Loom'
                        ? FABRIC_CUTS
                        : selectedProduct.category === 'Rajputi Traditional'
                          ? RAJPUTI_SIZES
                          : GARMENT_SIZES
                      ).map((sizeOption) => (
                        <button
                          key={sizeOption}
                          type="button"
                          onClick={() => setSelectedSize(sizeOption)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                            selectedSize === sizeOption
                              ? 'border-indigo-900 bg-indigo-900 text-white'
                              : 'border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50'
                          }`}
                        >
                          {sizeOption}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold tracking-wide text-zinc-900 mb-2">
                      Fabric &amp; Craft Specifications
                    </h3>
                    <ul className="space-y-2">
                      {selectedProduct.deliverables.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-700">
                          <Check
                            className="h-4 w-4 text-indigo-900 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-zinc-600">Quantity:</span>
                <div className="inline-flex items-center rounded-lg border border-zinc-300 bg-white">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-2 text-zinc-700 hover:bg-zinc-50"
                  >
                    <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <span className="px-3 font-mono text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="p-2 text-zinc-700 hover:bg-zinc-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openOrderModal(selectedProduct, selectedSize, quantity)}
                className="rounded-lg bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 transition-colors"
              >
                Request Order / Sample
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Order / Sample Request Modal */}
      {requestTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <div>
                <p className="text-xs text-zinc-500">Order &amp; Sample Inquiry</p>
                <h2
                  id="order-modal-title"
                  className="font-display text-lg font-bold text-zinc-900"
                >
                  {requestTarget.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close order modal"
                onClick={() => setRequestTarget(null)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitOrder} noValidate className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="req-order-title"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Order Reference
                </label>
                <input
                  id="req-order-title"
                  type="text"
                  value={orderTitle}
                  onChange={(e) => setOrderTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
                {formErrors.projectTitle && (
                  <p className="mt-1 text-xs text-red-700">{formErrors.projectTitle}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="req-tier"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Order Volume
                  </label>
                  <select
                    id="req-tier"
                    value={orderTier}
                    onChange={(e) => setOrderTier(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                  >
                    <option value="Single Piece (1–5 pcs)">Single Piece (1–5 pcs)</option>
                    <option value="Boutique Lot (6–25 pcs)">Boutique Lot (6–25 pcs)</option>
                    <option value="Wholesale (26–100 pcs)">Wholesale (26–100 pcs)</option>
                    <option value="Mill Bulk Order (100+)">Mill Bulk Order (100+)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="req-target-date"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Preferred Delivery Date
                  </label>
                  <input
                    id="req-target-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                  />
                  {formErrors.targetDate && (
                    <p className="mt-1 text-xs text-red-700">{formErrors.targetDate}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="req-order-notes"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Sizes, Colors &amp; Tailoring Notes
                </label>
                <textarea
                  id="req-order-notes"
                  rows={4}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Specify garment sizes, fabric shade preferences, or shipping address notes..."
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
                {formErrors.scopeNotes && (
                  <p className="mt-1 text-xs text-red-700">{formErrors.scopeNotes}</p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setRequestTarget(null)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-indigo-900 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors"
                >
                  {submitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
