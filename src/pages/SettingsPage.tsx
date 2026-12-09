import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function SettingsPage() {
  const { user, authFetch, updateLocalUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [company, setCompany] = useState(user?.company ?? '');
  const [jobTitle, setJobTitle] = useState(user?.jobTitle ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [notifyEmail, setNotifyEmail] = useState(user?.notifyEmail ?? true);
  const [notifyProduct, setNotifyProduct] = useState(user?.notifyProduct ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await authFetch('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          company,
          jobTitle,
          bio,
          notifyEmail,
          notifyProduct,
        }),
      });
      const data = (await res.json()) as { user?: typeof user; error?: string };
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'Failed to update profile.');
      }
      updateLocalUser(data.user);
      showToast('Profile and notification preferences saved.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-zinc-50 py-10 min-h-[calc(100vh-8rem)]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-zinc-200">
          <p className="text-xs text-zinc-500">Account / Profile &amp; Sizing Preferences</p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-zinc-900">
            Profile &amp; Preferences
          </h1>
        </div>

        <div className="mt-8 rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
          <div className="pb-6 mb-6 border-b border-zinc-100 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
            <div>
              <span className="text-zinc-500">Signed-in Email:</span>{' '}
              <span className="font-medium text-zinc-900">{user?.email}</span>
            </div>
            <div>
              <span className="text-zinc-500">Account Role:</span>{' '}
              <span className="font-medium text-zinc-900 capitalize">{user?.role}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span className="text-zinc-500">Status:</span>{' '}
              <span className="font-medium text-emerald-700 capitalize">{user?.status}</span>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSave} noValidate className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="settings-name"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Full Name
                </label>
                <input
                  id="settings-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
              </div>

              <div>
                <label
                  htmlFor="settings-company"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Boutique / Business Name
                </label>
                <input
                  id="settings-company"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Vastra Apparel Studio"
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="settings-title"
                className="block text-sm font-medium text-zinc-800 mb-1"
              >
                Buyer Role or Preferred Fit
              </label>
              <input
                id="settings-title"
                type="text"
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                placeholder="Merchandising Buyer / Regular Size L"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
            </div>

            <div>
              <label
                htmlFor="settings-bio"
                className="block text-sm font-medium text-zinc-800 mb-1"
              >
                Delivery Address &amp; Tailoring Notes
              </label>
              <textarea
                id="settings-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Preferred shipping city, chest/collar measurements, or fabric preferences..."
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
            </div>

            <div className="pt-2 border-t border-zinc-100 space-y-3">
              <p className="text-sm font-semibold text-zinc-900">
                Notification Preferences
              </p>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-indigo-900 focus:ring-indigo-900"
                />
                <span className="text-sm text-zinc-700">
                  Receive email status updates when Mohit Textile updates or dispatches my orders
                </span>
              </label>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyProduct}
                  onChange={(e) => setNotifyProduct(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-zinc-300 text-indigo-900 focus:ring-indigo-900"
                />
                <span className="text-sm text-zinc-700">
                  Receive seasonal lookbook previews and new handloom fabric batch releases
                </span>
              </label>
            </div>

            <div className="pt-4 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving Changes...' : 'Save Settings'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
