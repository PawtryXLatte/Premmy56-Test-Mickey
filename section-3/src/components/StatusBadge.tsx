import type { TaskStatus } from '@/lib/types';

const STYLE: Record<TaskStatus, string> = {
  'To Do':       'bg-slate-100 text-slate-700 ring-slate-200',
  'In Progress': 'bg-amber-50 text-amber-800 ring-amber-200',
  'Done':        'bg-emerald-50 text-emerald-800 ring-emerald-200'
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLE[status]}`}>
      {status}
    </span>
  );
}
