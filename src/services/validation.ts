import { sanitizeUrl, type SafeUrlOptions } from '../lib/format';
import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from '../types';

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeSafeUrl(
  value: string | undefined | null,
  maxLength: number,
  options?: SafeUrlOptions,
): string {
  if (!value) return '';
  const safe = sanitizeUrl(value, options);
  return safe.slice(0, maxLength);
}

export function normalizeSlug(value: string): string {
  const slug = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, VALIDATION_LIMITS.slugMaxLength);
  if (!VALIDATION_PATTERNS.slug.test(slug)) {
    throw new Error('Slug must contain only lowercase letters, numbers, and hyphens.');
  }
  return slug;
}

export function normalizeId(value: string): string {
  const id = value
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, VALIDATION_LIMITS.idMaxLength);
  if (!VALIDATION_PATTERNS.id.test(id)) {
    throw new Error('Document ID contains unsupported characters.');
  }
  return id;
}

export function assertIsoDate(value: string): string {
  const trimmed = value.trim();
  if (!VALIDATION_PATTERNS.isoDate.test(trimmed)) {
    throw new Error('Date must use ISO format YYYY-MM-DD.');
  }
  return trimmed;
}

export function assertEmail(value: string, allowEmpty = false): string {
  const trimmed = value.trim();
  if (allowEmpty && trimmed === '') {
    return '';
  }
  if (!VALIDATION_PATTERNS.email.test(trimmed) || trimmed.length > VALIDATION_LIMITS.shortTextMaxLength) {
    throw new Error('Please provide a valid email address.');
  }
  return trimmed;
}

export function clampStringList(values: string[], maxItems: number, maxItemLen = 80): string[] {
  return values
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter((item) => item.length > 0)
    .slice(0, maxItems);
}

export function clampOrder(order: number): number {
  const rounded = Math.round(Number.isFinite(order) ? order : 0);
  return Math.max(0, Math.min(VALIDATION_LIMITS.maxOrder, rounded));
}
