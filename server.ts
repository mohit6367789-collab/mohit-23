import express from 'express';
import * as dotenv from 'dotenv';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { ensureInitialSeedData } from './src/db/seed.ts';
import {
  adminDeleteServiceRequest,
  adminUpdateServiceRequest,
  adminUpdateUser,
  claimInitialAdminAccount,
  createCaseStudy,
  createInquiry,
  createLocalUser,
  createService,
  createServiceRequest,
  deleteCaseStudy,
  deleteInquiry,
  deleteService,
  deleteUserServiceRequest,
  getAdminOverviewStats,
  getUserByEmail,
  hasAdminUser,
  listAllCaseStudies,
  listAllServiceRequests,
  listAllServices,
  listAllUsers,
  listInquiries,
  listPublishedCaseStudies,
  listPublishedServices,
  listUserServiceRequests,
  toSafeUser,
  updateCaseStudy,
  updateInquiryStatus,
  updateService,
  updateUserProfile,
  updateUserServiceRequest,
} from './src/db/queries.ts';
import { hashPassword, signSessionToken, verifyPassword } from './src/utils/crypto.ts';
import {
  isAllowedProductImageUrl,
  validateAuthCredentials,
  validateContactInput,
  validateServicePayload,
  validateServiceRequestInput,
} from './src/utils/validation.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env['PORT'] || 3000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Auth & Account Routes
app.get('/api/auth/admin-setup-status', async (_req, res) => {
  try {
    const adminExists = await hasAdminUser();
    res.json({ adminExists });
  } catch (error) {
    console.error('Admin setup status error:', error);
    res.status(500).json({ error: 'Unable to check workspace setup status.' });
  }
});

app.post('/api/auth/claim-admin', async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};
    const errors = validateAuthCredentials({
      mode: 'signup',
      name: String(name ?? ''),
      email: String(email ?? ''),
      password: String(password ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const passwordHash = await hashPassword(String(password));
    const uid = `local_${crypto.randomUUID()}`;
    const claimedUser = await claimInitialAdminAccount({
      uid,
      email: String(email),
      name: String(name),
      passwordHash,
    });

    if (!claimedUser) {
      res.status(409).json({
        error: 'An administrator account has already been configured for this workspace.',
      });
      return;
    }

    const token = signSessionToken(claimedUser.uid, claimedUser.email);
    res.status(201).json({ user: claimedUser, token });
  } catch (error) {
    console.error('Claim admin error:', error);
    res.status(500).json({ error: 'Failed to claim administrator access.' });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password, company } = req.body ?? {};
    const errors = validateAuthCredentials({
      mode: 'signup',
      name: String(name ?? ''),
      email: String(email ?? ''),
      password: String(password ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await getUserByEmail(normalizedEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with that email already exists.' });
      return;
    }

    const passwordHash = await hashPassword(String(password));
    const uid = `local_${crypto.randomUUID()}`;
    const user = await createLocalUser({
      uid,
      email: normalizedEmail,
      name: String(name),
      passwordHash,
      role: 'client',
      company: typeof company === 'string' ? company : '',
    });

    const token = signSessionToken(user.uid, user.email);
    res.status(201).json({ user, token });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Unable to create account right now.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};
    const errors = validateAuthCredentials({
      mode: 'login',
      email: String(email ?? ''),
      password: String(password ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const user = await getUserByEmail(String(email));
    if (!user || !user.passwordHash) {
      res.status(401).json({
        error: 'Invalid email or password. If you signed up with Google, use Google Sign-In.',
      });
      return;
    }

    const valid = await verifyPassword(String(password), user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.status !== 'active') {
      res.status(403).json({ error: 'Account is suspended. Contact an administrator.' });
      return;
    }

    const token = signSessionToken(user.uid, user.email);
    res.json({ user: toSafeUser(user), token });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Sign-in failed. Please try again.' });
  }
});

app.post('/api/auth/firebase-sync', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: toSafeUser(req.authUser!) });
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: toSafeUser(req.authUser!) });
});

app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { name, company, jobTitle, bio, notifyEmail, notifyProduct } = req.body ?? {};
    if (!name || String(name).trim().length < 2) {
      res.status(400).json({ error: 'Display name must be at least 2 characters.' });
      return;
    }

    const updated = await updateUserProfile(req.authUser!.id, {
      name: String(name),
      company: String(company ?? ''),
      jobTitle: String(jobTitle ?? ''),
      bio: String(bio ?? ''),
      notifyEmail: Boolean(notifyEmail),
      notifyProduct: Boolean(notifyProduct),
    });
    res.json({ user: updated });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Unable to save profile settings.' });
  }
});

