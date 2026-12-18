import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
  type DocumentReference,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  SEED_FACULTY,
  SEED_GALLERY,
  SEED_HOME_CONTENT,
  SEED_PAGES,
  SEED_POSTS,
  SEED_SITE_SETTINGS,
  SEED_UPDATES,
} from './seedData';

export interface SeedSummary {
  seeded: boolean;
  createdCount: number;
  message: string;
}

async function getDocPreferServer(ref: DocumentReference): Promise<DocumentSnapshot> {
  try {
    return await getDocFromServer(ref);
  } catch {
    return await getDoc(ref);
  }
}

/**
 * Ensures the two singleton configuration documents (siteSettings/default and
 * homeContent/default) exist in Firestore so the Admin Homepage and Site Settings
 * editors immediately save against live database documents. Never creates or
 * resurrects collection records (faculty, posts, updates, gallery).
 */
export async function ensureCoreDocumentsExist(options?: {
  isSuperAdmin?: boolean;
}): Promise<SeedSummary> {
  let createdCount = 0;

  if (options?.isSuperAdmin) {
    const settingsRef = doc(db, 'siteSettings', 'default');
    const settingsSnap = await getDocPreferServer(settingsRef);
    if (!settingsSnap.exists()) {
      try {
        await setDoc(settingsRef, {
          ...SEED_SITE_SETTINGS,
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'siteSettings/default');
      }
    }
  }

  const homeRef = doc(db, 'homeContent', 'default');
  const homeSnap = await getDocPreferServer(homeRef);
  const existingHome = homeSnap.exists() ? (homeSnap.data() as Record<string, unknown>) : null;
  if (!existingHome || !existingHome.updatesSection || !existingHome.campusSection) {
    try {
      await setDoc(homeRef, {
        ...SEED_HOME_CONTENT,
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    } catch (error) {
      handleFirestoreError(
        error,
        existingHome ? OperationType.UPDATE : OperationType.CREATE,
        'homeContent/default',
      );
    }
  }

  if (createdCount > 0) {
    return {
      seeded: true,
      createdCount,
      message: `Initialized ${createdCount} core configuration document(s) in Firestore.`,
    };
  }

  return {
    seeded: false,
    createdCount: 0,
    message: 'Core configuration documents are already in Firestore.',
  };
}

/**
 * Explicitly populates ONLY completely empty Firestore collections when triggered
 * by an administrator from the dashboard. Collections that already contain any
 * document are left untouched so admin edits and deletions are never overwritten
 * or resurrected.
 */
export async function seedFirestoreIfEmpty(
  _currentUser?: User,
  options?: { isSuperAdmin?: boolean },
): Promise<SeedSummary> {
  let createdCount = 0;

  try {
    const batch = writeBatch(db);

    if (options?.isSuperAdmin !== false) {
      const settingsRef = doc(db, 'siteSettings', 'default');
      const settingsSnap = await getDoc(settingsRef);
      if (!settingsSnap.exists()) {
        batch.set(settingsRef, {
          ...SEED_SITE_SETTINGS,
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    const homeRef = doc(db, 'homeContent', 'default');
    const homeSnap = await getDoc(homeRef);
    const existingHome = homeSnap.exists() ? (homeSnap.data() as Record<string, unknown>) : null;
    if (!existingHome || !existingHome.updatesSection || !existingHome.campusSection) {
      batch.set(homeRef, {
        ...SEED_HOME_CONTENT,
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    }

    const [facultyCheck, postsCheck, updatesCheck, galleryCheck, pagesCheck] = await Promise.all([
      getDocs(query(collection(db, 'faculty'), limit(1))),
      getDocs(query(collection(db, 'posts'), limit(1))),
      getDocs(query(collection(db, 'updates'), limit(1))),
      getDocs(query(collection(db, 'gallery'), limit(1))),
      getDocs(query(collection(db, 'pages'), limit(1))),
    ]);

    if (facultyCheck.empty) {
      for (const member of SEED_FACULTY) {
        batch.set(doc(db, 'faculty', member.id), {
          ...member.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (postsCheck.empty) {
      for (const post of SEED_POSTS) {
        batch.set(doc(db, 'posts', post.id), {
          ...post.data,
          viewCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (updatesCheck.empty) {
      for (const item of SEED_UPDATES) {
        batch.set(doc(db, 'updates', item.id), {
          ...item.data,
          viewCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (galleryCheck.empty) {
      for (const item of SEED_GALLERY) {
        batch.set(doc(db, 'gallery', item.id), {
          ...item.data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (pagesCheck.empty) {
      for (const page of SEED_PAGES) {
        batch.set(doc(db, 'pages', page.id), {
          ...page.data,
          updatedAt: serverTimestamp(),
        });
        createdCount += 1;
      }
    }

    if (createdCount > 0) {
      await batch.commit();
      return {
        seeded: true,
        createdCount,
        message: `Populated ${createdCount} starter documents into empty Firestore collections. You can edit or delete any of them from the admin modules.`,
      };
    }

    return {
      seeded: false,
      createdCount: 0,
      message: 'All Firestore collections already contain data. Nothing was overwritten.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}

export interface CollectionInventory {
  siteSettings: boolean;
  homeContent: boolean;
  pages: number;
  posts: number;
  updates: number;
  gallery: number;
  faculty: number;
  messages: number;
  admins: number;
}

export async function fetchCollectionInventory(): Promise<CollectionInventory> {
  try {
    const [
      settingsSnap,
      homeSnap,
      pagesSnap,
      postsSnap,
      updatesSnap,
      gallerySnap,
      facultySnap,
      messagesSnap,
      adminsSnap,
    ] = await Promise.all([
      getDoc(doc(db, 'siteSettings', 'default')),
      getDoc(doc(db, 'homeContent', 'default')),
      getDocs(collection(db, 'pages')),
      getDocs(collection(db, 'posts')),
      getDocs(collection(db, 'updates')),
      getDocs(collection(db, 'gallery')),
      getDocs(collection(db, 'faculty')),
      getDocs(collection(db, 'messages')),
      getDocs(collection(db, 'admins')),
    ]);

    return {
      siteSettings: settingsSnap.exists(),
      homeContent: homeSnap.exists(),
      pages: pagesSnap.size,
      posts: postsSnap.size,
      updates: updatesSnap.size,
      gallery: gallerySnap.size,
      faculty: facultySnap.size,
      messages: messagesSnap.size,
      admins: adminsSnap.size,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'inventory');
  }
}
