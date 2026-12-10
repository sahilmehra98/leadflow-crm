import { ReactNode } from 'react';
import { STAGES } from '@/lib/format';

/** Split layout for login/register: form on the left, product framing on the right. */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-20">
        <div className="mx-auto w-full max-w-sm">
          <Logo />
          <div className="mt-10">{children}</div>
        </div>
      </section>

      <aside className="relative hidden overflow-hidden bg-ink px-16 py-20 text-white lg:flex lg:flex-col lg:justify-center">
        <p className="font-display text-4xl leading-tight font-semibold tracking-tight">
          Every client, every deal and every follow-up, in the order they need you.
        </p>
        <p className="mt-5 max-w-md text-white/70">
          Leadflow is a small CRM for agencies: track clients, drag deals through your pipeline and
          keep your team on top of the next step.
        </p>
        {/* The stage ramp, as it appears on the pipeline board */}
        <div className="mt-14 flex max-w-md flex-col gap-2" aria-hidden>
          {STAGES.slice(0, 5).map((s, i) => (
            <div key={s.id} className="flex items-center gap-3">
              <span
                className="h-2.5 rounded-full"
                style={{ background: s.color, width: `${100 - i * 15}%` }}
              />
              <span className="text-xs text-white/60">{s.label}</span>
            </div>
          ))}
        </div>
      </aside>
    </main>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${light ? 'text-white' : 'text-ink'}`}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
        <rect x="2" y="4" width="20" height="4" rx="2" fill="var(--color-stage-qualified)" />
        <rect x="2" y="10" width="15" height="4" rx="2" fill="var(--color-stage-negotiation)" />
        <rect x="2" y="16" width="9" height="4" rx="2" fill="var(--color-stage-won)" />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight">Leadflow</span>
    </span>
  );
}
