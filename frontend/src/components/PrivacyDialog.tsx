import { X } from 'lucide-react';
import { useId, useRef } from 'react';
import type { Session } from '../types/api';

const disclaimer = [
  ['Educational use only', 'Void Lookup is designed to teach how phone number searches work. Use the fictional examples for practice. Only search numbers you have permission to check.'],
  ['Prohibited use', 'Do not use this tool to investigate someone without permission, harass or track anyone, commit fraud, bypass access controls, or collect, publish or sell personal information.'],
  ['Your responsibility', 'You are responsible for your searches and for how you use or share results. You must follow applicable laws. The developers do not authorize illegal use and disclaim liability for harm caused by user misuse to the extent permitted by law.'],
  ['Accuracy', 'Demo records are fictional. Other results may be incomplete or inaccurate. Never rely on a lookup to verify identity or make decisions about a person.'],
];

export function PrivacyDialog({ session }: { session: Session | null }) {
  const privacy = [
    ['Searches', 'When you search, your browser sends the country code and phone number to the Void Lookup server. The server uses them to find records and limit repeated requests.'],
    ['Data source', session?.demo
      ? 'This demo searches fictional records on the server. It does not send your number to an external lookup provider. Use the sample numbers instead of personal numbers.'
      : 'In demo mode, searches use fictional records. In live mode, the server sends the number to Dimpiiix in a request URL. The provider may log that URL and has its own data practices.'],
    ['Access and logs', 'The server logs the time, request ID, outcome, result count on success, and a coded version of the number. It uses an account ID or a visitor code derived from your IP address. The audit log excludes the full number and record contents. Log retention depends on the server host.'],
    ['Browser storage', 'Your browser saves the theme setting. If you sign in, a cookie keeps your session active. The app clears displayed results on reload.'],
    ['Privacy questions', 'Contact the operator of this site about access, corrections or deletion. Do not post phone numbers or search results in public issues.'],
  ];
  return (
    <div className="flex items-center gap-5">
      <PolicyDialog label="Privacy Policy" sections={privacy} />
      <PolicyDialog label="Disclaimer" sections={disclaimer} />
    </div>
  );
}

function PolicyDialog({ label, sections }: { label: string; sections: string[][] }) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()} className="rounded py-1 font-medium underline underline-offset-3 hover:text-text">
        {label}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={id}
        onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
        className="m-auto max-h-[85dvh] w-[calc(100%-32px)] max-w-xl overflow-y-auto rounded-card border border-line bg-card text-text shadow-float backdrop:bg-black/45"
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <h2 id={id} className="text-xl font-bold">{label}</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mt-1.5 -mr-2 grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:text-text">
              <X aria-hidden size={18} />
            </button>
          </div>
          <dl className="mt-4 space-y-4 text-sm">
            {sections.map(([title, text]) => (
              <div key={title}>
                <dt className="font-semibold text-accent">{title}</dt>
                <dd className="mt-1 leading-relaxed text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </dialog>
    </>
  );
}
