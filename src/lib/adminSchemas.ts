import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import { z } from 'zod';
import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from '../types';

/**
 * Type-safe React Hook Form resolver backed by Zod `safeParse`.
 * Maps nested array/object issue paths (e.g. `qualifications.0.degree`) cleanly
 * into React Hook Form `FieldErrors` across Zod v4 schemas.
 */
export function zodFormResolver<T extends FieldValues>(
  schema: z.ZodType<T>,
): Resolver<T> {
  return async (values) => {
    const result = schema.safeParse(values);
    if (result.success) {
      return { values: result.data, errors: {} };
    }
    const errors: Record<string, unknown> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.map(String);
      if (path.length === 0) continue;
      let cursor = errors;
      for (let i = 0; i < path.length - 1; i += 1) {
        const seg = path[i];
        if (!cursor[seg] || typeof cursor[seg] !== 'object') {
          cursor[seg] = {};
        }
        cursor = cursor[seg] as Record<string, unknown>;
      }
      const leaf = path[path.length - 1];
      if (!cursor[leaf]) {
        cursor[leaf] = {
          type: issue.code,
          message: issue.message,
        };
      }
    }
    return { values: {}, errors: errors as FieldErrors<T> };
  };
}

const optionalSafeUrl = z
  .string()
  .trim()
  .max(VALIDATION_LIMITS.urlMaxLength)
  .refine(
    (val) =>
      val === '' ||
      val.startsWith('https://') ||
      val.startsWith('http://') ||
      val.startsWith('/') ||
      val.startsWith('#') ||
      val.startsWith('mailto:'),
    { message: 'Must be a valid http(s), relative (/), anchor (#), or mailto: URL.' },
  );

export const photoPositionSchema = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
});

export const postFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Title is required.')
    .max(VALIDATION_LIMITS.titleMaxLength, 'Title is too long.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(VALIDATION_LIMITS.slugMaxLength)
    .regex(VALIDATION_PATTERNS.slug, 'Use lowercase letters, numbers, and hyphens only.'),
  type: z.enum(['article', 'research note', 'interview', 'student voice']),
  author: z.string().trim().min(2, 'Author name is required.').max(140),
  authorRole: z.string().trim().max(160).optional().default(''),
  date: z
    .string()
    .trim()
    .regex(VALIDATION_PATTERNS.isoDate, 'Use YYYY-MM-DD date format.'),
  coverImage: z.string().trim().max(VALIDATION_LIMITS.urlMaxLength).optional().default(''),
  coverAlt: z.string().trim().max(200).optional().default(''),
  coverCaption: z.string().trim().max(300).optional().default(''),
  excerpt: z
    .string()
    .trim()
    .min(10, 'Please enter a brief excerpt (at least 10 characters).')
    .max(VALIDATION_LIMITS.excerptMaxLength),
  body: z
    .string()
    .trim()
    .min(20, 'Article body must contain content.')
    .max(VALIDATION_LIMITS.postBodyMaxLength),
  status: z.enum(['draft', 'published']),
  scheduledPublishAt: z.string().trim().max(40).optional().default(''),
  tags: z.array(z.string().trim().min(1).max(80)).max(VALIDATION_LIMITS.maxPostTags),
});

export type PostFormValues = z.infer<typeof postFormSchema>;

export const updateFormSchema = z.object({
  kind: z.enum(['event', 'announcement']),
  title: z
    .string()
    .trim()
    .min(2, 'Title is required.')
    .max(VALIDATION_LIMITS.titleMaxLength),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(VALIDATION_LIMITS.slugMaxLength)
    .regex(VALIDATION_PATTERNS.slug, 'Use lowercase letters, numbers, and hyphens only.'),
  date: z
    .string()
    .trim()
    .regex(VALIDATION_PATTERNS.isoDate, 'Use YYYY-MM-DD date format.'),
  endDate: z
    .string()
    .trim()
    .refine((v) => v === '' || VALIDATION_PATTERNS.isoDate.test(v), {
      message: 'Use YYYY-MM-DD date format.',
    })
    .optional()
    .default(''),
  time: z.string().trim().max(80).optional().default(''),
  location: z.string().trim().max(200).optional().default(''),
  shortDescription: z.string().trim().max(400).optional().default(''),
  description: z
    .string()
    .trim()
    .min(10, 'Details are required (at least 10 characters).')
    .max(VALIDATION_LIMITS.updateDescriptionMaxLength),
  coverImage: z.string().trim().max(VALIDATION_LIMITS.urlMaxLength).optional().default(''),
  coverAlt: z.string().trim().max(240).optional().default(''),
  link: optionalSafeUrl.optional().default(''),
  officialNotice: z.boolean().default(false),
  pinned: z.boolean().default(false),
  status: z.enum(['draft', 'published']),
});

