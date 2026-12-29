import { ArrowRight, Pause, Play, AlertTriangle } from 'lucide-react';
import { STAGE_LABELS, type Order } from '../types';
import { RiskBadge } from './RiskBadge';
import { StageBadge } from './StageBadge';

interface OrderDetailsPanelProps {
  order: Order;
  onAdvance: () => void;
  onHold: () => void;
  onResume: () => void;
}

export function OrderDetailsPanel({ order, onAdvance, onHold, onResume }: OrderDetailsPanelProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-mono text-lg font-semibold text-slate-900">{order.reference}</h2>
            <StageBadge stage={order.stage} />
            <RiskBadge status={order.riskStatus} />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            {order.customerName} · <span className="text-slate-500">{order.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {order.nextStage && (
            <button
              type="button"
              onClick={onAdvance}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              <ArrowRight className="h-4 w-4" />
              <span>Move to {STAGE_LABELS[order.nextStage]}</span>
            </button>
          )}
          {order.canHold && (
            <button
              type="button"
              onClick={onHold}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-800 hover:bg-amber-100"
            >
              <Pause className="h-4 w-4" />
              <span>Put on Hold</span>
            </button>
          )}
          {order.canResume && (
            <button
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
            >
              <Play className="h-4 w-4" />
              <span>
                Resume{order.heldFrom ? ` to ${STAGE_LABELS[order.heldFrom]}` : ''}
              </span>
            </button>
          )}
        </div>
      </div>

      {order.stage === 'ON_HOLD' && (
        <div className="mx-6 mt-5 flex items-start gap-3 rounded-lg border border-purple-200 bg-purple-50 p-4 text-sm text-purple-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-purple-700" />
          <div>
            <p className="font-semibold">
              Order is currently on hold
              {order.heldFrom ? ` (held from ${STAGE_LABELS[order.heldFrom]})` : ''}
            </p>
            <p className="mt-0.5 text-purple-800">
              Reason: {order.holdReason ?? 'No hold reason provided'}
            </p>
          </div>
        </div>
      )}

      <dl className="grid grid-cols-1 gap-5 px-6 py-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Service</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-900">{order.serviceLabel}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Received On</dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{order.receivedOn}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Due Date</dt>
          <dd className="mt-1 font-mono text-sm font-semibold text-slate-900">{order.dueDate}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">Needed By</dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{order.neededBy ?? 'Not set'}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            In Stage Since
          </dt>
          <dd className="mt-1 font-mono text-sm text-slate-900">{order.stageSince}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Working Days Waiting
          </dt>
          <dd className="mt-1 text-sm font-medium text-slate-900">
            {order.waitingWorkingDays} working {order.waitingWorkingDays === 1 ? 'day' : 'days'}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            Days Until Due
          </dt>
          <dd className="mt-1 text-sm font-medium text-slate-900">
            {order.stage === 'DELIVERED'
              ? 'Completed'
              : order.daysUntilDue < 0
                ? `${Math.abs(order.daysUntilDue)} working days overdue`
                : order.daysUntilDue === 0
                  ? 'Due today'
                  : `${order.daysUntilDue} working days remaining`}
          </dd>
        </div>
      </dl>
    </div>
  );
}
