import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeRichHtml, stripHtmlToText } from '../lib/format';
import { slugifyTitle } from '../lib/slug';
import {
  VALIDATION_LIMITS,
  type FacultyExternalLink,
  type FacultyMember,
  type FacultyMemberInput,
  type FacultyPublication,
  type FacultyQualification,
  type PhotoPosition,
} from '../types';
import {
  assertEmail,
  clampOrder,
  clampString,
  clampStringList,
  normalizeId,
  normalizeSlug,
  sanitizeSafeUrl,
} from './validation';

const COLLECTION = 'faculty';

const DEFAULT_PHOTO_POSITION: PhotoPosition = { x: 50, y: 20 };

function sortFacultyByOrder(items: FacultyMember[]): FacultyMember[] {
  return [...items].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

function clampPhotoPosition(pos?: Partial<PhotoPosition>): PhotoPosition {
  const x = typeof pos?.x === 'number' && Number.isFinite(pos.x) ? pos.x : DEFAULT_PHOTO_POSITION.x;
  const y = typeof pos?.y === 'number' && Number.isFinite(pos.y) ? pos.y : DEFAULT_PHOTO_POSITION.y;
  return {
    x: Math.min(100, Math.max(0, Math.round(x))),
    y: Math.min(100, Math.max(0, Math.round(y))),
  };
}

function normalizeQualificationsInput(raw: unknown): FacultyQualification[] {
  if (Array.isArray(raw)) {
    return raw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        degree: clampString(String(item.degree ?? ''), 120),
        field: clampString(String(item.field ?? ''), 160),
        institution: clampString(String(item.institution ?? ''), 200),
        year: clampString(String(item.year ?? ''), 20),
      }))
      .filter((entry) => entry.degree.length > 0)
      .slice(0, VALIDATION_LIMITS.maxQualifications);
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .slice(0, VALIDATION_LIMITS.maxQualifications)
      .map((degree) => ({
        degree: clampString(degree, 120),
        field: '',
        institution: '',
        year: '',
      }));
  }
  return [];
}

function normalizeLinksInput(raw: unknown): FacultyExternalLink[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      label: clampString(String(item.label ?? ''), 80),
      url: sanitizeSafeUrl(String(item.url ?? ''), VALIDATION_LIMITS.urlMaxLength, {
        allowRelative: false,
        allowMailto: true,
        allowHash: false,
      }),
    }))
    .filter((item) => item.label.length > 0 && item.url.length > 0)
    .slice(0, VALIDATION_LIMITS.maxFacultyLinks);
}

function normalizePublicationsInput(raw: unknown): FacultyPublication[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const url = sanitizeSafeUrl(String(item.url ?? ''), VALIDATION_LIMITS.urlMaxLength, {
        allowRelative: true,
        allowMailto: false,
        allowHash: false,
      });
      return {
        title: clampString(String(item.title ?? ''), 260),
        venue: clampString(String(item.venue ?? ''), 200),
        year: clampString(String(item.year ?? ''), 20),
        ...(url ? { url } : {}),
      };
    })
    .filter((item) => item.title.length > 0)
    .slice(0, VALIDATION_LIMITS.maxFacultyPublications);
}

/**
 * Normalizes both legacy Step 1/2 faculty documents and extended Step 4 documents
 * into a unified, type-safe FacultyMember record.
 */
export function normalizeFacultyDocument(
  id: string,
  raw: Record<string, unknown>,
): FacultyMember {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const slug =
    typeof raw.slug === 'string' && raw.slug.trim().length > 0
      ? raw.slug.trim()
      : slugifyTitle(name || id);
  const biography = typeof raw.biography === 'string' ? raw.biography : '';
  const shortBioRaw = typeof raw.shortBio === 'string' ? raw.shortBio.trim() : '';
  const shortBio = shortBioRaw || stripHtmlToText(biography).slice(0, 220);

  return {
    id,
    name,
    slug,
    designation: typeof raw.designation === 'string' ? raw.designation : '',
    departmentRole: typeof raw.departmentRole === 'string' ? raw.departmentRole : '',
    photo: typeof raw.photo === 'string' ? raw.photo : '',
    photoPosition: clampPhotoPosition(raw.photoPosition as Partial<PhotoPosition> | undefined),
    qualifications: normalizeQualificationsInput(raw.qualifications),
    researchInterests: Array.isArray(raw.researchInterests)
      ? raw.researchInterests.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [],
    teachingAreas: Array.isArray(raw.teachingAreas)
      ? raw.teachingAreas.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      : [],
    biography,
    shortBio,
    email: typeof raw.email === 'string' ? raw.email : '',
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    officeHours: typeof raw.officeHours === 'string' ? raw.officeHours : '',
    links: normalizeLinksInput(raw.links),
    publications: normalizePublicationsInput(raw.publications),
    order: typeof raw.order === 'number' ? raw.order : 0,
    visible: Boolean(raw.visible),
    createdAt: (raw.createdAt as FacultyMember['createdAt']) ?? null,
    updatedAt: (raw.updatedAt as FacultyMember['updatedAt']) ?? null,
  };
}

