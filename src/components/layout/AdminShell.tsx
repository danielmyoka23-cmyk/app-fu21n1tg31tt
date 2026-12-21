import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Flag,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Presentation,
  MessageSquare,
  Moon,
  ScrollText,
  Settings,
  ShieldCheck,
  Sun,
  Users,
  BadgeCheck,
  Layers,
  Home,
  Trophy,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { ADMIN_LOCK_EVENT } from '@/components/admin/AdminGate';
import { UserAvatar } from '@/components/user/UserAvatar';
import { Button } from '@/components/ui/button';

const ADMIN_NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/colleges', label: 'Institutions', icon: Building2 },
  { to: '/admin/content', label: 'Content', icon: Layers },
  { to: '/admin/verification', label: 'Verification', icon: BadgeCheck },
  { to: '/admin/reports', label: 'Reports', icon: Flag },
  { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { to: '/admin/advertisements', label: 'Advertisement', icon: Presentation },
  { to: '/admin/competitions', label: 'Competition', icon: Trophy },
  { to: '/admin/messaging', label: 'Messaging', icon: MessageSquare },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/logs', label: 'Activity logs', icon: ScrollText },
  { to: '/admin/settings', label: 'Platform settings', icon: Settings },
];

export function AdminShell({
  children,
  title,
  description,
  action,
}: {
  children: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  const { profile, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          'hidden shrink-0 flex-col border-r border-border bg-sidebar transition-all duration-200 md:flex',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        <div className={cn('flex items-center gap-2 px-4 py-4', collapsed && 'justify-center px-2')}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ShieldCheck className="h-5 w-5" />
          </span>
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate font-serif text-base font-bold leading-tight text-foreground">MY CHUO</p>
              <p className="ed-meta">Owner console</p>
            </div>
          ) : null}
        </div>
        <div className="sig-masthead-rule mx-3" />
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 py-3">
          {ADMIN_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              title={item.label}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border p-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-center"
            onClick={() => setCollapsed((prev) => !prev)}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            {!collapsed ? <span className="ml-2 text-xs">Collapse</span> : null}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="flex h-16 items-center gap-3 px-4 md:px-6">
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold text-foreground md:text-lg">{title}</h1>
              {description ? (
                <p className="truncate text-xs text-muted-foreground">{description}</p>
              ) : null}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {action}
              <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Back to app" asChild>
                <Link to="/">
                  <Home className="h-5 w-5" />
                </Link>
              </Button>
              <div className="ml-1 flex items-center gap-2">
                <UserAvatar src={profile?.avatar_url} name={profile?.username} size={32} />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Lock console"
                  onClick={() => window.dispatchEvent(new Event(ADMIN_LOCK_EVENT))}
                >
                  <Lock className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Sign out" onClick={handleSignOut}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
          <div className="flex gap-1 overflow-x-auto border-t border-border px-2 py-1.5 md:hidden">
            {ADMIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium',
                    isActive ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            ))}
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export function AdminStatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'default',
}: {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  hint?: string;
  tone?: 'default' | 'primary' | 'warning' | 'danger';
}) {
  const toneClass =
    tone === 'primary'
      ? 'bg-secondary text-primary'
      : tone === 'warning'
        ? 'bg-muted text-foreground'
        : tone === 'danger'
          ? 'bg-destructive/10 text-destructive'
          : 'bg-muted text-muted-foreground';

  return (
    <div className="ed-card p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="ed-meta truncate">{label}</p>
          <p className="mt-1 text-2xl font-bold leading-tight text-foreground">{value}</p>
          {hint ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p> : null}
        </div>
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', toneClass)}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

export function AdminSectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('ed-card min-w-0 overflow-hidden', className)}>
      <div className="flex items-start gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold text-foreground">{title}</h2>
          {description ? <p className="truncate text-xs text-muted-foreground">{description}</p> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export const AdminIcons = { FileText };
