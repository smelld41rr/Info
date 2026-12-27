import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  icon: LucideIcon;
  title: string;
  tone?: 'neutral' | 'error';
  children?: ReactNode;
}

/** Shared by the initial, no-results and error states. */
export function EmptyState({ icon: Icon, title, tone = 'neutral', children }: Props) {
  return (
    <section role={tone === 'error' ? 'alert' : undefined} className="panel px-5 py-10 sm:px-10">
      <Icon aria-hidden size={24} className={tone === 'error' ? 'text-danger' : 'text-accent'} />
      <h2 className="mt-3 text-lg font-bold">{title}</h2>
      <div className="mt-1 max-w-[62ch] text-muted">{children}</div>
    </section>
  );
}
