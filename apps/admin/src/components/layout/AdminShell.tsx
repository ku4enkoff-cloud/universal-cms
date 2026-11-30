import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  FileText,
  FormInput,
  Image,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Search,
  Settings,
  Shield,
  Type,
  ExternalLink,
  Users,
} from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/pages', label: 'Pages', icon: FileText },
  { to: '/content-types', label: 'Content Types', icon: Type },
  { to: '/menus', label: 'Menus', icon: MenuIcon },
  { to: '/media', label: 'Media', icon: Image },
  { to: '/forms', label: 'Forms', icon: FormInput },
  { to: '/seo', label: 'SEO', icon: Shield },
  { to: '/users', label: 'Users', icon: Users, roles: ['SUPER_ADMIN', 'ADMINISTRATOR'] },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AdminShell() {
  const { user, logout, canManageUsers } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-white/80 backdrop-blur">
        <div className="border-b border-[var(--color-border)] px-5 py-5">
          <div className="text-lg font-semibold tracking-tight">Universal CMS</div>
          <div className="mt-1 text-xs text-[var(--color-muted-foreground)]">Admin</div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3">
          {nav
            .filter((item) => {
              if (!item.roles) return true;
              if (!user) return false;
              if (item.to === '/users') return canManageUsers;
              return item.roles.includes(user.role);
            })
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--color-muted-foreground)] transition-colors hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]',
                    isActive && 'bg-[var(--color-muted)] text-[var(--color-foreground)]',
                  )
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-[var(--color-border)] bg-white/80 px-5 backdrop-blur">
          <div className="relative max-w-md flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted-foreground)]" />
            <Input className="pl-9" placeholder="Search…" disabled title="Coming soon" />
          </div>
          <Button variant="outline" size="sm" asChild>
            <a href="/" target="_blank" rel="noreferrer">
              <ExternalLink className="h-4 w-4" />
              View site
            </a>
          </Button>
          <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white px-3 py-1.5">
            <div className="text-right">
              <div className="text-sm font-medium leading-none">{user?.name}</div>
              <div className="mt-1 text-[11px] text-[var(--color-muted-foreground)]">
                {user?.role.replaceAll('_', ' ')}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
