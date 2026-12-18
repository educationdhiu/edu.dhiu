import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Globe, Mail, MapPin, Menu, Phone, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { usePublicSiteSettings, useScrollSpy } from '../../hooks';
import { sanitizeUrl } from '../../lib/format';
import type { NavigationItem } from '../../types';
import { Container } from '../ui';

const DEFAULT_NAV: NavigationItem[] = [
  { id: 'about', label: 'About', link: '/about', order: 1, visible: true },
  { id: 'programs', label: 'Programs', link: '/programs', order: 2, visible: true },
  { id: 'faculty', label: 'Faculty', link: '/faculty', order: 3, visible: true },
  { id: 'research', label: 'Research', link: '/research', order: 4, visible: true },
  { id: 'journal', label: 'Journal', link: '/journal', order: 5, visible: true },
  { id: 'updates', label: 'Updates', link: '/updates', order: 6, visible: true },
  { id: 'gallery', label: 'Gallery', link: '/gallery', order: 7, visible: true },
  { id: 'contact', label: 'Contact', link: '/contact', order: 8, visible: true },
];

function extractAnchorId(link: string): string | null {
  const idx = link.indexOf('#');
  if (idx === -1) return null;
  const id = link.slice(idx + 1).trim();
  return id || null;
}

function AcademicEmblem({ logo, alt }: { logo: string; alt: string }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (logo && !imgFailed) {
    return (
      <img
        src={logo}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className="h-9 w-9 shrink-0 rounded-full border border-accent/50 bg-sand-soft object-contain p-1"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sand-soft ring-2 ring-accent/55 shadow-[var(--shadow-subtle)]"
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M5 20V11.5C5 7.4 8.2 4.5 12 3C15.8 4.5 19 7.4 19 11.5V20" />
        <path d="M9 20V13.2C9 11.2 10.3 9.7 12 9C13.7 9.7 15 11.2 15 13.2V20" />
        <path d="M3 20H21" />
      </svg>
    </span>
  );
}

export function Navbar() {
  const { data: settings } = usePublicSiteSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = useMemo(() => {
    const source =
      Array.isArray(settings.navigation) && settings.navigation.length > 0
        ? settings.navigation
        : DEFAULT_NAV;
    return [...source]
      .filter((item) => item.visible !== false && item.label.trim().length > 0)
      .map((item) => ({
        ...item,
        link: sanitizeUrl(item.link, { allowRelative: true, allowMailto: true, allowHash: true }),
      }))
      .filter((item) => item.link.length > 0)
      .sort((a, b) => a.order - b.order);
  }, [settings.navigation]);

  const homeSectionIds = useMemo(() => {
    const ids = navItems
      .map((item) => extractAnchorId(item.link) ?? (item.link.startsWith('/') ? item.link.slice(1) : null))
      .filter((id): id is string => Boolean(id));
    return ids.length > 0 ? ids : ['about', 'updates', 'campus', 'faculty', 'journal', 'contact'];
  }, [navItems]);

  const socialLinks = useMemo(() => {
    const entries = Object.entries(settings.socialLinks || {})
      .map(([key, url]) => ({
        label: key,
        url: sanitizeUrl(typeof url === 'string' ? url : '', {
          allowRelative: false,
          allowMailto: false,
          allowHash: false,
        }),
      }))
      .filter((entry) => entry.url.length > 0);
    return entries.slice(0, 4);
  }, [settings.socialLinks]);

  const isHome = location.pathname === '/';
  const activeSection = useScrollSpy(homeSectionIds, isHome);

  const isItemActive = (item: NavigationItem): boolean => {
    const anchor = extractAnchorId(item.link);
    if (isHome) {
      if (anchor) return activeSection === anchor;
      const slugMatch = item.link.replace(/^\//, '');
      return Boolean(slugMatch && activeSection === slugMatch);
    }
    if (!anchor && item.link.startsWith('/')) {
      return (
        location.pathname === item.link ||
        (item.link !== '/' && location.pathname.startsWith(`${item.link}/`))
      );
    }
    return false;
  };

  const handleNavClick = (item: NavigationItem) => {
    setMobileOpen(false);
    const link = item.link.trim();
    if (link.startsWith('http://') || link.startsWith('https://')) {
      window.location.href = link;
      return;
    }

    const anchor = extractAnchorId(link);
    if (isHome && anchor) {
      const target = document.getElementById(anchor);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        navigate(`/#${anchor}`, { replace: true });
        return;
      }
    }

    navigate(link);
  };

  const handlePrimaryCta = () => {
    setMobileOpen(false);
    if (isHome) {
      const contactEl = document.getElementById('contact');
      if (contactEl) {
        contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        navigate('/#contact', { replace: true });
        return;
      }
    }
    navigate('/contact');
  };

  const brandName =
    settings.departmentName?.trim() || 'Educational Leadership & Management';

  return (
    <>
      {/* Top Navy Blue Utility Strip with Soft Cream text and Coral highlights */}
      <div className="relative hidden overflow-hidden bg-primary text-sand-soft lg:block">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-[24%] bg-accent"
          style={{ clipPath: 'polygon(24px 0, 100% 0, 100% 100%, 0 100%)' }}
        />
        <Container className="relative flex h-9 items-center justify-between gap-6 text-xs">
          <div className="flex min-w-0 items-center gap-6 text-sand-soft/90">
            {settings.phone ? (
              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-accent-light"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-accent-light" aria-hidden="true" />
                <span className="tabular-nums">{settings.phone}</span>
              </a>
            ) : null}
            {settings.contactEmail ? (
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap transition-colors hover:text-accent-light"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-accent-light" aria-hidden="true" />
                <span>{settings.contactEmail}</span>
              </a>
            ) : null}
            {settings.address ? (
              <span className="hidden xl:inline-flex min-w-0 items-center gap-1.5 text-sand/90">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-light" aria-hidden="true" />
                <span>{settings.address}</span>
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2.5">
            {socialLinks.map((social) => (
              <a
                key={social.label}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={social.label}
                title={social.label}
                className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold uppercase text-sand-soft transition-transform hover:scale-105 hover:bg-surface hover:text-primary"
              >
                {social.label === 'website' ? (
                  <Globe className="h-3 w-3" aria-hidden="true" />
                ) : (
                  social.label.slice(0, 1)
                )}
              </a>
            ))}
          </div>
        </Container>
      </div>

      {/* Main Sticky Soft Cream Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md">
        <Container>
          <div className="flex min-h-16 items-center justify-between gap-4 py-2.5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex min-w-0 items-center gap-2.5 text-primary transition-colors hover:text-accent-text"
            >
              <AcademicEmblem logo={settings.logo} alt={brandName} />
              <span className="font-serif text-[13.5px] min-[400px]:text-[15px] lg:text-[15.5px] xl:text-[1.0625rem] font-bold leading-tight tracking-[-0.015em] text-primary">
                {brandName}
              </span>
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden lg:flex shrink-0 items-center gap-3.5 xl:gap-5"
            >
              {navItems.map((item) => {
                const active = isItemActive(item);
                const isExternal = item.link.startsWith('http://') || item.link.startsWith('https://');
                return (
                  <a
                    key={item.id}
                    href={item.link}
                    target={isExternal ? '_blank' : undefined}
                    rel={isExternal ? 'noopener noreferrer' : undefined}
                    aria-current={active ? (isHome ? 'location' : 'page') : undefined}
                    onClick={(event) => {
                      if (!isExternal) {
                        event.preventDefault();
                        handleNavClick(item);
                      }
                    }}
                    className={`group relative whitespace-nowrap shrink-0 py-1.5 text-sm font-medium transition-colors duration-150 ${
                      active ? 'font-semibold text-primary' : 'text-muted hover:text-primary'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-accent transition-transform duration-200 origin-left ${
                        active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
                      }`}
                    />
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handlePrimaryCta}
                className="hidden sm:inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-primary whitespace-nowrap shrink-0 shadow-[var(--shadow-subtle)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FF8072] active:translate-y-0 cursor-pointer"
              >
                Enquire Now
              </button>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation-menu"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-sand-soft text-primary transition-colors hover:border-accent hover:text-accent-text lg:hidden"
              >
                {mobileOpen ? (
                  <X className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Menu className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </Container>

        {/* Smooth Mobile Navigation Drawer */}
        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              id="mobile-navigation-menu"
              initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-border bg-surface shadow-[var(--shadow-elevated)] lg:hidden"
            >
              <Container className="py-4">
                <nav aria-label="Mobile navigation" className="flex flex-col">
                  {navItems.map((item) => {
                    const active = isItemActive(item);
                    const isExternal = item.link.startsWith('http://') || item.link.startsWith('https://');
                    return (
                      <a
                        key={item.id}
                        href={item.link}
                        target={isExternal ? '_blank' : undefined}
                        rel={isExternal ? 'noopener noreferrer' : undefined}
                        aria-current={active ? (isHome ? 'location' : 'page') : undefined}
                        onClick={(event) => {
                          if (!isExternal) {
                            event.preventDefault();
                            handleNavClick(item);
                          }
                        }}
                        className={`border-b border-border/60 py-3.5 text-sm font-semibold transition-colors ${
                          active ? 'text-accent-text' : 'text-primary hover:text-accent-text'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                  <div className="mt-4 flex items-center">
                    <button
                      type="button"
                      onClick={handlePrimaryCta}
                      className="inline-flex items-center justify-center rounded-full bg-accent px-5 py-2.5 text-xs font-semibold text-primary shadow-[var(--shadow-subtle)] transition-colors hover:bg-[#FF8072]"
                    >
                      Enquire Now
                    </button>
                  </div>
                </nav>
              </Container>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>
    </>
  );
}
