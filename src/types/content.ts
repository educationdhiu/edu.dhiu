import type { Timestamp } from 'firebase/firestore';

export type PublishStatus = 'draft' | 'published';

export type PostType = 'article' | 'research note' | 'interview' | 'student voice';

export type UpdateKind = 'event' | 'announcement';

export type MessageStatus = 'unread' | 'read' | 'archived';

export type AdminRole = 'superadmin' | 'editor';

export type LegacyAdminRole = AdminRole | 'super_admin';

export type AuditAction =
  | 'sign_in'
  | 'sign_out'
  | 'password_changed'
  | 'create'
  | 'update'
  | 'delete'
  | 'publish'
  | 'unpublish'
  | 'role_change'
  | 'seed';

export type PillarIconName =
  | 'compass'
  | 'book'
  | 'layers'
  | 'target'
  | 'graduation'
  | 'award'
  | 'globe'
  | 'heart';

export type HomeSectionKey =
  | 'hero'
  | 'about'
  | 'updates'
  | 'campus'
  | 'faculty'
  | 'journal'
  | 'contact';

export const DEFAULT_HOME_SECTION_ORDER: HomeSectionKey[] = [
  'hero',
  'about',
  'updates',
  'campus',
  'faculty',
  'journal',
  'contact',
];

export const DEFAULT_HOME_SECTION_VISIBILITY: Record<HomeSectionKey, boolean> = {
  hero: true,
  about: true,
  updates: true,
  campus: true,
  faculty: true,
  journal: true,
  contact: true,
};

export interface SocialLinks {
  website?: string;
  facebook?: string;
  instagram?: string;
  youtube?: string;
  linkedin?: string;
}

export interface CustomSocialLink {
  label: string;
  url: string;
}

export interface NavigationItem {
  id: string;
  label: string;
  link: string;
  order: number;
  visible: boolean;
}

export interface AnnouncementBanner {
  enabled: boolean;
  text: string;
  linkLabel?: string;
  linkHref?: string;
}

export interface SeoDefaults {
  siteTitle: string;
  description: string;
  ogImage: string;
}

export interface SiteSettings {
  id: string;
  departmentName: string;
  departmentShortName: string;
  universityName: string;
  logo: string;
  favicon?: string;
  tagline: string;
  contactEmail: string;
  phone: string;
  address: string;
  mapLink: string;
  socialLinks: SocialLinks;
  customSocialLinks?: CustomSocialLink[];
  footerText: string;
  seo?: SeoDefaults;
  navigation?: NavigationItem[];
  announcementBanner?: AnnouncementBanner;
  maintenanceMode?: boolean;
  maintenanceMessage?: string;
  updatedAt?: Timestamp | null;
}

export type SiteSettingsInput = Omit<SiteSettings, 'id' | 'updatedAt'>;

export interface HeroStat {
  label: string;
  value: string;
  detail: string;
}

export interface HeroContent {
  eyebrow: string;
  headline: string;
  highlightedWords: string[];
  subtext: string;
  primaryButtonLabel: string;
  primaryButtonLink: string;
  secondaryButtonLabel: string;
  secondaryButtonLink: string;
  image: string;
  stats: HeroStat[];
}

export interface AboutContent {
  eyebrow: string;
  heading: string;
  highlightedWords: string[];
  lead: string;
  body: string;
  image: string;
  imageCaption: string;
}

export interface PillarItem {
  id: string;
  title: string;
  tag: string;
  icon?: PillarIconName;
  description: string;
}

export interface PullQuoteContent {
  text: string;
  attribution: string;
  role: string;
}

export interface SpotlightContent {
  eyebrow: string;
  title: string;
  description: string;
  bullets: string[];
  image: string;
  linkLabel: string;
  linkHref: string;
}

export interface SectionIntroContent {
  eyebrow: string;
  heading: string;
  highlightedWords: string[];
  intro: string;
}

export interface CampusSectionContent extends SectionIntroContent {
  reflectionEyebrow: string;
  reflectionTitle: string;
  reflectionDescription: string;
  reflectionLinkLabel: string;
  reflectionLinkHref: string;
}

export interface ContactSectionContent {
  eyebrow: string;
  heading: string;
  highlightedWords: string[];
  description: string;
  officeHours: string;
  ctaLabel: string;
  ctaHref: string;
  websiteLabel: string;
}

export interface HomeContent {
  id: string;
  hero: HeroContent;
  about: AboutContent;
  pillars: PillarItem[];
  pullQuote: PullQuoteContent;
  spotlight: SpotlightContent;
  updatesSection: SectionIntroContent;
  campusSection: CampusSectionContent;
  facultySection: SectionIntroContent;
  journalSection: SectionIntroContent;
  contact: ContactSectionContent;
  sectionOrder?: HomeSectionKey[];
  sectionVisibility?: Record<HomeSectionKey, boolean>;
  updatedAt?: Timestamp | null;
}

