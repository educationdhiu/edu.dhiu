import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  SEED_HOME_CONTENT,
  SEED_PAGES,
  SEED_SITE_SETTINGS,
} from '../lib/firebase';
import {
  subscribeFaculty,
  subscribeGallery,
  subscribeHomeContent,
  subscribePages,
  subscribePosts,
  subscribeSiteSettings,
  subscribeUpdates,
} from '../services';
import {
  DEFAULT_HOME_SECTION_ORDER,
  DEFAULT_HOME_SECTION_VISIBILITY,
  type DepartmentPageContent,
  type FacultyMember,
  type GalleryItem,
  type HomeContent,
  type Post,
  type SiteSettings,
  type UpdateItem,
} from '../types';
import { useAuth } from './useAuth';

export interface CachedSlice<T> {
  data: T;
  loading: boolean;
  error: Error | null;
  isFromFirestore: boolean;
}

export const FALLBACK_SETTINGS: SiteSettings = {
  id: 'default',
  ...SEED_SITE_SETTINGS,
  updatedAt: null,
};

export const FALLBACK_HOME: HomeContent = {
  id: 'default',
  ...SEED_HOME_CONTENT,
  updatedAt: null,
};

export const FALLBACK_PAGES: DepartmentPageContent[] = SEED_PAGES.map((entry) => ({
  id: entry.id,
  ...entry.data,
  updatedAt: null,
}));

function mergeSiteSettings(doc: Partial<SiteSettings> | null): SiteSettings {
  if (!doc) return FALLBACK_SETTINGS;
  return {
    ...FALLBACK_SETTINGS,
    ...doc,
    id: doc.id ?? 'default',
    socialLinks: {
      ...FALLBACK_SETTINGS.socialLinks,
      ...(doc.socialLinks ?? {}),
    },
    customSocialLinks: Array.isArray(doc.customSocialLinks)
      ? doc.customSocialLinks
      : (FALLBACK_SETTINGS.customSocialLinks ?? []),
    seo: {
      siteTitle: doc.seo?.siteTitle ?? FALLBACK_SETTINGS.seo?.siteTitle ?? '',
      description: doc.seo?.description ?? FALLBACK_SETTINGS.seo?.description ?? '',
      ogImage: doc.seo?.ogImage ?? FALLBACK_SETTINGS.seo?.ogImage ?? '',
    },
    navigation:
      Array.isArray(doc.navigation) && doc.navigation.length > 0
        ? doc.navigation
        : (FALLBACK_SETTINGS.navigation ?? []),
    announcementBanner: {
      enabled: Boolean(doc.announcementBanner?.enabled),
      text: doc.announcementBanner?.text ?? '',
      linkLabel: doc.announcementBanner?.linkLabel ?? '',
      linkHref: doc.announcementBanner?.linkHref ?? '',
    },
    maintenanceMode: Boolean(doc.maintenanceMode),
    maintenanceMessage: doc.maintenanceMessage || FALLBACK_SETTINGS.maintenanceMessage || '',
    updatedAt: doc.updatedAt ?? null,
  };
}

function mergeHomeContent(doc: Partial<HomeContent> | null): HomeContent {
  if (!doc) return FALLBACK_HOME;
  return {
    id: doc.id ?? 'default',
    hero: { ...FALLBACK_HOME.hero, ...(doc.hero ?? {}) },
    about: { ...FALLBACK_HOME.about, ...(doc.about ?? {}) },
    pillars:
      Array.isArray(doc.pillars) && doc.pillars.length > 0 ? doc.pillars : FALLBACK_HOME.pillars,
    pullQuote: { ...FALLBACK_HOME.pullQuote, ...(doc.pullQuote ?? {}) },
    spotlight: {
      ...FALLBACK_HOME.spotlight,
      ...(doc.spotlight ?? {}),
      bullets:
        Array.isArray(doc.spotlight?.bullets) && doc.spotlight.bullets.length > 0
          ? doc.spotlight.bullets
          : FALLBACK_HOME.spotlight.bullets,
    },
    updatesSection: { ...FALLBACK_HOME.updatesSection, ...(doc.updatesSection ?? {}) },
    campusSection: { ...FALLBACK_HOME.campusSection, ...(doc.campusSection ?? {}) },
    facultySection: { ...FALLBACK_HOME.facultySection, ...(doc.facultySection ?? {}) },
    journalSection: { ...FALLBACK_HOME.journalSection, ...(doc.journalSection ?? {}) },
    contact: { ...FALLBACK_HOME.contact, ...(doc.contact ?? {}) },
    sectionOrder:
      Array.isArray(doc.sectionOrder) && doc.sectionOrder.length > 0
        ? doc.sectionOrder
        : DEFAULT_HOME_SECTION_ORDER,
    sectionVisibility: {
      ...DEFAULT_HOME_SECTION_VISIBILITY,
      ...(doc.sectionVisibility ?? {}),
    },
    updatedAt: doc.updatedAt ?? null,
  };
}

