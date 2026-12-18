import { Crosshair, ImagePlus, Link2, RefreshCw, Trash2, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from 'react';
import { Button } from '../../components/ui';
import {
  deleteDepartmentAssetByUrl,
  FOLDER_MAX_IMAGE_BYTES,
  resolveImageContentType,
  uploadDepartmentAssetWithProgress,
  type MediaFolder,
} from '../../lib/firebase';
import { sanitizeUrl } from '../../lib/format';
import type { PhotoPosition } from '../../types';
import { AdminInput } from './FormField';

export interface ImageUploaderProps {
  folder: MediaFolder;
  value: string;
  onChange: (nextUrl: string) => void;
  onDeferDelete?: (replacedOrRemovedUrl: string) => void;
  altText?: string;
  onAltTextChange?: (nextAlt: string) => void;
  showAltText?: boolean;
  photoPosition?: PhotoPosition;
  onPhotoPositionChange?: (nextPosition: PhotoPosition) => void;
  showFocalPoint?: boolean;
  aspectClassName?: string;
  label?: string;
  helperText?: string;
}

const SUPPORTED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

export function ImageUploader({
  folder,
  value,
  onChange,
  onDeferDelete,
  altText = '',
  onAltTextChange,
  showAltText = false,
  photoPosition = { x: 50, y: 50 },
  onPhotoPositionChange,
  showFocalPoint = false,
  aspectClassName = 'aspect-[16/10]',
  helperText,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  // Tracks URLs uploaded in the current unsaved editing session so replacing/removing
  // an existing saved image never deletes it from Storage before Firestore saves.
  const sessionUploadsRef = useRef<Set<string>>(new Set());

  const [draggingFile, setDraggingFile] = useState(false);
  const [draggingFocal, setDraggingFocal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewError, setPreviewError] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPreviewError(false);
  }, [value]);

  const maxMb = Math.round(FOLDER_MAX_IMAGE_BYTES[folder] / (1024 * 1024));

  const handleSupersededUrl = (previousUrl: string, nextUrl: string) => {
    if (!previousUrl || previousUrl === nextUrl) return;
    if (sessionUploadsRef.current.has(previousUrl)) {
      sessionUploadsRef.current.delete(previousUrl);
      void deleteDepartmentAssetByUrl(previousUrl);
    } else {
      onDeferDelete?.(previousUrl);
    }
  };

  const processFile = async (file: File) => {
    setError(null);
    const resolvedType = resolveImageContentType(file);
    if (!SUPPORTED_TYPES.has(resolvedType)) {
      setError('Unsupported format. Upload a JPG, PNG, WebP, or AVIF image.');
      return;
    }

    const previousUrl = value;
    setUploading(true);
    setProgress(5);
    try {
      const { url } = await uploadDepartmentAssetWithProgress(folder, file, (pct) => {
        setProgress(pct);
      });
      sessionUploadsRef.current.add(url);
      onChange(url);
      setPreviewError(false);
      setShowUrlInput(false);
      handleSupersededUrl(previousUrl, url);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to upload image. Ensure Firebase Storage is enabled and rules allow admin uploads.',
      );
    } finally {
      setUploading(false);
      setProgress(0);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDraggingFile(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleRemove = () => {
    const previousUrl = value;
    onChange('');
    setError(null);
    setPreviewError(false);
    if (previousUrl) {
      handleSupersededUrl(previousUrl, '');
    }
  };

  const handleApplyUrl = () => {
    setError(null);
    const safe = sanitizeUrl(urlDraft, {
      allowRelative: true,
      allowMailto: false,
      allowHash: false,
    });
    if (!safe) {
      setError('Enter a valid https:// image URL or a relative /assets/... path.');
      return;
    }
    const previousUrl = value;
    onChange(safe);
    setPreviewError(false);
    setShowUrlInput(false);
    setUrlDraft('');
    handleSupersededUrl(previousUrl, safe);
  };

  const updateFocalFromEvent = (event: MouseEvent<HTMLDivElement>) => {
    if (!frameRef.current || !onPhotoPositionChange) return;
    const rect = frameRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.min(100, Math.max(0, Math.round(((event.clientX - rect.left) / rect.width) * 100)));
    const y = Math.min(100, Math.max(0, Math.round(((event.clientY - rect.top) / rect.height) * 100)));
    onPhotoPositionChange({ x, y });
  };

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/jpg,image/png,image/webp,image/avif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void processFile(file);
        }}
        className="sr-only"
      />

      {value ? (
        <div className="overflow-hidden rounded-sm border border-border bg-bg/50">
          <div
            ref={frameRef}
            onMouseDown={(e) => {
              if (!showFocalPoint || !onPhotoPositionChange) return;
              setDraggingFocal(true);
              updateFocalFromEvent(e);
            }}
            onMouseMove={(e) => {
              if (draggingFocal) updateFocalFromEvent(e);
            }}
            onMouseUp={() => setDraggingFocal(false)}
            onMouseLeave={() => setDraggingFocal(false)}
            className={`relative w-full overflow-hidden bg-bg ${aspectClassName} ${
              showFocalPoint && onPhotoPositionChange ? 'cursor-crosshair select-none' : ''
            }`}
          >
            {previewError ? (
              <div className="flex h-full w-full flex-col items-center justify-center bg-sand/40 px-4 text-center">
                <p className="text-xs font-medium text-ink">Image preview could not be loaded</p>
                <p className="mt-1 max-w-xs truncate text-[11px] text-muted">{value}</p>
              </div>
            ) : (
              <img
                src={value}
                alt={altText || 'Uploaded media preview'}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setPreviewError(true)}
                style={{ objectPosition: `${photoPosition.x}% ${photoPosition.y}%` }}
                className="h-full w-full object-cover"
              />
            )}

            {showFocalPoint && onPhotoPositionChange && !previewError ? (
              <>
                <div
                  aria-hidden="true"
                  style={{ left: `${photoPosition.x}%`, top: `${photoPosition.y}%` }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-primary/85 text-white shadow-sm">
                    <Crosshair className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="pointer-events-none absolute bottom-2 left-2 rounded-xs bg-ink/75 px-2 py-0.5 text-[11px] tabular-nums text-white">
                  Focal point: {photoPosition.x}% / {photoPosition.y}% (click or drag to adjust)
                </div>
              </>
            ) : null}

            {uploading ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/60 p-4 text-white">
                <p className="text-xs font-medium">Compressing &amp; uploading… {progress}%</p>
                <div className="mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-white/25">
                  <div
                    className="h-full bg-accent transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface px-3 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => inputRef.current?.click()}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Replace</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => {
                  setUrlDraft(value);
                  setShowUrlInput((prev) => !prev);
                }}
              >
                <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showUrlInput ? 'Close URL' : 'Use URL'}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={handleRemove}
                className="text-danger hover:bg-danger/10 hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Remove</span>
              </Button>
            </div>
            {showFocalPoint && onPhotoPositionChange ? (
              <button
                type="button"
                onClick={() => onPhotoPositionChange({ x: 50, y: 20 })}
                className="text-[11px] font-medium text-muted hover:text-primary"
              >
                Reset framing
              </button>
            ) : null}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDraggingFile(true);
            }}
            onDragLeave={() => setDraggingFile(false)}
            onDrop={handleDrop}
            onClick={() => !uploading && inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-sm border border-dashed px-6 py-8 text-center transition-colors ${
              draggingFile
                ? 'border-primary bg-primary-soft/60'
                : 'border-border bg-bg/45 hover:border-primary/45 hover:bg-bg/80'
            }`}
          >
            {uploading ? (
              <div className="w-full max-w-xs space-y-2">
                <UploadCloud className="mx-auto h-6 w-6 text-primary" aria-hidden="true" />
                <p className="text-xs font-medium text-ink">Optimizing &amp; uploading… {progress}%</p>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full bg-primary transition-all duration-150"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <>
                <ImagePlus className="h-6 w-6 text-primary/80" aria-hidden="true" />
                <p className="mt-2.5 text-xs font-medium text-ink">
                  Drop an image here, or click to browse
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  JPG, PNG, WebP, or AVIF · Compressed automatically · Max {maxMb} MB
                </p>
                {helperText ? <p className="mt-1 text-[11px] text-muted">{helperText}</p> : null}
              </>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setUrlDraft('');
                setShowUrlInput((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted hover:text-primary"
            >
              <Link2 className="h-3 w-3" aria-hidden="true" />
              <span>{showUrlInput ? 'Hide URL input' : 'Or paste image URL'}</span>
            </button>
          </div>
        </div>
      )}

      {showUrlInput ? (
        <div className="flex flex-col gap-2 rounded-sm border border-border bg-surface p-3 sm:flex-row sm:items-center">
          <AdminInput
            type="url"
            value={urlDraft}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://... or /src/assets/images/..."
            aria-label="Image URL"
          />
          <Button type="button" variant="primary" size="sm" onClick={handleApplyUrl}>
            Apply URL
          </Button>
        </div>
      ) : null}

      {showAltText && onAltTextChange ? (
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-muted">
            Alternative text (for accessibility &amp; screen readers)
          </label>
          <AdminInput
            type="text"
            value={altText}
            onChange={(e) => onAltTextChange(e.target.value)}
            placeholder="Describe the photograph concisely..."
          />
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-sm border border-danger/30 bg-danger/5 px-3 py-2 text-xs leading-relaxed text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
