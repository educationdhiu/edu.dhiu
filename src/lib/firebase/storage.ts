import {
  deleteObject,
  getDownloadURL,
  getMetadata,
  listAll,
  ref,
  uploadBytes,
  uploadBytesResumable,
} from 'firebase/storage';
import { compressImageFile } from '../imageCompression';
import { auth, firebaseConfig, storage } from './config';

export type MediaFolder =
  | 'faculty'
  | 'posts'
  | 'gallery'
  | 'branding'
  | 'home'
  | 'updates'
  | 'pages';

export const ALL_MEDIA_FOLDERS: MediaFolder[] = [
  'home',
  'pages',
  'gallery',
  'posts',
  'faculty',
  'updates',
  'branding',
];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

/**
 * Per-folder byte limits synced verbatim with storage.rules:
 * - posts (cover & inline images): 2 MB
 * - faculty (portraits): 8 MB
 * - gallery: 5 MB
 * - branding / home / updates / pages: 2 MB
 */
export const FOLDER_MAX_IMAGE_BYTES: Record<MediaFolder, number> = {
  posts: 2 * 1024 * 1024,
  faculty: 8 * 1024 * 1024,
  gallery: 5 * 1024 * 1024,
  branding: 2 * 1024 * 1024,
  home: 2 * 1024 * 1024,
  updates: 2 * 1024 * 1024,
  pages: 2 * 1024 * 1024,
};

export function resolveImageContentType(file: File): string {
  const rawType = file.type.trim().toLowerCase();
  if (rawType === 'image/jpg') return 'image/jpeg';
  if (ALLOWED_IMAGE_TYPES.has(rawType)) return rawType;

  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'avif') return 'image/avif';
  return rawType;
}