export type UpdateFormValues = z.infer<typeof updateFormSchema>;

export const galleryFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Title is required.')
    .max(VALIDATION_LIMITS.shortTextMaxLength),
  caption: z.string().trim().max(VALIDATION_LIMITS.captionMaxLength).optional().default(''),
  altText: z.string().trim().max(240).optional().default(''),
  image: z.string().trim().min(1, 'Please upload an image.').max(VALIDATION_LIMITS.urlMaxLength),
  photoPosition: photoPositionSchema.default({ x: 50, y: 50 }),
  category: z.string().trim().min(2, 'Category is required.').max(80),
  featured: z.boolean().default(false),
});

export type GalleryFormValues = z.infer<typeof galleryFormSchema>;

export const facultyFormSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.').max(140),
  slug: z
    .string()
    .trim()
    .min(2, 'Slug is required.')
    .max(VALIDATION_LIMITS.slugMaxLength)
    .regex(VALIDATION_PATTERNS.slug, 'Use lowercase letters, numbers, and hyphens only.'),
  designation: z.string().trim().min(2, 'Designation is required.').max(140),
  departmentRole: z.string().trim().max(140).optional().default(''),
  photo: z.string().trim().max(VALIDATION_LIMITS.urlMaxLength).optional().default(''),
  photoPosition: photoPositionSchema.default({ x: 50, y: 20 }),
  shortBio: z.string().trim().max(VALIDATION_LIMITS.shortBioMaxLength).optional().default(''),
  biography: z.string().trim().max(VALIDATION_LIMITS.biographyMaxLength).optional().default(''),
  qualifications: z
    .array(
      z.object({
        degree: z.string().trim().min(1, 'Degree is required.').max(120),
        field: z.string().trim().max(160).optional().default(''),
        institution: z.string().trim().max(200).optional().default(''),
        year: z.string().trim().max(20).optional().default(''),
      }),
    )
    .max(VALIDATION_LIMITS.maxQualifications),
  researchInterests: z
    .array(z.string().trim().min(1).max(80))
    .max(VALIDATION_LIMITS.maxResearchInterests),
  teachingAreas: z
    .array(z.string().trim().min(1).max(100))
    .max(VALIDATION_LIMITS.maxTeachingAreas),
  email: z
    .string()
    .trim()
    .refine((v) => v === '' || VALIDATION_PATTERNS.email.test(v), {
      message: 'Enter a valid email address.',
    })
    .optional()
    .default(''),
  phone: z.string().trim().max(60).optional().default(''),
  officeHours: z.string().trim().max(200).optional().default(''),
  links: z
    .array(
      z.object({
        label: z.string().trim().min(1, 'Label is required.').max(80),
        url: z
          .string()
          .trim()
          .min(1, 'URL is required.')
          .max(VALIDATION_LIMITS.urlMaxLength)
          .refine((val) => val.startsWith('https://') || val.startsWith('http://'), {
            message: 'Use a full https:// URL.',
          }),
      }),
    )
    .max(VALIDATION_LIMITS.maxFacultyLinks),
  publications: z
    .array(
      z.object({
        title: z.string().trim().min(1, 'Publication title is required.').max(260),
        venue: z.string().trim().max(200).optional().default(''),
        year: z.string().trim().max(20).optional().default(''),
        url: optionalSafeUrl.optional().default(''),
      }),
    )
    .max(VALIDATION_LIMITS.maxFacultyPublications),
  visible: z.boolean().default(true),
});

export type FacultyFormValues = z.infer<typeof facultyFormSchema>;

