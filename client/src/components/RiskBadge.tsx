import type { RiskStatus } from '../types';

interface RiskBadgeProps {
  status: RiskStatus;
}

const RISK_META: Record<RiskStatus, { label: string; className: string }> = {
  LATE: {
    label: 'Late',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
  AT_RISK: {
    label: 'At Risk',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  DELIVERED: {
    label: 'Delivered',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  ON_TRACK: {
    label: 'On Track',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

export function RiskBadge({ status }: RiskBadgeProps) {
  const meta = RISK_META[status];
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
