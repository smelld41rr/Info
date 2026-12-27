import { Terminal, LogOut, ShieldCheck } from 'lucide-react';
import type { Session } from '../types/api';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  online: boolean;
  demo: boolean;
  user: Session['user'];
  onHome: () => void;
  onSignOut: () => void;
}

export function Header({ online, demo, user, onHome, onSignOut }: Props) {
  return (
    <header className="border-b border-line bg-card">
      <div className="shell flex h-16 items-center gap-2 sm:gap-8">
        <button type="button" onClick={onHome} aria-label="Void Lookup home" className="flex items-center gap-2.5 rounded-lg">
          <span aria-hidden="true" className="size-[34px] rounded-md bg-accent text-on-accent grid place-items-center"><Terminal size={24} strokeWidth={3} /></span>
          <span className="font-mono text-lg sm:text-2xl font-bold tracking-tight whitespace-nowrap">Void <span className="text-accent">Lookup</span></span>
        </button>
        <div className="-mr-2.5 ml-auto flex items-center gap-1">
          {online && <span className="online"><i />{demo ? "Demo mode" : "System online"}</span>}
          <ThemeToggle />
          {user && (
            <div className="ml-2 flex items-center gap-1 border-l border-line pl-3 sm:pl-4">
              <ShieldCheck aria-hidden size={18} className="hidden text-success sm:block" />
              <div className="ml-1.5 hidden leading-tight sm:block">
                <p className="text-sm font-medium">{user.displayName}</p>
                <p className="text-xs text-muted">{user.canLookup ? 'Authorized session' : 'No lookup access'}</p>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-text sm:ml-2"
              >
                <LogOut aria-hidden size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
