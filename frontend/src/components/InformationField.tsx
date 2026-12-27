import { Check, Copy, LockKeyhole } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Field } from '../types/api';
import { useToast } from './Toast';

function CopyButton({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const toast = useToast();
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast(`${label} copied`);
    } catch {
      toast('Your browser blocked copying', 'error');
    }
  };
  const Icon = copied ? Check : Copy;
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      title={`Copy ${label}`}
      className="-my-1.5 -ml-1.5 grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-bg hover:text-accent"
    >
      <Icon aria-hidden size={15} className={copied ? 'text-success' : ''} />
    </button>
  );
}

export function InformationField({ field, wide = false }: { field: Field; wide?: boolean }) {
  return (
    <div className={`min-w-0 ${wide ? 'sm:col-span-2' : ''}`}>
      <dt className="text-[13px] text-muted">{field.label}</dt>
      <dd className="mt-0.5 flex min-h-6 items-center gap-1.5">
        <span className={`min-w-0 font-medium wrap-anywhere ${field.technical ? 'font-mono text-sm' : ''}`}>{field.value}</span>
        {field.copyable && <CopyButton label={field.label} value={field.value} />}
        {field.masked && (
          <span title="Masked for privacy" className="shrink-0 text-muted">
            <LockKeyhole aria-hidden size={13} />
            <span className="sr-only">Masked for privacy</span>
          </span>
        )}
      </dd>
    </div>
  );
}
