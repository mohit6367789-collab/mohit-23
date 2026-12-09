export interface ContactInput {
  name: string;
  email: string;
  company?: string;
  subject: string;
  message: string;
}

export interface ServiceRequestInput {
  projectTitle: string;
  scopeNotes: string;
  budgetTier: string;
  targetDate: string;
  serviceId?: number | null;
}

export interface ServicePayloadInput {
  title: string;
  category: string;
  summary: string;
  description: string;
  priceDollars: number;
  billingCycle: string;
  deliveryTimeline: string;
  deliverables: string[];
  imageUrl?: string;
  featured?: boolean;
  published?: boolean;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function isAllowedProductImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^https:\/\/[^\s]+$/i.test(trimmed)) return true;
  // Allow safe raster base64 uploads capped at ~600KB; explicitly disallow SVG data URLs
  if (
    /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) &&
    trimmed.length <= 650_000
  ) {
    return true;
  }
  return false;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function formatCurrencyCents(cents: number): string {
  const rupees = Math.round(cents / 100);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function validateContactInput(input: ContactInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name (at least 2 characters).';
  }
  if (!input.email || !isValidEmail(input.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.subject || input.subject.trim().length < 3) {
    errors.subject = 'Please provide a brief subject (at least 3 characters).';
  }
  if (!input.message || input.message.trim().length < 15) {
    errors.message = 'Please include at least 15 characters describing your inquiry.';
  }
  return errors;
}

export function validateServiceRequestInput(
  input: ServiceRequestInput,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.projectTitle || input.projectTitle.trim().length < 3) {
    errors.projectTitle = 'Order or inquiry title must be at least 3 characters.';
  }
  if (!input.scopeNotes || input.scopeNotes.trim().length < 15) {
    errors.scopeNotes =
      'Please include sizes, colors, quantities, or tailoring notes (at least 15 characters).';
  }
  if (!input.budgetTier || !input.budgetTier.trim()) {
    errors.budgetTier = 'Please select a quantity or order tier.';
  }
  if (!input.targetDate || !/^\d{4}-\d{2}-\d{2}$/.test(input.targetDate)) {
    errors.targetDate = 'Please select a valid preferred delivery date.';
  }
  return errors;
}

export function validateAuthCredentials(params: {
  mode: 'login' | 'signup';
  name?: string;
  email: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (params.mode === 'signup') {
    if (!params.name || params.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
  }
  if (!params.email || !isValidEmail(params.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!params.password || params.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  }
  return errors;
}

export function validateServicePayload(input: ServicePayloadInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.title || input.title.trim().length < 3) {
    errors.title = 'Product name must be at least 3 characters.';
  }
  if (!input.category || !input.category.trim()) {
    errors.category = 'Category is required.';
  }
  if (!input.summary || input.summary.trim().length < 10) {
    errors.summary = 'Short tagline must be at least 10 characters.';
  }
  if (!input.description || input.description.trim().length < 20) {
    errors.description = 'Product description must be at least 20 characters.';
  }
  if (!Number.isFinite(input.priceDollars) || input.priceDollars < 50) {
    errors.priceDollars = 'Price must be at least ₹50.';
  }
  if (!input.deliveryTimeline || !input.deliveryTimeline.trim()) {
    errors.deliveryTimeline = 'Stock or dispatch status is required.';
  }
  if (!Array.isArray(input.deliverables) || input.deliverables.length === 0) {
    errors.deliverables = 'Add at least one fabric, sizing, or care specification.';
  }
  return errors;
}

export function filterAndSortServices<
  T extends {
    title: string;
    summary: string;
    category: string;
    priceCents: number;
    featured: boolean;
  },
>(
  items: T[],
  options: { query: string; category: string; sort: 'featured' | 'price_asc' | 'price_desc' },
): T[] {
  const q = options.query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    const matchesCategory = options.category === 'All' || item.category === options.category;
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === 'price_asc') return a.priceCents - b.priceCents;
    if (options.sort === 'price_desc') return b.priceCents - a.priceCents;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    return 0;
  });
}

export function sanitizeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  // Guard spreadsheet formula injection (=, +, -, @, tab, cr)
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}
