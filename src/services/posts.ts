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
import { VALIDATION_LIMITS, type Post, type PostInput, type PublishStatus } from '../types';
import {
  assertIsoDate,
  clampString,
  clampStringList,
  normalizeId,
  normalizeSlug,
  sanitizeSafeUrl,
} from './validation';

const COLLECTION = 'posts';

function sortPostsByDateDesc(items: Post[]): Post[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date));
}

export function isPostPubliclyVisible(post: Pick<Post, 'status' | 'scheduledPublishAt'>): boolean {
  if (post.status !== 'published') return false;
  const scheduled = post.scheduledPublishAt?.trim();
  if (!scheduled) return true;
  const parsed = Date.parse(scheduled.length === 10 ? `${scheduled}T00:00:00` : scheduled);
  if (Number.isNaN(parsed)) return true;
  return parsed <= Date.now();
}

function sanitizePost(input: PostInput): PostInput {
  const cleanBody = sanitizeRichHtml(input.body);
  return {
    title: clampString(input.title, VALIDATION_LIMITS.titleMaxLength),
    slug: normalizeSlug(input.slug || input.title),
    type: input.type,
    author: clampString(input.author, 140),
    authorRole: clampString(input.authorRole ?? '', 160),
    date: assertIsoDate(input.date),
    coverImage: sanitizeSafeUrl(input.coverImage, VALIDATION_LIMITS.urlMaxLength, {
      allowRelative: true,
      allowMailto: false,
      allowHash: false,
    }),
    coverAlt: clampString(input.coverAlt ?? '', 200),
    coverCaption: clampString(input.coverCaption ?? '', 300),
    excerpt: clampString(input.excerpt, VALIDATION_LIMITS.excerptMaxLength),
    body: clampString(cleanBody, VALIDATION_LIMITS.postBodyMaxLength),
    status: input.status,
    scheduledPublishAt: clampString(input.scheduledPublishAt ?? '', 40),
    tags: clampStringList(input.tags, VALIDATION_LIMITS.maxPostTags),
  };
}

export function subscribePosts(
  options: { includeDrafts?: boolean },
  onData: (posts: Post[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  const colRef = collection(db, COLLECTION);
  const q = options.includeDrafts
    ? query(colRef, limit(200))
    : query(colRef, where('status', '==', 'published'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: Post[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Post, 'id'>),
      }));
      const filtered = options.includeDrafts ? items : items.filter(isPostPubliclyVisible);
      onData(sortPostsByDateDesc(filtered));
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

export function subscribePostBySlug(
  slug: string,
  options: { includeDrafts?: boolean },
  onData: (post: Post | null, fromFirestore: boolean) => void,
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
      const post: Post = { id: match.id, ...(match.data() as Omit<Post, 'id'>) };
      if (!options.includeDrafts && !isPostPubliclyVisible(post)) {
        onData(null, false);
        return;
      }
      onData(post, true);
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

export async function incrementPostViewOnce(postId: string): Promise<void> {
  if (typeof window === 'undefined' || !postId) return;
  const sessionKey = `dhiu_elm_viewed_post_${postId}`;
  try {
    if (window.sessionStorage.getItem(sessionKey)) {
      return;
    }
    window.sessionStorage.setItem(sessionKey, '1');
    const safeId = normalizeId(postId);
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

export async function createPost(input: PostInput, customId?: string): Promise<string> {
  const payload = sanitizePost(input);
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

export async function updatePost(id: string, input: PostInput): Promise<void> {
  const safeId = normalizeId(id);
  const payload = sanitizePost(input);
  try {
    await updateDoc(doc(db, COLLECTION, safeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION}/${safeId}`);
  }
}

export async function setPostStatus(id: string, status: PublishStatus): Promise<void> {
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

export async function deletePost(id: string): Promise<void> {
  const safeId = normalizeId(id);
  try {
    await deleteDoc(doc(db, COLLECTION, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION}/${safeId}`);
  }
}
