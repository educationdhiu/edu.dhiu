import DOMPurify from 'dompurify';
import type { DepartmentPageContent, HomeContent, SiteSettings } from '../types';
import { slugifyTitle } from './slug';

export function formatAcademicDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

export function getDayMonthParts(isoDate: string): { day: string; month: string; year: string } {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return { day: '--', month: '---', year: '' };
  }
  return {
    day: String(parsed.getDate()).padStart(2, '0'),
    month: new Intl.DateTimeFormat('en-US', { month: 'short' }).format(parsed).toUpperCase(),
    year: String(parsed.getFullYear()),
  };
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function stripHtmlToText(htmlOrPlain: string): string {
  return htmlOrPlain
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function calculateReadingTimeMinutes(htmlBody: string): number {
  const text = stripHtmlToText(htmlBody);
  if (!text) return 1;
  const wordCount = text.split(' ').length;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'DH';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function capitalizeLabel(value: string): string {
  return value
    .split(' ')
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export interface TocHeading {
  id: string;
  text: string;
}

export interface SafeUrlOptions {
  allowRelative?: boolean;
  allowMailto?: boolean;
  allowHash?: boolean;
}

/**
 * Validates that a URL uses an explicitly safe protocol (https:, http:, optional mailto:,
 * or relative / and # paths) and rejects javascript:, vbscript:, data:, protocol-relative //,
 * and control-character obfuscation.
 */
export function isSafeUrl(url: string, options: SafeUrlOptions = {}): boolean {
  const { allowRelative = true, allowMailto = false, allowHash = true } = options;
  if (!url) return false;
  // Strip control characters and whitespace before protocol inspection
  const cleaned = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!cleaned) return false;

  if (allowHash && cleaned.startsWith('#')) {
    return true;
  }
  if (allowRelative && cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return true;
  }
  const lower = cleaned.toLowerCase();
  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    try {
      const parsed = new URL(cleaned);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }
  if (allowMailto && lower.startsWith('mailto:')) {
    return /^mailto:[^\s<>"]+$/i.test(cleaned);
  }
  return false;
}

/**
 * Returns a trimmed, safe URL string or empty string if the scheme is disallowed.
 */
export function sanitizeUrl(url: string | undefined | null, options: SafeUrlOptions = {}): string {
  if (!url) return '';
  const trimmed = url.replace(/[\u0000-\u001F\u007F]/g, '').trim();
  if (!trimmed) return '';
  return isSafeUrl(trimmed, options) ? trimmed : '';
}

const DOMPURIFY_ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'em',
  'b',
  'i',
  'u',
  'h2',
  'h3',
  'h4',
  'blockquote',
  'ul',
  'ol',
  'li',
  'a',
  'hr',
  'cite',
  'sup',
  'sub',
  'figure',
  'figcaption',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
];

const DOMPURIFY_ALLOWED_ATTR = [
  'href',
  'src',
  'alt',
  'title',
  'rel',
  'target',
  'loading',
  'decoding',
  'referrerpolicy',
  'id',
];

/**
 * Sanitizes rich HTML using DOMPurify (strict tag/attribute allowlist and safe URI protocols),
 * enforces rel="noopener noreferrer" on external links, lazy image attributes, and extracts
 * unique H2 IDs for sticky table-of-contents navigation.
 */
export function prepareArticleContent(rawHtml: string): { html: string; headings: TocHeading[] } {
  const normalizedInput = rawHtml.includes('<')
    ? rawHtml
    : rawHtml
        .split(/\n{2,}/)
        .map((para) => `<p>${para.trim().replace(/\n/g, '<br />')}</p>`)
        .join('');

  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return {
      html: normalizedInput
        .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
        .replace(/\son\w+\s*=/gi, ' data-blocked='),
      headings: [],
    };
  }

  const purified = DOMPurify.sanitize(normalizedInput, {
    ALLOWED_TAGS: DOMPURIFY_ALLOWED_TAGS,
    ALLOWED_ATTR: DOMPURIFY_ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'svg', 'math'],
    FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|\/(?!\/)|#)/i,
  });

  const doc = new DOMParser().parseFromString(purified, 'text/html');
  const headings: TocHeading[] = [];
  const usedIds = new Set<string>();

  doc.body.querySelectorAll('a').forEach((anchor) => {
    const href = anchor.getAttribute('href') ?? '';
    if (!isSafeUrl(href, { allowRelative: true, allowMailto: true, allowHash: true })) {
      anchor.removeAttribute('href');
      anchor.removeAttribute('target');
      anchor.removeAttribute('rel');
    } else if (/^https?:\/\//i.test(href.trim())) {
      anchor.setAttribute('target', '_blank');
      anchor.setAttribute('rel', 'noopener noreferrer');
    } else {
      anchor.removeAttribute('target');
      anchor.removeAttribute('rel');
    }
  });

  doc.body.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') ?? '';
    if (!isSafeUrl(src, { allowRelative: true, allowMailto: false, allowHash: false })) {
      img.remove();
      return;
    }
    img.setAttribute('loading', 'lazy');
    img.setAttribute('decoding', 'async');
    img.setAttribute('referrerpolicy', 'no-referrer');
  });

  doc.body.querySelectorAll('h2').forEach((heading) => {
    const text = (heading.textContent ?? '').trim();
    if (text.length > 0) {
      const base = slugifyTitle(text, 64);
      let id = base;
      let n = 2;
      while (usedIds.has(id)) {
        id = `${base}-${n}`;
        n += 1;
      }
      usedIds.add(id);
      heading.setAttribute('id', id);
      headings.push({ id, text });
    }
  });

  return { html: doc.body.innerHTML, headings };
}

