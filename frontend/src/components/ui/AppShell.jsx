import { memo, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Database,
  FolderKanban,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Send,
  Store,
  User,
  UserCog,
  Webhook,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { logout } from '../../services/api/auth'
import Button from './Button'
import IconButton from './IconButton'
import BrandLogo, { PartnerBadge } from './BrandLogo'
import { WorkspaceBackdrop } from './WorkspaceBackdrop'

const baseNavLinks = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/markets', label: 'Markets', icon: FolderKanban },
  { to: '/vendors', label: 'Vendors', icon: Store },
  { to: '/analytics', label: 'Campaign Logs', icon: BarChart3 },
  { to: '/postbacks', label: 'Postbacks', icon: Send },
]

const footerNavLinks = [{ to: '/docs/callbacks', label: 'Callbacks', icon: Webhook }]

const adminNavLinks = [
  { to: '/users', label: 'User Management', icon: UserCog },
  { to: '/admin/cache', label: 'Redis Cache', icon: Database },
]

function NavLinkItem({ to, label, icon: IconComponent, pathname }) {
  const active = pathname === to || pathname.startsWith(`${to}/`)
  return (
    <Link
      to={to}
      className={`sidebar-nav-link ${active ? 'sidebar-nav-link-active' : 'sidebar-nav-link-inactive'}`}
    >
      <IconComponent className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
      <span>{label}</span>
    </Link>
  )
}

function AppShell({ children, actions, minimal = false }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAuthenticated, user, loading, isAdmin } = useAuth()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const navRef = useRef(null)
  const navLinks = isAdmin ? [...baseNavLinks, ...adminNavLinks] : baseNavLinks

  useEffect(() => {
    const timer = setTimeout(() => setMobileNavOpen(false), 0)
    return () => clearTimeout(timer)
  }, [location.pathname])

  useEffect(() => {
    if (!mobileNavOpen) return undefined
    const onClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setMobileNavOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [mobileNavOpen])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
    window.location.reload()
  }

  if (minimal) {
    return (
      <div className="min-h-screen flex flex-col safe-top">
        <WorkspaceBackdrop fullBleed />
        <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
            <Link to="/dashboard" className="flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <PartnerBadge className="hidden sm:inline-flex" />
          </div>
        </header>
        {children}
      </div>
    )
  }

  return (
    <div className="min-h-screen safe-top">
      <WorkspaceBackdrop />
      {/* Desktop sidebar — sleek Obsidian dark theme matching studio rails */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 flex-col w-[var(--sidebar-width)] border-r border-slate-800/90 bg-[#0f172a] text-slate-100 shadow-xl shadow-slate-950/15">
        <div className="h-14 flex items-center px-4 border-b border-slate-800/90 shrink-0 bg-gradient-to-r from-[#0f172a] to-[#131d36]">
          <Link to="/dashboard" className="flex items-center">
            <BrandLogo size="sm" dark />
          </Link>
        </div>

        <div className="px-4 py-2.5 border-b border-slate-800/70 shrink-0 bg-[#0d1527]">
          <PartnerBadge dark />
        </div>

        <nav className="flex-1 overflow-y-auto dark-scroll px-3 py-4 space-y-1" aria-label="Main navigation">
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Workspace
          </p>
          {navLinks.map((item) => (
            <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
          ))}
        </nav>

        <div className="shrink-0 px-3 py-4 border-t border-slate-800/90 bg-[#0b1222] space-y-2.5">
          <div className="space-y-0.5 pb-2 border-b border-slate-800/70">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Resources
            </p>
            {footerNavLinks.map((item) => (
              <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
            ))}
          </div>
          {loading ? (
            <div className="animate-pulse h-8 bg-slate-800 rounded w-full" />
          ) : isAuthenticated ? (
            <div className="space-y-1.5">
              {user?.name && (
                <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-slate-800/75 border border-slate-700/60">
                  <span className="h-6 w-6 rounded-full bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 ring-2 ring-blue-500/30">
                    {String(user.name).trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="text-xs font-medium text-slate-200 truncate">{user.name}</span>
                </div>
              )}
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 border border-slate-700/70 bg-slate-900/60 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-slate-400" />
                Profile
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 border border-slate-700/70 bg-slate-900/60 hover:bg-rose-950/60 hover:border-rose-800/60 hover:text-rose-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
                Sign out
              </button>
            </div>
          ) : (
            <Button variant="primary" size="sm" className="w-full" onClick={() => navigate('/login')}>
              <LogIn className="w-4 h-4" />
              Sign in
            </Button>
          )}
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col min-w-0 lg:ml-[var(--sidebar-width)]">
        {/* Mobile header (dark chrome matching sidebar) */}
        <header className="lg:hidden sticky top-0 z-40 border-b border-slate-800 bg-[#0f172a] text-white">
          <div className="h-14 px-4 flex items-center justify-between gap-3">
            <Link to="/dashboard" className="flex items-center">
              <BrandLogo size="sm" dark />
            </Link>
            <div className="flex items-center gap-2">
              {actions}
              <div className="relative" ref={navRef}>
                <IconButton
                  onClick={() => setMobileNavOpen((v) => !v)}
                  aria-label={mobileNavOpen ? 'Close menu' : 'Open menu'}
                  aria-expanded={mobileNavOpen}
                  className="text-slate-200 hover:bg-slate-800 hover:text-white border-slate-700"
                >
                  {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                </IconButton>
                {mobileNavOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-60 py-2 bg-[#0f172a] border border-slate-800 rounded-xl shadow-2xl z-50 animate-fade-in">
                    <div className="px-2 space-y-0.5">
                      {navLinks.map((item) => (
                        <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-800 px-2 space-y-0.5">
                      {footerNavLinks.map((item) => (
                        <NavLinkItem key={item.to} {...item} pathname={location.pathname} />
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-slate-800 px-3">
                      {loading ? (
                        <div className="animate-pulse h-8 bg-slate-800 rounded w-full" />
                      ) : isAuthenticated ? (
                        <div className="space-y-1.5">
                          <button
                            type="button"
                            onClick={() => navigate('/profile')}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 border border-slate-700 bg-slate-900 hover:bg-slate-800"
                          >
                            <User className="w-3.5 h-3.5" />
                            Profile
                          </button>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-200 border border-slate-700 bg-slate-900 hover:bg-rose-950/60 hover:text-rose-200"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            Sign out
                          </button>
                        </div>
                      ) : (
                        <Button
                          variant="primary"
                          size="sm"
                          className="w-full"
                          onClick={() => navigate('/login')}
                        >
                          <LogIn className="w-4 h-4" />
                          Sign in
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page toolbar (desktop actions) */}
        {actions && (
          <div className="hidden lg:flex items-center justify-end gap-2 px-8 py-3 border-b border-slate-200/80 bg-white/85 backdrop-blur-md sticky top-0 z-20">
            {actions}
          </div>
        )}

        {children}
      </div>
    </div>
  )
}

export default memo(AppShell)
