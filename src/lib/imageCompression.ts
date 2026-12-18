/**
 * Client-side image resize and compression before uploading to Firebase Storage.
 * Preserves aspect ratio, targets WebP or JPEG output, and guarantees the output
 * stays within the folder's maximum byte allowance when possible.
 */
export async function compressImageFile(
  file: File,
  options?: {
    maxDimension?: number;
    quality?: number;
    maxBytes?: number;
  },
): Promise<File> {
  const normalizedType = (
    file.type === 'image/jpg' ? 'image/jpeg' : file.type
  ).toLowerCase();

  if (typeof window === 'undefined' || (!normalizedType.startsWith('image/') && !/\.(jpe?g|png|webp|avif)$/i.test(file.name))) {
    return file;
  }

  // Skip SVGs or very small already-optimized images under 120 KB
  if (normalizedType === 'image/svg+xml' || file.size < 120 * 1024) {
    return file;
  }

  const maxDimension = options?.maxDimension ?? 1920;
  const targetQuality = options?.quality ?? 0.84;
  const maxBytes = options?.maxBytes;

  const imageBitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = objectUrl;
  });

  const { naturalWidth, naturalHeight } = imageBitmap;
  const scale = Math.min(1, maxDimension / Math.max(naturalWidth, naturalHeight));
  const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);

  const outputType =
    normalizedType === 'image/png' || normalizedType === 'image/webp' ? 'image/webp' : 'image/jpeg';
  const ext = outputType === 'image/webp' ? 'webp' : 'jpg';
  const baseName = file.name.replace(/\.[^.]+$/, '');

  const encode = (quality: number): Promise<Blob | null> =>
    new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), outputType, quality);
    });

  let quality = targetQuality;
  let blob = await encode(quality);

  // Step down quality gently if file still exceeds the target byte cap
  while (blob && maxBytes && blob.size > maxBytes && quality > 0.45) {
    quality -= 0.1;
    blob = await encode(quality);
  }

  if (!blob) return file;

  // Keep the smaller of original vs compressed if original was already within limits
  if (blob.size >= file.size && (!maxBytes || file.size <= maxBytes)) {
    return file;
  }

  return new File([blob], `${baseName}.${ext}`, {
    type: outputType,
    lastModified: Date.now(),
  });
}