export function validateImageFile(file: File, folder: MediaFolder = 'gallery'): string {
  const contentType = resolveImageContentType(file);
  if (!ALLOWED_IMAGE_TYPES.has(contentType)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }
  const maxBytes = FOLDER_MAX_IMAGE_BYTES[folder];
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Image size must not exceed ${maxMb} MB for this section.`);
  }
  return contentType;
}

function buildSafeStoragePath(folder: MediaFolder, fileName: string): string {
  const safeBaseName = fileName
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return `public/${folder}/${Date.now()}-${safeBaseName}`;
}

async function ensureAdminAuthToken(): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Your administrator session has expired. Please sign in again before uploading.');
  }
  try {
    await user.getIdToken();
  } catch {
    throw new Error('Could not verify your administrator credentials. Please sign in again.');
  }
}

async function probeBucketMissing(bucket: string): Promise<boolean> {
  if (!bucket || typeof fetch === 'undefined') return false;
  try {
    const res = await fetch(
      `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(bucket)}/o?maxResults=1`,
      { method: 'GET' },
    );
    return res.status === 404;
  } catch {
    return false;
  }
}

export async function formatStorageError(error: unknown, action: 'upload' | 'delete' | 'list' = 'upload'): Promise<Error> {
  const storageErr = error as {
    code?: string;
    message?: string;
    customData?: { serverResponse?: string };
  };
  const code = storageErr?.code ?? '';
  const serverResponse = storageErr?.customData?.serverResponse ?? '';
  const bucket = firebaseConfig.storageBucket || storage.app.options.storageBucket || '';

  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return new Error(
      `Firebase Storage bucket "${bucket}" was not found. Enable Firebase Storage in Firebase Console -> Storage and publish storage.rules.`,
    );
  }

  if (code === 'storage/unknown') {
    const mentionsMissing =
      serverResponse.includes('404') ||
      serverResponse.includes('Not Found') ||
      serverResponse.includes('NoSuchBucket') ||
      (await probeBucketMissing(bucket));

    if (mentionsMissing) {
      return new Error(
        `Firebase Storage bucket "${bucket}" is not provisioned yet (HTTP 404 Not Found). Enable Storage in Firebase Console (Storage -> Get Started) and publish storage.rules. Your existing image has not been modified.`,
      );
    }

    return new Error(
      `Firebase Storage rejected the ${action} request (storage/unknown). Verify Firebase Storage is enabled, storage.rules are published, and your admin account is authorized. Your existing image remains safe.`,
    );
  }

  if (code === 'storage/unauthorized') {
    return new Error(
      'Permission denied by Firebase Storage rules. Verify you are signed in with an authorized administrator account and that storage.rules are published.',
    );
  }

  if (code === 'storage/unauthenticated') {
    return new Error('Administrator authentication is required. Please sign in again and retry.');
  }

  if (code === 'storage/quota-exceeded') {
    return new Error('Firebase Storage quota exceeded for this project.');
  }

  if (code === 'storage/retry-limit-exceeded') {
    return new Error('Upload timed out due to a network or server response error. Please try again.');
  }

  if (code === 'storage/canceled') {
    return new Error('Image upload was canceled.');
  }

  if (code === 'storage/object-not-found') {
    return new Error('The target image file no longer exists in Firebase Storage.');
  }

  if (error instanceof Error) {
    return error;
  }

  return new Error(`Firebase Storage ${action} failed. Please try again.`);
}

export async function uploadDepartmentAsset(
  folder: MediaFolder,
  file: File,
): Promise<{ path: string; url: string }> {
  await ensureAdminAuthToken();
  const initialType = resolveImageContentType(file);
  if (!ALLOWED_IMAGE_TYPES.has(initialType)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }

  const processed = await compressImageFile(file, {
    maxDimension: folder === 'branding' ? 1024 : 1920,
    maxBytes: FOLDER_MAX_IMAGE_BYTES[folder],
  });
  const contentType = validateImageFile(processed, folder);
  const path = buildSafeStoragePath(folder, processed.name);
  const storageRef = ref(storage, path);

  try {
    await uploadBytes(storageRef, processed, {
      contentType,
      cacheControl: 'public, max-age=31536000',
    });
    const url = await getDownloadURL(storageRef);
    return { path, url };
  } catch (err) {
    throw await formatStorageError(err, 'upload');
  }
}

export async function uploadDepartmentAssetWithProgress(
  folder: MediaFolder,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ path: string; url: string }> {
  await ensureAdminAuthToken();
  const initialType = resolveImageContentType(file);
  if (!ALLOWED_IMAGE_TYPES.has(initialType)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }

  onProgress?.(5);
  const processed = await compressImageFile(file, {
    maxDimension: folder === 'branding' ? 1024 : 1920,
    maxBytes: FOLDER_MAX_IMAGE_BYTES[folder],
  });
  const contentType = validateImageFile(processed, folder);
  const path = buildSafeStoragePath(folder, processed.name);
  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, processed, {
      contentType,
      cacheControl: 'public, max-age=31536000',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.max(
            10,
            Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100),
          );
          onProgress?.(pct);
        }
      },
      (error) => {
        void formatStorageError(error, 'upload').then(reject);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ path, url });
        } catch (err) {
          reject(await formatStorageError(err, 'upload'));
        }
      },
    );
  });
}

/**
 * Extracts a Firebase Storage object path from a download URL for this project's bucket.
 * Returns null for local static assets (e.g. /src/assets/...) or external URLs.
 */
export function extractStoragePathFromUrl(url: string): string | null {
  if (!url) return null;
  if (url.startsWith('public/')) return url;
  try {
    const parsed = new URL(url);
    const configuredBucket = firebaseConfig.storageBucket || storage.app.options.storageBucket || '';
    if (
      parsed.hostname.includes('firebasestorage.googleapis.com') ||
      parsed.hostname.includes('firebasestorage.app')
    ) {
      if (configuredBucket && parsed.pathname.includes('/b/')) {
        const bucketMatch = parsed.pathname.match(/\/b\/([^/]+)\/o\//);
        if (bucketMatch?.[1] && bucketMatch[1] !== configuredBucket) {
          return null;
        }
      }
      const match = parsed.pathname.match(/\/o\/(.+)$/);
      if (match?.[1]) {
        const decoded = decodeURIComponent(match[1]);
        if (decoded.startsWith('public/')) {
          return decoded;
        }
      }
    }
  } catch {
    return null;
  }
  return null;
}

export async function deleteDepartmentAsset(storagePath: string): Promise<void> {
  await ensureAdminAuthToken();
  const storageRef = ref(storage, storagePath);
  try {
    await deleteObject(storageRef);
  } catch (err) {
    const code = (err as { code?: string })?.code ?? '';
    if (code === 'storage/object-not-found') {
      return;
    }
    throw await formatStorageError(err, 'delete');
  }
}

/**
 * Safely deletes a previously uploaded Firebase Storage image by its download URL.
 * Ignores non-Storage URLs (such as bundled local seed assets) and missing objects.
 */
export async function deleteDepartmentAssetByUrl(url: string | undefined | null): Promise<void> {
  if (!url) return;
  const path = extractStoragePathFromUrl(url);
  if (!path) return;
  try {
    await deleteDepartmentAsset(path);
  } catch {
    // Non-fatal cleanup (e.g. object already deleted or bucket not provisioned)
  }
}

export interface StorageMediaAsset {
  name: string;
  path: string;
  folder: MediaFolder;
  url: string;
  size: number;
  contentType: string;
  updatedAt: string;
}

export async function listDepartmentMedia(folderFilter?: MediaFolder): Promise<StorageMediaAsset[]> {
  const folders = folderFilter ? [folderFilter] : ALL_MEDIA_FOLDERS;
  const results: StorageMediaAsset[] = [];

  await Promise.all(
    folders.map(async (folder) => {
      try {
        const listResult = await listAll(ref(storage, `public/${folder}`));
        await Promise.all(
          listResult.items.map(async (itemRef) => {
            try {
              const [url, meta] = await Promise.all([
                getDownloadURL(itemRef),
                getMetadata(itemRef),
              ]);
              results.push({
                name: itemRef.name,
                path: itemRef.fullPath,
                folder,
                url,
                size: meta.size ?? 0,
                contentType: meta.contentType ?? 'image/*',
                updatedAt: meta.updated ?? meta.timeCreated ?? '',
              });
            } catch {
              // Skip unreadable object entries cleanly
            }
          }),
        );
      } catch {
        // Folder might be empty or unavailable in Storage rules; skip gracefully
      }
    }),
  );

  return results.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
