import { AnimatePresence, m } from 'framer-motion';
import { Check, CircleAlert } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type Tone = 'success' | 'error';
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((message: string, tone: Tone = 'success') => {
    clearTimeout(timer.current);
    setToast({ id: Date.now(), message, tone });
    timer.current = setTimeout(() => setToast(null), 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
        <AnimatePresence mode="wait">
          {toast && (
            <m.div
              key={toast.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="flex items-center gap-2 rounded-lg border border-line bg-card px-4 py-2.5 text-sm font-medium shadow-float"
            >
              {toast.tone === 'success' ? (
                <Check aria-hidden size={16} className="text-success" />
              ) : (
                <CircleAlert aria-hidden size={16} className="text-danger" />
              )}
              {toast.message}
            </m.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext>
  );
}
