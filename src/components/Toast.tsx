import { Check } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export function Toast() {
  const { toastMessage } = useStore();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-dark-surface text-dark-on-surface border border-dark-outline-variant rounded-md shadow-sm max-w-sm"
    >
      <Check size={16} className="text-dark-primary shrink-0" aria-hidden="true" />
      <span className="font-body text-[13px] leading-5">{toastMessage}</span>
    </div>
  );
}
