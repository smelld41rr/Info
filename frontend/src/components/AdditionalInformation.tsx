import { AnimatePresence, m } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';
import type { ExtraField, ExtraValue } from '../types/api';

const PREVIEW_COUNT = 3;

function Value({ value }: { value: ExtraValue }) {
  switch (value.type) {
    case 'boolean':
      return value.value ? 'Yes' : 'No';
    case 'number':
      return <span className="font-mono text-sm">{value.value}</span>;
    case 'text':
      return <span className={/^(?=.*\d)[\w:.+-]+$/.test(value.value) ? 'font-mono text-sm' : ''}>{value.value}</span>;
    case 'list':
      if (value.items.every((item) => item.type !== 'group' && item.type !== 'list')) {
        return value.items.map((item) => String('value' in item ? item.value : '')).join(', ');
      }
      return (
        <ul className="space-y-2">
          {value.items.map((item, i) => (
            <li key={i}><Value value={item} /></li>
          ))}
        </ul>
      );
    case 'group':
      return (
        <dl className="mt-1 grid gap-x-6 gap-y-3 border-l-2 border-line pl-4 sm:grid-cols-3">
          {value.fields.map((field) => (
            <div key={field.key} className={`min-w-0 ${field.value.type === 'group' ? 'sm:col-span-3' : ''}`}>
              <dt className="text-[13px] font-normal text-muted">{field.label}</dt>
              <dd className="wrap-anywhere"><Value value={field.value} /></dd>
            </div>
          ))}
        </dl>
      );
  }
}

const isWide = (value: ExtraValue): boolean =>
  value.type === 'group' || (value.type === 'list' && value.items.some((i) => i.type === 'group'));

function Cards({ fields }: { fields: ExtraField[] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map((field) => (
        <div key={field.key} className={`min-w-0 rounded-lg border border-line px-3.5 py-2.5 ${isWide(field.value) ? 'sm:col-span-2 lg:col-span-3' : ''}`}>
          <dt className="text-[13px] text-muted">{field.label}</dt>
          <dd className="mt-0.5 font-medium wrap-anywhere"><Value value={field.value} /></dd>
        </div>
      ))}
    </dl>
  );
}

/** Renders whatever the server approved. New approved fields need no change here. */
export function AdditionalInformation({ fields }: { fields: ExtraField[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (fields.length === 0) return null;
  // Compact fields first so the preview row is always complete.
  const ordered = [...fields].sort((a, b) => Number(isWide(a.value)) - Number(isWide(b.value)));
  const rest = ordered.slice(PREVIEW_COUNT);
  return (
    <div>
      <Cards fields={ordered.slice(0, PREVIEW_COUNT)} />
      {rest.length > 0 && (
        <>
          <AnimatePresence initial={false}>
            {open && (
              <m.div
                id={id}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="overflow-hidden"
              >
                <div className="pt-3"><Cards fields={rest} /></div>
              </m.div>
            )}
          </AnimatePresence>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            onClick={() => setOpen(!open)}
            className="mt-2 -ml-2 flex h-9 items-center gap-1.5 rounded-md px-2 text-sm font-semibold text-accent hover:text-accent-hover"
          >
            {open ? 'Show less' : `Show ${rest.length} more`}
            <ChevronDown aria-hidden size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
          </button>
        </>
      )}
    </div>
  );
}
