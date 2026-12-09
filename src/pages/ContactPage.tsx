import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { validateContactInput } from '../utils/validation';

export function ContactPage() {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationErrors = validateContactInput({
      name,
      email,
      company,
      subject,
      message,
    });
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, company, subject, message }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'Failed to send inquiry.');

      setSubmitted(true);
      setName('');
      setEmail('');
      setCompany('');
      setSubject('');
      setMessage('');
      showToast('Your inquiry has been received. Our showroom responds within one business day.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-zinc-50 py-14 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-indigo-900 mb-2">Contact Showroom</p>
            <h1
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900"
              style={{ textWrap: 'balance' }}
            >
              Inquire about garments, swatches, or bulk orders.
            </h1>
            <p className="mt-4 text-base text-zinc-600 leading-relaxed">
              Whether you need bespoke Rajputi Poshak sizing, Bandhej cotton jods, silk sarees, or
              wholesale pricing on handloom shirtings, message Mohit Textile directly below.
            </p>

            <div className="mt-10 space-y-6 border-t border-zinc-200 pt-8">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-indigo-900 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900">Orders &amp; Wholesale</p>
                  <p className="text-sm text-zinc-600">heerakanwar772@gmail.com</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-indigo-900 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900">Showroom Phone / WhatsApp</p>
                  <p className="text-sm text-zinc-600 tabular-nums">+91 6367789774</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-indigo-900 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-zinc-900">Jaipur Showroom Address</p>
                  <p className="text-sm text-zinc-600">
                    48, Alankar Vihar, Bajri Mandi, Pachywala, Jaipur
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
              {submitted ? (
                <div className="py-10 text-center">
                  <CheckCircle2
                    className="h-10 w-10 text-emerald-600 mx-auto mb-3"
                    aria-hidden="true"
                  />
                  <h2 className="font-display text-xl font-bold text-zinc-900">
                    Inquiry Received
                  </h2>
                  <p className="mt-2 text-sm text-zinc-600 max-w-md mx-auto">
                    Thank you for contacting Mohit Textile. Our showroom team will review your
                    message and respond within one business day.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-6 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-zinc-800 mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                      {errors.name && (
                        <p className="mt-1 text-xs text-red-700">{errors.name}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-zinc-800 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@boutique.com"
                        className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                      {errors.email && (
                        <p className="mt-1 text-xs text-red-700">{errors.email}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label
                        htmlFor="contact-company"
                        className="block text-sm font-medium text-zinc-800 mb-1.5"
                      >
                        Boutique / Store (Optional)
                      </label>
                      <input
                        id="contact-company"
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="Vastra Boutique"
                        className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-sm font-medium text-zinc-800 mb-1.5"
                      >
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        value={subject}
                        onChange={(e) => setSubject(e.target.value)}
                        placeholder="Rajputi Poshak sizing, saree stock, or linen swatches"
                        className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                      {errors.subject && (
                        <p className="mt-1 text-xs text-red-700">{errors.subject}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-zinc-800 mb-1.5"
                    >
                      Order or Fabric Inquiry Details
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Share product names, sizes, fabric yardage, or preferred delivery location..."
                      className="w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm text-zinc-900 focus:border-indigo-900 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                    />
                    {errors.message && (
                      <p className="mt-1 text-xs text-red-700">{errors.message}</p>
                    )}
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-indigo-900 px-6 py-2.5 text-sm font-medium text-white hover:bg-indigo-950 disabled:opacity-60 transition-colors"
                    >
                      {submitting ? 'Sending Inquiry...' : 'Send Inquiry'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
