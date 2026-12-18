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
import { storage } from './config';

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

export function validateImageFile(file: File, folder: MediaFolder = 'gallery'): void {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }
  const maxBytes = FOLDER_MAX_IMAGE_BYTES[folder];
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Image size must not exceed ${maxMb} MB for this section.`);
  }
}

function buildSafeStoragePath(folder: MediaFolder, fileName: string): string {
  const safeBaseName = fileName
    .toLowerCase()
    .replace(/[^a-z0-9.\-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  return `public/${folder}/${Date.now()}-${safeBaseName}`;
}

export async function uploadDepartmentAsset(
  folder: MediaFolder,
  file: File,
): Promise<{ path: string; url: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }
  const processed = await compressImageFile(file, {
    maxDimension: folder === 'branding' ? 1024 : 1920,
    maxBytes: FOLDER_MAX_IMAGE_BYTES[folder],
  });
  validateImageFile(processed, folder);
  const path = buildSafeStoragePath(folder, processed.name);
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, processed, {
    contentType: processed.type,
    cacheControl: 'public, max-age=31536000',
  });
  const url = await getDownloadURL(storageRef);
  return { path, url };
}

export async function uploadDepartmentAssetWithProgress(
  folder: MediaFolder,
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ path: string; url: string }> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, PNG, WebP, and AVIF images are supported.');
  }
  onProgress?.(5);
  const processed = await compressImageFile(file, {
    maxDimension: folder === 'branding' ? 1024 : 1920,
    maxBytes: FOLDER_MAX_IMAGE_BYTES[folder],
  });
  validateImageFile(processed, folder);
  const path = buildSafeStoragePath(folder, processed.name);
  const storageRef = ref(storage, path);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, processed, {
      contentType: processed.type,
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
      (error) => reject(error),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          onProgress?.(100);
          resolve({ path, url });
        } catch (err) {
          reject(err);
        }
      },
    );
  });
}

/**
 * Extracts a Firebase Storage object path from a download URL or gs:// path.
 * Returns null for local static assets (e.g. /src/assets/...) or non-Firebase URLs.
 */
export function extractStoragePathFromUrl(url: string): string | null {
  if (!url) return null;
  if (url.startsWith('public/')) return url;
  try {
    const parsed = new URL(url);
    if (
      parsed.hostname.includes('firebasestorage.googleapis.com') ||
      parsed.hostname.includes('firebasestorage.app')
    ) {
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
  const storageRef = ref(storage, storagePath);
  await deleteObject(storageRef);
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
    // Non-fatal cleanup (e.g. object already deleted or referenced elsewhere)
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
