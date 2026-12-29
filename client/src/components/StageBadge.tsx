import { PauseCircle } from 'lucide-react';
import { STAGE_LABELS, type OrderStage } from '../types';

interface StageBadgeProps {
  stage: OrderStage;
}

const STAGE_STYLES: Record<OrderStage, string> = {
  RECEIVED: 'bg-slate-100 text-slate-700 border-slate-200',
  DOCS_CHECKED: 'bg-blue-50 text-blue-700 border-blue-200',
  SUBMITTED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ISSUED: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ON_HOLD: 'bg-purple-50 text-purple-800 border-purple-200',
};

export function StageBadge({ stage }: StageBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STAGE_STYLES[stage]}`}
    >
      {stage === 'ON_HOLD' && <PauseCircle className="h-3 w-3" />}
      {STAGE_LABELS[stage]}
    </span>
  );
}