export type HomeContentInput = Omit<HomeContent, 'id' | 'updatedAt'>;

export interface Post {
  id: string;
  title: string;
  slug: string;
  type: PostType;
  author: string;
  authorRole?: string;
  date: string;
  coverImage: string;
  coverAlt?: string;
  coverCaption?: string;
  excerpt: string;
  body: string;
  status: PublishStatus;
  scheduledPublishAt?: string;
  tags: string[];
  viewCount?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type PostInput = Omit<Post, 'id' | 'viewCount' | 'createdAt' | 'updatedAt'>;

export interface UpdateItem {
  id: string;
  title: string;
  slug: string;
  kind: UpdateKind;
  date: string;
  endDate?: string;
  time?: string;
  location: string;
  shortDescription?: string;
  description: string;
  coverImage?: string;
  coverAlt?: string;
  link: string;
  officialNotice?: boolean;
  pinned?: boolean;
  status: PublishStatus;
  viewCount?: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type UpdateInput = Omit<UpdateItem, 'id' | 'viewCount' | 'createdAt' | 'updatedAt'>;

export type PageId =
  | 'home'
  | 'about'
  | 'vision-mission'
  | 'programs'
  | 'faculty'
  | 'research'
  | 'journal'
  | 'updates'
  | 'gallery'
  | 'contact';

export const DEPARTMENT_PAGE_IDS: PageId[] = [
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
];

export interface PageSectionItem {
  id: string;
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  link?: string;
}

export interface DepartmentPageContent {
  id: PageId;
  slug: PageId;
  eyebrow: string;
  title: string;
  subtitle: string;
  heroImage: string;
  heroAlt: string;
  body: string;
  items: PageSectionItem[];
  ctaLabel: string;
  ctaHref: string;
  seoDescription: string;
  status: PublishStatus;
  updatedAt?: Timestamp | null;
}

export type DepartmentPageInput = Omit<DepartmentPageContent, 'id' | 'updatedAt'>;

export interface PhotoPosition {
  x: number;
  y: number;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  altText?: string;
  image: string;
  photoPosition?: PhotoPosition;
  category: string;
  order: number;
  featured?: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type GalleryItemInput = Omit<GalleryItem, 'id' | 'createdAt' | 'updatedAt'>;

export interface FacultyQualification {
  degree: string;
  field: string;
  institution: string;
  year: string;
}

export interface FacultyExternalLink {
  label: string;
  url: string;
}

export interface FacultyPublication {
  title: string;
  venue: string;
  year: string;
  url?: string;
}

export interface FacultyMember {
  id: string;
  name: string;
  slug: string;
  designation: string;
  departmentRole: string;
  photo: string;
  photoPosition: PhotoPosition;
  qualifications: FacultyQualification[];
  researchInterests: string[];
  teachingAreas: string[];
  biography: string;
  shortBio: string;
  email: string;
  phone: string;
  officeHours: string;
  links: FacultyExternalLink[];
  publications: FacultyPublication[];
  order: number;
  visible: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type FacultyMemberInput = Omit<FacultyMember, 'id' | 'createdAt' | 'updatedAt'>;

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: MessageStatus;
  createdAt?: Timestamp | null;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: AdminRole;
  active: boolean;
  mustChangePassword: boolean;
  createdBy: string;
  lastSignInAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  summary: string;
  createdAt?: Timestamp | null;
}

export type AuditLogInput = Omit<AuditLog, 'id' | 'createdAt'>;

/**
 * Validation constants synced verbatim with firebase-blueprint.json and firestore.rules.
 */
export const VALIDATION_LIMITS = {
  idMaxLength: 128,
  slugMaxLength: 140,
  titleMaxLength: 200,
  shortTextMaxLength: 160,
  excerptMaxLength: 500,
  postBodyMaxLength: 50000,
  updateDescriptionMaxLength: 12000,
  biographyMaxLength: 8000,
  shortBioMaxLength: 400,
  captionMaxLength: 400,
  urlMaxLength: 500,
  messageNameMin: 2,
  messageNameMax: 120,
  messageSubjectMin: 2,
  messageSubjectMax: 180,
  messageBodyMin: 10,
  messageBodyMax: 4000,
  maxPostTags: 10,
  maxResearchInterests: 12,
  maxTeachingAreas: 12,
  maxQualifications: 10,
  maxFacultyLinks: 8,
  maxFacultyPublications: 30,
  maxPillars: 4,
  maxHeroStats: 4,
  maxHighlightedWords: 6,
  maxSpotlightBullets: 4,
  maxNavigationItems: 10,
  maxCustomSocialLinks: 8,
  maxPageItems: 20,
  maxOrder: 1000,
} as const;

export const VALIDATION_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  isoDate: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
} as const;
