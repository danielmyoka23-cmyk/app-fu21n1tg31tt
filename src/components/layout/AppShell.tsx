import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Home,
  LogOut,
  MessageCircle,
  Moon,
  Search,
  Settings,
  ShieldCheck,
  Sun,
  User as UserIcon,
  Clapperboard,
  Trophy,
  Plus,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/db/supabase';
import { UserAvatar } from '@/components/user/UserAvatar';
import { OfflineBanner } from '@/components/layout/OfflineBanner';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/competitions', label: 'Compete', icon: Trophy },
  { to: '/create', label: 'Create', icon: Plus, primary: true },
  { to: '/messages', label: 'Messages', icon: MessageCircle },
  { to: '/profile', label: 'Profile', icon: UserIcon },
];

export const APP_ICON_URL = 'https://miaoda-conversation-file.s3cdn.medo.dev/user-fu1zky7fqsxs/app-fu21n1tg31tt/20261219/file_000000007260821188f972860c897d55.png';

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary">
        <img decoding="async" src={APP_ICON_URL} alt="MY CHUO" className="h-full w-full object-cover" />
      </span>
      {!compact ? (
        <span className="flex flex-col leading-none">
          <span className="font-serif text-lg font-bold tracking-tight text-foreground">MY CHUO</span>
          <span className="ed-meta mt-1">Student network</span>
        </span>
      ) : null}
    </Link>
  );
}

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const isDark = theme === 'dark';
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="h-11 w-11"
    >
      {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, signOut, isOwner } = useAuth();
  const location = useLocation();
  const isChatRoom = /^\/messages\/[^/]+$/.test(location.pathname);
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const { resolvedTheme } = useTheme();

  // Keep the Android status bar painted with the same colour as the header.
  useEffect(() => {
    const color = resolvedTheme === 'dark' ? '#151a23' : '#ffffff';
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute('content', color));
  }, [resolvedTheme]);

  useEffect(() => {
    if (!profile) return;
    let active = true;

    const load = async () => {
      const { count } = await supabase
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', profile.id)
        .eq('is_read', false);
      if (active) setUnread(count ?? 0);
    };

    load();
    const channel = supabase
      .channel(`notif-badge-${profile.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        () => load(),
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="px-5 py-5">
          <BrandMark />
        </div>
        <div className="sig-masthead-rule mx-5" />
        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-secondary text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </NavLink>
          ))}
          <NavLink
            to="/search"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Search className="h-5 w-5 shrink-0" strokeWidth={3.5} />
            Search
          </NavLink>
          <NavLink
            to="/stories"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Clapperboard className="h-5 w-5" />
            Stories
          </NavLink>
          <NavLink
            to="/notifications"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Bell className="h-5 w-5" />
            Notifications
            {unread > 0 ? (
              <span className="ml-auto rounded-full bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                {unread > 99 ? '99+' : unread}
              </span>
            ) : null}
          </NavLink>
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )
            }
          >
            <Settings className="h-5 w-5" />
            Settings
          </NavLink>
          {isOwner ? (
            <NavLink
              to="/admin"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ShieldCheck className="h-5 w-5" />
              Owner panel
            </NavLink>
          ) : null}
        </nav>
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <UserAvatar src={profile?.avatar_url} name={profile?.username} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">@{profile?.username}</p>
              <p className="truncate text-xs text-muted-foreground">{profile?.college?.short_name ?? 'MY CHUO'}</p>
            </div>
            <Button variant="ghost" size="icon" aria-label="Sign out" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
          <OfflineBanner />
          <div className="flex h-14 items-center justify-between px-4">
            <BrandMark compact />
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Search"
                className="h-11 w-11 rounded-full bg-primary/5 text-foreground transition-transform duration-150 hover:bg-primary/10 active:scale-95"
                asChild
              >
                <Link to="/search">
                  <Search className="h-5 w-5" strokeWidth={3.5} />
                </Link>
              </Button>
              <ThemeToggle />
              <Button variant="ghost" size="icon" aria-label="Notifications" className="h-11 w-11" asChild>
                <Link to="/notifications" className="relative">
                  <span className="relative inline-flex">
                    <Bell className="h-5 w-5" />
                    {unread > 0 ? (
                      <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground ring-2 ring-background">
                        {unread > 99 ? '99+' : unread}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Account menu"
                    className="flex h-11 w-11 items-center justify-center rounded-full"
                  >
                    <UserAvatar src={profile?.avatar_url} name={profile?.username} size={30} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel>@{profile?.username}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate('/profile')}>
                    <UserIcon className="mr-2 h-4 w-4" /> My profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate('/settings')}>
                    <Settings className="mr-2 h-4 w-4" /> Settings
                  </DropdownMenuItem>
                  {isOwner ? (
                    <DropdownMenuItem onClick={() => navigate('/admin')}>
                      <ShieldCheck className="mr-2 h-4 w-4" /> Owner panel
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        <main
          className={cn(
            'min-w-0 flex-1',
            isChatRoom ? 'pb-0' : 'pb-[calc(5rem_+_env(safe-area-inset-bottom))] md:pb-0',
          )}
        >
          {children}
        </main>

        {!isChatRoom ? (
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          <div className="mx-auto flex w-full max-w-lg items-stretch px-2">
            {NAV_ITEMS.map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to);

              if (item.primary) {
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    aria-label={item.label}
                    className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1.5"
                  >
                    <span
                      className={cn(
                        'flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm transition-transform duration-200 active:scale-95',
                        active && 'ring-2 ring-primary/30',
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="text-[10px] font-semibold text-primary">{item.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    'flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 py-1.5 text-[10px] font-medium transition-colors duration-200',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  <item.icon
                    className={cn(
                      'h-[22px] w-[22px] transition-transform duration-200',
                      active && 'scale-105 stroke-[2.4]',
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
        ) : null}
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
  icon: Icon,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="border-b border-border bg-card">
      <div className="mx-auto flex w-full max-w-2xl items-center gap-3 px-4 py-4">
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
            <Icon className="h-5 w-5" />
          </span>
        ) : null}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-foreground md:text-xl">{title}</h1>
          {subtitle ? <p className="truncate text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
}

export function DiscoverLink() {
  return (
    <Link
      to="/search"
      className="flex items-center gap-2 text-sm font-medium text-primary hover:underline"
    >
      <Compass className="h-4 w-4" /> Discover
    </Link>
  );
}
