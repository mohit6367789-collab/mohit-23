export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'client' | 'admin' | string;
  status: 'active' | 'suspended' | string;
  company: string;
  jobTitle: string;
  bio: string;
  notifyEmail: boolean;
  notifyProduct: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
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
  createdAt: string;
}

export interface ServiceRequestItem {
  id: number;
  userId: number;
  userName?: string;
  userEmail?: string;
  serviceId: number | null;
  serviceTitle?: string | null;
  projectTitle: string;
  scopeNotes: string;
  budgetTier: string;
  targetDate: string;
  status: 'pending' | 'in_review' | 'active' | 'completed' | 'cancelled' | string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryItem {
  id: number;
  name: string;
  email: string;
  company: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived' | string;
  createdAt: string;
}

export interface CaseStudyItem {
  id: number;
  title: string;
  clientName: string;
  category: string;
  metricLabel: string;
  summary: string;
  published: boolean;
  createdAt: string;
}

export interface AdminOverviewStats {
  totalUsers: number;
  totalServices: number;
  publishedServices: number;
  totalRequests: number;
  openInquiries: number;
  statusBreakdown: Array<{ status: string; total: number }>;
  categoryBreakdown: Array<{ category: string; total: number; avgPriceCents: number }>;
}
