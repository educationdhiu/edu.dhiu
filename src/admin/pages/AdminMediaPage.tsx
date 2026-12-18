import {
  Check,
  Copy,
  Eye,
  FolderOpen,
  RefreshCw,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Badge, Button, Modal, Skeleton } from '../../components/ui';
import { useAuth } from '../../hooks';
import {
  ALL_MEDIA_FOLDERS,
  deleteDepartmentAsset,
  FOLDER_MAX_IMAGE_BYTES,
  listDepartmentMedia,
  uploadDepartmentAssetWithProgress,
  type MediaFolder,
  type StorageMediaAsset,
} from '../../lib/firebase';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AdminInput, AdminSelect } from '../components/FormField';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';

const FOLDER_LABELS: Record<MediaFolder, string> = {
  home: 'Homepage Banners',
  pages: 'Department Pages',
  gallery: 'Campus Gallery',
  posts: 'Journal Articles',
  faculty: 'Faculty Portraits',
  updates: 'Events & Notices',
  branding: 'Branding & Logos',
};

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUpdatedDate(iso: string): string {
  if (!iso) return 'Unknown date';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return 'Recent';
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}

export function AdminMediaPage() {
  const { can } = useAuth();
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [assets, setAssets] = useState<StorageMediaAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [folderFilter, setFolderFilter] = useState<'all' | MediaFolder>('all');
  const [uploadFolder, setUploadFolder] = useState<MediaFolder>('pages');
  const [search, setSearch] = useState('');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<StorageMediaAsset | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StorageMediaAsset | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchMedia = useCallback(async () => {
    setLoading(true);
    try {
      const items = await listDepartmentMedia(folderFilter === 'all' ? undefined : folderFilter);
      setAssets(items);
    } catch (err) {
      toast.error(
        'Could not list Firebase Storage media',
        err instanceof Error ? err.message : 'Check Storage rules and network connectivity.',
      );
    } finally {
      setLoading(false);
    }
  }, [folderFilter, toast]);

  useEffect(() => {
    void fetchMedia();
  }, [fetchMedia]);

  useEffect(() => {
    if (folderFilter !== 'all') {
      setUploadFolder(folderFilter);
    }
  }, [folderFilter]);

  if (!can('manage_media')) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <p className="font-serif text-lg font-medium text-ink">Media Library Restricted</p>
        <p className="mt-1 text-sm text-muted">
          You do not have permission to inspect or delete Firebase Storage media assets.
        </p>
      </div>
    );
  }

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const queue = Array.from(files);
    setUploading(true);
    setUploadProgress(5);
    let successCount = 0;

    try {
      for (let i = 0; i < queue.length; i += 1) {
        const file = queue[i];
        const uploaded = await uploadDepartmentAssetWithProgress(uploadFolder, file, (pct) => {
          const overall = Math.round(((i + pct / 100) / queue.length) * 100);
          setUploadProgress(overall);
        });
        successCount += 1;
        await writeAudit({
          action: 'create',
          resourceType: 'media',
          resourceId: uploaded.path,
          summary: `Uploaded "${file.name}" to ${uploadFolder} Storage folder`,
        });
      }
      toast.success(
        successCount === 1 ? 'Image uploaded' : `${successCount} images uploaded`,
        `Stored in public/${uploadFolder}/`,
      );
      await fetchMedia();
    } catch (err) {
      toast.error(
        'Upload failed',
        err instanceof Error ? err.message : 'Ensure file is JPG, PNG, WebP, or AVIF.',
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleUploadFiles(event.dataTransfer.files);
  };

  const handleCopyUrl = async (asset: StorageMediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedPath(asset.path);
      toast.success('URL copied', 'Firebase Storage download URL copied to clipboard.');
      window.setTimeout(() => {
        setCopiedPath((prev) => (prev === asset.path ? null : prev));
      }, 2000);
    } catch {
      toast.error('Copy failed', 'Your browser blocked clipboard access.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDepartmentAsset(deleteTarget.path);
      await writeAudit({
        action: 'delete',
        resourceType: 'media',
        resourceId: deleteTarget.name,
        summary: `Deleted media asset "${deleteTarget.path}"`,
      });
      toast.success('Media deleted', `"${deleteTarget.name}" removed from Firebase Storage.`);
      if (previewAsset?.path === deleteTarget.path) {
        setPreviewAsset(null);
      }
      setDeleteTarget(null);
      await fetchMedia();
    } catch (err) {
      toast.error(
        'Could not delete file',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;
    return assets.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        FOLDER_LABELS[item.folder].toLowerCase().includes(q),
    );
  }, [assets, search]);

  const maxUploadMb = Math.round(FOLDER_MAX_IMAGE_BYTES[uploadFolder] / (1024 * 1024));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Firebase Storage Asset Vault
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Media Library</h2>
          <p className="mt-1 text-sm text-muted">
            Browse, upload, copy permanent URLs, or remove images stored across all departmental Storage folders.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          loading={loading}
          onClick={() => void fetchMedia()}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh Storage</span>
        </Button>
      </div>

      {/* Upload Dropzone Bar */}
      <section className="rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-subtle)]">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="media-upload-folder"
              className="text-xs font-medium text-ink"
            >
              Upload target folder:
            </label>
            <div className="w-56">
              <AdminSelect
                id="media-upload-folder"
                value={uploadFolder}
                onChange={(e) => setUploadFolder(e.target.value as MediaFolder)}
              >
                {ALL_MEDIA_FOLDERS.map((folder) => (
                  <option key={folder} value={folder}>
                    {FOLDER_LABELS[folder]} ({folder})
                  </option>
                ))}
              </AdminSelect>
            </div>
            <span className="text-[11px] text-muted">Max {maxUploadMb} MB per image</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="sr-only"
            onChange={(e) => void handleUploadFiles(e.target.files)}
          />

          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Upload to {uploadFolder}</span>
          </Button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-6 text-center transition-colors ${
            dragging
              ? 'border-accent bg-accent-soft/40'
              : 'border-border bg-bg/45 hover:border-primary/40'
          }`}
        >
          {uploading ? (
            <div className="w-full max-w-sm space-y-2">
              <p className="text-xs font-medium text-ink">
                Optimizing &amp; uploading to public/{uploadFolder}/… {uploadProgress}%
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full bg-accent transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted">
              Drag and drop one or multiple JPG, PNG, WebP, or AVIF images here to store them directly in{' '}
              <span className="font-mono font-medium text-primary">public/{uploadFolder}/</span>.
            </p>
          )}
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-border bg-surface p-1 text-xs">
          <button
            type="button"
            onClick={() => setFolderFilter('all')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
              folderFilter === 'all' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
            }`}
          >
            All Folders
          </button>
          {ALL_MEDIA_FOLDERS.map((folder) => (
            <button
              key={folder}
              type="button"
              onClick={() => setFolderFilter(folder)}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                folderFilter === folder ? 'bg-primary text-white' : 'text-muted hover:text-ink'
              }`}
            >
              {FOLDER_LABELS[folder]}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <AdminInput
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by filename..."
            className="pl-9"
          />
        </div>
      </div>

      {/* Asset Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="overflow-hidden rounded-xl border border-border bg-surface">
              <Skeleton className="aspect-[4/3] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface px-6 py-14 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-muted/60" aria-hidden="true" />
          <p className="mt-3 font-serif text-lg font-medium text-ink">
            No images found in this Storage view
          </p>
          <p className="mt-1 text-xs text-muted">
            Upload images above or from individual editors (Homepage, Pages, Faculty, Journal, Gallery, or Updates).
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredAssets.map((asset) => {
            const isCopied = copiedPath === asset.path;
            return (
              <article
                key={asset.path}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-subtle)] transition-all hover:border-primary/35"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-sand-soft">
                  <img
                    src={asset.url}
                    alt={asset.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute left-2.5 top-2.5">
                    <Badge tone="primary">{asset.folder}</Badge>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <p
                      title={asset.name}
                      className="truncate font-mono text-xs font-medium text-ink"
                    >
                      {asset.name}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      {formatBytes(asset.size)} · {formatUpdatedDate(asset.updatedAt)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-1.5 border-t border-border pt-3">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(asset)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-bg/50 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Preview</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleCopyUrl(asset)}
                      title="Copy Firebase Storage download URL"
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-border bg-bg/50 px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent/50 hover:text-accent-text"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy URL</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      aria-label={`Delete ${asset.name}`}
                      title="Delete file"
                      onClick={() => setDeleteTarget(asset)}
                      className="inline-flex items-center justify-center rounded-lg border border-border bg-bg/50 p-1.5 text-muted transition-colors hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewAsset)}
        onClose={() => setPreviewAsset(null)}
        title={previewAsset?.name ?? 'Media Preview'}
        description={previewAsset ? `Storage path: ${previewAsset.path}` : undefined}
        maxWidth="lg"
        footer={
          previewAsset ? (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyUrl(previewAsset)}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Copy download URL</span>
              </Button>
              <Button type="button" variant="primary" size="sm" onClick={() => setPreviewAsset(null)}>
                Close
              </Button>
            </>
          ) : null
        }
      >
        {previewAsset ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border bg-sand-soft">
              <img
                src={previewAsset.url}
                alt={previewAsset.name}
                className="mx-auto max-h-[52vh] w-auto object-contain"
              />
            </div>
            <div className="grid grid-cols-1 gap-2 rounded-xl border border-border bg-bg/55 p-3.5 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Folder</p>
                <p className="mt-0.5 font-medium text-ink">{FOLDER_LABELS[previewAsset.folder]}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">File size</p>
                <p className="mt-0.5 font-medium text-ink">{formatBytes(previewAsset.size)}</p>
              </div>
              <div>
                <p className="text-[11px] uppercase tracking-[0.06em] text-muted">Last updated</p>
                <p className="mt-0.5 font-medium text-ink">
                  {formatUpdatedDate(previewAsset.updatedAt)}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete file from Firebase Storage?"
        description={
          deleteTarget
            ? `Permanently removes "${deleteTarget.path}". Any page or post currently referencing this URL will lose its image.`
            : ''
        }
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
