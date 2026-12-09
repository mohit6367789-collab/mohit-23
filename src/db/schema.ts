import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('client'), // 'client' | 'admin'
  status: text('status').notNull().default('active'), // 'active' | 'suspended'
  company: text('company').notNull().default(''),
  jobTitle: text('job_title').notNull().default(''),
  bio: text('bio').notNull().default(''),
  notifyEmail: boolean('notify_email').notNull().default(true),
  notifyProduct: boolean('notify_product').notNull().default(false),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(), // 'Architecture' | 'Product Design' | 'Security' | 'Data & AI'
  summary: text('summary').notNull(),
  description: text('description').notNull(),
  priceCents: integer('price_cents').notNull(),
  billingCycle: text('billing_cycle').notNull().default('project'), // 'project' | 'monthly' | 'audit'
  deliveryTimeline: text('delivery_timeline').notNull(),
  deliverables: jsonb('deliverables').$type<string[]>().notNull(),
  imageUrl: text('image_url').notNull(),
  featured: boolean('featured').notNull().default(false),
  published: boolean('published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const serviceRequests = pgTable('service_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  serviceId: integer('service_id').references(() => services.id, {
    onDelete: 'set null',
  }),
  projectTitle: text('project_title').notNull(),
  scopeNotes: text('scope_notes').notNull(),
  budgetTier: text('budget_tier').notNull(),
  targetDate: text('target_date').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'in_review' | 'active' | 'completed' | 'cancelled'
  adminNotes: text('admin_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const inquiries = pgTable('inquiries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  company: text('company').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // 'new' | 'replied' | 'archived'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const caseStudies = pgTable('case_studies', {
  id: serial('id').primaryKey(),
  title: text('title').notNull(),
  clientName: text('client_name').notNull(),
  category: text('category').notNull(),
  metricLabel: text('metric_label').notNull(),
  summary: text('summary').notNull(),
  published: boolean('published').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  serviceRequests: many(serviceRequests),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  serviceRequests: many(serviceRequests),
}));

export const serviceRequestsRelations = relations(serviceRequests, ({ one }) => ({
  user: one(users, {
    fields: [serviceRequests.userId],
    references: [users.id],
  }),
  service: one(services, {
    fields: [serviceRequests.serviceId],
    references: [services.id],
  }),
}));

export type UserRow = typeof users.$inferSelect;
export type ServiceRow = typeof services.$inferSelect;
export type ServiceRequestRow = typeof serviceRequests.$inferSelect;
export type InquiryRow = typeof inquiries.$inferSelect;
export type CaseStudyRow = typeof caseStudies.$inferSelect;