// Public Catalog & Contact Routes
app.get('/api/services', async (_req, res) => {
  try {
    await ensureInitialSeedData();
    const rows = await listPublishedServices();
    res.json({ services: rows });
  } catch (error) {
    console.error('Fetch services error:', error);
    res.status(500).json({ error: 'Failed to load services catalog.' });
  }
});

app.get('/api/case-studies', async (_req, res) => {
  try {
    await ensureInitialSeedData();
    const rows = await listPublishedCaseStudies();
    res.json({ caseStudies: rows });
  } catch (error) {
    console.error('Fetch case studies error:', error);
    res.status(500).json({ error: 'Failed to load case studies.' });
  }
});

app.post('/api/inquiries', async (req, res) => {
  try {
    const { name, email, company, subject, message } = req.body ?? {};
    const errors = validateContactInput({
      name: String(name ?? ''),
      email: String(email ?? ''),
      company: String(company ?? ''),
      subject: String(subject ?? ''),
      message: String(message ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const inquiry = await createInquiry({
      name: String(name),
      email: String(email),
      company: String(company ?? ''),
      subject: String(subject),
      message: String(message),
    });
    res.status(201).json({ inquiry });
  } catch (error) {
    console.error('Inquiry submission error:', error);
    res.status(500).json({ error: 'Failed to submit inquiry. Please try again.' });
  }
});

// Authenticated Client Workspace Routes
app.get('/api/requests', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await listUserServiceRequests(req.authUser!.id);
    res.json({ requests: rows });
  } catch (error) {
    console.error('Fetch client requests error:', error);
    res.status(500).json({ error: 'Failed to load your project requests.' });
  }
});

app.post('/api/requests', requireAuth, async (req: AuthRequest, res) => {
  try {
    const { serviceId, projectTitle, scopeNotes, budgetTier, targetDate } = req.body ?? {};
    const errors = validateServiceRequestInput({
      serviceId: serviceId ? Number(serviceId) : null,
      projectTitle: String(projectTitle ?? ''),
      scopeNotes: String(scopeNotes ?? ''),
      budgetTier: String(budgetTier ?? ''),
      targetDate: String(targetDate ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const created = await createServiceRequest(req.authUser!.id, {
      serviceId: serviceId ? Number(serviceId) : null,
      projectTitle: String(projectTitle),
      scopeNotes: String(scopeNotes),
      budgetTier: String(budgetTier),
      targetDate: String(targetDate),
    });
    res.status(201).json({ request: created });
  } catch (error) {
    console.error('Create service request error:', error);
    res.status(500).json({ error: 'Failed to create project request.' });
  }
});

app.patch('/api/requests/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const { projectTitle, scopeNotes, budgetTier, targetDate } = req.body ?? {};
    const errors = validateServiceRequestInput({
      projectTitle: String(projectTitle ?? ''),
      scopeNotes: String(scopeNotes ?? ''),
      budgetTier: String(budgetTier ?? ''),
      targetDate: String(targetDate ?? ''),
    });
    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const updated = await updateUserServiceRequest(id, req.authUser!.id, {
      projectTitle: String(projectTitle),
      scopeNotes: String(scopeNotes),
      budgetTier: String(budgetTier),
      targetDate: String(targetDate),
    });
    if (!updated) {
      res.status(404).json({ error: 'Project request not found.' });
      return;
    }
    res.json({ request: updated });
  } catch (error) {
    console.error('Update service request error:', error);
    res.status(500).json({ error: 'Failed to update project request.' });
  }
});

app.delete('/api/requests/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const deleted = await deleteUserServiceRequest(id, req.authUser!.id);
    if (!deleted) {
      res.status(404).json({ error: 'Project request not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete service request error:', error);
    res.status(500).json({ error: 'Failed to delete project request.' });
  }
});

// Protected Admin Control Panel Routes
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureInitialSeedData();
    const stats = await getAdminOverviewStats();
    res.json({ stats });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load analytics overview.' });
  }
});

app.get('/api/admin/users', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await listAllUsers();
    res.json({ users: rows });
  } catch (error) {
    console.error('Admin users error:', error);
    res.status(500).json({ error: 'Failed to load users.' });
  }
});

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }
    if (id === req.authUser!.id && req.body?.role && req.body.role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own administrator role.' });
      return;
    }
    const updated = await adminUpdateUser(id, {
      role: req.body?.role,
      status: req.body?.status,
    });
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  } catch (error) {
    console.error('Admin user update error:', error);
    res.status(500).json({ error: 'Failed to update user.' });
  }
});

