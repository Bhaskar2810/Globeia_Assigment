import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import type { PriorityOrder } from '../types';
import { RiskBadge } from './RiskBadge';

interface PriorityListProps {
  items: PriorityOrder[];
}

export function PriorityList({ items }: PriorityListProps) {
  return (
    <section
      id="priority-queue"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-6 py-4">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Top 10 Recommended Orders (Priority Queue)
            </h2>
            <p className="text-xs text-slate-500">
              Transparent heuristic score: Late (+100) · At Risk (+60) · Needed ≤2d (+30) / ≤5d
              (+15) · Waiting (+1/day, cap +20). Excludes Delivered &amp; On Hold orders.
            </p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-6 py-10 text-center text-sm text-slate-500">
          No open actionable orders right now.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Rank</th>
                <th className="px-4 py-3 whitespace-nowrap">Reference</th>
                <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                <th className="px-4 py-3 whitespace-nowrap">Service</th>
                <th className="px-4 py-3 whitespace-nowrap">Due Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Risk</th>
                <th className="px-4 py-3 whitespace-nowrap">Score</th>
                <th className="px-4 py-3">Why Recommended</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <tr key={item.orderId} className="hover:bg-slate-50/80">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">
                      {item.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link
                      to={`/orders/${item.orderId}`}
                      className="font-mono text-xs font-semibold text-slate-900 hover:text-blue-700 hover:underline"
                    >
                      {item.reference}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                    {item.customerName}
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                    {item.serviceLabel}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                    {item.dueDate}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <RiskBadge status={item.riskStatus} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                      {item.score}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600">{item.explanation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
