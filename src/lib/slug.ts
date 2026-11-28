import { VALIDATION_LIMITS } from '../types';

/**
 * Converts an arbitrary title into a clean, URL-safe lowercase kebab-case slug.
 */
export function slugifyTitle(
  title: string,
  maxLength: number = VALIDATION_LIMITS.slugMaxLength,
): string {
  const normalized = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');

  return normalized || 'entry';
}

/**
 * Generates a collision-free slug against an iterable of existing slugs.
 * Reused by public helpers and the Step 6 admin editor.
 */
export function generateUniqueSlug(
  title: string,
  existingSlugs: Iterable<string>,
  currentSlug?: string,
): string {
  const taken = new Set<string>();
  for (const slug of existingSlugs) {
    if (slug && slug !== currentSlug) {
      taken.add(slug.toLowerCase());
    }
  }

  const base = slugifyTitle(title);
  if (!taken.has(base)) {
    return base;
  }

  let counter = 2;
  while (counter < 1000) {
    const suffix = `-${counter}`;
    const trimmedBase = base
      .slice(0, VALIDATION_LIMITS.slugMaxLength - suffix.length)
      .replace(/-+$/g, '');
    const candidate = `${trimmedBase}${suffix}`;
    if (!taken.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }

  return `${base.slice(0, 120)}-${Date.now().toString(36)}`;
}
