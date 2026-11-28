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
import {
  VALIDATION_LIMITS,
  type GalleryItem,
  type GalleryItemInput,
  type PhotoPosition,
} from '../types';
import { clampOrder, clampString, normalizeId, sanitizeSafeUrl } from './validation';

const COLLECTION = 'gallery';

function sortGalleryByOrder(items: GalleryItem[]): GalleryItem[] {
  return [...items].sort((a, b) => a.order - b.order);
}

function clampPhotoPosition(pos?: Partial<PhotoPosition>): PhotoPosition {
  const x = typeof pos?.x === 'number' && Number.isFinite(pos.x) ? pos.x : 50;
  const y = typeof pos?.y === 'number' && Number.isFinite(pos.y) ? pos.y : 50;
  return {
    x: Math.min(100, Math.max(0, Math.round(x))),
    y: Math.min(100, Math.max(0, Math.round(y))),
  };
}

function sanitizeGalleryItem(input: GalleryItemInput): GalleryItemInput {
  return {
    title: clampString(input.title, VALIDATION_LIMITS.shortTextMaxLength),
    caption: clampString(input.caption, VALIDATION_LIMITS.captionMaxLength),
    altText: clampString(input.altText ?? '', 240),
    image: sanitizeSafeUrl(input.image, VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
      allowMailto: false,
      allowHash: false,
    }),
    photoPosition: clampPhotoPosition(input.photoPosition),
    category: clampString(input.category, 80),
    order: clampOrder(input.order),
    featured: Boolean(input.featured),
  };
}

export function subscribeGallery(
  onData: (items: GalleryItem[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const q = query(collection(db, COLLECTION), where('order', '>=', 0), limit(60));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: GalleryItem[] = snapshot.docs.map((d) => {
        const raw = d.data() as Omit<GalleryItem, 'id'>;
        return {
          id: d.id,
          ...raw,
          photoPosition: clampPhotoPosition(raw.photoPosition),
          altText: raw.altText ?? '',
          featured: Boolean(raw.featured),
        };
      });
      onData(sortGalleryByOrder(items));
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

export async function createGalleryItem(
  input: GalleryItemInput,
  customId?: string,
): Promise<string> {
  const payload = sanitizeGalleryItem(input);
  const id = normalizeId(customId || `${payload.category}-${Date.now()}`);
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

export async function updateGalleryItem(id: string, input: GalleryItemInput): Promise<void> {
  const safeId = normalizeId(id);
  const payload = sanitizeGalleryItem(input);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function reorderGalleryItems(orderedIds: string[]): Promise<void> {
  try {
    const batch = writeBatch(db);
    orderedIds.forEach((rawId, idx) => {
      const safeId = normalizeId(rawId);
      batch.update(doc(db, COLLECTION, safeId), {
        order: idx + 1,
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION);
  }
}

export async function setFeaturedGalleryItem(
  targetId: string | null,
  allItems: GalleryItem[],
): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of allItems) {
      const shouldBeFeatured = item.id === targetId;
      if (Boolean(item.featured) !== shouldBeFeatured) {
        batch.update(doc(db, COLLECTION, normalizeId(item.id)), {
          featured: shouldBeFeatured,
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION);
  }
}

export async function deleteGalleryItem(id: string): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
