import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortServices,
  formatCurrencyCents,
  isAllowedProductImageUrl,
  isValidEmail,
  sanitizeCsvCell,
  slugify,
  validateAuthCredentials,
  validateContactInput,
  validateServicePayload,
  validateServiceRequestInput,
} from './validation';

test('email validation accepts valid emails and rejects malformed ones', () => {
  assert.equal(isValidEmail('heerakanwar772@gmail.com'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(isValidEmail('no@domain'), false);
});

test('slugify formats clothing product titles cleanly', () => {
  assert.equal(slugify('Indigo Handloom Linen Shirt!'), 'indigo-handloom-linen-shirt');
});

test('formatCurrencyCents formats stored paise values to Indian Rupees', () => {
  assert.equal(formatCurrencyCents(245000), '₹2,450');
  assert.equal(formatCurrencyCents(1850000), '₹18,500');
});

test('isAllowedProductImageUrl allows safe assets, HTTPS, and raster base64 while rejecting SVG XSS', () => {
  assert.equal(
    isAllowedProductImageUrl('/src/assets/images/rajputi_zari_poshak_1796842695692.jpg'),
    true,
  );
  assert.equal(isAllowedProductImageUrl('https://cdn.example.com/shirt.jpg'), true);
  assert.equal(isAllowedProductImageUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), true);
  assert.equal(isAllowedProductImageUrl('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isAllowedProductImageUrl('javascript:alert(1)'), false);
});

test('validateContactInput flags missing or short fields', () => {
  const errors = validateContactInput({
    name: 'A',
    email: 'invalid',
    subject: 'Hi',
    message: 'Too short',
  });
  assert.ok(errors.name);
  assert.ok(errors.email);
  assert.ok(errors.subject);
  assert.ok(errors.message);

  const valid = validateContactInput({
    name: 'Aarav Sharma',
    email: 'aarav@boutique.com',
    subject: 'Wholesale Linen Inquiry',
    message: 'Looking for 40 pieces of the Indigo Handloom Linen Shirt in M and L.',
  });
  assert.deepEqual(valid, {});
});

test('validateServiceRequestInput enforces order details and ISO date', () => {
  const bad = validateServiceRequestInput({
    projectTitle: 'ab',
    scopeNotes: 'short',
    budgetTier: '',
    targetDate: '12/01/2026',
  });
  assert.ok(bad.projectTitle);
  assert.ok(bad.scopeNotes);
  assert.ok(bad.budgetTier);
  assert.ok(bad.targetDate);

  const good = validateServiceRequestInput({
    projectTitle: 'Boutique Summer Linen Assortment',
    scopeNotes: '10x M, 10x L Indigo Handloom Shirts with woven brand labels.',
    budgetTier: 'Boutique Lot (6–25 pcs)',
    targetDate: '2026-06-15',
  });
  assert.deepEqual(good, {});
});

test('validateServicePayload allows apparel and fabric pricing starting at ₹50', () => {
  const valid = validateServicePayload({
    title: 'Royal Crimson Zari Rajputi Poshak',
    category: 'Rajputi Traditional',
    summary: 'Hand-embroidered silk Rajputi poshak with pure gota and zari odhani.',
    description:
      'Complete four-piece traditional Rajasthani Rajputi Poshak crafted in small batches in Jaipur with fine zardozi craft.',
    priceDollars: 18500,
    billingCycle: 'set',
    deliveryTimeline: 'In Stock · Ships 2 days',
    deliverables: ['Pure Mulberry Tissue Silk', 'Includes Lehenga, Kurti, Kanchali & Odhani'],
  });
  assert.deepEqual(valid, {});
});

test('validateAuthCredentials enforces signup name and 8-char password', () => {
  const bad = validateAuthCredentials({
    mode: 'signup',
    name: 'J',
    email: 'bad',
    password: '123',
  });
  assert.ok(bad.name);
  assert.ok(bad.email);
  assert.ok(bad.password);
});

test('filterAndSortServices filters by category/query and sorts by price', () => {
  const sample = [
    {
      title: 'Royal Indigo Mulberry Silk Saree',
      summary: 'Handwoven zari border mulberry silk',
      category: 'Ethnic Wear',
      priceCents: 24500,
      featured: false,
    },
    {
      title: 'Indigo Handloom Linen Shirt',
      summary: 'Breathable flax linen tailoring',
      category: 'Menswear',
      priceCents: 8800,
      featured: true,
    },
  ];
  const filtered = filterAndSortServices(sample, {
    query: 'linen',
    category: 'All',
    sort: 'price_asc',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].title, 'Indigo Handloom Linen Shirt');

  const sortedAsc = filterAndSortServices(sample, {
    query: '',
    category: 'All',
    sort: 'price_asc',
  });
  assert.equal(sortedAsc[0].priceCents, 8800);
});

test('sanitizeCsvCell neutralizes formula prefixes and escapes quotes', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), `"'=CMD()"`);
  assert.equal(sanitizeCsvCell('He said "ok"'), `"He said ""ok"""`);
});
