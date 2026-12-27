import { CircleCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import type { LookupResponse } from '../types/api';

function Cell({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="bg-card px-5 py-3.5 sm:px-6">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 font-semibold">{children}</dd>
    </div>
  );
}

export function ResultSummary({ data }: { data: LookupResponse }) {
  return (
    <dl aria-label="Search summary" className="panel grid grid-cols-2 gap-px overflow-hidden !bg-line lg:grid-cols-4">
      <Cell label="Request status">
        <CircleCheck aria-hidden size={16} className="text-success" />
        Successful
      </Cell>
      <Cell label="Records found">{data.totalRecords}</Cell>
      <Cell label="Searched number">
        <span className="font-mono text-sm whitespace-nowrap">{data.query.maskedNumber}</span>
      </Cell>
      <Cell label="Response time">
        <span className="font-mono text-sm">{data.responseTimeMs} ms</span>
      </Cell>
    </dl>
  );
}
