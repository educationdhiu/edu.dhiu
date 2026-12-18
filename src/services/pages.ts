import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sanitizeRichHtml } from '../lib/format';
import {
  DEPARTMENT_PAGE_IDS,
  VALIDATION_LIMITS,
  type DepartmentPageContent,
  type DepartmentPageInput,
  type PageId,
  type PageSectionItem,
} from '../types';
import { clampString, normalizeId, sanitizeSafeUrl } from './validation';

const COLLECTION = 'pages';

function sanitizePageItems(items: PageSectionItem[] | undefined): PageSectionItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .slice(0, VALIDATION_LIMITS.maxPageItems)
    .map((item, index) => ({
      id: clampString(item.id || `section-${index + 1}`, 64) || `section-${index + 1}`,
      title: clampString(item.title ?? '', 180),
      subtitle: clampString(item.subtitle ?? '', 160),
      description: clampString(item.description ?? '', 2000),
      badge: clampString(item.badge ?? '', 60),
      link: sanitizeSafeUrl(item.link ?? '', VALIDATION_LIMITS.urlMaxLength, {
        allowRelative: true,
        allowMailto: true,
        allowHash: true,
      }),
    }))
    .filter((item) => Boolean(item.title) && Boolean(item.description));
}

function sanitizePageInput(pageId: PageId, input: DepartmentPageInput): DepartmentPageInput {
  const cleanBody = input.body ? sanitizeRichHtml(input.body) : '';
  return {
    slug: pageId,
    eyebrow: clampString(input.eyebrow ?? '', 120),
    title: clampString(input.title, VALIDATION_LIMITS.titleMaxLength),
    subtitle: clampString(input.subtitle ?? '', 600),
    heroImage: sanitizeSafeUrl(input.heroImage ?? '', VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
    }),
    heroAlt: clampString(input.heroAlt ?? '', 240),
    body: clampString(cleanBody, VALIDATION_LIMITS.postBodyMaxLength),
    items: sanitizePageItems(input.items),
    ctaLabel: clampString(input.ctaLabel ?? '', 80),
    ctaHref: sanitizeSafeUrl(input.ctaHref ?? '', VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
      allowMailto: true,
      allowHash: true,
    }),
    seoDescription: clampString(input.seoDescription ?? '', 320),
    status: input.status === 'draft' ? 'draft' : 'published',
  };
}

export function subscribePages(
  options: { includeDrafts?: boolean },
  onData: (pages: DepartmentPageContent[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeDrafts
    ? query(colRef, limit(50))
    : query(colRef, where('status', '==', 'published'), limit(50));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: DepartmentPageContent[] = snapshot.docs.map((d) => ({
        ...(d.data() as Omit<DepartmentPageContent, 'id'>),
        id: d.id as PageId,
      }));
      const orderMap = new Map(DEPARTMENT_PAGE_IDS.map((id, idx) => [id, idx]));
      items.sort((a, b) => (orderMap.get(a.id) ?? 99) - (orderMap.get(b.id) ?? 99));
      onData(items);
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

export function subscribePageById(
  pageId: PageId,
  onData: (page: DepartmentPageContent | null) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const safeId = normalizeId(pageId);
  return onSnapshot(
    doc(db, COLLECTION, safeId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData({
        ...(snapshot.data() as Omit<DepartmentPageContent, 'id'>),
        id: snapshot.id as PageId,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, `${COLLECTION}/${safeId}`);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}

export async function savePageContent(
  pageId: PageId,
  input: DepartmentPageInput,
): Promise<void> {
  const safeId = normalizeId(pageId) as PageId;
  const payload = sanitizePageInput(safeId, input);
  try {
    await setDoc(doc(db, COLLECTION, safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${COLLECTION}/${safeId}`);
  }
}

export async function deletePageContent(pageId: PageId): Promise<void> {
  const safeId = normalizeId(pageId);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