export function sanitizeRichHtml(rawHtml: string): string {
  return prepareArticleContent(rawHtml).html;
}

/**
 * Normalizes public-facing display text so "Department" / "Departmental" / "DELM"
 * never appear on public views, without altering underlying Firestore documents.
 */
export function stripDepartmentPublicText(text: string): string {
  if (!text) return text;
  return text
    .replace(
      /\bDepartment\s+of\s+Educational\s+Leadership\s*(?:&amp;|&|and)\s*Management\b/gi,
      'Educational Leadership & Management',
    )
    .replace(/\b\(DELM\)\b/g, '(ELM)')
    .replace(/\bDELM\b/g, 'ELM')
    .replace(/\bAbout\s+(?:the|our)\s+Department\b/gi, 'About Us')
    .replace(/\bConnect\s+with\s+the\s+Department\s+Office\b/gi, 'Connect with the Academic Office')
    .replace(/\bWrite\s+to\s+the\s+Department\b/gi, 'Write to Us')
    .replace(/\bHead\s+of\s+(?:the\s+)?Department\b/gi, 'Head of Programme')
    .replace(/\bDepartment\s+Seminar\s+Hall\b/gi, 'Academic Seminar Hall')
    .replace(/\bDepartment\s+Notice\s+Board\b/gi, 'Academic Notice Board')
    .replace(/\bDepartment\s+Notices\b/gi, 'Academic Notices')
    .replace(/\bDepartment\s+Announcements\b/gi, 'Academic Announcements')
    .replace(/\bDepartment\s+Research\s+Notes\b/gi, 'Academic Research Notes')
    .replace(/\bDepartment\s+Office\b/gi, 'Academic Office')
    .replace(/\bDepartment\s+Faculty\b/gi, 'Academic Faculty')
    .replace(/\bDepartment\s+Calendar\b/gi, 'Academic Calendar')
    .replace(/\bDepartment\s+Contributor\b/gi, 'Journal Contributor')
    .replace(/\bDepartmental\s+Journal\b/gi, 'Scholarly Journal')
    .replace(/\bDepartmental\s+Publication\b/gi, 'Scholarly Publication')
    .replace(/\bDepartmental\s+Charter\b/gi, 'Institutional Charter')
    .replace(/\bDepartmental\b/g, 'Academic')
    .replace(/\bdepartmental\b/g, 'academic')
    .replace(/\b(The|the|Our|our)\s+department('s|’s)?\b/g, '$1 programme$2')
    .replace(/\bDepartments\b/g, 'Programmes')
    .replace(/\bdepartments\b/g, 'programmes')
    .replace(/\bDepartment\b/g, 'Academic')
    .replace(/\bdepartment\b/g, 'programme');
}

export function stripDepartmentPublicHtml(html: string): string {
  if (!html) return html;
  return html
    .split(/(<[^>]+>)/g)
    .map((segment) => (segment.startsWith('<') ? segment : stripDepartmentPublicText(segment)))
    .join('');
}

export function sanitizePublicSiteSettings(settings: SiteSettings): SiteSettings {
  return {
    ...settings,
    departmentName: stripDepartmentPublicText(settings.departmentName),
    departmentShortName: stripDepartmentPublicText(settings.departmentShortName),
    tagline: stripDepartmentPublicText(settings.tagline),
    footerText: stripDepartmentPublicText(settings.footerText),
    maintenanceMessage: settings.maintenanceMessage
      ? stripDepartmentPublicText(settings.maintenanceMessage)
      : settings.maintenanceMessage,
    seo: settings.seo
      ? {
          ...settings.seo,
          siteTitle: stripDepartmentPublicText(settings.seo.siteTitle),
          description: stripDepartmentPublicText(settings.seo.description),
        }
      : settings.seo,
    announcementBanner: settings.announcementBanner
      ? {
          ...settings.announcementBanner,
          text: stripDepartmentPublicText(settings.announcementBanner.text),
          linkLabel: settings.announcementBanner.linkLabel
            ? stripDepartmentPublicText(settings.announcementBanner.linkLabel)
            : settings.announcementBanner.linkLabel,
        }
      : settings.announcementBanner,
    navigation: settings.navigation
      ? settings.navigation.map((item) => ({
          ...item,
          label: stripDepartmentPublicText(item.label),
        }))
      : settings.navigation,
  };
}

export function sanitizePublicHomeContent(home: HomeContent): HomeContent {
  return {
    ...home,
    hero: {
      ...home.hero,
      eyebrow: stripDepartmentPublicText(home.hero.eyebrow),
      headline: stripDepartmentPublicText(home.hero.headline),
      subtext: stripDepartmentPublicText(home.hero.subtext),
      primaryButtonLabel: stripDepartmentPublicText(home.hero.primaryButtonLabel),
      secondaryButtonLabel: stripDepartmentPublicText(home.hero.secondaryButtonLabel),
      stats: home.hero.stats.map((stat) => ({
        ...stat,
        label: stripDepartmentPublicText(stat.label),
        value: stripDepartmentPublicText(stat.value),
        detail:
          stat.detail === 'Vision, Focus, Approach & Mission'
            ? 'Foundational academic domains'
            : stripDepartmentPublicText(stat.detail),
      })),
    },
    spotlight: {
      ...home.spotlight,
      eyebrow: stripDepartmentPublicText(home.spotlight.eyebrow),
      title: stripDepartmentPublicText(home.spotlight.title),
      description: stripDepartmentPublicText(home.spotlight.description),
      bullets: home.spotlight.bullets.map(stripDepartmentPublicText),
      linkLabel: stripDepartmentPublicText(home.spotlight.linkLabel),
    },
    about: {
      ...home.about,
      eyebrow: stripDepartmentPublicText(home.about.eyebrow),
      heading: stripDepartmentPublicText(home.about.heading),
      lead: stripDepartmentPublicText(home.about.lead),
      body: stripDepartmentPublicText(home.about.body),
      imageCaption: home.about.imageCaption
        ? stripDepartmentPublicText(home.about.imageCaption)
        : home.about.imageCaption,
    },
    pillars: (home.pillars ?? []).map((pillar) => ({
      ...pillar,
      title: stripDepartmentPublicText(pillar.title),
      tag: stripDepartmentPublicText(pillar.tag),
      description: stripDepartmentPublicText(pillar.description),
    })),
    pullQuote: {
      ...home.pullQuote,
      text: stripDepartmentPublicText(home.pullQuote.text),
      attribution: stripDepartmentPublicText(home.pullQuote.attribution),
      role: stripDepartmentPublicText(home.pullQuote.role),
    },
    updatesSection: {
      ...home.updatesSection,
      eyebrow: stripDepartmentPublicText(home.updatesSection.eyebrow),
      heading: stripDepartmentPublicText(home.updatesSection.heading),
      intro: stripDepartmentPublicText(home.updatesSection.intro),
    },
    campusSection: {
      ...home.campusSection,
      eyebrow: stripDepartmentPublicText(home.campusSection.eyebrow),
      heading: stripDepartmentPublicText(home.campusSection.heading),
      intro: stripDepartmentPublicText(home.campusSection.intro),
      reflectionEyebrow: stripDepartmentPublicText(home.campusSection.reflectionEyebrow),
      reflectionTitle: stripDepartmentPublicText(home.campusSection.reflectionTitle),
      reflectionDescription: stripDepartmentPublicText(home.campusSection.reflectionDescription),
      reflectionLinkLabel: stripDepartmentPublicText(home.campusSection.reflectionLinkLabel),
    },
    facultySection: {
      ...home.facultySection,
      eyebrow: stripDepartmentPublicText(home.facultySection.eyebrow),
      heading: stripDepartmentPublicText(home.facultySection.heading),
      intro: stripDepartmentPublicText(home.facultySection.intro),
    },
    journalSection: {
      ...home.journalSection,
      eyebrow: stripDepartmentPublicText(home.journalSection.eyebrow),
      heading: stripDepartmentPublicText(home.journalSection.heading),
      intro: stripDepartmentPublicText(home.journalSection.intro),
    },
    contact: {
      ...home.contact,
      eyebrow: stripDepartmentPublicText(home.contact.eyebrow),
      heading: stripDepartmentPublicText(home.contact.heading),
      highlightedWords: home.contact.highlightedWords.map(stripDepartmentPublicText),
      description: stripDepartmentPublicText(home.contact.description),
      officeHours: stripDepartmentPublicText(home.contact.officeHours),
      ctaLabel: stripDepartmentPublicText(home.contact.ctaLabel),
      websiteLabel: stripDepartmentPublicText(home.contact.websiteLabel),
    },
  };
}

export function sanitizePublicPageContent(page: DepartmentPageContent): DepartmentPageContent {
  return {
    ...page,
    eyebrow: page.eyebrow ? stripDepartmentPublicText(page.eyebrow) : page.eyebrow,
    title: stripDepartmentPublicText(page.title),
    subtitle: page.subtitle ? stripDepartmentPublicText(page.subtitle) : page.subtitle,
    heroAlt: page.heroAlt ? stripDepartmentPublicText(page.heroAlt) : page.heroAlt,
    body: page.body ? stripDepartmentPublicHtml(page.body) : page.body,
    ctaLabel: page.ctaLabel ? stripDepartmentPublicText(page.ctaLabel) : page.ctaLabel,
    seoDescription: page.seoDescription
      ? stripDepartmentPublicText(page.seoDescription)
      : page.seoDescription,
    items: page.items.map((item) => ({
      ...item,
      title: stripDepartmentPublicText(item.title),
      subtitle: item.subtitle ? stripDepartmentPublicText(item.subtitle) : item.subtitle,
      description: stripDepartmentPublicText(item.description),
      badge: item.badge ? stripDepartmentPublicText(item.badge) : item.badge,
    })),
  };
}
