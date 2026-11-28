import { doc, getDoc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  DEFAULT_HOME_SECTION_ORDER,
  DEFAULT_HOME_SECTION_VISIBILITY,
  VALIDATION_LIMITS,
  type HomeContent,
  type HomeContentInput,
  type HomeSectionKey,
  type PillarIconName,
  type SectionIntroContent,
} from '../types';
import { clampString, clampStringList, normalizeId, sanitizeSafeUrl } from './validation';

const COLLECTION = 'homeContent';
const DOC_ID = 'default';
const DOC_PATH = `${COLLECTION}/${DOC_ID}`;

const VALID_PILLAR_ICONS = new Set<PillarIconName>([
  'compass',
  'book',
  'layers',
  'target',
  'graduation',
  'award',
  'globe',
  'heart',
]);

const VALID_SECTION_KEYS = new Set<HomeSectionKey>(DEFAULT_HOME_SECTION_ORDER);

function sanitizeSectionOrder(order?: HomeSectionKey[]): HomeSectionKey[] {
  if (!Array.isArray(order) || order.length === 0) return [...DEFAULT_HOME_SECTION_ORDER];
  const seen = new Set<HomeSectionKey>();
  const cleaned: HomeSectionKey[] = [];
  for (const key of order) {
    if (VALID_SECTION_KEYS.has(key) && !seen.has(key)) {
      seen.add(key);
      cleaned.push(key);
    }
  }
  for (const key of DEFAULT_HOME_SECTION_ORDER) {
    if (!seen.has(key)) cleaned.push(key);
  }
  return cleaned;
}

function sanitizeSectionVisibility(
  vis?: Partial<Record<HomeSectionKey, boolean>>,
): Record<HomeSectionKey, boolean> {
  return {
    hero: vis?.hero !== false,
    about: vis?.about !== false,
    updates: vis?.updates !== false,
    campus: vis?.campus !== false,
    faculty: vis?.faculty !== false,
    journal: vis?.journal !== false,
    contact: vis?.contact !== false,
  };
}

function sanitizeSectionIntro(section: SectionIntroContent): SectionIntroContent {
  return {
    eyebrow: clampString(section.eyebrow, 100),
    heading: clampString(section.heading, 200),
    highlightedWords: clampStringList(section.highlightedWords, 4, 80),
    intro: clampString(section.intro, 600),
  };
}

function sanitizeHomeContent(input: HomeContentInput): HomeContentInput {
  return {
    hero: {
      eyebrow: clampString(input.hero.eyebrow, 140),
      headline: clampString(input.hero.headline, 200),
      highlightedWords: clampStringList(
        input.hero.highlightedWords,
        VALIDATION_LIMITS.maxHighlightedWords,
      ),
      subtext: clampString(input.hero.subtext, 600),
      primaryButtonLabel: clampString(input.hero.primaryButtonLabel, 60),
      primaryButtonLink: sanitizeSafeUrl(input.hero.primaryButtonLink, 200, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
      secondaryButtonLabel: clampString(input.hero.secondaryButtonLabel, 60),
      secondaryButtonLink: sanitizeSafeUrl(input.hero.secondaryButtonLink, 200, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
      image: sanitizeSafeUrl(input.hero.image, 500, {
        allowRelative: true,
        allowMailto: false,
        allowHash: false,
      }),
      stats: input.hero.stats.slice(0, VALIDATION_LIMITS.maxHeroStats).map((stat) => ({
        label: clampString(stat.label, 80),
        value: clampString(stat.value, 40),
        detail: clampString(stat.detail, 140),
      })),
    },
    about: {
      eyebrow: clampString(input.about.eyebrow, 100),
      heading: clampString(input.about.heading, 240),
      highlightedWords: clampStringList(input.about.highlightedWords, 4, 80),
      lead: clampString(input.about.lead, 500),
      body: clampString(input.about.body, 3000),
      image: sanitizeSafeUrl(input.about.image, 500, {
        allowRelative: true,
        allowMailto: false,
        allowHash: false,
      }),
      imageCaption: clampString(input.about.imageCaption, 260),
    },
    pillars: input.pillars.slice(0, VALIDATION_LIMITS.maxPillars).map((pillar) => ({
      id: normalizeId(pillar.id || pillar.title),
      title: clampString(pillar.title, 120),
      tag: clampString(pillar.tag, 80),
      icon: pillar.icon && VALID_PILLAR_ICONS.has(pillar.icon) ? pillar.icon : 'compass',
      description: clampString(pillar.description, 800),
    })),
    pullQuote: {
      text: clampString(input.pullQuote.text, 600),
      attribution: clampString(input.pullQuote.attribution, 140),
      role: clampString(input.pullQuote.role, 160),
    },
    spotlight: {
      eyebrow: clampString(input.spotlight.eyebrow, 100),
      title: clampString(input.spotlight.title, 200),
      description: clampString(input.spotlight.description, 800),
      bullets: clampStringList(input.spotlight.bullets, VALIDATION_LIMITS.maxSpotlightBullets, 160),
      image: sanitizeSafeUrl(input.spotlight.image, 500, {
        allowRelative: true,
        allowMailto: false,
        allowHash: false,
      }),
      linkLabel: clampString(input.spotlight.linkLabel, 80),
      linkHref: sanitizeSafeUrl(input.spotlight.linkHref, 240, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
    },
    updatesSection: sanitizeSectionIntro(input.updatesSection),
    campusSection: {
      ...sanitizeSectionIntro(input.campusSection),
      reflectionEyebrow: clampString(input.campusSection.reflectionEyebrow, 100),
      reflectionTitle: clampString(input.campusSection.reflectionTitle, 200),
      reflectionDescription: clampString(input.campusSection.reflectionDescription, 500),
      reflectionLinkLabel: clampString(input.campusSection.reflectionLinkLabel, 80),
      reflectionLinkHref: sanitizeSafeUrl(input.campusSection.reflectionLinkHref, 240, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
    },
    facultySection: sanitizeSectionIntro(input.facultySection),
    journalSection: sanitizeSectionIntro(input.journalSection),
    contact: {
      eyebrow: clampString(input.contact.eyebrow, 100),
      heading: clampString(input.contact.heading, 200),
      highlightedWords: clampStringList(input.contact.highlightedWords, 4, 80),
      description: clampString(input.contact.description, 600),
      officeHours: clampString(input.contact.officeHours, 160),
      ctaLabel: clampString(input.contact.ctaLabel, 80),
      ctaHref: sanitizeSafeUrl(input.contact.ctaHref, 240, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
      websiteLabel: clampString(input.contact.websiteLabel, 80),
    },
    sectionOrder: sanitizeSectionOrder(input.sectionOrder),
    sectionVisibility: sanitizeSectionVisibility(
      input.sectionVisibility ?? DEFAULT_HOME_SECTION_VISIBILITY,
    ),
  };
}

export async function getHomeContent(): Promise<HomeContent | null> {
  try {
    const snap = await getDoc(doc(db, COLLECTION, DOC_ID));
    if (!snap.exists()) {
      return null;
    }
    return { id: snap.id, ...(snap.data() as Omit<HomeContent, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, DOC_PATH);
  }
}

export function subscribeHomeContent(
  onData: (content: HomeContent | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, COLLECTION, DOC_ID),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData({ id: snap.id, ...(snap.data() as Omit<HomeContent, 'id'>) });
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

export async function saveHomeContent(input: HomeContentInput): Promise<void> {
  const payload = sanitizeHomeContent(input);
  try {
    await setDoc(doc(db, COLLECTION, DOC_ID), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, DOC_PATH);
  }
}
