import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (toast) {
      const t = setTimeout(onClose, 3200);
      return () => clearTimeout(t);
    }
  }, [toast, onClose]);
  if (!toast) return null;
  const good = toast.type !== 'error';
  return (
    <div className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xl">
      <span className={good ? 'text-emerald-500' : 'text-rose-500'}>
        {good ? <CheckCircle2 /> : <AlertCircle />}
      </span>
      <p className="flex-1 text-sm font-semibold text-navy">{toast.message}</p>
      <button onClick={onClose} aria-label="Close">
        <X size={16} />
      </button>
    </div>
  );
}
