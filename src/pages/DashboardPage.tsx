import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ServiceItem, ServiceRequestItem } from '../types/models';
import { validateServiceRequestInput } from '../utils/validation';

const STATUS_LABELS: Record<string, { label: string; colorClass: string }> = {
  pending: { label: 'Order Requested', colorClass: 'text-amber-700' },
  in_review: { label: 'Confirming Stock', colorClass: 'text-indigo-900' },
  active: { label: 'In Tailoring / Packing', colorClass: 'text-emerald-700' },
  completed: { label: 'Dispatched', colorClass: 'text-zinc-700' },
  cancelled: { label: 'Cancelled', colorClass: 'text-red-700' },
};

export function DashboardPage() {
  const { user, authFetch } = useAuth();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<ServiceRequestItem[]>([]);
  const [products, setProducts] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Create/Edit Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ServiceRequestItem | null>(null);
  const [productId, setProductId] = useState<string>('');
  const [orderTitle, setOrderTitle] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [orderTier, setOrderTier] = useState('Single Piece (1–5 pcs)');
  const [targetDate, setTargetDate] = useState('2027-02-15');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, prodRes] = await Promise.all([
        authFetch('/api/requests'),
        fetch('/api/services'),
      ]);
      if (reqRes.ok) {
        const reqData = (await reqRes.json()) as { requests: ServiceRequestItem[] };
        setOrders(reqData.requests);
      }
      if (prodRes.ok) {
        const prodData = (await prodRes.json()) as { services: ServiceItem[] };
        setProducts(prodData.services);
      }
    } catch (err: unknown) {
      showToast(
        err instanceof Error ? err.message : 'Unable to load your orders.',
        'error',
      );
    } finally {
      setLoading(false);
    }
  }, [authFetch, showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchesQuery =
        !q ||
        item.projectTitle.toLowerCase().includes(q) ||
        item.scopeNotes.toLowerCase().includes(q) ||
        (item.serviceTitle ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, search, statusFilter]);

  const openCreateModal = () => {
    setEditingItem(null);
    setProductId(products[0] ? String(products[0].id) : '');
    setOrderTitle('');
    setOrderNotes('');
    setOrderTier('Single Piece (1–5 pcs)');
    setTargetDate('2027-02-15');
    setErrors({});
    setModalOpen(true);
  };

  const openEditModal = (item: ServiceRequestItem) => {
    setEditingItem(item);
    setProductId(item.serviceId ? String(item.serviceId) : '');
    setOrderTitle(item.projectTitle);
    setOrderNotes(item.scopeNotes);
    setOrderTier(item.budgetTier);
    setTargetDate(item.targetDate);
    setErrors({});
    setModalOpen(true);
  };

  const handleSaveOrder = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateServiceRequestInput({
      serviceId: productId ? Number(productId) : null,
      projectTitle: orderTitle,
      scopeNotes: orderNotes,
      budgetTier: orderTier,
      targetDate,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      const endpoint = editingItem ? `/api/requests/${editingItem.id}` : '/api/requests';
      const method = editingItem ? 'PATCH' : 'POST';
      const res = await authFetch(endpoint, {
        method,
        body: JSON.stringify({
          serviceId: productId ? Number(productId) : null,
          projectTitle: orderTitle,
          scopeNotes: orderNotes,
          budgetTier: orderTier,
          targetDate,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to save order request.');

      showToast(editingItem ? 'Order request updated.' : 'New order request submitted.');
      setModalOpen(false);
      await loadData();
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: ServiceRequestItem) => {
    try {
      const res = await authFetch(`/api/requests/${item.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Unable to remove order request.');
      setOrders((prev) => prev.filter((r) => r.id !== item.id));
      showToast(`Removed "${item.projectTitle}".`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const activeCount = orders.filter((r) =>
    ['pending', 'in_review', 'active'].includes(r.status),
  ).length;
  const completedCount = orders.filter((r) => r.status === 'completed').length;

  return (
    <div className="bg-zinc-50 min-h-[calc(100vh-8rem)] py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Workspace Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-zinc-200">
          <div>
            <p className="text-xs text-zinc-500">Buyer Workspace / Orders &amp; Inquiries</p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-zinc-900">
              Welcome back, {user?.name}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/settings"
              className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap"
            >
              Account Settings
            </Link>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-900 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-950 transition-colors whitespace-nowrap"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Order Request</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-xs text-zinc-500">Total Order Inquiries</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {orders.length}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-xs text-zinc-500">In Progress &amp; Tailoring</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {activeCount}
            </p>
          </div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5">
            <p className="text-xs text-zinc-500">Dispatched Orders</p>
            <p className="mt-2 font-mono text-2xl font-semibold text-zinc-900 tabular-nums">
              {completedCount}
            </p>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-200/70 rounded-lg">
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Requested' },
              { id: 'in_review', label: 'Stock Check' },
              { id: 'active', label: 'Packing' },
              { id: 'completed', label: 'Dispatched' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="dashboard-search" className="sr-only">
              Search orders
            </label>
            <input
              id="dashboard-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order requests..."
              className="w-full sm:w-64 rounded-lg border border-zinc-300 bg-white pl-9 pr-3 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
            />
          </div>
        </div>

        {/* Orders List */}
        <div className="mt-6">
          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-24 rounded-xl border border-zinc-200 bg-white animate-pulse"
                />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-12 text-center">
              <h2 className="font-display text-lg font-semibold text-zinc-900">
                {orders.length === 0
                  ? 'No garment or fabric orders yet'
                  : 'No orders match your current filter'}
              </h2>
              <p className="mt-2 text-sm text-zinc-600 max-w-md mx-auto">
                {orders.length === 0
                  ? 'Browse our clothing catalog or submit a custom sizing or sample request here.'
                  : 'Clear your search query or select All statuses to see every order.'}
              </p>
              {orders.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-5 rounded-lg bg-indigo-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 transition-colors"
                >
                  Create First Order Request
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-medium text-zinc-600">
                      <th className="py-3 px-4">Order Reference</th>
                      <th className="py-3 px-4">Product Item</th>
                      <th className="py-3 px-4">Volume</th>
                      <th className="py-3 px-4">Delivery Date</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-sm">
                    {filteredOrders.map((item) => {
                      const statusMeta = STATUS_LABELS[item.status] ?? {
                        label: item.status,
                        colorClass: 'text-zinc-700',
                      };
                      return (
                        <tr key={item.id} className="hover:bg-zinc-50/70 transition-colors">
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="font-medium text-zinc-900">{item.projectTitle}</p>
                            <p className="text-xs text-zinc-500 line-clamp-1 mt-0.5">
                              {item.scopeNotes}
                            </p>
                            {item.adminNotes && (
                              <p className="text-xs text-indigo-900 mt-1">
                                Store Note: {item.adminNotes}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-zinc-600">
                            {item.serviceTitle || 'Custom Garment Order'}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-zinc-800 tabular-nums whitespace-nowrap">
                            {item.budgetTier}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-xs text-zinc-600 tabular-nums whitespace-nowrap">
                            {item.targetDate}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`text-xs font-medium ${statusMeta.colorClass}`}>
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(item)}
                                aria-label={`Edit ${item.projectTitle}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
                              >
                                <Edit3 className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(item)}
                                aria-label={`Delete ${item.projectTitle}`}
                                className="rounded-md border border-zinc-200 p-1.5 text-zinc-600 hover:bg-red-50 hover:text-red-700 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Order Request Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-dash-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2
                id="order-dash-modal-title"
                className="font-display text-lg font-bold text-zinc-900"
              >
                {editingItem ? 'Edit Order Request' : 'New Garment / Fabric Order'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} noValidate className="p-6 space-y-4">
              {!editingItem && (
                <div>
                  <label
                    htmlFor="dash-product"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Select Product
                  </label>
                  <select
                    id="dash-product"
                    value={productId}
                    onChange={(e) => setProductId(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                  >
                    <option value="">Custom Tailoring / Fabric Request</option>
                    {products.map((prod) => (
                      <option key={prod.id} value={prod.id}>
                        {prod.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label
                  htmlFor="dash-order-title"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Order Reference
                </label>
                <input
                  id="dash-order-title"
                  type="text"
                  value={orderTitle}
                  onChange={(e) => setOrderTitle(e.target.value)}
                  placeholder="10x Indigo Handloom Linen Shirts"
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
                {errors.projectTitle && (
                  <p className="mt-1 text-xs text-red-700">{errors.projectTitle}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="dash-tier"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Order Volume
                  </label>
                  <select
                    id="dash-tier"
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
                    htmlFor="dash-date"
                    className="block text-sm font-medium text-zinc-800 mb-1"
                  >
                    Preferred Delivery Date
                  </label>
                  <input
                    id="dash-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                  />
                  {errors.targetDate && (
                    <p className="mt-1 text-xs text-red-700">{errors.targetDate}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="dash-notes"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Sizes, Colors &amp; Tailoring Notes
                </label>
                <textarea
                  id="dash-notes"
                  rows={4}
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="List exact sizes (S/M/L/XL), colors, or fabric meters needed..."
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
                {errors.scopeNotes && (
                  <p className="mt-1 text-xs text-red-700">{errors.scopeNotes}</p>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-indigo-900 px-5 py-2 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Submit Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
