import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { assertPermission } from '../lib/permissions';
import {
  VALIDATION_LIMITS,
  type AdminRole,
  type SiteSettings,
  type SiteSettingsInput,
} from '../types';
import { assertEmail, clampString, normalizeId, sanitizeSafeUrl } from './validation';

const COLLECTION = 'siteSettings';
const DOC_ID = 'default';
const DOC_PATH = `${COLLECTION}/${DOC_ID}`;

function sanitizeSiteSettings(input: SiteSettingsInput): SiteSettingsInput {
  const customSocialLinks = Array.isArray(input.customSocialLinks)
    ? input.customSocialLinks
        .slice(0, VALIDATION_LIMITS.maxCustomSocialLinks)
        .map((item) => ({
          label: clampString(item.label, 60),
          url: sanitizeSafeUrl(item.url, 300, {
            allowRelative: false,
            allowMailto: true,
            allowHash: false,
          }),
        }))
        .filter((item) => item.label.length > 0 && item.url.length > 0)
    : [];

  const navigation = Array.isArray(input.navigation)
    ? input.navigation
        .slice(0, VALIDATION_LIMITS.maxNavigationItems)
        .map((item, idx) => ({
          id: normalizeId(item.id || `nav-${idx + 1}`),
          label: clampString(item.label, 60),
          link: sanitizeSafeUrl(item.link, 200, {
            allowRelative: true,
            allowMailto: true,
            allowHash: true,
          }),
          order: typeof item.order === 'number' ? Math.max(0, Math.min(100, Math.round(item.order))) : idx + 1,
          visible: item.visible !== false,
        }))
        .filter((item) => item.label.length > 0 && item.link.length > 0)
    : [];

  const website = sanitizeSafeUrl(input.socialLinks?.website, 300, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });
  const facebook = sanitizeSafeUrl(input.socialLinks?.facebook, 300, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });
  const instagram = sanitizeSafeUrl(input.socialLinks?.instagram, 300, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });
  const youtube = sanitizeSafeUrl(input.socialLinks?.youtube, 300, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });
  const linkedin = sanitizeSafeUrl(input.socialLinks?.linkedin, 300, {
    allowRelative: false,
    allowMailto: false,
    allowHash: false,
  });

  return {
    departmentName: clampString(input.departmentName, 160),
    departmentShortName: clampString(input.departmentShortName, 80),
    universityName: clampString(input.universityName, 160),
    logo: sanitizeSafeUrl(input.logo, 500, { allowRelative: true, allowMailto: false, allowHash: false }),
    favicon: sanitizeSafeUrl(input.favicon, 500, { allowRelative: true, allowMailto: false, allowHash: false }),
    tagline: clampString(input.tagline, 260),
    contactEmail: assertEmail(input.contactEmail),
    phone: clampString(input.phone, 60),
    address: clampString(input.address, 320),
    mapLink: sanitizeSafeUrl(input.mapLink, 500, { allowRelative: false, allowMailto: false, allowHash: false }),
    socialLinks: {
      ...(website ? { website } : {}),
      ...(facebook ? { facebook } : {}),
      ...(instagram ? { instagram } : {}),
      ...(youtube ? { youtube } : {}),
      ...(linkedin ? { linkedin } : {}),
    },
    customSocialLinks,
    footerText: clampString(input.footerText, 320),
    seo: {
      siteTitle: clampString(input.seo?.siteTitle ?? '', 160),
      description: clampString(input.seo?.description ?? '', 320),
      ogImage: sanitizeSafeUrl(input.seo?.ogImage, 500, {
        allowRelative: true,
        allowMailto: false,
        allowHash: false,
      }),
    },
    navigation,
    announcementBanner: {
      enabled: Boolean(input.announcementBanner?.enabled),
      text: clampString(input.announcementBanner?.text ?? '', 240),
      linkLabel: clampString(input.announcementBanner?.linkLabel ?? '', 60),
      linkHref: sanitizeSafeUrl(input.announcementBanner?.linkHref, 300, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
    },
    maintenanceMode: Boolean(input.maintenanceMode),
    maintenanceMessage: clampString(input.maintenanceMessage ?? '', 400),
  };
}

export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTION, DOC_ID));
    if (!snap.exists()) {
      return null;
    }
    return { id: snap.id, ...(snap.data() as Omit<SiteSettings, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, DOC_PATH);
  }
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, COLLECTION, DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...(snap.data() as Omit<SiteSettings, 'id'>) });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, DOC_PATH);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function saveSiteSettings(
  input: SiteSettingsInput,
  actorRole?: AdminRole | null,
): Promise<void> {
  if (actorRole !== undefined) {
    assertPermission(actorRole, 'manage_site_settings');
  }
  const payload = sanitizeSiteSettings(input);
  try {
    await setDoc(doc(db, COLLECTION, DOC_ID), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DOC_PATH);
  }
}
