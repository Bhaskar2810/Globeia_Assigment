import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, AlertTriangle, CheckCircle2, FileText, Loader2, Search } from 'lucide-react';
import { CustomerProgressTracker } from '../components/CustomerProgressTracker';
import { useAuth } from '../context/AuthContext';
import { customerApi, extractApiError } from '../services/api';
import type { CustomerTrackingResult } from '../types';

export function CustomerTrackingPage() {
  const { user } = useAuth();

  const [reference, setReference] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [result, setResult] = useState<CustomerTrackingResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await customerApi.track({ reference, email });
      setResult(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">PaperTrail</p>
              <p className="text-[11px] text-slate-500">Customer Order Tracking</p>
            </div>
          </div>

          <Link
            to={user ? '/' : '/login'}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            {user ? 'Back to Dashboard' : 'Staff Login'}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6">
        <div className="text-center">
          <h1 className="text-2xl font-semibold text-slate-900">Track your document order</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter your order reference and the email address used when placing your order.
          </p>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="track-ref" className="block text-sm font-medium text-slate-700">
                Order Reference
              </label>
              <input
                id="track-ref"
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="e.g. PT-2027-001"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 uppercase placeholder:normal-case focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="track-email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="track-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
                required
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>{loading ? 'Checking status…' : 'Check order status'}</span>
          </button>
        </form>

        {result && (
          <div className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-medium text-slate-500">{result.reference}</p>
                <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
                  {result.serviceLabel}
                </h2>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                  result.isOnHold
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : result.stage === 'DELIVERED'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : result.isDelayed
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-blue-200 bg-blue-50 text-blue-700'
                }`}
              >
                {result.stage === 'DELIVERED' && <CheckCircle2 className="h-3.5 w-3.5" />}
                {result.isOnHold && <AlertTriangle className="h-3.5 w-3.5" />}
                <span>{result.statusLabel}</span>
              </span>
            </div>

            <CustomerProgressTracker
              currentStepIndex={result.currentStepIndex}
              isOnHold={result.isOnHold}
            />

            <div
              className={`rounded-lg border p-4 text-sm ${
                result.isOnHold
                  ? 'border-amber-200 bg-amber-50 text-amber-900'
                  : result.isDelayed
                    ? 'border-red-200 bg-red-50 text-red-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <p className="font-medium">{result.friendlyMessage}</p>
              {result.isDelayed && !result.isOnHold && (
                <p className="mt-1 text-xs">
                  This order is currently delayed past its expected completion date. Our team is
                  prioritizing it.
                </p>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  Date Received
                </dt>
                <dd className="mt-1 font-mono text-sm font-medium text-slate-900">
                  {result.receivedOn}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                  Expected Completion Date
                </dt>
                <dd className="mt-1 font-mono text-sm font-medium text-slate-900">
                  {result.expectedCompletionDate}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </main>
    </div>
  );
}
