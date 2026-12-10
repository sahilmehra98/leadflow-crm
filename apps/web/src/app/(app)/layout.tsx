'use client';

import { CheckSquare, Columns3, LayoutDashboard, LogOut, Menu, Users, Building2, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { Logo } from '@/components/AuthShell';
import { Avatar, Spinner } from '@/components/ui';
import { useAuth } from '@/lib/auth';

const NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/pipeline', label: 'Pipeline', icon: Columns3 },
  { href: '/clients', label: 'Clients', icon: Building2 },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/team', label: 'Team', icon: Users },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, workspace, loading, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (loading || !user) return <Spinner label="Loading your workspace" />;

  const nav = (
    <nav className="flex flex-1 flex-col gap-1" aria-label="Main">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              active ? 'bg-white/12 text-white' : 'text-white/65 hover:bg-white/6 hover:text-white'
            }`}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const account = (
    <div className="flex items-center gap-3 border-t border-white/10 pt-4">
      <Avatar name={user.name} onDark />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs text-white/55">
          {user.role === 'ADMIN' ? 'Admin' : 'Member'}
        </p>
      </div>
      <button type="button" onClick={signOut} className="rounded-md p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Log out">
        <LogOut className="size-4" />
      </button>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen flex-col gap-8 bg-ink px-4 py-6 lg:flex">
        <div className="px-2">
          <Logo light />
          <p className="mt-1 truncate text-xs text-white/55">{workspace?.name}</p>
        </div>
        {nav}
        {account}
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
        <Logo light />
        <button type="button" onClick={() => setMenuOpen(true)} className="rounded-md p-2 text-white" aria-label="Open menu">
          <Menu className="size-5" />
        </button>
      </div>
      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col gap-8 bg-ink px-4 py-6">
            <div className="flex items-center justify-between px-2">
              <Logo light />
              <button type="button" onClick={() => setMenuOpen(false)} className="text-white/70" aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            {nav}
            {account}
          </aside>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}
