import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, Edit3, Plus, Trash2, Upload, X } from 'lucide-react';
import { ResilientImage } from '../components/ResilientImage';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type {
  AdminOverviewStats,
  CaseStudyItem,
  InquiryItem,
  ServiceItem,
  ServiceRequestItem,
  UserProfile,
} from '../types/models';
import {
  formatCurrencyCents,
  sanitizeCsvCell,
  validateServicePayload,
} from '../utils/validation';

type AdminTab = 'overview' | 'services' | 'requests' | 'caseStudies' | 'inquiries' | 'users';

const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Rajputi Zari Poshak',
    url: '/src/assets/images/rajputi_zari_poshak_1796842695692.jpg',
  },
  {
    label: 'Rajputi Gota Patti Poshak',
    url: '/src/assets/images/rajputi_gota_patti_poshak_1796842697351.jpg',
  },
  {
    label: 'Rajputi Bandhej Cotton Jod',
    url: '/src/assets/images/rajputi_bandhej_cotton_jod_1796842697778.jpg',
  },
  {
    label: 'Rajputi Achkan & Safa Set',
    url: '/src/assets/images/rajputi_achkan_safa_set_1796842698760.jpg',
  },
  {
    label: 'Indigo Handloom Shirt',
    url: '/src/assets/images/product_mens_linen_shirt_1796841799742.jpg',
  },
  {
    label: 'Royal Silk Saree',
    url: '/src/assets/images/product_womens_silk_saree_1796841799821.jpg',
  },
  {
    label: 'Bandhgala & Kurta Set',
    url: '/src/assets/images/product_kurta_tailored_set_1796841800548.jpg',
  },
  {
    label: 'Woven Fabric Bolts',
    url: '/src/assets/images/product_woven_fabric_bolts_1796841800517.jpg',
  },
  {
    label: 'Atelier Apparel Rack',
    url: '/src/assets/images/hero_mohit_textile_atelier_1796841798464.jpg',
  },
];

