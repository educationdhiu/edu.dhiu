import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Badge } from '../components/ui';
import { useAuth, useDocumentHead, useMessages, useSiteSettings } from '../hooks';
import { getRoleLabel, type AdminPermission } from '../lib/permissions';
import { InactivityModal } from './components/InactivityModal';

interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  permission?: AdminPermission;
  badgeCount?: number;
}

const ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Overview',
  '/admin/journal': 'Journal',
  '/admin/updates': 'Updates',
  '/admin/gallery': 'Gallery',
  '/admin/faculty': 'Faculty',
  '/admin/homepage': 'Homepage Content',
  '/admin/pages': 'Department Pages',
  '/admin/media': 'Media Library',
  '/admin/messages': 'Messages',
  '/admin/settings': 'Site Settings',
  '/admin/admins': 'Administrators',
  '/admin/activity': 'Activity Log',
  '/admin/guide': 'Admin Guide',
  '/admin/account': 'Account',
};

export function AdminLayout() {
  const { user, adminProfile, role, can, signOutUser } = useAuth();
  const { data: settings } = useSiteSettings();
  const { unreadCount } = useMessages();
  const location = useLocation();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);

  const normalizedPath =
    location.pathname.endsWith('/') && location.pathname.length > 1
      ? location.pathname.slice(0, -1)
      : location.pathname;
  const pageTitle = ROUTE_TITLES[normalizedPath] ?? 'Administration';

  useDocumentHead({
    title: `${pageTitle} — Department Administration`,
    description: 'Department of Educational Leadership & Management administration workspace.',
    settings,
    noIndex: true,
  });

  // Close mobile drawer and user dropdown on route navigation
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Close user menu on outside click or Escape
  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      window.removeEventListener('keydown', handleKey);
    };
  }, [userMenuOpen]);

  const allContentItems: NavItem[] = [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Journal', to: '/admin/journal', icon: BookOpen, permission: 'manage_posts' },
    { label: 'Updates', to: '/admin/updates', icon: CalendarDays, permission: 'manage_updates' },
    { label: 'Gallery', to: '/admin/gallery', icon: Images, permission: 'manage_gallery' },
    { label: 'Faculty', to: '/admin/faculty', icon: Users, permission: 'manage_faculty' },
    {
      label: 'Homepage Content',
      to: '/admin/homepage',
      icon: Home,
      permission: 'manage_home_content',
    },
    {
      label: 'Pages',
      to: '/admin/pages',
      icon: FileText,
      permission: 'manage_pages',
    },
    {
      label: 'Media Library',
      to: '/admin/media',
      icon: FolderOpen,
      permission: 'manage_media',
    },
    {
      label: 'Messages',
      to: '/admin/messages',
      icon: Mail,
      permission: 'manage_messages',
      badgeCount: unreadCount,
    },
  ];
  const contentItems: NavItem[] = allContentItems.filter(
    (item) => !item.permission || can(item.permission),
  );

  const allAdminItems: NavItem[] = [
    {
      label: 'Site Settings',
      to: '/admin/settings',
      icon: Settings,
      permission: 'manage_site_settings',
    },
    { label: 'Admins', to: '/admin/admins', icon: Shield, permission: 'manage_admins' },
    {
      label: 'Activity Log',
      to: '/admin/activity',
      icon: ClipboardList,
      permission: 'view_audit_logs',
    },
  ];
  const adminItems: NavItem[] = allAdminItems.filter(
    (item) => !item.permission || can(item.permission),
  );

  const displayName =
    adminProfile?.name || user?.displayName || user?.email?.split('@')[0] || 'Administrator';
  const email = user?.email ?? '';

  const renderNavLink = (item: NavItem, compact: boolean) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        title={compact ? item.label : undefined}
        className={({ isActive }) =>
          `group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
            isActive
              ? 'bg-white/14 text-white font-semibold shadow-xs ring-1 ring-accent/50'
              : 'text-sand-soft/80 hover:bg-white/8 hover:text-white'
          } ${compact ? 'justify-center px-2' : ''}`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive ? 'text-accent-light' : 'text-sand/75 group-hover:text-white'
              }`}
              aria-hidden="true"
            />
            {!compact ? <span className="truncate">{item.label}</span> : null}
            {typeof item.badgeCount === 'number' && item.badgeCount > 0 ? (
              <span
                className={`${
                  compact
                    ? 'absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px]'
                    : 'ml-auto rounded-full px-2 py-0.5 text-[11px]'
                } font-mono font-semibold ${
                  isActive ? 'bg-accent text-primary' : 'bg-sand text-primary'
                }`}
              >
                {item.badgeCount > 99 ? '99+' : item.badgeCount}
              </span>
            ) : null}
          </>
        )}
      </NavLink>
    );
  };

  const renderSidebarContent = (compact: boolean) => (
    <div className="flex h-full flex-col bg-primary text-sand-soft">
      {/* Sidebar Brand */}
      <div
        className={`flex h-16 items-center border-b border-white/12 px-4 ${
          compact ? 'justify-center px-2' : 'justify-between gap-2'
        }`}
      >
        <Link
          to="/admin"
          className={`flex min-w-0 items-center gap-2.5 ${compact ? 'justify-center' : ''}`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-serif font-bold text-primary shadow-xs">
            DH
          </div>
          {!compact ? (
            <div className="min-w-0">
              <p className="truncate font-serif text-sm font-bold text-white">
                ELM Administration
              </p>
              <p className="truncate text-[11px] text-sand/75">{settings.universityName}</p>
            </div>
          ) : null}
        </Link>
        {mobileMenuOpen ? (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-sand/80 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Administration navigation" className="flex-1 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          {!compact ? (
            <p className="px-3 pb-1.5 font-sans text-[10px] font-medium uppercase tracking-[0.12em] text-sand/60">
              Content
            </p>
          ) : null}
          {contentItems.map((item) => renderNavLink(item, compact))}
        </div>

        {adminItems.length > 0 ? (
          <div className="mt-6 space-y-1 border-t border-white/12 pt-5">
            {!compact ? (
              <p className="px-3 pb-1.5 font-sans text-[10px] font-medium uppercase tracking-[0.12em] text-sand/60">
                Administration
              </p>
            ) : null}
            {adminItems.map((item) => renderNavLink(item, compact))}
          </div>
        ) : null}
      </nav>

      {/* Sidebar Footer */}
      <div className="space-y-1 border-t border-white/12 p-3">
        {renderNavLink({ label: 'Admin Guide', to: '/admin/guide', icon: HelpCircle }, compact)}
        <button
          type="button"
          onClick={() => void signOutUser('manual')}
          title={compact ? 'Sign out' : undefined}
          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-sand/80 transition-colors hover:bg-white/10 hover:text-white ${
            compact ? 'justify-center px-2' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!compact ? <span>Sign out</span> : null}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-primary-hover transition-[width] duration-200 lg:block ${
          sidebarCollapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent(sidebarCollapsed)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-ink/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] border-r border-primary-hover shadow-[var(--shadow-elevated)]">
            {renderSidebarContent(false)}
          </div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-border text-muted transition-colors hover:bg-bg hover:text-ink lg:hidden"
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden h-9 w-9 items-center justify-center rounded-sm border border-border text-muted transition-colors hover:bg-bg hover:text-ink lg:inline-flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="truncate font-serif text-lg font-medium text-ink">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary"
            >
              <span className="hidden sm:inline">View website</span>
              <span className="sm:hidden">Site</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>

            {/* User Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-sm border border-border bg-surface px-2.5 py-1.5 text-left transition-colors hover:border-primary/35"
              >
                <div className="hidden min-w-0 sm:block">
                  <p className="max-w-[160px] truncate text-xs font-medium text-ink">
                    {displayName}
                  </p>
                  <p className="max-w-[160px] truncate text-[11px] text-muted">{email}</p>
                </div>
                <Badge tone={role === 'superadmin' ? 'accent' : 'primary'}>
                  {getRoleLabel(role)}
                </Badge>
                <ChevronDown className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              </button>

              {userMenuOpen ? (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-sm border border-border bg-surface py-1.5 shadow-[var(--shadow-elevated)]"
                >
                  <div className="border-b border-border px-3.5 py-2.5 sm:hidden">
                    <p className="truncate text-xs font-medium text-ink">{displayName}</p>
                    <p className="truncate text-[11px] text-muted">{email}</p>
                  </div>
                  <Link
                    to="/admin/account"
                    role="menuitem"
                    className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-bg hover:text-primary"
                  >
                    <UserCircle className="h-4 w-4 text-muted" aria-hidden="true" />
                    <span>Account & security</span>
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void signOutUser('manual')}
                    className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium text-danger transition-colors hover:bg-danger/5"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>

      <InactivityModal />
    </div>
  );
}
