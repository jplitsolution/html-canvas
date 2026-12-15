import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LogOut,
  Menu,
  X,
  FolderKanban,
  LayoutDashboard,
  Store,
  BarChart3,
  Send,
  Webhook,
  User,
} from 'lucide-react';
import { authApi } from '../../services/api/auth.api.js';
import { useStore } from '../../store/useStore.js';
import Button from './Button.jsx';
import BrandLogo, { PartnerBadge } from './BrandLogo.jsx';

const mainNavLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/markets', label: 'Markets', icon: FolderKanban },
  { to: '/vendors', label: 'Vendors', icon: Store },
  { to: '/analytics', label: 'Campaign Logs', icon: BarChart3 },
  { to: '/postbacks', label: 'Postbacks', icon: Send },
];

const footerNavLinks = [{ to: '/docs/callbacks', label: 'Callbacks', icon: Webhook }];

function NavLinkItem({ to, label, icon: Icon, pathname }) {
  const active = pathname === to || pathname.startsWith(`${to}/`);
  return (
    <Link
      to={to}
      className={`sidebar-nav-link ${active ? 'sidebar-nav-link-active' : 'sidebar-nav-link-inactive'}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      {label}
    </Link>
  );
}

export function AdminLayout({ children, actions, minimal = false }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, setUser } = useStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const navRef = useRef(null);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) return undefined;
    const onClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setMobileNavOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [mobileNavOpen]);

  const handleLogout = () => {
    authApi.logout();
    setUser(null);
    navigate('/login');
  };

  if (minimal) {
    return (
      <div className="min-h-screen flex flex-col bg-bg-base">
        <header className="border-b border-border bg-bg-elevated">
          <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
            <Link to="/dashboard" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <PartnerBadge className="hidden sm:inline-flex" />
          </div>
        </header>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base">
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 flex-col w-[var(--sidebar-width)] border-r border-border bg-bg-elevated">
        <div className="h-14 flex items-center px-5 border-b border-border shrink-0">
          <Link to="/dashboard" className="flex items-center">
            <BrandLogo size="sm" />
          </Link>
        </div>

        <div className="px-5 py-3 border-b border-border shrink-0">
          <PartnerBadge />
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Main navigation">
          {mainNavLinks.map((item) => (
            <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
          ))}
        </nav>

        <div className="shrink-0 px-3 py-4 border-t border-border bg-bg-elevated space-y-2">
          <div className="space-y-0.5 pb-2">
            {footerNavLinks.map((item) => (
              <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
            ))}
          </div>
          {user?.name && <p className="px-3 text-xs text-fg-muted truncate">{user.name}</p>}
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start"
            onClick={() => navigate('/profile')}
          >
            <User className="w-4 h-4" />
            Profile
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </aside>

      <div className="flex flex-col min-w-0 lg:ml-[var(--sidebar-width)] min-h-screen">
        <header className="lg:hidden sticky top-0 z-40 border-b border-border bg-bg-elevated">
          <div className="h-14 px-4 flex items-center justify-between gap-3">
            <Link to="/dashboard" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <div className="flex items-center gap-2">
              {actions}
              <div className="relative" ref={navRef}>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen((v) => !v)}
                  className="p-2 rounded-md border border-border text-fg hover:bg-bg-muted"
                >
                  {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </button>
                {mobileNavOpen && (
                  <div className="absolute right-0 top-full mt-1 w-56 py-2 bg-bg-elevated border border-border rounded-lg shadow-lg z-50 animate-fade-in">
                    {mainNavLinks.map(({ to, label, icon: Icon }) => {
                      const active =
                        location.pathname === to || location.pathname.startsWith(`${to}/`);
                      return (
                        <Link
                          key={to}
                          to={to}
                          className={`flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium transition-colors ${
                            active ? 'text-accent bg-accent-muted' : 'text-fg hover:bg-bg-subtle'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {label}
                        </Link>
                      );
                    })}
                    <div className="mt-2 pt-2 border-t border-border px-4 space-y-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() => navigate('/profile')}
                      >
                        <User className="w-4 h-4" />
                        Profile
                      </Button>
                      <Button variant="outline" size="sm" className="w-full" onClick={handleLogout}>
                        <LogOut className="w-4 h-4" />
                        Sign out
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 flex flex-col">{children}</main>
      </div>
    </div>
  );
}

export default AdminLayout;