/**
 * Formats structured qualifications into a concise scholarly summary line for cards and headers.
 */
export function formatQualificationsSummary(qualifications: FacultyQualification[]): string {
  return qualifications
    .map((entry) => {
      if (entry.field && !entry.degree.toLowerCase().includes(entry.field.toLowerCase())) {
        return `${entry.degree} (${entry.field})`;
      }
      return entry.degree;
    })
    .filter(Boolean)
    .join(', ');
}

function sanitizeFacultyMember(input: FacultyMemberInput): FacultyMemberInput {
  const name = clampString(input.name, 140);
  return {
    name,
    slug: normalizeSlug(input.slug || slugifyTitle(name)),
    designation: clampString(input.designation, 140),
    departmentRole: clampString(input.departmentRole ?? '', 140),
    photo: sanitizeSafeUrl(input.photo, VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
      allowMailto: false,
      allowHash: false,
    }),
    photoPosition: clampPhotoPosition(input.photoPosition),
    qualifications: normalizeQualificationsInput(input.qualifications),
    researchInterests: clampStringList(
      input.researchInterests,
      VALIDATION_LIMITS.maxResearchInterests,
    ),
    teachingAreas: clampStringList(
      input.teachingAreas ?? [],
      VALIDATION_LIMITS.maxTeachingAreas,
      100,
    ),
    biography: clampString(
      input.biography ? sanitizeRichHtml(input.biography) : '',
      VALIDATION_LIMITS.biographyMaxLength,
    ),
    shortBio: clampString(input.shortBio ?? '', VALIDATION_LIMITS.shortBioMaxLength),
    email: assertEmail(input.email, true),
    phone: clampString(input.phone ?? '', 60),
    officeHours: clampString(input.officeHours ?? '', 200),
    links: normalizeLinksInput(input.links),
    publications: normalizePublicationsInput(input.publications),
    order: clampOrder(input.order),
    visible: Boolean(input.visible),
  };
}

export function subscribeFaculty(
  options: { includeHidden?: boolean },
  onData: (members: FacultyMember[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeHidden
    ? query(colRef, limit(100))
    : query(colRef, where('visible', '==', true), limit(60));

  return onSnapshot(
    q,
    (snapshot) => {
      const members: FacultyMember[] = snapshot.docs.map((d) =>
        normalizeFacultyDocument(d.id, d.data() as Record<string, unknown>),
      );
      onData(sortFacultyByOrder(members));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

/**
 * Subscribes to visible (or all, for admins) faculty and resolves a profile by slug or doc ID.
 * Using the visible-filtered collection query guarantees zero composite index errors and
 * ensures legacy documents without an explicit `slug` field remain seamlessly resolvable
 * while strictly blocking hidden faculty on public routes.
 */
export function subscribeFacultyBySlug(
  slugOrId: string,
  options: { includeHidden?: boolean },
  onData: (member: FacultyMember | null, fromFirestore: boolean, collectionSeeded: boolean) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeHidden
    ? query(colRef, limit(100))
    : query(colRef, where('visible', '==', true), limit(60));

  return onSnapshot(
    q,
    (snapshot) => {
      const collectionSeeded = !snapshot.empty;
      const members = snapshot.docs.map((d) =>
        normalizeFacultyDocument(d.id, d.data() as Record<string, unknown>),
      );
      const match =
        members.find((m) => m.slug === slugOrId || m.id === slugOrId) ?? null;
      onData(match, Boolean(match), collectionSeeded);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${slugOrId}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export function subscribeFacultyById(
  id: string,
  onData: (member: FacultyMember | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, COLLECTION, id),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(normalizeFacultyDocument(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${id}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function createFacultyMember(
  input: FacultyMemberInput,
  customId?: string,
): Promise<string> {
  const payload = sanitizeFacultyMember(input);
  const id = normalizeId(customId || payload.slug);
  try {
    await setDoc(doc(db, COLLECTION, id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${id}`);
  }
}

export async function updateFacultyMember(id: string, input: FacultyMemberInput): Promise<void> {
  const safeId = normalizeId(id);
  const payload = sanitizeFacultyMember(input);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function reorderFacultyMembers(orderedIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((rawId, idx) => {
      batch.update(doc(db, COLLECTION, normalizeId(rawId)), {
        order: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION);
  }
}

export async function setFacultyVisibility(id: string, visible: boolean): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      visible: Boolean(visible),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function deleteFacultyMember(id: string): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
