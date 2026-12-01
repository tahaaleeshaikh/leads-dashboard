import { Bell, CheckCircle2, FileText, LayoutDashboard, ListChecks, LogOut, Menu, Monitor, Moon, Radar, Search, Settings as SettingsIcon, Sun, Users, XCircle } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown';
import { Input } from '@/components/ui/input';
import { useAuditStream } from '@/hooks/useAuditStream';
import { useAuth } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { useShortcuts } from '@/hooks/useShortcuts';
import { useThemeEffects } from '@/hooks/useTheme';
import { timeAgo } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useUi, type Theme } from '@/store/ui';

const NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, hint: 'G D' },
  { to: '/finder', label: 'Lead Finder', icon: Radar, hint: 'G F' },
  { to: '/leads', label: 'Leads', icon: Users, hint: 'G L' },
  { to: '/audits', label: 'Audits', icon: ListChecks, hint: 'G A' },
  { to: '/reports', label: 'Reports', icon: FileText, hint: 'G R' },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, hint: 'G S' },
];

function Brand() {
  const { data } = useSettings();
  return (
    <Link to="/dashboard" className="flex min-h-11 items-center gap-2 rounded-md px-2 font-semibold">
      <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-foreground">
        <Search className="size-4" aria-hidden />
      </span>
      <span className="truncate text-base">{data?.agencyName ? data.agencyName : 'LeadScope'}</span>
    </Link>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon, hint }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium sm:min-h-9',
              isActive ? 'bg-brand-soft text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )
          }
        >
          <Icon className="size-4" aria-hidden />
          <span className="flex-1">{label}</span>
          <kbd className="hidden text-xs text-muted-foreground lg:inline">{hint}</kbd>
        </NavLink>
      ))}
    </nav>
  );
}

function StreamIndicator() {
  const status = useUi((s) => s.streamStatus);
  const label = status === 'live' ? 'Live updates on' : status === 'polling' ? 'Refreshing every 3 s' : 'Connecting...';
  return (
    <p className="flex items-center gap-2 px-3 text-xs text-muted-foreground" role="status">
      <span aria-hidden className={cn('size-2 rounded-full', status === 'live' ? 'bg-success' : status === 'polling' ? 'bg-warning' : 'bg-muted-foreground')} />
      {label}
    </p>
  );
}

function GlobalSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/leads?q=${encodeURIComponent(term)}` : '/leads');
  };
  return (
    <form role="search" onSubmit={submit} className="relative min-w-0 flex-1 sm:max-w-md">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input id="global-search" type="search" aria-label="Search leads" placeholder="Search leads" className="pl-10 sm:pr-24" value={q} onChange={(e) => setQ(e.target.value)} />
      <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 text-xs text-muted-foreground sm:inline">press /</kbd>
    </form>
  );
}

function Notifications() {
  const notifications = useUi((s) => s.notifications);
  const markAllRead = useUi((s) => s.markAllRead);
  const clear = useUi((s) => s.clearNotifications);
  const navigate = useNavigate();
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <DropdownMenu onOpenChange={(open) => !open && markAllRead()}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'} className="relative">
          <Bell className="size-4" aria-hidden />
          {unread > 0 && <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-brand text-xs text-brand-foreground">{unread > 9 ? '9+' : unread}</span>}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-80">
        <DropdownMenuLabel>Notifications</DropdownMenuLabel>
        {notifications.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">Nothing yet. Finished and failed audits appear here.</p>
        ) : (
          <>
            {notifications.slice(0, 8).map((n) => (
              <DropdownMenuItem key={n.id} onSelect={() => navigate(`/leads/${n.leadId}`)}>
                {n.kind === 'success' ? <CheckCircle2 className="size-4 shrink-0 text-success" aria-hidden /> : <XCircle className="size-4 shrink-0 text-critical" aria-hidden />}
                <span className="flex min-w-0 flex-col">
                  <span className="truncate">{n.title}</span>
                  <span className="text-xs text-muted-foreground">{timeAgo(new Date(n.at))}</span>
                </span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={clear}>Clear all</DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function ThemeMenu() {
  const theme = useUi((s) => s.theme);
  const setTheme = useUi((s) => s.setTheme);
  const Icon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Monitor;
  const items: { value: Theme; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Change theme">
          <Icon className="size-4" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {items.map(({ value, label, icon: I }) => (
          <DropdownMenuItem key={value} onSelect={() => setTheme(value)} aria-current={theme === value}>
            <I className="size-4" aria-hidden />
            {label}
            {theme === value && <span className="ml-auto text-xs text-muted-foreground">Selected</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const initials = (user?.name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Account menu">
          <span className="flex size-8 items-center justify-center rounded-full bg-brand text-xs font-semibold text-brand-foreground">{initials}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => navigate('/settings')}>
          <SettingsIcon className="size-4" aria-hidden />
          Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            void logout().then(() => navigate('/login'));
          }}
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useAuditStream();
  useShortcuts();
  useThemeEffects();

  return (
    <div className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-surface-strong focus:px-3 focus:py-2">
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col gap-4 border-r glass p-3 md:flex">
        <Brand />
        <NavLinks />
        <div className="mt-auto">
          <StreamIndicator />
        </div>
      </aside>

      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b glass px-4">
          <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu" onClick={() => setMenuOpen(true)}>
              <Menu className="size-4" aria-hidden />
            </Button>
            <DialogContent title="Menu" side="left">
              <Brand />
              <NavLinks onNavigate={() => setMenuOpen(false)} />
              <div className="mt-auto">
                <StreamIndicator />
              </div>
            </DialogContent>
          </Dialog>
          <GlobalSearch />
          <div className="ml-auto flex items-center">
            <Notifications />
            <ThemeMenu />
            <UserMenu />
          </div>
        </header>

        <main id="main" key={location.pathname} className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 sm:p-6" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