app.get('/api/admin/services', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureInitialSeedData();
    const rows = await listAllServices();
    res.json({ services: rows });
  } catch (error) {
    console.error('Admin list services error:', error);
    res.status(500).json({ error: 'Failed to load services.' });
  }
});

app.post('/api/admin/services', requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const deliverables = Array.isArray(body.deliverables)
      ? body.deliverables.map((d: unknown) => String(d).trim()).filter(Boolean)
      : String(body.deliverables ?? '')
          .split('\n')
          .map((d) => d.trim())
          .filter(Boolean);

    const errors = validateServicePayload({
      title: String(body.title ?? ''),
      category: String(body.category ?? ''),
      summary: String(body.summary ?? ''),
      description: String(body.description ?? ''),
      priceDollars: Number(body.priceDollars),
      billingCycle: String(body.billingCycle ?? 'project'),
      deliveryTimeline: String(body.deliveryTimeline ?? ''),
      deliverables,
    });

    if (Object.keys(errors).length > 0) {
      res.status(400).json({ error: Object.values(errors)[0], errors });
      return;
    }

    const defaultImages: Record<string, string> = {
      'Rajputi Traditional': '/src/assets/images/rajputi_zari_poshak_1796842695692.jpg',
      Menswear: '/src/assets/images/product_mens_linen_shirt_1796841799742.jpg',
      Womenswear: '/src/assets/images/hero_mohit_textile_atelier_1796841798464.jpg',
      'Ethnic Wear': '/src/assets/images/product_womens_silk_saree_1796841799821.jpg',
      'Fabrics & Loom': '/src/assets/images/product_woven_fabric_bolts_1796841800517.jpg',
    };

    const providedImageUrl =
      typeof body.imageUrl === 'string' && isAllowedProductImageUrl(body.imageUrl)
        ? body.imageUrl.trim()
        : defaultImages[String(body.category)] ||
          '/src/assets/images/product_mens_linen_shirt_1796841799742.jpg';

    const created = await createService({
      title: String(body.title),
      category: String(body.category),
      summary: String(body.summary),
      description: String(body.description),
      priceCents: Math.round(Number(body.priceDollars) * 100),
      billingCycle: String(body.billingCycle || 'piece'),
      deliveryTimeline: String(body.deliveryTimeline),
      deliverables,
      imageUrl: providedImageUrl,
      featured: Boolean(body.featured),
      published: body.published !== false,
    });
    res.status(201).json({ service: created });
  } catch (error) {
    console.error('Admin create product error:', error);
    res.status(500).json({ error: 'Failed to create product.' });
  }
});

app.patch('/api/admin/services/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const body = req.body ?? {};
    const updates: Parameters<typeof updateService>[1] = {};
    if (typeof body.title === 'string' && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.category === 'string' && body.category.trim())
      updates.category = body.category.trim();
    if (typeof body.summary === 'string' && body.summary.trim())
      updates.summary = body.summary.trim();
    if (typeof body.description === 'string' && body.description.trim())
      updates.description = body.description.trim();
    if (body.priceDollars !== undefined && Number.isFinite(Number(body.priceDollars))) {
      updates.priceCents = Math.round(Number(body.priceDollars) * 100);
    }
    if (typeof body.billingCycle === 'string') updates.billingCycle = body.billingCycle;
    if (typeof body.deliveryTimeline === 'string' && body.deliveryTimeline.trim())
      updates.deliveryTimeline = body.deliveryTimeline.trim();
    if (Array.isArray(body.deliverables)) {
      updates.deliverables = body.deliverables
        .map((d: unknown) => String(d).trim())
        .filter(Boolean);
    }
    if (typeof body.imageUrl === 'string' && isAllowedProductImageUrl(body.imageUrl)) {
      updates.imageUrl = body.imageUrl.trim();
    }
    if (typeof body.featured === 'boolean') updates.featured = body.featured;
    if (typeof body.published === 'boolean') updates.published = body.published;

    const updated = await updateService(id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ service: updated });
  } catch (error) {
    console.error('Admin update product error:', error);
    res.status(500).json({ error: 'Failed to update product.' });
  }
});

app.delete('/api/admin/services/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    const deleted = await deleteService(id);
    if (!deleted) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete service error:', error);
    res.status(500).json({ error: 'Failed to delete service.' });
  }
});