export const siteSettingsFormSchema = z.object({
  departmentName: z.string().trim().min(2, 'Department name is required.').max(160),
  departmentShortName: z.string().trim().min(2, 'Short name is required.').max(80),
  universityName: z.string().trim().min(2, 'University name is required.').max(160),
  logo: z.string().trim().max(500).optional().default(''),
  favicon: z.string().trim().max(500).optional().default(''),
  tagline: z.string().trim().min(4, 'Tagline is required.').max(260),
  contactEmail: z
    .string()
    .trim()
    .regex(VALIDATION_PATTERNS.email, 'Enter a valid contact email.'),
  phone: z.string().trim().max(60).optional().default(''),
  address: z.string().trim().min(4, 'Address is required.').max(320),
  mapLink: optionalSafeUrl.optional().default(''),
  footerText: z.string().trim().min(4, 'Footer text is required.').max(320),
  socialLinks: z.object({
    website: optionalSafeUrl.optional().default(''),
    facebook: optionalSafeUrl.optional().default(''),
    instagram: optionalSafeUrl.optional().default(''),
    youtube: optionalSafeUrl.optional().default(''),
    linkedin: optionalSafeUrl.optional().default(''),
  }),
  customSocialLinks: z
    .array(
      z.object({
        label: z.string().trim().min(1, 'Platform label is required.').max(60),
        url: z
          .string()
          .trim()
          .min(1, 'URL is required.')
          .max(300)
          .refine((v) => v.startsWith('https://') || v.startsWith('http://'), {
            message: 'Use a full https:// URL.',
          }),
      }),
    )
    .max(VALIDATION_LIMITS.maxCustomSocialLinks)
    .default([]),
  seo: z.object({
    siteTitle: z.string().trim().max(160).optional().default(''),
    description: z.string().trim().max(320).optional().default(''),
    ogImage: z.string().trim().max(500).optional().default(''),
  }),
  navigation: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        label: z.string().trim().min(1, 'Label is required.').max(60),
        link: z.string().trim().min(1, 'Link is required.').max(200),
        order: z.number().int().min(0).max(100),
        visible: z.boolean(),
      }),
    )
    .max(VALIDATION_LIMITS.maxNavigationItems)
    .default([]),
  announcementBanner: z.object({
    enabled: z.boolean().default(false),
    text: z.string().trim().max(240).optional().default(''),
    linkLabel: z.string().trim().max(60).optional().default(''),
    linkHref: optionalSafeUrl.optional().default(''),
  }),
  maintenanceMode: z.boolean().default(false),
  maintenanceMessage: z.string().trim().max(400).optional().default(''),
});

export type SiteSettingsFormValues = z.infer<typeof siteSettingsFormSchema>;

export const pageSectionItemSchema = z.object({
  id: z.string().trim().min(1, 'ID is required.').max(64),
  title: z.string().trim().min(2, 'Item title is required.').max(180),
  subtitle: z.string().trim().max(160).optional().default(''),
  description: z.string().trim().min(4, 'Item description is required.').max(2000),
  badge: z.string().trim().max(60).optional().default(''),
  link: optionalSafeUrl.optional().default(''),
});

export const pageFormSchema = z.object({
  slug: z.enum([
    'home',
    'about',
    'vision-mission',
    'programs',
    'faculty',
    'research',
    'journal',
    'updates',
    'gallery',
    'contact',
  ]),
  eyebrow: z.string().trim().max(120).optional().default(''),
  title: z.string().trim().min(2, 'Page title is required.').max(VALIDATION_LIMITS.titleMaxLength),
  subtitle: z.string().trim().max(600).optional().default(''),
  heroImage: z.string().trim().max(VALIDATION_LIMITS.urlMaxLength).optional().default(''),
  heroAlt: z.string().trim().max(240).optional().default(''),
  body: z.string().trim().max(VALIDATION_LIMITS.postBodyMaxLength).optional().default(''),
  items: z.array(pageSectionItemSchema).max(VALIDATION_LIMITS.maxPageItems).default([]),
  ctaLabel: z.string().trim().max(80).optional().default(''),
  ctaHref: optionalSafeUrl.optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
  status: z.enum(['draft', 'published']),
});

export type PageFormValues = z.infer<typeof pageFormSchema>;
