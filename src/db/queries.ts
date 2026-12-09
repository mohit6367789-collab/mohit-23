import { count, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  caseStudies,
  inquiries,
  serviceRequests,
  services,
  users,
  type CaseStudyRow,
  type InquiryRow,
  type ServiceRequestRow,
  type ServiceRow,
  type UserRow,
} from './schema.ts';
import { slugify } from '../utils/validation.ts';

const OWNER_ADMIN_EMAILS = new Set([
  'mohit6367789@gmail.com',
  'heerakanwar772@gmail.com',
]);

function sanitizeUser(user: UserRow) {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

export type SafeUser = ReturnType<typeof sanitizeUser>;

export async function hasAdminUser(): Promise<boolean> {
  try {
    const [{ value }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, 'admin'));
    return value > 0;
  } catch (error) {
    console.error('Database admin check failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByUid(uid: string): Promise<UserRow | null> {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database user lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getUserByEmail(email: string): Promise<UserRow | null> {
  try {
    const normalized = email.trim().toLowerCase();
    const rows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database email lookup failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getOrCreateOAuthUser(
  uid: string,
  email: string,
  name: string,
): Promise<UserRow> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const defaultRole = OWNER_ADMIN_EMAILS.has(normalizedEmail) ? 'admin' : 'client';
    const existingByUid = await getUserByUid(uid);
    if (existingByUid) {
      const updated = await db
        .update(users)
        .set({
          email: normalizedEmail || existingByUid.email,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existingByUid.id))
        .returning();
      return updated[0];
    }

    if (normalizedEmail) {
      const existingByEmail = await getUserByEmail(normalizedEmail);
      if (existingByEmail) {
        const updated = await db
          .update(users)
          .set({
            uid,
            role:
              OWNER_ADMIN_EMAILS.has(normalizedEmail) ? 'admin' : existingByEmail.role,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingByEmail.id))
          .returning();
        return updated[0];
      }
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail || `${uid}@oauth.local`,
        name: name.trim() || 'Workspace Member',
        role: defaultRole,
        status: 'active',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail || `${uid}@oauth.local`,
          updatedAt: new Date(),
        },
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database OAuth user sync failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createLocalUser(params: {
  uid: string;
  email: string;
  name: string;
  passwordHash: string;
  role: 'client' | 'admin';
  company?: string;
}): Promise<SafeUser> {
  try {
    const normalizedEmail = params.email.trim().toLowerCase();
    const assignedRole =
      OWNER_ADMIN_EMAILS.has(normalizedEmail) ? 'admin' : params.role;
    const inserted = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        name: params.name.trim(),
        passwordHash: params.passwordHash,
        role: assignedRole,
        status: 'active',
        company: params.company?.trim() ?? '',
      })
      .returning();
    return sanitizeUser(inserted[0]);
  } catch (error) {
    console.error('Database user creation failed:', error);
    throw new Error('Unable to create account. Please verify your email and try again.', {
      cause: error,
    });
  }
}

export async function claimInitialAdminAccount(params: {
  uid: string;
  email: string;
  name: string;
  passwordHash: string;
}): Promise<SafeUser | null> {
  try {
    return await db.transaction(async (tx) => {
      const [{ value: adminCount }] = await tx
        .select({ value: count() })
        .from(users)
        .where(eq(users.role, 'admin'));
      if (adminCount > 0) {
        return null;
      }

      const normalizedEmail = params.email.trim().toLowerCase();
      const existing = await tx
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (existing[0]) {
        const updated = await tx
          .update(users)
          .set({
            name: params.name.trim(),
            passwordHash: params.passwordHash,
            role: 'admin',
            status: 'active',
            updatedAt: new Date(),
          })
          .where(eq(users.id, existing[0].id))
          .returning();
        return sanitizeUser(updated[0]);
      }

      const inserted = await tx
        .insert(users)
        .values({
          uid: params.uid,
          email: normalizedEmail,
          name: params.name.trim(),
          passwordHash: params.passwordHash,
          role: 'admin',
          status: 'active',
          company: 'Mohit Textile',
          jobTitle: 'Store Owner & Administrator',
        })
        .returning();
      return sanitizeUser(inserted[0]);
    });
  } catch (error) {
    console.error('Initial admin setup failed:', error);
    throw new Error('Failed to initialize administrator account.', { cause: error });
  }
}

export async function updateUserProfile(
  userId: number,
  data: {
    name: string;
    company: string;
    jobTitle: string;
    bio: string;
    notifyEmail: boolean;
    notifyProduct: boolean;
  },
): Promise<SafeUser> {
  try {
    const updated = await db
      .update(users)
      .set({
        name: data.name.trim(),
        company: data.company.trim(),
        jobTitle: data.jobTitle.trim(),
        bio: data.bio.trim(),
        notifyEmail: data.notifyEmail,
        notifyProduct: data.notifyProduct,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return sanitizeUser(updated[0]);
  } catch (error) {
    console.error('Profile update failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAllUsers(): Promise<SafeUser[]> {
  try {
    const rows = await db.select().from(users).orderBy(desc(users.createdAt));
    return rows.map(sanitizeUser);
  } catch (error) {
    console.error('List users failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function adminUpdateUser(
  userId: number,
  data: { role?: string; status?: string },
): Promise<SafeUser | null> {
  try {
    const updates: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
    if (data.role === 'admin' || data.role === 'client') updates.role = data.role;
    if (data.status === 'active' || data.status === 'suspended') updates.status = data.status;

    const rows = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    return rows[0] ? sanitizeUser(rows[0]) : null;
  } catch (error) {
    console.error('Admin user update failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listPublishedServices(): Promise<ServiceRow[]> {
  try {
    return await db
      .select()
      .from(services)
      .where(eq(services.published, true))
      .orderBy(desc(services.featured), services.id);
  } catch (error) {
    console.error('List services failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAllServices(): Promise<ServiceRow[]> {
  try {
    return await db.select().from(services).orderBy(desc(services.createdAt), services.id);
  } catch (error) {
    console.error('List all services failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createService(data: {
  title: string;
  category: string;
  summary: string;
  description: string;
  priceCents: number;
  billingCycle: string;
  deliveryTimeline: string;
  deliverables: string[];
  imageUrl: string;
  featured: boolean;
  published: boolean;
}): Promise<ServiceRow> {
  try {
    const baseSlug = slugify(data.title) || 'service';
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36)}`;
    const rows = await db
      .insert(services)
      .values({
        slug: uniqueSlug,
        title: data.title.trim(),
        category: data.category.trim(),
        summary: data.summary.trim(),
        description: data.description.trim(),
        priceCents: data.priceCents,
        billingCycle: data.billingCycle,
        deliveryTimeline: data.deliveryTimeline.trim(),
        deliverables: data.deliverables,
        imageUrl: data.imageUrl,
        featured: data.featured,
        published: data.published,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Create service failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateService(
  id: number,
  data: Partial<{
    title: string;
    category: string;
    summary: string;
    description: string;
    priceCents: number;
    billingCycle: string;
    deliveryTimeline: string;
    deliverables: string[];
    imageUrl: string;
    featured: boolean;
    published: boolean;
  }>,
): Promise<ServiceRow | null> {
  try {
    const rows = await db
      .update(services)
      .set(data)
      .where(eq(services.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Update service failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteService(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(services).where(eq(services.id, id)).returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete service failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listUserServiceRequests(userId: number) {
  try {
    return await db
      .select({
        id: serviceRequests.id,
        userId: serviceRequests.userId,
        serviceId: serviceRequests.serviceId,
        serviceTitle: services.title,
        projectTitle: serviceRequests.projectTitle,
        scopeNotes: serviceRequests.scopeNotes,
        budgetTier: serviceRequests.budgetTier,
        targetDate: serviceRequests.targetDate,
        status: serviceRequests.status,
        adminNotes: serviceRequests.adminNotes,
        createdAt: serviceRequests.createdAt,
        updatedAt: serviceRequests.updatedAt,
      })
      .from(serviceRequests)
      .leftJoin(services, eq(serviceRequests.serviceId, services.id))
      .where(eq(serviceRequests.userId, userId))
      .orderBy(desc(serviceRequests.createdAt));
  } catch (error) {
    console.error('List user requests failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createServiceRequest(
  userId: number,
  data: {
    serviceId?: number | null;
    projectTitle: string;
    scopeNotes: string;
    budgetTier: string;
    targetDate: string;
  },
): Promise<ServiceRequestRow> {
  try {
    const rows = await db
      .insert(serviceRequests)
      .values({
        userId,
        serviceId: data.serviceId ?? null,
        projectTitle: data.projectTitle.trim(),
        scopeNotes: data.scopeNotes.trim(),
        budgetTier: data.budgetTier.trim(),
        targetDate: data.targetDate.trim(),
        status: 'pending',
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Create service request failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateUserServiceRequest(
  id: number,
  userId: number,
  data: {
    projectTitle: string;
    scopeNotes: string;
    budgetTier: string;
    targetDate: string;
  },
): Promise<ServiceRequestRow | null> {
  try {
    const existing = await db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.id, id))
      .limit(1);
    if (!existing[0] || existing[0].userId !== userId) return null;

    const rows = await db
      .update(serviceRequests)
      .set({
        projectTitle: data.projectTitle.trim(),
        scopeNotes: data.scopeNotes.trim(),
        budgetTier: data.budgetTier.trim(),
        targetDate: data.targetDate.trim(),
        updatedAt: new Date(),
      })
      .where(eq(serviceRequests.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Update user request failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteUserServiceRequest(
  id: number,
  userId: number,
): Promise<boolean> {
  try {
    const existing = await db
      .select()
      .from(serviceRequests)
      .where(eq(serviceRequests.id, id))
      .limit(1);
    if (!existing[0] || existing[0].userId !== userId) return false;
    await db.delete(serviceRequests).where(eq(serviceRequests.id, id));
    return true;
  } catch (error) {
    console.error('Delete user request failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAllServiceRequests() {
  try {
    return await db
      .select({
        id: serviceRequests.id,
        userId: serviceRequests.userId,
        userName: users.name,
        userEmail: users.email,
        serviceId: serviceRequests.serviceId,
        serviceTitle: services.title,
        projectTitle: serviceRequests.projectTitle,
        scopeNotes: serviceRequests.scopeNotes,
        budgetTier: serviceRequests.budgetTier,
        targetDate: serviceRequests.targetDate,
        status: serviceRequests.status,
        adminNotes: serviceRequests.adminNotes,
        createdAt: serviceRequests.createdAt,
        updatedAt: serviceRequests.updatedAt,
      })
      .from(serviceRequests)
      .innerJoin(users, eq(serviceRequests.userId, users.id))
      .leftJoin(services, eq(serviceRequests.serviceId, services.id))
      .orderBy(desc(serviceRequests.createdAt));
  } catch (error) {
    console.error('List all requests failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function adminUpdateServiceRequest(
  id: number,
  data: { status?: string; adminNotes?: string },
): Promise<ServiceRequestRow | null> {
  try {
    const updates: Partial<typeof serviceRequests.$inferInsert> = { updatedAt: new Date() };
    if (
      data.status &&
      ['pending', 'in_review', 'active', 'completed', 'cancelled'].includes(data.status)
    ) {
      updates.status = data.status;
    }
    if (typeof data.adminNotes === 'string') {
      updates.adminNotes = data.adminNotes.trim();
    }
    const rows = await db
      .update(serviceRequests)
      .set(updates)
      .where(eq(serviceRequests.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Admin update request failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function adminDeleteServiceRequest(id: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(serviceRequests)
      .where(eq(serviceRequests.id, id))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Admin delete request failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createInquiry(data: {
  name: string;
  email: string;
  company?: string;
  subject: string;
  message: string;
}): Promise<InquiryRow> {
  try {
    const rows = await db
      .insert(inquiries)
      .values({
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        company: data.company?.trim() ?? '',
        subject: data.subject.trim(),
        message: data.message.trim(),
        status: 'new',
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Create inquiry failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listInquiries(): Promise<InquiryRow[]> {
  try {
    return await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));
  } catch (error) {
    console.error('List inquiries failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateInquiryStatus(
  id: number,
  status: string,
): Promise<InquiryRow | null> {
  try {
    if (!['new', 'replied', 'archived'].includes(status)) return null;
    const rows = await db
      .update(inquiries)
      .set({ status })
      .where(eq(inquiries.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Update inquiry failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteInquiry(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(inquiries).where(eq(inquiries.id, id)).returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete inquiry failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listPublishedCaseStudies(): Promise<CaseStudyRow[]> {
  try {
    return await db
      .select()
      .from(caseStudies)
      .where(eq(caseStudies.published, true))
      .orderBy(desc(caseStudies.createdAt));
  } catch (error) {
    console.error('List case studies failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function listAllCaseStudies(): Promise<CaseStudyRow[]> {
  try {
    return await db.select().from(caseStudies).orderBy(desc(caseStudies.createdAt));
  } catch (error) {
    console.error('List all case studies failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function createCaseStudy(data: {
  title: string;
  clientName: string;
  category: string;
  metricLabel: string;
  summary: string;
  published: boolean;
}): Promise<CaseStudyRow> {
  try {
    const rows = await db
      .insert(caseStudies)
      .values({
        title: data.title.trim(),
        clientName: data.clientName.trim(),
        category: data.category.trim(),
        metricLabel: data.metricLabel.trim(),
        summary: data.summary.trim(),
        published: data.published,
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Create case study failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function updateCaseStudy(
  id: number,
  data: Partial<{
    title: string;
    clientName: string;
    category: string;
    metricLabel: string;
    summary: string;
    published: boolean;
  }>,
): Promise<CaseStudyRow | null> {
  try {
    const rows = await db
      .update(caseStudies)
      .set(data)
      .where(eq(caseStudies.id, id))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    console.error('Update case study failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function deleteCaseStudy(id: number): Promise<boolean> {
  try {
    const deleted = await db.delete(caseStudies).where(eq(caseStudies.id, id)).returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Delete case study failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAdminOverviewStats() {
  try {
    const [{ value: totalUsers }] = await db.select({ value: count() }).from(users);
    const [{ value: totalServices }] = await db.select({ value: count() }).from(services);
    const [{ value: publishedServices }] = await db
      .select({ value: count() })
      .from(services)
      .where(eq(services.published, true));
    const [{ value: totalRequests }] = await db
      .select({ value: count() })
      .from(serviceRequests);
    const [{ value: openInquiries }] = await db
      .select({ value: count() })
      .from(inquiries)
      .where(eq(inquiries.status, 'new'));

    const statusBreakdown = await db
      .select({
        status: serviceRequests.status,
        total: count(),
      })
      .from(serviceRequests)
      .groupBy(serviceRequests.status);

    const categoryBreakdown = await db
      .select({
        category: services.category,
        total: count(),
        avgPriceCents: sql<number>`COALESCE(AVG(${services.priceCents}), 0)::int`,
      })
      .from(services)
      .groupBy(services.category);

    return {
      totalUsers,
      totalServices,
      publishedServices,
      totalRequests,
      openInquiries,
      statusBreakdown,
      categoryBreakdown,
    };
  } catch (error) {
    console.error('Overview stats failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export function toSafeUser(user: UserRow): SafeUser {
  return sanitizeUser(user);
}
