import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { usePublicSiteSettings } from '../../hooks';
import { sanitizeUrl } from '../../lib/format';
import type { NavigationItem } from '../../types';
import { Container, ThemeEyebrow } from '../ui';

const DEFAULT_FOOTER_NAV: NavigationItem[] = [
  { id: 'about', label: 'About', link: '/about', order: 1, visible: true },
  { id: 'updates', label: 'Updates', link: '/updates', order: 2, visible: true },
  { id: 'faculty', label: 'Faculty', link: '/faculty', order: 3, visible: true },
  { id: 'journal', label: 'Journal', link: '/journal', order: 4, visible: true },
  { id: 'gallery', label: 'Gallery', link: '/gallery', order: 5, visible: true },
  { id: 'contact', label: 'Contact', link: '/contact', order: 6, visible: true },
];

const INSTITUTIONAL_PAGE_LINKS = [
  { label: 'About Us', to: '/about' },
  { label: 'Academic Programs', to: '/programs' },
  { label: 'Research & Publications', to: '/research' },
  { label: 'Campus Gallery', to: '/gallery' },
  { label: 'Contact Office', to: '/contact' },
];

export function Footer() {
  const { data: settings } = usePublicSiteSettings();
  const year = new Date().getFullYear();

  const navItems = useMemo(() => {
    const source =
      Array.isArray(settings.navigation) && settings.navigation.length > 0
        ? settings.navigation
        : DEFAULT_FOOTER_NAV;
    return [...source]
      .filter((item) => item.visible !== false && item.label.trim().length > 0)
      .map((item) => ({
        ...item,
        link: sanitizeUrl(item.link, { allowRelative: true, allowMailto: true, allowHash: true }),
      }))
      .filter((item) => item.link.length > 0)
      .sort((a, b) => a.order - b.order);
  }, [settings.navigation]);

  const socialEntries = useMemo(() => {
    const base = Object.entries(settings.socialLinks || {})
      .map(([network, url]) => ({
        label: network,
        url: sanitizeUrl(typeof url === 'string' ? url : '', {
          allowRelative: false,
          allowMailto: false,
          allowHash: false,
        }),
      }))
      .filter((item) => item.url.length > 0);
    const custom = (settings.customSocialLinks || [])
      .map((item) => ({
        label: item.label.trim(),
        url: sanitizeUrl(item.url, { allowRelative: false, allowMailto: true, allowHash: false }),
      }))
      .filter((item) => item.label.length > 0 && item.url.length > 0);
    return [...base, ...custom];
  }, [settings.socialLinks, settings.customSocialLinks]);

  const safeMapLink = sanitizeUrl(settings.mapLink, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });

  return (
    <footer className="relative bg-primary text-sand-soft">
      <div aria-hidden="true" className="theme-hatch-strip h-5 w-full border-b border-sand/15" />
      <Container className="py-14 sm:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* Institutional Identity */}
          <div className="md:col-span-4">
            <ThemeEyebrow label={settings.universityName} dark />
            <h2 className="mt-3 font-serif text-xl font-bold text-sand-soft sm:text-2xl">
              {settings.departmentName}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-sand/90">
              {settings.tagline}
            </p>
          </div>

          {/* Primary Site Navigation */}
          <div className="md:col-span-2">
            <h3 className="font-serif text-sm font-bold text-sand-soft">Quick Links</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {navItems.map((item) => {
                const isExternal = item.link.startsWith('http://') || item.link.startsWith('https://');
                return (
                  <li key={item.id}>
                    {isExternal ? (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sand/85 transition-colors hover:text-accent-light"
                      >
                        {item.label}
                      </a>
                    ) : (
                      <Link
                        to={item.link}
                        className="text-sand/85 transition-colors hover:text-accent-light"
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Academic Sections */}
          <div className="md:col-span-3">
            <h3 className="font-serif text-sm font-bold text-sand-soft">Academic Pages</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {INSTITUTIONAL_PAGE_LINKS.map((pageLink) => (
                <li key={pageLink.to}>
                  <Link
                    to={pageLink.to}
                    className="text-sand/85 transition-colors hover:text-accent-light"
                  >
                    {pageLink.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Address */}
          <div className="md:col-span-3">
            <h3 className="font-serif text-sm font-bold text-sand-soft">Academic Office</h3>
            <address className="mt-4 space-y-3 text-sm not-italic text-sand/90">
              {settings.address ? (
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-light" aria-hidden="true" />
                  <span>{settings.address}</span>
                </div>
              ) : null}
              {settings.contactEmail ? (
                <div className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-accent-light" aria-hidden="true" />
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="transition-colors hover:text-accent-light"
                  >
                    {settings.contactEmail}
                  </a>
                </div>
              ) : null}
              {settings.phone ? (
                <div className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-accent-light" aria-hidden="true" />
                  <a
                    href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                    className="tabular-nums transition-colors hover:text-accent-light"
                  >
                    {settings.phone}
                  </a>
                </div>
              ) : null}
            </address>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
              {safeMapLink ? (
                <a
                  href={safeMapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-accent-light transition-colors hover:text-white"
                >
                  <span>Campus Map</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ) : null}
              {socialEntries.map((social) => (
                <a
                  key={`${social.label}-${social.url}`}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 capitalize text-sand/85 transition-colors hover:text-accent-light"
                >
                  <span>{social.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-sand/15 pt-6 text-xs text-sand/75 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {settings.footerText}
          </p>
          <p>{settings.universityName}</p>
        </div>
      </Container>
    </footer>
  );
}
