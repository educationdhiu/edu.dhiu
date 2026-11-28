import {
  ArrowLeft,
  ArrowRight,
  GripVertical,
  Image as ImageIcon,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Skeleton } from '../../components/ui';
import { useGallery } from '../../hooks';
import { galleryFormSchema, zodFormResolver, type GalleryFormValues } from '../../lib/adminSchemas';
import { deleteDepartmentAssetByUrl } from '../../lib/firebase';
import {
  createGalleryItem,
  deleteGalleryItem,
  reorderGalleryItems,
  setFeaturedGalleryItem,
  updateGalleryItem,
} from '../../services';
import type { GalleryItem } from '../../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AdminInput, AdminTextarea, AdminToggle, FormField } from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';

const DEFAULT_CATEGORIES = ['Campus', 'Seminars', 'Lectures', 'Library', 'Academic Life'];

function getEmptyGalleryValues(): GalleryFormValues {
  return {
    title: '',
    caption: '',
    altText: '',
    image: '',
    photoPosition: { x: 50, y: 50 },
    category: 'Campus',
    featured: false,
  };
}

export function AdminGalleryPage() {
  const { data: items, loading } = useGallery();
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GalleryItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<GalleryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const form = useForm<GalleryFormValues>({
    resolver: zodFormResolver(galleryFormSchema),
    defaultValues: getEmptyGalleryValues(),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const watched = watch();

  const openAddModal = useCallback(() => {
    setEditingItem(null);
    reset(getEmptyGalleryValues());
    setModalOpen(true);
  }, [reset]);

  const openEditModal = useCallback(
    (item: GalleryItem) => {
      setEditingItem(item);
      reset({
        title: item.title,
        caption: item.caption,
        altText: item.altText ?? '',
        image: item.image,
        photoPosition: item.photoPosition ?? { x: 50, y: 50 },
        category: item.category,
        featured: Boolean(item.featured),
      });
      setModalOpen(true);
    },
    [reset],
  );

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openAddModal();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, openAddModal]);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.caption.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, query, categoryFilter]);

  const canDragReorder = categoryFilter === 'all' && query.trim() === '';

  const persistNewOrder = async (nextOrdered: GalleryItem[]) => {
    setReordering(true);
    try {
      await reorderGalleryItems(nextOrdered.map((item) => item.id));
      await writeAudit({
        action: 'update',
        resourceType: 'gallery',
        resourceId: 'order',
        summary: `Reordered ${nextOrdered.length} gallery photographs`,
      });
      toast.success('Gallery order saved');
    } catch (err) {
      toast.error('Reorder failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setReordering(false);
    }
  };

  const handleDropOnCard = async (targetId: string) => {
    if (!draggedId || draggedId === targetId || !canDragReorder) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const sourceIndex = items.findIndex((i) => i.id === draggedId);
    const targetIndex = items.findIndex((i) => i.id === targetId);
    setDraggedId(null);
    setDragOverId(null);
    if (sourceIndex < 0 || targetIndex < 0) return;

    const reordered = [...items];
    const [moved] = reordered.splice(sourceIndex, 1);
    reordered.splice(targetIndex, 0, moved);
    await persistNewOrder(reordered);
  };

  const moveItemBy = async (index: number, delta: -1 | 1) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIndex, 0, moved);
    await persistNewOrder(reordered);
  };

  const handleToggleFeatured = async (item: GalleryItem) => {
    const nextTargetId = item.featured ? null : item.id;
    try {
      await setFeaturedGalleryItem(nextTargetId, items);
      await writeAudit({
        action: 'update',
        resourceType: 'gallery',
        resourceId: item.id,
        summary: nextTargetId
          ? `Set "${item.title}" as homepage feature photograph`
          : `Unset "${item.title}" as homepage feature photograph`,
      });
      toast.success(
        nextTargetId ? 'Homepage feature updated' : 'Feature tile cleared',
        nextTargetId
          ? `"${item.title}" now appears in the primary Campus section slot.`
          : 'The first photograph in gallery order will be used on the homepage.',
      );
    } catch (err) {
      toast.error('Could not update feature tile', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const onSubmit = async (values: GalleryFormValues) => {
    setSaving(true);
    try {
      if (editingItem) {
        await updateGalleryItem(editingItem.id, {
          ...values,
          order: editingItem.order,
        });
        if (values.featured && !editingItem.featured) {
          await setFeaturedGalleryItem(editingItem.id, [
            ...items.map((i) => (i.id === editingItem.id ? { ...i, featured: false } : i)),
          ]);
        }
        await writeAudit({
          action: 'update',
          resourceType: 'gallery',
          resourceId: editingItem.id,
          summary: `Updated gallery photograph "${values.title}"`,
        });
        toast.success('Photograph updated');
      } else {
        const nextOrder =
          items.length > 0 ? Math.max(...items.map((i) => i.order)) + 1 : 1;
        const createdId = await createGalleryItem({
          ...values,
          order: nextOrder,
        });
        if (values.featured) {
          await setFeaturedGalleryItem(createdId, [
            ...items,
            { id: createdId, ...values, order: nextOrder },
          ]);
        }
        await writeAudit({
          action: 'create',
          resourceType: 'gallery',
          resourceId: createdId,
          summary: `Added gallery photograph "${values.title}"`,
        });
        toast.success('Photograph added to gallery');
      }
      setModalOpen(false);
    } catch (err) {
      toast.error('Save failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteGalleryItem(deleteTarget.id);
      if (deleteTarget.image) {
        await deleteDepartmentAssetByUrl(deleteTarget.image);
      }
      await writeAudit({
        action: 'delete',
        resourceType: 'gallery',
        resourceId: deleteTarget.id,
        summary: `Deleted gallery photograph "${deleteTarget.title}"`,
      });
      toast.success('Photograph deleted', 'Removed from Firestore and Firebase Storage.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Visual Archive
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Gallery</h2>
          <p className="mt-1 text-sm text-muted">
            Upload campus photographs, set focal framing, drag cards to reorder, and choose the homepage feature tile.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={openAddModal}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add photograph</span>
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search photographs..."
            className="w-full rounded-sm border border-border bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/65 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-xs border px-2.5 py-1 text-xs font-medium transition-colors ${
              categoryFilter === 'all'
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface text-muted hover:text-ink'
            }`}
          >
            All ({items.length})
          </button>
          {categories.map((cat) => {
            const count = items.filter((i) => i.category === cat).length;
            if (count === 0) return null;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-xs border px-2.5 py-1 text-xs font-medium transition-colors ${
                  categoryFilter === cat
                    ? 'border-primary bg-primary text-white'
                    : 'border-border bg-surface text-muted hover:text-ink'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {canDragReorder && items.length > 1 ? (
        <p className="text-xs text-muted">
          Tip: Drag any photograph card onto another to reorder, or use the arrow buttons on each card.
          {reordering ? ' Saving order…' : ''}
        </p>
      ) : null}

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="overflow-hidden rounded-sm border border-border bg-surface">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-sm border border-border bg-surface px-6 py-16 text-center">
          <ImageIcon className="mx-auto h-7 w-7 text-muted/60" aria-hidden="true" />
          <p className="mt-3 font-serif text-lg font-medium text-ink">No photographs found</p>
          <p className="mt-1 text-xs text-muted">
            Upload your first department photograph to display in the Campus section.
          </p>
          <div className="mt-5">
            <Button type="button" variant="primary" size="sm" onClick={openAddModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Upload photograph</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item, idx) => {
            const globalIndex = items.findIndex((x) => x.id === item.id);
            const pos = item.photoPosition ?? { x: 50, y: 50 };
            return (
              <div
                key={item.id}
                draggable={canDragReorder}
                onDragStart={() => setDraggedId(item.id)}
                onDragOver={(e) => {
                  if (!canDragReorder) return;
                  e.preventDefault();
                  setDragOverId(item.id);
                }}
                onDragLeave={() => setDragOverId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropOnCard(item.id);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className={`flex flex-col overflow-hidden rounded-sm border bg-surface transition-all ${
                  dragOverId === item.id
                    ? 'border-primary ring-2 ring-primary/25'
                    : item.featured
                      ? 'border-accent/60'
                      : 'border-border'
                } ${draggedId === item.id ? 'opacity-55' : ''}`}
              >
                {/* Photo */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-bg">
                  <img
                    src={item.image}
                    alt={item.altText || item.title}
                    style={{ objectPosition: `${pos.x}% ${pos.y}%` }}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-2.5 left-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-xs bg-ink/75 px-2 py-0.5 font-mono text-[11px] tabular-nums text-white">
                      #{idx + 1}
                    </span>
                    <Badge tone="neutral">{item.category}</Badge>
                  </div>
                  {item.featured ? (
                    <div className="absolute top-2.5 right-2.5">
                      <StatusBadge status="featured" />
                    </div>
                  ) : null}
                  {canDragReorder ? (
                    <span
                      title="Drag to reorder"
                      className="absolute right-2.5 bottom-2.5 flex h-7 w-7 cursor-grab items-center justify-center rounded-xs bg-surface/90 text-ink shadow-xs"
                    >
                      <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  ) : null}
                </div>

                {/* Metadata */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-serif text-base font-medium text-ink">{item.title}</h3>
                    {item.caption ? (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                        {item.caption}
                      </p>
                    ) : null}
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex items-center gap-1">
                      {canDragReorder ? (
                        <>
                          <button
                            type="button"
                            disabled={globalIndex <= 0 || reordering}
                            onClick={() => void moveItemBy(globalIndex, -1)}
                            title="Move earlier"
                            aria-label={`Move ${item.title} earlier`}
                            className="rounded-xs border border-border p-1 text-muted hover:border-primary/40 hover:text-ink disabled:opacity-35"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={globalIndex >= items.length - 1 || reordering}
                            onClick={() => void moveItemBy(globalIndex, 1)}
                            title="Move later"
                            aria-label={`Move ${item.title} later`}
                            className="rounded-xs border border-border p-1 text-muted hover:border-primary/40 hover:text-ink disabled:opacity-35"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => void handleToggleFeatured(item)}
                        title={
                          item.featured
                            ? 'Unset homepage feature tile'
                            : 'Mark as homepage feature tile'
                        }
                        className={`inline-flex items-center gap-1 rounded-xs border px-2 py-1 text-[11px] font-medium transition-colors ${
                          item.featured
                            ? 'border-accent/40 bg-accent/10 text-accent-text'
                            : 'border-border text-muted hover:border-accent/40 hover:text-accent-text'
                        }`}
                      >
                        <Star
                          className={`h-3 w-3 ${item.featured ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{item.featured ? 'Featured' : 'Feature'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="inline-flex items-center gap-1 rounded-xs border border-border px-2 py-1 text-xs font-medium text-ink hover:border-primary/40 hover:text-primary"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Delete ${item.title}`}
                        className="rounded-xs border border-border p-1.5 text-muted hover:border-danger/40 hover:text-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gallery-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/45 p-4 backdrop-blur-[1px]"
        >
          <div className="my-8 w-full max-w-xl rounded-sm border border-border bg-surface shadow-xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <h3 id="gallery-modal-title" className="font-serif text-lg font-medium text-ink">
                {editingItem ? 'Edit Photograph' : 'Add Photograph'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-xs p-1 text-muted hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5">
              <FormField label="Photograph" required error={errors.image?.message}>
                <Controller
                  control={control}
                  name="image"
                  render={({ field }) => (
                    <ImageUploader
                      folder="gallery"
                      value={field.value}
                      onChange={field.onChange}
                      altText={watched.altText ?? ''}
                      onAltTextChange={(alt) => setValue('altText', alt, { shouldDirty: true })}
                      showAltText
                      photoPosition={watched.photoPosition ?? { x: 50, y: 50 }}
                      onPhotoPositionChange={(pos) =>
                        setValue('photoPosition', pos, { shouldDirty: true })
                      }
                      showFocalPoint
                      aspectClassName="aspect-[16/10]"
                    />
                  )}
                />
              </FormField>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Title" htmlFor="gal-title" required error={errors.title?.message}>
                  <AdminInput
                    id="gal-title"
                    placeholder="e.g. Postgraduate Seminar Hall"
                    hasError={Boolean(errors.title)}
                    {...register('title')}
                  />
                </FormField>

                <FormField
                  label="Category"
                  htmlFor="gal-cat"
                  required
                  error={errors.category?.message}
                >
                  <AdminInput
                    id="gal-cat"
                    list="gallery-category-options"
                    placeholder="Campus, Seminars, Library..."
                    hasError={Boolean(errors.category)}
                    {...register('category')}
                  />
                  <datalist id="gallery-category-options">
                    {categories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </FormField>
              </div>

              <FormField label="Caption" htmlFor="gal-caption" error={errors.caption?.message}>
                <AdminTextarea
                  id="gal-caption"
                  rows={2}
                  placeholder="Optional editorial caption displayed on hover and lightbox..."
                  {...register('caption')}
                />
              </FormField>

              <Controller
                control={control}
                name="featured"
                render={({ field }) => (
                  <AdminToggle
                    id="gal-featured"
                    checked={Boolean(field.value)}
                    onChange={field.onChange}
                    label="Mark as Homepage Feature Tile"
                    description="Displays this photograph in the primary featured slot of the Campus section."
                  />
                )}
              />

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" loading={saving}>
                  {editingItem ? 'Save changes' : 'Add to gallery'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete photograph?"
        description={`"${deleteTarget?.title ?? ''}" will be permanently removed from Firestore and Firebase Storage.`}
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
