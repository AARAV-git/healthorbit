import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/format';

export function Loader({ full, label, className }: { full?: boolean; label?: string; className?: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-2 text-slate-500', full ? 'h-screen' : 'py-10', className)}>
      <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden />
      <span className="text-sm">{label ?? 'Loading...'}</span>
    </div>
  );
}

export function ErrorNote({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : 'Something went wrong.';
  return (
    <div role="alert" className="rounded-md border border-danger-100 bg-danger-50 px-4 py-3 text-sm text-danger-700">
      {message}
      {onRetry && <button onClick={onRetry} className="ml-2 font-medium underline">Retry</button>}
    </div>
  );
}