app.get('/api/admin/requests', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await listAllServiceRequests();
    res.json({ requests: rows });
  } catch (error) {
    console.error('Admin list requests error:', error);
    res.status(500).json({ error: 'Failed to load client requests.' });
  }
});

app.patch('/api/admin/requests/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const updated = await adminUpdateServiceRequest(id, {
      status: req.body?.status,
      adminNotes: req.body?.adminNotes,
    });
    if (!updated) {
      res.status(404).json({ error: 'Project request not found.' });
      return;
    }
    res.json({ request: updated });
  } catch (error) {
    console.error('Admin update request error:', error);
    res.status(500).json({ error: 'Failed to update request.' });
  }
});

app.delete('/api/admin/requests/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }
    const deleted = await adminDeleteServiceRequest(id);
    if (!deleted) {
      res.status(404).json({ error: 'Project request not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete request error:', error);
    res.status(500).json({ error: 'Failed to delete request.' });
  }
});

app.get('/api/admin/inquiries', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const rows = await listInquiries();
    res.json({ inquiries: rows });
  } catch (error) {
    console.error('Admin list inquiries error:', error);
    res.status(500).json({ error: 'Failed to load inquiries.' });
  }
});

app.patch('/api/admin/inquiries/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }
    const updated = await updateInquiryStatus(id, String(req.body?.status ?? ''));
    if (!updated) {
      res.status(404).json({ error: 'Inquiry not found or invalid status.' });
      return;
    }
    res.json({ inquiry: updated });
  } catch (error) {
    console.error('Admin update inquiry error:', error);
    res.status(500).json({ error: 'Failed to update inquiry.' });
  }
});

app.delete('/api/admin/inquiries/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid inquiry ID.' });
      return;
    }
    const deleted = await deleteInquiry(id);
    if (!deleted) {
      res.status(404).json({ error: 'Inquiry not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete inquiry error:', error);
    res.status(500).json({ error: 'Failed to delete inquiry.' });
  }
});

app.get('/api/admin/case-studies', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureInitialSeedData();
    const rows = await listAllCaseStudies();
    res.json({ caseStudies: rows });
  } catch (error) {
    console.error('Admin list case studies error:', error);
    res.status(500).json({ error: 'Failed to load case studies.' });
  }
});

app.post('/api/admin/case-studies', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { title, clientName, category, metricLabel, summary, published } = req.body ?? {};
    if (!title || String(title).trim().length < 3 || !clientName || !metricLabel || !summary) {
      res.status(400).json({ error: 'All case study fields are required.' });
      return;
    }
    const created = await createCaseStudy({
      title: String(title),
      clientName: String(clientName),
      category: String(category || 'Architecture'),
      metricLabel: String(metricLabel),
      summary: String(summary),
      published: published !== false,
    });
    res.status(201).json({ caseStudy: created });
  } catch (error) {
    console.error('Admin create case study error:', error);
    res.status(500).json({ error: 'Failed to create case study.' });
  }
});

app.patch('/api/admin/case-studies/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid case study ID.' });
      return;
    }
    const body = req.body ?? {};
    const updates: Parameters<typeof updateCaseStudy>[1] = {};
    if (typeof body.title === 'string' && body.title.trim()) updates.title = body.title.trim();
    if (typeof body.clientName === 'string' && body.clientName.trim())
      updates.clientName = body.clientName.trim();
    if (typeof body.category === 'string' && body.category.trim())
      updates.category = body.category.trim();
    if (typeof body.metricLabel === 'string' && body.metricLabel.trim())
      updates.metricLabel = body.metricLabel.trim();
    if (typeof body.summary === 'string' && body.summary.trim())
      updates.summary = body.summary.trim();
    if (typeof body.published === 'boolean') updates.published = body.published;

    const updated = await updateCaseStudy(id, updates);
    if (!updated) {
      res.status(404).json({ error: 'Case study not found.' });
      return;
    }
    res.json({ caseStudy: updated });
  } catch (error) {
    console.error('Admin update case study error:', error);
    res.status(500).json({ error: 'Failed to update case study.' });
  }
});

app.delete('/api/admin/case-studies/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid case study ID.' });
      return;
    }
    const deleted = await deleteCaseStudy(id);
    if (!deleted) {
      res.status(404).json({ error: 'Case study not found.' });
      return;
    }
    res.json({ deleted: true });
  } catch (error) {
    console.error('Admin delete case study error:', error);
    res.status(500).json({ error: 'Failed to delete case study.' });
  }
});

async function startServer() {
  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mohit Textile server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
