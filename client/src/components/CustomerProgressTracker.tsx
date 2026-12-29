import { Check, PauseCircle } from 'lucide-react';

interface CustomerProgressTrackerProps {
  currentStepIndex: number;
  isOnHold: boolean;
}

const STEPS = [
  'Received',
  'Docs Checked',
  'Submitted',
  'Issued',
  'Delivered',
] as const;

export function CustomerProgressTracker({
  currentStepIndex,
  isOnHold,
}: CustomerProgressTrackerProps) {
  return (
    <div className="w-full py-2">
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-5 sm:gap-2">
        {STEPS.map((label, index) => {
          const isCompleted = index < currentStepIndex || (index === 4 && currentStepIndex === 4);
          const isCurrent = index === currentStepIndex && currentStepIndex < 4;

          return (
            <li key={label} className="flex items-center gap-3 sm:flex-col sm:text-center">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  isCurrent && isOnHold
                    ? 'border-amber-500 bg-amber-50 text-amber-700'
                    : isCompleted
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : isCurrent
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-400'
                }`}
              >
                {isCurrent && isOnHold ? (
                  <PauseCircle className="h-4 w-4" />
                ) : isCompleted ? (
                  <Check className="h-4 w-4" />
                ) : (
                  index + 1
                )}
              </div>
              <div>
                <p
                  className={`text-xs font-semibold ${
                    isCurrent || isCompleted ? 'text-slate-900' : 'text-slate-400'
                  }`}
                >
                  {label}
                </p>
                {isCurrent && isOnHold && (
                  <p className="text-[11px] font-medium text-amber-700">On hold</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
