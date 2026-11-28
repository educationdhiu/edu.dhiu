import { ArrowUpRight, Mail, WifiOff, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth, useSiteSettings } from '../../hooks';
import { sanitizeUrl } from '../../lib/format';
import { Container } from '../ui';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

function isExternalHref(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://');
}

export function PublicLayout() {
  const { pathname, hash } = useLocation();
  const { data: settings } = useSiteSettings();
  const { isAdmin, authReady } = useAuth();
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (hash) {
      const targetId = hash.replace('#', '');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  // Maintenance mode gate: visitors see a clean scholarly maintenance page,
  // while signed-in administrators can continue previewing the live public site.
  if (authReady && settings.maintenanceMode && !isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-12 text-ink">
        <div className="w-full max-w-lg rounded-sm border border-border bg-surface p-8 text-center shadow-[var(--shadow-card)] sm:p-10">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-sm bg-primary text-accent">
            <Wrench className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
            {settings.universityName}
          </p>
          <h1 className="mt-2 font-serif text-2xl font-medium text-ink sm:text-3xl">
            {settings.departmentName}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {settings.maintenanceMessage ||
              'The department website is undergoing scheduled maintenance. Please check back shortly.'}
          </p>

          {settings.contactEmail ? (
            <div className="mt-6 flex items-center justify-center">
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex items-center gap-2 rounded-sm border border-border bg-bg px-4 py-2 text-xs font-medium text-primary transition-colors hover:border-primary/40"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{settings.contactEmail}</span>
              </a>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const banner = settings.announcementBanner;
  const safeBannerHref = sanitizeUrl(banner?.linkHref, {
    allowRelative: true,
    allowMailto: true,
    allowHash: true,
  });
  const showBanner = Boolean(banner?.enabled && banner.text?.trim());

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to main content
      </a>

      {/* Offline status notice when network connectivity is unavailable */}
      {isOffline ? (
        <div
          role="status"
          aria-live="polite"
          className="border-b border-border bg-accent-soft px-4 py-2 text-center text-xs text-ink"
        >
          <Container className="flex items-center justify-center gap-2">
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
            <span>You appear to be offline. Showing saved departmental content until connection returns.</span>
          </Container>
        </div>
      ) : null}

      {/* Admin Preview Notice when Maintenance Mode is enabled */}
      {settings.maintenanceMode && isAdmin ? (
        <div className="border-b border-accent/30 bg-accent-soft px-4 py-2 text-center text-xs text-ink">
          <Container className="flex flex-wrap items-center justify-center gap-3">
            <span>
              Maintenance mode is currently enabled — visitors see the maintenance notice while you preview the site.
            </span>
          </Container>
        </div>
      ) : null}

      {/* Optional Top Announcement Banner controlled from Site Settings */}
      {showBanner && banner ? (
        <div className="border-b border-primary-hover bg-primary text-white">
          <Container className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 text-center text-xs">
            <span className="leading-snug text-white/95">{banner.text}</span>
            {safeBannerHref ? (
              isExternalHref(safeBannerHref) ? (
                <a
                  href={safeBannerHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-accent-soft underline underline-offset-4 transition-colors hover:text-white"
                >
                  <span>{banner.linkLabel || 'Learn more'}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={safeBannerHref}
                  className="inline-flex items-center gap-1 font-medium text-accent-soft underline underline-offset-4 transition-colors hover:text-white"
                >
                  <span>{banner.linkLabel || 'Learn more'}</span>
                </Link>
              )
            ) : null}
          </Container>
        </div>
      ) : null}

      <Navbar />
      <main id="main-content" className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