async function compressImageFileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file selected.'));
      img.onload = () => {
        const maxSide = 900;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Image processing unavailable in this browser.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        if (dataUrl.length > 650_000) {
          reject(new Error('Processed image is too large. Please choose a smaller photo.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPage() {
  const { user, authFetch } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('services');
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<AdminOverviewStats | null>(null);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [productsList, setProductsList] = useState<ServiceItem[]>([]);
  const [ordersList, setOrdersList] = useState<ServiceRequestItem[]>([]);
  const [inquiriesList, setInquiriesList] = useState<InquiryItem[]>([]);
  const [collectionsList, setCollectionsList] = useState<CaseStudyItem[]>([]);

  // Product Form Modal
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProd, setEditingProd] = useState<ServiceItem | null>(null);
  const [prodTitle, setProdTitle] = useState('');
  const [prodCategory, setProdCategory] = useState('Rajputi Traditional');
  const [prodSummary, setProdSummary] = useState('');
  const [prodDescription, setProdDescription] = useState('');
  const [prodPriceDollars, setProdPriceDollars] = useState('2500');
  const [prodUnit, setProdUnit] = useState('piece');
  const [prodDispatch, setProdDispatch] = useState('In Stock · Ships 2 days');
  const [prodSpecs, setProdSpecs] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodPublished, setProdPublished] = useState(true);
  const [prodErrors, setProdErrors] = useState<Record<string, string>>({});
  const [prodSaving, setProdSaving] = useState(false);

  // Collection Form Modal
  const [colModalOpen, setColModalOpen] = useState(false);
  const [editingCol, setEditingCol] = useState<CaseStudyItem | null>(null);
  const [colTitle, setColTitle] = useState('');
  const [colSubtitle, setColSubtitle] = useState('');
  const [colCategory, setColCategory] = useState('Menswear');
  const [colMetric, setColMetric] = useState('');
  const [colSummary, setColSummary] = useState('');
  const [colPublished, setColPublished] = useState(true);
  const [colSaving, setColSaving] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [ovRes, uRes, sRes, rRes, iRes, cRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/services'),
        authFetch('/api/admin/requests'),
        authFetch('/api/admin/inquiries'),
        authFetch('/api/admin/case-studies'),
      ]);

      if (ovRes.ok) {
        const data = (await ovRes.json()) as { stats: AdminOverviewStats };
        setOverview(data.stats);
      }
      if (uRes.ok) {
        const data = (await uRes.json()) as { users: UserProfile[] };
        setUsersList(data.users);
      }
      if (sRes.ok) {
        const data = (await sRes.json()) as { services: ServiceItem[] };
        setProductsList(data.services);
      }
      if (rRes.ok) {
        const data = (await rRes.json()) as { requests: ServiceRequestItem[] };
        setOrdersList(data.requests);
      }
      if (iRes.ok) {
        const data = (await iRes.json()) as { inquiries: InquiryItem[] };
        setInquiriesList(data.inquiries);
      }
      if (cRes.ok) {
        const data = (await cRes.json()) as { caseStudies: CaseStudyItem[] };
        setCollectionsList(data.caseStudies);
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load store admin panel.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  }, [authFetch, showToast]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  const handleExportReportCsv = () => {
    const headers = [
      'Order ID',
      'Order Reference',
      'Buyer Name',
      'Buyer Email',
      'Product Item',
      'Order Volume',
      'Delivery Date',
      'Status',
    ];
    const rows = ordersList.map((r) => [
      sanitizeCsvCell(r.id),
      sanitizeCsvCell(r.projectTitle),
      sanitizeCsvCell(r.userName ?? ''),
      sanitizeCsvCell(r.userEmail ?? ''),
      sanitizeCsvCell(r.serviceTitle ?? 'Custom Garment Order'),
      sanitizeCsvCell(r.budgetTier),
      sanitizeCsvCell(r.targetDate),
      sanitizeCsvCell(r.status),
    ]);
    const csvContent = [headers.map(sanitizeCsvCell).join(','), ...rows.map((r) => r.join(','))].join(
      '\n',
    );
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `mohit-textile-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Mohit Textile orders CSV exported.');
  };

  // Product Photo Upload
  const handleProductPhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file);
      setProdImageUrl(compressed);
      showToast('Product photo ready to display.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    }
  };

  // Product CRUD
  const openProductModal = (prod?: ServiceItem) => {
    if (prod) {
      setEditingProd(prod);
      setProdTitle(prod.title);
      setProdCategory(prod.category);
      setProdSummary(prod.summary);
      setProdDescription(prod.description);
      setProdPriceDollars(String(Math.round(prod.priceCents / 100)));
      setProdUnit(prod.billingCycle);
      setProdDispatch(prod.deliveryTimeline);
      setProdSpecs(prod.deliverables.join('\n'));
      setProdImageUrl(prod.imageUrl);
      setProdFeatured(prod.featured);
      setProdPublished(prod.published);
    } else {
      setEditingProd(null);
      setProdTitle('');
      setProdCategory('Rajputi Traditional');
      setProdSummary('');
      setProdDescription('');
      setProdPriceDollars('2500');
      setProdUnit('set');
      setProdDispatch('In Stock · Ships 2 days');
      setProdSpecs('Pure Silk / Handloom Cotton\nAvailable Unstitched or Custom Tailoring\nGentle dry clean care');
      setProdImageUrl(STUDIO_IMAGE_PRESETS[0].url);
      setProdFeatured(false);
      setProdPublished(true);
    }
    setProdErrors({});
    setProdModalOpen(true);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    const specsArr = prodSpecs
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const validation = validateServicePayload({
      title: prodTitle,
      category: prodCategory,
      summary: prodSummary,
      description: prodDescription,
      priceDollars: Number(prodPriceDollars),
      billingCycle: prodUnit,
      deliveryTimeline: prodDispatch,
      deliverables: specsArr,
    });
    setProdErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setProdSaving(true);
    try {
      const endpoint = editingProd
        ? `/api/admin/services/${editingProd.id}`
        : '/api/admin/services';
      const method = editingProd ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify({
          title: prodTitle,
          category: prodCategory,
          summary: prodSummary,
          description: prodDescription,
          priceDollars: Number(prodPriceDollars),
          billingCycle: prodUnit,
          deliveryTimeline: prodDispatch,
          deliverables: specsArr,
          imageUrl: prodImageUrl,
          featured: prodFeatured,
          published: prodPublished,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to save product.');

      showToast(editingProd ? 'Product display updated.' : 'New product published to store.');
      setProdModalOpen(false);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setProdSaving(false);
    }
  };

  const handleDeleteProduct = async (prod: ServiceItem) => {
    try {
      const res = await authFetch(`/api/admin/services/${prod.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Unable to delete product.');
      showToast(`Deleted "${prod.title}".`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  // Collection CRUD
  const openCollectionModal = (col?: CaseStudyItem) => {
    if (col) {
      setEditingCol(col);
      setColTitle(col.title);
      setColSubtitle(col.clientName);
      setColCategory(col.category);
      setColMetric(col.metricLabel);
      setColSummary(col.summary);
      setColPublished(col.published);
    } else {
      setEditingCol(null);
      setColTitle('');
      setColSubtitle('');
      setColCategory('Menswear');
      setColMetric('');
      setColSummary('');
      setColPublished(true);
    }
    setColModalOpen(true);
  };

  const handleSaveCollection = async (e: FormEvent) => {
    e.preventDefault();
    if (!colTitle.trim() || !colSubtitle.trim() || !colMetric.trim() || !colSummary.trim()) {
      showToast('Please complete all collection fields.', 'error');
      return;
    }
    setColSaving(true);
    try {
      const endpoint = editingCol
        ? `/api/admin/case-studies/${editingCol.id}`
        : '/api/admin/case-studies';
      const method = editingCol ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify({
          title: colTitle,
          clientName: colSubtitle,
          category: colCategory,
          metricLabel: colMetric,
          summary: colSummary,
          published: colPublished,
        }),
      });
      if (!res.ok) throw new Error('Unable to save collection.');
      showToast(editingCol ? 'Collection updated.' : 'Collection added.');
      setColModalOpen(false);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setColSaving(false);
    }
  };

  const handleDeleteCollection = async (col: CaseStudyItem) => {
    try {
      const res = await authFetch(`/api/admin/case-studies/${col.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete collection.');
      showToast(`Deleted "${col.title}".`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleUpdateOrderStatus = async (
    reqItem: ServiceRequestItem,
    status: string,
  ) => {
    try {
      const res = await authFetch(`/api/admin/requests/${reqItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Unable to update order status.');
      showToast(`Updated "${reqItem.projectTitle}" to ${status}.`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDeleteOrder = async (reqItem: ServiceRequestItem) => {
    try {
      const res = await authFetch(`/api/admin/requests/${reqItem.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Unable to delete order request.');
      showToast(`Removed "${reqItem.projectTitle}".`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleUpdateInquiry = async (inq: InquiryItem, status: string) => {
    try {
      const res = await authFetch(`/api/admin/inquiries/${inq.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Unable to update inquiry.');
      showToast(`Inquiry marked ${status}.`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const handleDeleteInquiry = async (inq: InquiryItem) => {
    try {
      const res = await authFetch(`/api/admin/inquiries/${inq.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Unable to delete inquiry.');
      showToast('Inquiry deleted.');
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const handleUpdateUser = async (
    target: UserProfile,
    updates: { role?: string; status?: string },
  ) => {
    try {
      const res = await authFetch(`/api/admin/users/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Unable to update user.');
      showToast(`Updated ${target.name}.`);
      await loadAdminData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    }
  };

  const maxStatusCount = Math.max(
    1,
    ...(overview?.statusBreakdown.map((s) => s.total) ?? [1]),
  );

  return (
    <div className="bg-zinc-50 min-h-[calc(100vh-8rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200">
          <div>
            <p className="text-xs text-zinc-500">Mohit Textile / Store Management</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-zinc-900">
              Product Catalog &amp; Store Admin
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportReportCsv}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Orders CSV</span>
            </button>
            <button
              type="button"
              onClick={() => openProductModal()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-950 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Store management sections"
          className="mt-6 flex flex-wrap items-center gap-1 p-1 bg-zinc-200/70 rounded-lg w-fit"
        >
          {[
            { id: 'services', label: `Products (${productsList.length})` },
            { id: 'overview', label: 'Overview' },
            { id: 'requests', label: `Orders (${ordersList.length})` },
            { id: 'caseStudies', label: `Collections (${collectionsList.length})` },
            { id: 'inquiries', label: `Inquiries (${inquiriesList.length})` },
            { id: 'users', label: `Users (${usersList.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as AdminTab)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-zinc-900 shadow-sm'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 rounded-xl border border-zinc-200 bg-white animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            {/* OVERVIEW TAB */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <div className="rounded-xl border border-zinc-200 bg-white p-5">
                    <p className="text-xs text-zinc-500">Registered Buyers</p>
                    <p className="mt-2 font-mono text-3xl font-semibold text-zinc-900 tabular-nums">
                      {overview.totalUsers}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-5">
                    <p className="text-xs text-zinc-500">Displayed Products</p>
                    <p className="mt-2 font-mono text-3xl font-semibold text-zinc-900 tabular-nums">
                      {overview.publishedServices}{' '}
                      <span className="text-sm font-normal text-zinc-500">
                        / {overview.totalServices}
                      </span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-5">
                    <p className="text-xs text-zinc-500">Order Requests</p>
                    <p className="mt-2 font-mono text-3xl font-semibold text-zinc-900 tabular-nums">
                      {overview.totalRequests}
                    </p>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-5">
                    <p className="text-xs text-zinc-500">Open Inquiries</p>
                    <p className="mt-2 font-mono text-3xl font-semibold text-zinc-900 tabular-nums">
                      {overview.openInquiries}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Order Fulfillment Breakdown */}
                  <div className="rounded-xl border border-zinc-200 bg-white p-6">
                    <h2 className="font-display text-lg font-semibold text-zinc-900 mb-4">
                      Order Fulfillment Distribution
                    </h2>
                    {overview.statusBreakdown.length === 0 ? (
                      <p className="text-sm text-zinc-500">
                        No buyer order requests received yet.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {overview.statusBreakdown.map((item) => (
                          <div key={item.status}>
                            <div className="flex justify-between text-xs mb-1.5">
                              <span className="font-medium text-zinc-800 capitalize">
                                {item.status.replace('_', ' ')}
                              </span>
                              <span className="font-mono text-zinc-600 tabular-nums">
                                {item.total}
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                              <div
                                className="h-full bg-indigo-900 rounded-full"
                                style={{
                                  width: `${Math.round((item.total / maxStatusCount) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Catalog Category Pricing Averages */}
                  <div className="rounded-xl border border-zinc-200 bg-white p-6">
                    <h2 className="font-display text-lg font-semibold text-zinc-900 mb-4">
                      Catalog Breakdown by Category
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                            <th className="py-2">Category</th>
                            <th className="py-2 text-right">Products</th>
                            <th className="py-2 text-right">Avg. Price</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                          {overview.categoryBreakdown.map((row) => (
                            <tr key={row.category}>
                              <td className="py-2.5 font-medium text-zinc-900">
                                {row.category}
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums text-zinc-700">
                                {row.total}
                              </td>
                              <td className="py-2.5 text-right font-mono tabular-nums text-zinc-900">
                                {formatCurrencyCents(row.avgPriceCents)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCTS DISPLAY CMS TAB */}
            {activeTab === 'services' && (
              <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                        <th className="py-3 px-4">Product</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Price</th>
                        <th className="py-3 px-4">Dispatch</th>
                        <th className="py-3 px-4">Visibility</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-sm">
                      {productsList.map((prod) => (
                        <tr key={prod.id}>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="h-11 w-14 rounded-md overflow-hidden border border-zinc-200 bg-zinc-100 shrink-0">
                                <ResilientImage
                                  src={prod.imageUrl}
                                  alt={prod.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <p className="font-medium text-zinc-900">{prod.title}</p>
                                <p className="text-xs text-zinc-500">
                                  {prod.featured ? 'Featured on Home' : 'Catalog Item'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-zinc-600">{prod.category}</td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-zinc-900 whitespace-nowrap">
                            {formatCurrencyCents(prod.priceCents)}{' '}
                            <span className="font-sans text-xs text-zinc-500">
                              / {prod.billingCycle}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-zinc-600 text-xs">
                            {prod.deliveryTimeline}
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <span
                              className={
                                prod.published ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                              }
                            >
                              {prod.published ? 'Visible' : 'Hidden'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openProductModal(prod)}
                                aria-label={`Edit ${prod.title}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                              >
                                <Edit3 className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteProduct(prod)}
                                aria-label={`Delete ${prod.title}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ORDERS TAB */}
            {activeTab === 'requests' && (
              <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                        <th className="py-3 px-4">Order Reference</th>
                        <th className="py-3 px-4">Buyer</th>
                        <th className="py-3 px-4">Volume</th>
                        <th className="py-3 px-4">Delivery Date</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-sm">
                      {ordersList.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-zinc-500">
                            No buyer order inquiries submitted yet.
                          </td>
                        </tr>
                      ) : (
                        ordersList.map((item) => (
                          <tr key={item.id}>
                            <td className="py-3.5 px-4 max-w-xs">
                              <p className="font-medium text-zinc-900">{item.projectTitle}</p>
                              <p className="text-xs text-zinc-500 line-clamp-1">
                                {item.serviceTitle || 'Custom Garment Order'}
                              </p>
                            </td>
                            <td className="py-3.5 px-4">
                              <p className="text-zinc-900">{item.userName}</p>
                              <p className="text-xs text-zinc-500">{item.userEmail}</p>
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                              {item.budgetTier}
                            </td>
                            <td className="py-3.5 px-4 font-mono text-xs tabular-nums">
                              {item.targetDate}
                            </td>
                            <td className="py-3.5 px-4">
                              <label htmlFor={`req-status-${item.id}`} className="sr-only">
                                Status for {item.projectTitle}
                              </label>
                              <select
                                id={`req-status-${item.id}`}
                                value={item.status}
                                onChange={(e) =>
                                  handleUpdateOrderStatus(item, e.target.value)
                                }
                                className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                              >
                                <option value="pending">Requested</option>
                                <option value="in_review">Stock Check</option>
                                <option value="active">Packing</option>
                                <option value="completed">Dispatched</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(item)}
                                aria-label={`Delete ${item.projectTitle}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* COLLECTIONS CMS TAB */}
            {activeTab === 'caseStudies' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => openCollectionModal()}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-950 transition-colors"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Add Collection</span>
                  </button>
                </div>

                <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                          <th className="py-3 px-4">Collection Title</th>
                          <th className="py-3 px-4">Subtitle</th>
                          <th className="py-3 px-4">Fabric Spec</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100 text-sm">
                        {collectionsList.map((col) => (
                          <tr key={col.id}>
                            <td className="py-3.5 px-4 font-medium text-zinc-900">
                              {col.title}
                            </td>
                            <td className="py-3.5 px-4 text-zinc-600">{col.clientName}</td>
                            <td className="py-3.5 px-4 font-mono text-xs text-zinc-800">
                              {col.metricLabel}
                            </td>
                            <td className="py-3.5 px-4 text-xs">
                              <span
                                className={
                                  col.published ? 'text-emerald-700 font-medium' : 'text-zinc-500'
                                }
                              >
                                {col.published ? 'Visible' : 'Hidden'}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openCollectionModal(col)}
                                  aria-label={`Edit ${col.title}`}
                                  className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                                >
                                  <Edit3 className="h-4 w-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCollection(col)}
                                  aria-label={`Delete ${col.title}`}
                                  className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* INQUIRIES TAB */}
            {activeTab === 'inquiries' && (
              <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Subject &amp; Message</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Delete</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-sm">
                      {inquiriesList.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-10 text-center text-zinc-500">
                            No showroom inquiries received yet.
                          </td>
                        </tr>
                      ) : (
                        inquiriesList.map((inq) => (
                          <tr key={inq.id}>
                            <td className="py-3.5 px-4">
                              <p className="font-medium text-zinc-900">{inq.name}</p>
                              <p className="text-xs text-zinc-500">{inq.email}</p>
                            </td>
                            <td className="py-3.5 px-4 max-w-md">
                              <p className="font-medium text-zinc-900">{inq.subject}</p>
                              <p className="text-xs text-zinc-600 mt-0.5">{inq.message}</p>
                            </td>
                            <td className="py-3.5 px-4">
                              <label htmlFor={`inq-status-${inq.id}`} className="sr-only">
                                Status for inquiry from {inq.name}
                              </label>
                              <select
                                id={`inq-status-${inq.id}`}
                                value={inq.status}
                                onChange={(e) => handleUpdateInquiry(inq, e.target.value)}
                                className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
                              >
                                <option value="new">New</option>
                                <option value="replied">Replied</option>
                                <option value="archived">Archived</option>
                              </select>
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleDeleteInquiry(inq)}
                                aria-label={`Delete inquiry from ${inq.name}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* USERS MANAGEMENT TAB */}
            {activeTab === 'users' && (
              <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                        <th className="py-3 px-4">User</th>
                        <th className="py-3 px-4">Boutique / Store</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Account Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-sm">
                      {usersList.map((u) => (
                        <tr key={u.id}>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-zinc-900">{u.name}</p>
                            <p className="text-xs text-zinc-500">{u.email}</p>
                          </td>
                          <td className="py-3.5 px-4 text-zinc-600">
                            {u.company || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            <label htmlFor={`user-role-${u.id}`} className="sr-only">
                              Role for {u.name}
                            </label>
                            <select
                              id={`user-role-${u.id}`}
                              value={u.role}
                              disabled={u.id === user?.id}
                              onChange={(e) =>
                                handleUpdateUser(u, { role: e.target.value })
                              }
                              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 disabled:opacity-60"
                            >
                              <option value="client">Buyer</option>
                              <option value="admin">Admin</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-4">
                            <label htmlFor={`user-status-${u.id}`} className="sr-only">
                              Status for {u.name}
                            </label>
                            <select
                              id={`user-status-${u.id}`}
                              value={u.status}
                              disabled={u.id === user?.id}
                              onChange={(e) =>
                                handleUpdateUser(u, { status: e.target.value })
                              }
                              className="rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 disabled:opacity-60"
                            >
                              <option value="active">Active</option>
                              <option value="suspended">Suspended</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {prodModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prod-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="w-full max-w-2xl rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2
                id="prod-modal-title"
                className="font-display text-lg font-bold text-zinc-900"
              >
                {editingProd ? 'Edit Clothing Product' : 'Add Product to Mohit Textile'}
              </h2>
              <button
                type="button"
                aria-label="Close product form"
                onClick={() => setProdModalOpen(false)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form
              onSubmit={handleSaveProduct}
              noValidate
              className="p-6 overflow-y-auto space-y-4"
            >
              {/* Product Image Upload + Studio Presets */}
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="h-24 w-32 rounded-lg overflow-hidden border border-zinc-200 bg-white shrink-0">
                  <ResilientImage
                    src={prodImageUrl}
                    alt={prodTitle || 'Product preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 space-y-2 w-full">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleProductPhotoUpload}
                        className="sr-only"
                      />
                    </label>
                    <label htmlFor="prod-image-preset" className="sr-only">
                      Select studio photo preset
                    </label>
                    <select
                      id="prod-image-preset"
                      value={
                        STUDIO_IMAGE_PRESETS.some((p) => p.url === prodImageUrl)
                          ? prodImageUrl
                          : ''
                      }
                      onChange={(e) => {
                        if (e.target.value) setProdImageUrl(e.target.value);
                      }}
                      className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-800"
                    >
                      <option value="">Or pick studio photo...</option>
                      {STUDIO_IMAGE_PRESETS.map((preset) => (
                        <option key={preset.label} value={preset.url}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="prod-image-url" className="sr-only">
                      Product Image URL
                    </label>
                    <input
                      id="prod-image-url"
                      type="text"
                      value={prodImageUrl.startsWith('data:') ? '' : prodImageUrl}
                      onChange={(e) => setProdImageUrl(e.target.value)}
                      placeholder={
                        prodImageUrl.startsWith('data:')
                          ? 'Uploaded photo attached'
                          : 'Or paste an HTTPS image URL...'
                      }
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-800"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="prod-title"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Product Name
                  </label>
                  <input
                    id="prod-title"
                    type="text"
                    value={prodTitle}
                    onChange={(e) => setProdTitle(e.target.value)}
                    placeholder="Indigo Linen Overshirt"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                  {prodErrors.title && (
                    <p className="mt-1 text-xs text-red-700">{prodErrors.title}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-category"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="prod-category"
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Rajputi Traditional">Rajputi Traditional</option>
                    <option value="Menswear">Menswear</option>
                    <option value="Womenswear">Womenswear</option>
                    <option value="Ethnic Wear">Ethnic Wear</option>
                    <option value="Fabrics & Loom">Fabrics &amp; Loom</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="prod-price"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Price (INR ₹)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    min={50}
                    value={prodPriceDollars}
                    onChange={(e) => setProdPriceDollars(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums"
                  />
                  {prodErrors.priceDollars && (
                    <p className="mt-1 text-xs text-red-700">{prodErrors.priceDollars}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="prod-unit"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Pricing Unit
                  </label>
                  <select
                    id="prod-unit"
                    value={prodUnit}
                    onChange={(e) => setProdUnit(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="piece">piece</option>
                    <option value="set">set</option>
                    <option value="meter">meter</option>
                    <option value="bundle">bundle</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="prod-dispatch"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Stock / Dispatch
                  </label>
                  <input
                    id="prod-dispatch"
                    type="text"
                    value={prodDispatch}
                    onChange={(e) => setProdDispatch(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="prod-summary"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Short Tagline
                </label>
                <input
                  id="prod-summary"
                  type="text"
                  value={prodSummary}
                  onChange={(e) => setProdSummary(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                {prodErrors.summary && (
                  <p className="mt-1 text-xs text-red-700">{prodErrors.summary}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prod-description"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Full Product Description
                </label>
                <textarea
                  id="prod-description"
                  rows={3}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
                {prodErrors.description && (
                  <p className="mt-1 text-xs text-red-700">{prodErrors.description}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="prod-specs"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Fabric, Sizing &amp; Care Highlights (one per line)
                </label>
                <textarea
                  id="prod-specs"
                  rows={3}
                  value={prodSpecs}
                  onChange={(e) => setProdSpecs(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center gap-6">
                <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    checked={prodFeatured}
                    onChange={(e) => setProdFeatured(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-indigo-900"
                  />
                  Featured on Home
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    checked={prodPublished}
                    onChange={(e) => setProdPublished(e.target.checked)}
                    className="h-4 w-4 rounded border-zinc-300 text-indigo-900"
                  />
                  Visible in Store Catalog
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setProdModalOpen(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={prodSaving}
                  className="rounded-lg bg-indigo-900 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60"
                >
                  {prodSaving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Collection Modal */}
      {colModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="col-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2
                id="col-modal-title"
                className="font-display text-lg font-bold text-zinc-900"
              >
                {editingCol ? 'Edit Collection' : 'Add Textile Collection'}
              </h2>
              <button
                type="button"
                aria-label="Close collection form"
                onClick={() => setColModalOpen(false)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveCollection} className="p-6 space-y-4">
              <div>
                <label
                  htmlFor="col-title"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Collection Name
                </label>
                <input
                  id="col-title"
                  type="text"
                  value={colTitle}
                  onChange={(e) => setColTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="col-subtitle"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Line / Label
                  </label>
                  <input
                    id="col-subtitle"
                    type="text"
                    value={colSubtitle}
                    onChange={(e) => setColSubtitle(e.target.value)}
                    placeholder="Artisanal Menswear"
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="col-category"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="col-category"
                    value={colCategory}
                    onChange={(e) => setColCategory(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
                  >
                    <option value="Rajputi Traditional">Rajputi Traditional</option>
                    <option value="Menswear">Menswear</option>
                    <option value="Womenswear">Womenswear</option>
                    <option value="Ethnic Wear">Ethnic Wear</option>
                    <option value="Fabrics & Loom">Fabrics &amp; Loom</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="col-metric"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Weave Specification
                </label>
                <input
                  id="col-metric"
                  type="text"
                  value={colMetric}
                  onChange={(e) => setColMetric(e.target.value)}
                  placeholder="100% Pure Mulberry Silk"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="col-summary"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Collection Summary
                </label>
                <textarea
                  id="col-summary"
                  rows={3}
                  value={colSummary}
                  onChange={(e) => setColSummary(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={colPublished}
                  onChange={(e) => setColPublished(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-indigo-900"
                />
                Publish on Home Page
              </label>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setColModalOpen(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={colSaving}
                  className="rounded-lg bg-indigo-900 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60"
                >
                  {colSaving ? 'Saving...' : 'Save Collection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
