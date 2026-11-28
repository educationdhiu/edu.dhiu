import DOMPurify from 'dompurify';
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
