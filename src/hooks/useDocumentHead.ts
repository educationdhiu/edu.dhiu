import { useEffect } from 'react';
import { stripDepartmentPublicText } from '../lib/format';
import type { SiteSettings } from '../types';

export interface ArticleStructuredData {
  headline: string;
  author: string;
  datePublished: string;
  description: string;
  image?: string;
  tags?: string[];
}

export interface PersonStructuredData {
  name: string;
  jobTitle: string;
  description?: string;
  email?: string;
  telephone?: string;
  image?: string;
  sameAs?: string[];
  knowsAbout?: string[];
}

export interface EventStructuredData {
  name: string;
  startDate: string;
  endDate?: string;
  locationName?: string;
  description?: string;
  url?: string;
}

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

interface DocumentHeadOptions {
  title?: string;
  description?: string;
  settings: SiteSettings;
  ogType?: 'website' | 'article' | 'profile';
  ogImage?: string;
  article?: ArticleStructuredData;
  person?: PersonStructuredData;
  event?: EventStructuredData;
  breadcrumbs?: BreadcrumbEntry[];
  noIndex?: boolean;
}

function upsertMeta(selector: string, attrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string, type?: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
  if (type) {
    el.setAttribute('type', type);
  }
}

function upsertJsonLd(key: string, payload: Record<string, unknown> | null) {
  const existing = document.head.querySelector<HTMLScriptElement>(
    `script[data-dhiu-jsonld="${key}"]`,
  );
  if (!payload) {
    existing?.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.dhiuJsonld = key;
  script.textContent = JSON.stringify(payload);
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function useDocumentHead({
  title,
  description,
  settings,
  ogType = 'website',
  ogImage,
  article,
  person,
  event,
  breadcrumbs,
  noIndex = false,
}: DocumentHeadOptions) {
  const articleKey = article ? JSON.stringify(article) : '';
  const personKey = person ? JSON.stringify(person) : '';
  const eventKey = event ? JSON.stringify(event) : '';
  const breadcrumbsKey = breadcrumbs ? JSON.stringify(breadcrumbs) : '';

  useEffect(() => {
    const isAdminRoute = window.location.pathname.startsWith('/admin');
    const cleanPublic = (val: string) => (isAdminRoute ? val : stripDepartmentPublicText(val));

    const deptName = cleanPublic(settings.departmentName);
    const deptShortName = cleanPublic(settings.departmentShortName);
    const tagline = cleanPublic(settings.tagline);

    const defaultTitle =
      cleanPublic(settings.seo?.siteTitle?.trim() || '') ||
      `${deptName} — ${settings.universityName}`;
    const cleanTitle = title ? cleanPublic(title) : undefined;
    const pageTitle = cleanTitle ? `${cleanTitle} — ${deptShortName}` : defaultTitle;
    const pageDescription = cleanPublic(
      description || settings.seo?.description?.trim() || settings.tagline,
    );
    const resolvedOgImage = ogImage || settings.seo?.ogImage?.trim() || '';
    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;

    document.title = pageTitle;

    if (noIndex) {
      upsertMeta('meta[name="robots"]', { name: 'robots' }, 'noindex, nofollow, noarchive');
    } else {
      document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.remove();
    }

    upsertMeta('meta[name="description"]', { name: 'description' }, pageDescription);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, pageTitle);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, pageDescription);
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, ogType);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta(
      'meta[property="og:site_name"]',
      { property: 'og:site_name' },
      `${deptName}, ${settings.universityName}`,
    );
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, pageTitle);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, pageDescription);

    if (resolvedOgImage) {
      const absoluteImg = resolvedOgImage.startsWith('http')
        ? resolvedOgImage
        : `${window.location.origin}${resolvedOgImage.startsWith('/') ? resolvedOgImage : `/${resolvedOgImage}`}`;
      upsertMeta('meta[property="og:image"]', { property: 'og:image' }, absoluteImg);
      upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, absoluteImg);
    }

    upsertLink('canonical', canonicalUrl);

    // Favicon synced with siteSettings.favicon -> siteSettings.logo -> architectural SVG favicon
    const iconHref = settings.favicon?.trim() || settings.logo?.trim() || '/favicon.svg';
    upsertLink('icon', iconHref, iconHref.endsWith('.svg') ? 'image/svg+xml' : undefined);

    // Dynamic Web App Manifest reflecting branding & logo
    const manifestPayload = {
      name: `${deptName} — ${settings.universityName}`,
      short_name: deptShortName,
      description: tagline,
      start_url: '/',
      display: 'standalone',
      background_color: '#F4EDED',
      theme_color: '#14213D',
      icons: [
        {
          src: iconHref.startsWith('http') ? iconHref : `${window.location.origin}${iconHref}`,
          sizes: 'any',
          type: iconHref.endsWith('.svg') ? 'image/svg+xml' : 'image/png',
        },
      ],
    };

    const blob = new Blob([JSON.stringify(manifestPayload)], {
      type: 'application/manifest+json',
    });
    const manifestUrl = URL.createObjectURL(blob);
    upsertLink('manifest', manifestUrl);

    // Schema.org EducationalOrganization structured data
    upsertJsonLd('organization', {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: deptName,
      parentOrganization: {
        '@type': 'CollegeOrUniversity',
        name: settings.universityName,
        url: settings.socialLinks?.website || canonicalUrl,
      },
      description: tagline,
      email: settings.contactEmail,
      telephone: settings.phone,
      url: window.location.origin,
      address: {
        '@type': 'PostalAddress',
        streetAddress: settings.address,
        addressLocality: 'Chemmad, Tirurangadi',
        addressRegion: 'Kerala',
        postalCode: '676306',
        addressCountry: 'IN',
      },
    });

    // Optional Schema.org ScholarlyArticle structured data for Journal articles
    if (article) {
      const absoluteArticleImage = article.image
        ? article.image.startsWith('http')
          ? article.image
          : `${window.location.origin}${article.image.startsWith('/') ? article.image : `/${article.image}`}`
        : undefined;

      upsertJsonLd('article', {
        '@context': 'https://schema.org',
        '@type': 'ScholarlyArticle',
        headline: cleanPublic(article.headline),
        description: cleanPublic(article.description),
        datePublished: article.datePublished,
        url: canonicalUrl,
        ...(absoluteArticleImage ? { image: absoluteArticleImage } : {}),
        ...(article.tags && article.tags.length > 0 ? { keywords: article.tags.join(', ') } : {}),
        author: {
          '@type': 'Person',
          name: article.author,
        },
        publisher: {
          '@type': 'EducationalOrganization',
          name: `${deptName}, ${settings.universityName}`,
        },
        mainEntityOfPage: {
          '@type': 'WebPage',
          '@id': canonicalUrl,
        },
      });
    } else {
      upsertJsonLd('article', null);
    }

    // Optional Schema.org Person structured data for Faculty profile pages
    if (person) {
      const absolutePersonImage = person.image
        ? person.image.startsWith('http')
          ? person.image
          : `${window.location.origin}${person.image.startsWith('/') ? person.image : `/${person.image}`}`
        : undefined;

      upsertJsonLd('person', {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: person.name,
        jobTitle: cleanPublic(person.jobTitle),
        url: canonicalUrl,
        ...(person.description ? { description: cleanPublic(person.description) } : {}),
        ...(person.email ? { email: `mailto:${person.email}` } : {}),
        ...(person.telephone ? { telephone: person.telephone } : {}),
        ...(absolutePersonImage ? { image: absolutePersonImage } : {}),
        ...(person.sameAs && person.sameAs.length > 0 ? { sameAs: person.sameAs } : {}),
        ...(person.knowsAbout && person.knowsAbout.length > 0
          ? { knowsAbout: person.knowsAbout }
          : {}),
        worksFor: {
          '@type': 'EducationalOrganization',
          name: deptName,
          parentOrganization: {
            '@type': 'CollegeOrUniversity',
            name: settings.universityName,
          },
        },
      });
    } else {
      upsertJsonLd('person', null);
    }

    // Optional Schema.org Event structured data for upcoming events
    if (event) {
      upsertJsonLd('event', {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: cleanPublic(event.name),
        startDate: event.startDate,
        ...(event.endDate ? { endDate: event.endDate } : {}),
        ...(event.description ? { description: cleanPublic(event.description) } : {}),
        url: event.url || canonicalUrl,
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        eventStatus: 'https://schema.org/EventScheduled',
        location: {
          '@type': 'Place',
          name: cleanPublic(event.locationName || settings.universityName),
          address: {
            '@type': 'PostalAddress',
            streetAddress: settings.address,
            addressLocality: 'Chemmad, Tirurangadi',
            addressRegion: 'Kerala',
            postalCode: '676306',
            addressCountry: 'IN',
          },
        },
        organizer: {
          '@type': 'EducationalOrganization',
          name: `${deptName}, ${settings.universityName}`,
          url: window.location.origin,
        },
      });
    } else {
      upsertJsonLd('event', null);
    }

    // Optional Schema.org BreadcrumbList structured data
    if (breadcrumbs && breadcrumbs.length > 0) {
      upsertJsonLd('breadcrumb', {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((crumb, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: crumb.name,
          item: `${window.location.origin}${crumb.path.startsWith('/') ? crumb.path : `/${crumb.path}`}`,
        })),
      });
    } else {
      upsertJsonLd('breadcrumb', null);
    }

    return () => {
      URL.revokeObjectURL(manifestUrl);
      if (article) upsertJsonLd('article', null);
      if (person) upsertJsonLd('person', null);
      if (event) upsertJsonLd('event', null);
      if (breadcrumbs && breadcrumbs.length > 0) upsertJsonLd('breadcrumb', null);
      if (noIndex) {
        document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.remove();
      }
    };
  }, [
    title,
    description,
    settings,
    ogType,
    ogImage,
    articleKey,
    personKey,
    eventKey,
    breadcrumbsKey,
    noIndex,
  ]);
}
