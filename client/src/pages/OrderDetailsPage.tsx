import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ConfirmationModal } from '../components/ConfirmationModal';
import { HistoryTimeline } from '../components/HistoryTimeline';
import { OrderDetailsPanel } from '../components/OrderDetailsPanel';
import { useAuth } from '../context/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { extractApiError, ordersApi } from '../services/api';
import { STAGE_LABELS, type Order, type OrderHistoryEntry } from '../types';

type DetailModalAction = 'advance' | 'hold' | 'resume' | null;

export function OrderDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const [order, setOrder] = useState<Order | null>(null);
  const [history, setHistory] = useState<OrderHistoryEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [modalAction, setModalAction] = useState<DetailModalAction>(null);
  const [modalSubmitting, setModalSubmitting] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const loadOrder = useCallback(async (): Promise<void> => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [orderData, historyData] = await Promise.all([
        ordersApi.getById(id),
        ordersApi.getHistory(id),
      ]);
      setOrder(orderData);
      setHistory(historyData);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleConfirm = async (payload: {
    actorName: string;
    reason: string;
  }): Promise<void> => {
    if (!order || !modalAction) return;
    setModalSubmitting(true);
    setModalError(null);
    try {
      if (modalAction === 'advance') {
        await ordersApi.advance(order.id, {
          actorName: payload.actorName,
          reason: payload.reason || undefined,
        });
      } else if (modalAction === 'hold') {
        await ordersApi.hold(order.id, {
          actorName: payload.actorName,
          reason: payload.reason,
        });
      } else {
        await ordersApi.resume(order.id, {
          actorName: payload.actorName,
          reason: payload.reason || undefined,
        });
      }
      setModalAction(null);
      await loadOrder();
    } catch (err) {
      setModalError(extractApiError(err));
    } finally {
      setModalSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title={order ? `Order ${order.reference}` : 'Order Details'}
      subtitle="Full operational overview and chronological audit history."
    >
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to dashboard</span>
      </Link>

      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading order details…</span>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && order && (
        <>
          <OrderDetailsPanel
            order={order}
            onAdvance={() => {
              setModalError(null);
              setModalAction('advance');
            }}
            onHold={() => {
              setModalError(null);
              setModalAction('hold');
            }}
            onResume={() => {
              setModalError(null);
              setModalAction('resume');
            }}
          />

          <HistoryTimeline entries={history} />

          <ConfirmationModal
            isOpen={modalAction !== null}
            title={
              modalAction === 'advance'
                ? `Advance ${order.reference}`
                : modalAction === 'hold'
                  ? `Put ${order.reference} on hold`
                  : `Resume ${order.reference}`
            }
            description={
              modalAction === 'advance' && order.nextStage
                ? `Move from ${order.stageLabel} to ${STAGE_LABELS[order.nextStage]}.`
                : modalAction === 'hold'
                  ? 'A hold reason is mandatory and will be recorded in the audit log.'
                  : order.heldFrom
                    ? `Restore to ${STAGE_LABELS[order.heldFrom]} and clear the hold reason.`
                    : ''
            }
            confirmLabel={
              modalAction === 'advance'
                ? 'Advance stage'
                : modalAction === 'hold'
                  ? 'Confirm hold'
                  : 'Resume order'
            }
            confirmTone={modalAction === 'hold' ? 'amber' : 'primary'}
            defaultActorName={user?.username ?? ''}
            requireReason={modalAction === 'hold'}
            showReasonField={modalAction !== null}
            isSubmitting={modalSubmitting}
            error={modalError}
            onConfirm={handleConfirm}
            onClose={() => {
              setModalAction(null);
              setModalError(null);
            }}
          />
        </>
      )}
    </DashboardLayout>
  );
}
