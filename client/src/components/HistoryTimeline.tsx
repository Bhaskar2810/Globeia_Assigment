import { Clock, User } from 'lucide-react';
import type { OrderHistoryEntry } from '../types';

interface HistoryTimelineProps {
  entries: OrderHistoryEntry[];
}

const ACTION_LABELS: Record<string, string> = {
  ORDER_CREATED: 'Order Created',
  STAGE_ADVANCED: 'Stage Advanced',
  PLACED_ON_HOLD: 'Placed On Hold',
  ORDER_RESUMED: 'Order Resumed',
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function HistoryTimeline({ entries }: HistoryTimelineProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Audit History</h3>
          <p className="text-xs text-slate-500">
            Immutable chronological log of every order event (cannot be edited or deleted).
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          {entries.length} {entries.length === 1 ? 'event' : 'events'}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">No history entries recorded yet.</p>
      ) : (
        <ol className="relative space-y-5 border-l border-slate-200 pl-6">
          {entries.map((entry) => (
            <li key={entry.id} className="relative">
              <span className="absolute -left-[29px] top-1 flex h-3 w-3 items-center justify-center rounded-full border-2 border-white bg-slate-900 ring-1 ring-slate-300" />
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {ACTION_LABELS[entry.action] ?? entry.action}
                  </p>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" />
                    {formatTimestamp(entry.createdAt)}
                  </span>
                </div>

                {(entry.previousStage || entry.newStage) && (
                  <p className="mt-1.5 font-mono text-xs text-slate-700">
                    {entry.previousStage ? `${entry.previousStage} → ` : ''}
                    {entry.newStage ?? ''}
                  </p>
                )}

                {entry.reason && (
                  <p className="mt-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700">
                    {entry.reason}
                  </p>
                )}

                <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
                  <User className="h-3 w-3" />
                  <span>Recorded by</span>
                  <span className="font-medium text-slate-700">{entry.actorName}</span>
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
