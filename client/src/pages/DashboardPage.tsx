import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { OrdersTable } from '../components/OrdersTable';
import { PriorityList } from '../components/PriorityList';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractApiError, ordersApi } from '../services/api';
import {
  STAGE_LABELS,
  type DashboardStats,
  type Order,
  type OrderFilters,
  type OrderStage,
  type PriorityOrder,
} from '../types';

type ModalActionState =
  | { type: 'advance'; order: Order }
  | { type: 'hold'; order: Order }
  | { type: 'resume'; order: Order }
  | null;

const STAGE_OPTIONS: OrderStage[] = [
  'RECEIVED',
  'DOCS_CHECKED',
  'SUBMITTED',
  'ISSUED',
  'DELIVERED',
  'ON_HOLD',
];

export function DashboardPage() {
  const { user } = useAuth();

  const [orders, setOrders] = useState<Order[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [priority, setPriority] = useState<PriorityOrder[]>([]);

  const [filters, setFilters] = useState<OrderFilters>({
    stage: '',
    risk: '',
    search: '',
  });

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [modalAction, setModalAction] = useState<ModalActionState>(null);
  const [modalSubmitting, setModalSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (activeFilters: OrderFilters): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const [ordersData, statsData, priorityData] = await Promise.all([
        ordersApi.list(activeFilters),
        ordersApi.getStats(),
        ordersApi.getPriority(),
      ]);
      setOrders(ordersData);
      setStats(statsData);
      setPriority(priorityData);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard(filters);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [filters, loadDashboard]);

  const handleModalConfirm = async (payload: {
    actorName: string;
    reason: string;
  }): Promise<void> => {
    if (!modalAction) return;
    setModalSubmitting(true);
    setModalError(null);

    try {
      if (modalAction.type === 'advance') {
        const updated = await ordersApi.advance(modalAction.order.id, {
          actorName: payload.actorName,
          reason: payload.reason || undefined,
        });
        setFeedback(`${updated.reference} moved to ${updated.stageLabel}.`);
      } else if (modalAction.type === 'hold') {
        const updated = await ordersApi.hold(modalAction.order.id, {
          actorName: payload.actorName,
          reason: payload.reason,
        });
        setFeedback(`${updated.reference} placed on hold.`);
      } else {
        const updated = await ordersApi.resume(modalAction.order.id, {
          actorName: payload.actorName,
          reason: payload.reason || undefined,
        });
        setFeedback(`${updated.reference} resumed to ${updated.stageLabel}.`);
      }

      setModalAction(null);
      await loadDashboard(filters);
    } catch (err) {
      setModalError(extractApiError(err));
    } finally {
      setModalSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Operations Dashboard"
      subtitle="Manage document orders, stage transitions, holds, and daily priorities."
      appToday={stats?.appToday}
    >
      {feedback && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Orders"
          value={stats?.totalOrders ?? 0}
          icon={ClipboardList}
          tone="blue"
        />
        <StatCard
          label="Open Orders"
          value={stats?.openOrders ?? 0}
          icon={FolderOpen}
          hint={stats?.onHoldOrders ? `${stats.onHoldOrders} on hold` : undefined}
        />
        <StatCard
          label="Late Orders"
          value={stats?.lateOrders ?? 0}
          icon={AlertCircle}
          tone="red"
        />
        <StatCard
          label="At-Risk Orders"
          value={stats?.atRiskOrders ?? 0}
          icon={AlertTriangle}
          tone="amber"
          hint="Due within 2 working days"
        />
        <StatCard
          label="Delivered"
          value={stats?.deliveredOrders ?? 0}
          icon={CheckCircle2}
          tone="green"
        />
      </section>

      {/* Filters */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={filters.search ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search by order reference, customer name, or email…"
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <select
            value={filters.stage ?? ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                stage: e.target.value as OrderStage | '',
              }))
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
            aria-label="Filter by stage"
          >
            <option value="">All stages</option>
            {STAGE_OPTIONS.map((stage) => (
              <option key={stage} value={stage}>
                {STAGE_LABELS[stage]}
              </option>
            ))}
          </select>

          <select
            value={filters.risk ?? ''}
            onChange={(e) =>
              setFilters((prev) => ({
                ...prev,
                risk: e.target.value as OrderFilters['risk'],
              }))
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:ring-1 focus:ring-slate-900 focus:outline-none"
            aria-label="Filter by risk status"
          >
            <option value="">All risk statuses</option>
            <option value="late">Late only</option>
            <option value="at_risk">At Risk only</option>
            <option value="on_track">On Track</option>
            <option value="delivered">Delivered</option>
          </select>

          <button
            type="button"
            onClick={() => setFilters({ stage: '', risk: '', search: '' })}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            Clear
          </button>

          <button
            type="button"
            onClick={() => void loadDashboard(filters)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </section>

      {/* Orders Table */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Orders ({orders.length})
          </h2>
          <p className="text-xs text-slate-500">All changes are logged with actor name &amp; timestamp.</p>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && orders.length === 0 ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading orders…</span>
          </div>
        ) : (
          <OrdersTable
            orders={orders}
            onAdvance={(order) => {
              setModalError(null);
              setModalAction({ type: 'advance', order });
            }}
            onHold={(order) => {
              setModalError(null);
              setModalAction({ type: 'hold', order });
            }}
            onResume={(order) => {
              setModalError(null);
              setModalAction({ type: 'resume', order });
            }}
          />
        )}
      </section>

      {/* Priority Queue */}
      <PriorityList items={priority} />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={modalAction !== null}
        title={
          modalAction?.type === 'advance'
            ? `Advance ${modalAction.order.reference}`
            : modalAction?.type === 'hold'
              ? `Put ${modalAction.order.reference} on hold`
              : modalAction?.type === 'resume'
                ? `Resume ${modalAction.order.reference}`
                : ''
        }
        description={
          modalAction?.type === 'advance' && modalAction.order.nextStage
            ? `Move from ${modalAction.order.stageLabel} to ${STAGE_LABELS[modalAction.order.nextStage]}.`
            : modalAction?.type === 'hold'
              ? 'Save the current stage and pause processing until resolved. A reason is required.'
              : modalAction?.type === 'resume' && modalAction.order.heldFrom
                ? `Restore order back to ${STAGE_LABELS[modalAction.order.heldFrom]} and clear the hold reason.`
                : ''
        }
        confirmLabel={
          modalAction?.type === 'advance'
            ? 'Advance stage'
            : modalAction?.type === 'hold'
              ? 'Confirm hold'
              : 'Resume order'
        }
        confirmTone={modalAction?.type === 'hold' ? 'amber' : 'primary'}
        defaultActorName={user?.username ?? ''}
        requireReason={modalAction?.type === 'hold'}
        showReasonField={modalAction !== null}
        reasonPlaceholder={
          modalAction?.type === 'hold'
            ? 'Explain why this order is being paused…'
            : 'Optional note for the audit timeline…'
        }
        isSubmitting={modalSubmitting}
        error={modalError}
        onConfirm={handleModalConfirm}
        onClose={() => {
          setModalAction(null);
          setModalError(null);
        }}
      />
    </DashboardLayout>
  );
}
