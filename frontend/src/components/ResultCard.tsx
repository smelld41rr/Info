import { AnimatePresence, m } from 'framer-motion';
import { ChevronDown, LockKeyhole, UserRound } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import type { Field, LookupRecord } from '../types/api';
import { AdditionalInformation } from './AdditionalInformation';
import { InformationField } from './InformationField';

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="grid gap-x-8 gap-y-3 border-t border-line px-5 py-4 sm:px-6 md:grid-cols-[180px_1fr]">
      <div>
        <h3 className="text-sm font-bold">{title}</h3>
        {note && <p className="mt-0.5 text-[13px] text-muted">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const Fields = ({ fields }: { fields: Field[] }) => (
  <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
    {fields.map((field) => (
      <InformationField key={field.key} field={field} wide={field.key === 'address'} />
    ))}
  </dl>
);

interface Props {
  record: LookupRecord;
  index: number;
  total: number;
  maskedNumber: string;
}

export function ResultCard({ record, index, total, maskedNumber }: Props) {
  const [open, setOpen] = useState(index === 0);
  const bodyId = useId();
  const name = record.title ?? 'Name not provided';
  const count = record.additional.length;
  return (
    <m.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: 'easeOut', delay: Math.min(index, 5) * 0.05 }}
      className="panel overflow-hidden"
    >
      <header className="flex items-center gap-4 px-5 py-4 sm:px-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
          <UserRound aria-hidden size={21} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg leading-snug font-bold wrap-anywhere">{name}</h2>
          <p className="font-mono text-[13px] text-muted">{maskedNumber}</p>
        </div>
        {total > 1 && (
          <>
            <span className="hidden text-sm whitespace-nowrap text-muted sm:block">Record {index + 1} of {total}</span>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={open ? bodyId : undefined}
              aria-label={`${open ? 'Collapse' : 'Expand'} record for ${name}`}
              onClick={() => setOpen(!open)}
              className="grid size-10 shrink-0 place-items-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-text"
            >
              <ChevronDown aria-hidden size={18} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
            </button>
          </>
        )}
      </header>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={bodyId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            {record.personal.length > 0 && <Section title="Personal"><Fields fields={record.personal} /></Section>}
            {record.telecom.length > 0 && <Section title="Telecom"><Fields fields={record.telecom} /></Section>}
            {record.address.length > 0 && <Section title="Address"><Fields fields={record.address} /></Section>}
            {record.identity && (
              <Section title="Identity">
                <p className="flex items-start gap-2 text-sm">
                  <LockKeyhole aria-hidden size={15} className="mt-0.5 shrink-0 text-muted" />
                  <span>
                    <span className="font-medium">{record.identity.label} on file.</span>{' '}
                    <span className="text-muted">The number is restricted and is not sent to your browser.</span>
                  </span>
                </p>
              </Section>
            )}
            {count > 0 && (
              <Section title="Additional Information" note={`${count} ${count === 1 ? 'field' : 'fields'}`}>
                <AdditionalInformation fields={record.additional} />
              </Section>
            )}
            {(record.missing.length > 0 || record.withheldCount > 0) && (
              <footer className="space-y-1 border-t border-line px-5 py-4 text-[13px] text-muted sm:px-6">
                {record.missing.length > 0 && <p>Not provided by the source: {record.missing.join(', ')}.</p>}
                {record.withheldCount > 0 && (
                  <p>
                    {record.withheldCount} {record.withheldCount === 1 ? 'field is' : 'fields are'} hidden by your organization’s access policy.
                  </p>
                )}
              </footer>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </m.article>
  );
}