interface PublicDataContextValue {
  siteSettings: CachedSlice<SiteSettings>;
  homeContent: CachedSlice<HomeContent>;
  pages: CachedSlice<DepartmentPageContent[]>;
  posts: CachedSlice<Post[]>;
  updates: CachedSlice<UpdateItem[]>;
  faculty: CachedSlice<FacultyMember[]>;
  gallery: CachedSlice<GalleryItem[]>;
}

const PublicDataContext = createContext<PublicDataContextValue | null>(null);

/**
 * Maintains single-instance live Firestore subscriptions for all public collections
 * across the entire SPA session, eliminating duplicate listeners across Navbar, Footer,
 * and route transitions while staying synced in real time with IndexedDB offline cache.
 */
export function PublicDataProvider({ children }: { children: ReactNode }) {
  const { authReady } = useAuth();

  const [siteSettings, setSiteSettings] = useState<CachedSlice<SiteSettings>>({
    data: FALLBACK_SETTINGS,
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [homeContent, setHomeContent] = useState<CachedSlice<HomeContent>>({
    data: FALLBACK_HOME,
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [posts, setPosts] = useState<CachedSlice<Post[]>>({
    data: [],
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [updates, setUpdates] = useState<CachedSlice<UpdateItem[]>>({
    data: [],
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [faculty, setFaculty] = useState<CachedSlice<FacultyMember[]>>({
    data: [],
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [gallery, setGallery] = useState<CachedSlice<GalleryItem[]>>({
    data: [],
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  const [pages, setPages] = useState<CachedSlice<DepartmentPageContent[]>>({
    data: FALLBACK_PAGES,
    loading: true,
    error: null,
    isFromFirestore: false,
  });

  useEffect(() => {
    if (!authReady) return;

    const unsubSettings = subscribeSiteSettings(
      (doc) => {
        setSiteSettings({
          data: doc ? mergeSiteSettings(doc) : FALLBACK_SETTINGS,
          loading: false,
          error: null,
          isFromFirestore: Boolean(doc),
        });
      },
      (err) => {
        setSiteSettings((prev) => ({ ...prev, loading: false, error: err }));
      },
    );

    const unsubHome = subscribeHomeContent(
      (doc) => {
        setHomeContent({
          data: doc ? mergeHomeContent(doc) : FALLBACK_HOME,
          loading: false,
          error: null,
          isFromFirestore: Boolean(doc),
        });
      },
      (err) => {
        setHomeContent((prev) => ({ ...prev, loading: false, error: err }));
      },
    );

    const unsubPosts = subscribePosts(
      { includeDrafts: false },
      (items) => {
        setPosts({
          data: items.filter((post) => post.status === 'published'),
          loading: false,
          error: null,
          isFromFirestore: true,
        });
      },
      (err) => {
        setPosts((prev) => ({
          ...prev,
          loading: false,
          error: err,
        }));
      },
    );

    const unsubUpdates = subscribeUpdates(
      { includeDrafts: false },
      (items) => {
        setUpdates({
          data: items.filter((item) => item.status === 'published'),
          loading: false,
          error: null,
          isFromFirestore: true,
        });
      },
      (err) => {
        setUpdates((prev) => ({
          ...prev,
          loading: false,
          error: err,
        }));
      },
    );

    const unsubFaculty = subscribeFaculty(
      { includeHidden: false },
      (members) => {
        setFaculty({
          data: members.filter((m) => m.visible),
          loading: false,
          error: null,
          isFromFirestore: true,
        });
      },
      (err) => {
        setFaculty((prev) => ({
          ...prev,
          loading: false,
          error: err,
        }));
      },
    );

    const unsubGallery = subscribeGallery(
      (items) => {
        setGallery({
          data: items,
          loading: false,
          error: null,
          isFromFirestore: true,
        });
      },
      (err) => {
        setGallery((prev) => ({
          ...prev,
          loading: false,
          error: err,
        }));
      },
    );

    const unsubPages = subscribePages(
      { includeDrafts: false },
      (items) => {
        const map = new Map(items.map((item) => [item.id, item]));
        const merged = FALLBACK_PAGES.map((fallback) => map.get(fallback.id) ?? fallback);
        setPages({
          data: merged,
          loading: false,
          error: null,
          isFromFirestore: items.length > 0,
        });
      },
      (err) => {
        setPages((prev) => ({
          ...prev,
          loading: false,
          error: err,
        }));
      },
    );

    return () => {
      unsubSettings();
      unsubHome();
      unsubPosts();
      unsubUpdates();
      unsubFaculty();
      unsubGallery();
      unsubPages();
    };
  }, [authReady]);

  const value = useMemo<PublicDataContextValue>(
    () => ({
      siteSettings,
      homeContent,
      pages,
      posts,
      updates,
      faculty,
      gallery,
    }),
    [siteSettings, homeContent, pages, posts, updates, faculty, gallery],
  );

  return <PublicDataContext.Provider value={value}>{children}</PublicDataContext.Provider>;
}

export function usePublicDataContext(): PublicDataContextValue | null {
  return useContext(PublicDataContext);
}
