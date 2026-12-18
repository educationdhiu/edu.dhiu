import {
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeRichHtml } from '../lib/format';
import { VALIDATION_LIMITS, type PublishStatus, type UpdateInput, type UpdateItem } from '../types';
import {
  assertIsoDate,
  clampString,
  normalizeId,
  normalizeSlug,
  sanitizeSafeUrl,
} from './validation';

const COLLECTION = 'updates';

function sortUpdates(items: UpdateItem[]): UpdateItem[] {
  return [...items].sort((a, b) => {
    const pinnedDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
    if (pinnedDiff !== 0) return pinnedDiff;
    return b.date.localeCompare(a.date);
  });
}

function sanitizeUpdate(input: UpdateInput): UpdateInput {
  const cleanDescription = sanitizeRichHtml(input.description);
  const endDate = input.endDate?.trim() ? assertIsoDate(input.endDate.trim()) : '';
  return {
    title: clampString(input.title, VALIDATION_LIMITS.titleMaxLength),
    slug: normalizeSlug(input.slug || input.title),
    kind: input.kind,
    date: assertIsoDate(input.date),
    endDate,
    time: clampString(input.time ?? '', 80),
    location: clampString(input.location, 200),
    shortDescription: clampString(input.shortDescription ?? '', 400),
    description: clampString(cleanDescription, VALIDATION_LIMITS.updateDescriptionMaxLength),
    coverImage: sanitizeSafeUrl(input.coverImage ?? '', VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
    }),
    coverAlt: clampString(input.coverAlt ?? '', 240),
    link: sanitizeSafeUrl(input.link, VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
      allowMailto: true,
      allowHash: true,
    }),
    officialNotice: Boolean(input.officialNotice),
    pinned: Boolean(input.pinned),
    status: input.status,
  };
}

export function subscribeUpdates(
  options: { includeDrafts?: boolean },
  onData: (items: UpdateItem[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeDrafts
    ? query(colRef, limit(200))
    : query(colRef, where('status', '==', 'published'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: UpdateItem[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<UpdateItem, 'id'>),
      }));
      onData(sortUpdates(items));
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

export function subscribeUpdateBySlug(
  slug: string,
  options: { includeDrafts?: boolean },
  onData: (item: UpdateItem | null, fromFirestore: boolean) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeDrafts
    ? query(colRef, where('slug', '==', slug))
    : query(colRef, where('status', '==', 'published'), where('slug', '==', slug));

  return onSnapshot(
    q,
    (snapshot) => {
      const match = snapshot.docs[0];
      if (!match) {
        onData(null, false);
        return;
      }
      onData({ id: match.id, ...(match.data() as Omit<UpdateItem, 'id'>) }, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${slug}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function incrementUpdateViewOnce(updateId: string): Promise<void> {
  if (typeof window === 'undefined' || !updateId) return;
  const sessionKey = `dhiu_elm_viewed_update_${updateId}`;
  try {
    if (window.sessionStorage.getItem(sessionKey)) {
      return;
    }
    window.sessionStorage.setItem(sessionKey, '1');
    const safeId = normalizeId(updateId);
    await updateDoc(doc(db, COLLECTION, safeId), {
      viewCount: increment(1),
    });
  } catch {
    try {
      window.sessionStorage.removeItem(sessionKey);
    } catch {
      // Ignore storage access restrictions
    }
  }
}

export async function createUpdate(input: UpdateInput, customId?: string): Promise<string> {
  const payload = sanitizeUpdate(input);
  const id = normalizeId(customId || payload.slug);
  try {
    await setDoc(doc(db, COLLECTION, id), {
      ...payload,
      viewCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${COLLECTION}/${id}`);
  }
}

export async function updateUpdate(id: string, input: UpdateInput): Promise<void> {
  const safeId = normalizeId(id);
  const payload = sanitizeUpdate(input);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function setUpdateStatus(id: string, status: PublishStatus): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function deleteUpdate(id: string): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
