import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { validateAuthCredentials } from '../utils/validation';

export function SignupPage() {
  const { signupWithEmail, claimInitialAdmin, loginWithGoogle, adminExists } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<'client' | 'admin'>(
    searchParams.get('setup') === 'admin' && adminExists === false ? 'admin' : 'client',
  );

  useEffect(() => {
    if (searchParams.get('setup') === 'admin' && adminExists === false) {
      setMode('admin');
    }
  }, [searchParams, adminExists]);

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');
    const validationErrors = validateAuthCredentials({
      mode: 'signup',
      name,
      email,
      password,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'admin' && adminExists === false) {
        const adminUser = await claimInitialAdmin({ name, email, password });
        showToast(`Store administrator account created for ${adminUser.name}.`);
        navigate('/admin');
      } else {
        const user = await signupWithEmail({ name, email, password, company });
        showToast(`Account created for ${user.name}.`);
        navigate('/dashboard');
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setServerError('');
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      showToast(`Signed in as ${user.name}.`);
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: unknown) {
      setServerError(
        err instanceof Error ? err.message : 'Google sign-up was cancelled or failed.',
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="bg-zinc-50 py-14 lg:py-20">
      <div className="max-w-md mx-auto px-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-7 sm:p-8">
          <p className="text-xs font-medium text-indigo-900 mb-2">Mohit Textile</p>
          <h1 className="font-display text-2xl font-bold text-zinc-900">
            {mode === 'admin' && adminExists === false
              ? 'Initialize Store Administrator'
              : 'Create your buyer account'}
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            {mode === 'admin' && adminExists === false
              ? 'One-time setup to claim store owner permissions and manage Mohit Textile products.'
              : 'Request garment samples, place bulk fabric inquiries, and track dispatch updates.'}
          </p>

          {adminExists === false && (
            <div className="mt-5 grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
              <button
                type="button"
                onClick={() => setMode('client')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'client'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Buyer Account
              </button>
              <button
                type="button"
                onClick={() => setMode('admin')}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'admin'
                    ? 'bg-white text-zinc-900 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Store Owner Setup
              </button>
            </div>
          )}

          {serverError && (
            <div
              role="alert"
              className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {serverError}
            </div>
          )}

          {mode === 'client' && (
            <>
              <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={googleLoading}
                className="mt-6 w-full inline-flex items-center justify-center gap-2.5 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 disabled:opacity-60 transition-colors"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>{googleLoading ? 'Connecting...' : 'Sign up with Google'}</span>
              </button>

              <div className="my-6 flex items-center gap-3 text-xs text-zinc-400">
                <span className="h-px flex-1 bg-zinc-200" />
                <span>or register with email</span>
                <span className="h-px flex-1 bg-zinc-200" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4 mt-5">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-sm font-medium text-zinc-800 mb-1"
              >
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
              {errors.name && <p className="mt-1 text-xs text-red-700">{errors.name}</p>}
            </div>

            {mode === 'client' && (
              <div>
                <label
                  htmlFor="signup-company"
                  className="block text-sm font-medium text-zinc-800 mb-1"
                >
                  Boutique / Store Name (Optional)
                </label>
                <input
                  id="signup-company"
                  type="text"
                  autoComplete="organization"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Vastra Apparel Studio"
                  className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="signup-email"
                className="block text-sm font-medium text-zinc-800 mb-1"
              >
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
              {errors.email && <p className="mt-1 text-xs text-red-700">{errors.email}</p>}
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-sm font-medium text-zinc-800 mb-1"
              >
                Password (min. 8 characters)
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-700">{errors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-indigo-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Creating Account...'
                : mode === 'admin' && adminExists === false
                  ? 'Initialize Store Admin'
                  : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-zinc-600">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-indigo-900 hover:text-indigo-950">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
