import { Link } from 'react-router-dom';
import { ArrowRight, Eye, Pause, Play } from 'lucide-react';
import { STAGE_LABELS, type Order } from '../types';
import { RiskBadge } from './RiskBadge';
import { StageBadge } from './StageBadge';

interface OrdersTableProps {
  orders: Order[];
  onAdvance: (order: Order) => void;
  onHold: (order: Order) => void;
  onResume: (order: Order) => void;
}

export function OrdersTable({ orders, onAdvance, onHold, onResume }: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-900">No matching orders found</p>
        <p className="mt-1 text-sm text-slate-500">
          Try clearing your search or selecting a different stage or risk filter.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            <tr>
              <th className="px-4 py-3 whitespace-nowrap">Reference</th>
              <th className="px-4 py-3 whitespace-nowrap">Customer</th>
              <th className="px-4 py-3 whitespace-nowrap">Service</th>
              <th className="px-4 py-3 whitespace-nowrap">Stage</th>
              <th className="px-4 py-3 whitespace-nowrap">Received</th>
              <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
              <th className="px-4 py-3 whitespace-nowrap">Needed By</th>
              <th className="px-4 py-3 whitespace-nowrap">Risk</th>
              <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {orders.map((order) => (
              <tr
                key={order.id}
                className={`transition-colors hover:bg-slate-50/80 ${
                  order.stage === 'ON_HOLD' ? 'bg-purple-50/25' : ''
                }`}
              >
                <td className="px-4 py-3 whitespace-nowrap">
                  <Link
                    to={`/orders/${order.id}`}
                    className="font-mono text-xs font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                  >
                    {order.reference}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900 whitespace-nowrap">
                    {order.customerName}
                  </p>
                  <p className="text-xs text-slate-500 whitespace-nowrap">{order.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{order.serviceLabel}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <StageBadge stage={order.stage} />
                  {order.stage === 'ON_HOLD' && order.heldFrom && (
                    <p className="mt-0.5 text-[11px] text-purple-700">
                      from {STAGE_LABELS[order.heldFrom]}
                    </p>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                  {order.receivedOn}
                </td>
                <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                  {order.dueDate}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                  {order.neededBy ?? '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <RiskBadge status={order.riskStatus} />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <Link
                      to={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      title="View order details"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View</span>
                    </Link>

                    {order.nextStage && (
                      <button
                        type="button"
                        onClick={() => onAdvance(order)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800"
                        title={`Advance to ${STAGE_LABELS[order.nextStage]}`}
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                        <span>Advance</span>
                      </button>
                    )}

                    {order.canHold && (
                      <button
                        type="button"
                        onClick={() => onHold(order)}
                        className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        title="Put order on hold"
                      >
                        <Pause className="h-3.5 w-3.5" />
                        <span>Hold</span>
                      </button>
                    )}

                    {order.canResume && (
                      <button
                        type="button"
                        onClick={() => onResume(order)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                        title="Resume order"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Resume</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
