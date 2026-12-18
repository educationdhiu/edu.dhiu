import {
  ArrowLeft,
  ExternalLink,
  Pin,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button } from '../../components/ui';
import { useUpdates } from '../../hooks';
import { updateFormSchema, zodFormResolver, type UpdateFormValues } from '../../lib/adminSchemas';
import { formatAcademicDate, getTodayIsoDate, stripHtmlToText } from '../../lib/format';
import { slugifyTitle } from '../../lib/slug';
import { createUpdate, deleteUpdate, setUpdateStatus, updateUpdate } from '../../services';
import type { UpdateItem, UpdateKind } from '../../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable, type DataTableBulkAction, type DataTableColumn } from '../components/DataTable';
import {
  AdminInput,
  AdminSelect,
  AdminTextarea,
  AdminToggle,
  FormField,
} from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { RichTextEditor } from '../components/RichTextEditor';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';
import { useDraftAutosave } from '../hooks/useDraftAutosave';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChanges';

type UpdateFilter = 'all' | 'event' | 'announcement' | 'upcoming' | 'past' | 'draft';

function getEmptyUpdateValues(defaultKind: UpdateKind = 'event'): UpdateFormValues {
  return {
    kind: defaultKind,
    title: '',
    slug: '',
    date: getTodayIsoDate(),
    endDate: '',
    time: '',
    location: '',
    shortDescription: '',
    description: '',
    coverImage: '',
    coverAlt: '',
    link: '',
    officialNotice: false,
    pinned: false,
    status: 'draft',
  };
}

function updateToFormValues(item: UpdateItem): UpdateFormValues {
  return {
    kind: item.kind,
    title: item.title,
    slug: item.slug,
    date: item.date,
    endDate: item.endDate ?? '',
    time: item.time ?? '',
    location: item.location ?? '',
    shortDescription: item.shortDescription ?? '',
    description: item.description,
    coverImage: item.coverImage ?? '',
    coverAlt: item.coverAlt ?? '',
    link: item.link ?? '',
    officialNotice: Boolean(item.officialNotice),
    pinned: Boolean(item.pinned),
    status: item.status,
  };
}

export function AdminUpdatesPage() {
  const { data: updates, loading } = useUpdates({ includeDrafts: true });
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<'list' | 'editor'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<UpdateFilter>('all');

  const [deleteTarget, setDeleteTarget] = useState<UpdateItem[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const todayIso = getTodayIsoDate();

  const form = useForm<UpdateFormValues>({
    resolver: zodFormResolver(updateFormSchema),
    defaultValues: getEmptyUpdateValues(),
  });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    getValues,
    setError,
    formState: { errors, isDirty },
  } = form;

  useUnsavedChangesWarning(view === 'editor' && isDirty);

  const watched = watch();

  const openNewEditor = useCallback(
    (kind: UpdateKind = 'event') => {
      setEditingId(null);
      setSlugLocked(false);
      reset(getEmptyUpdateValues(kind));
      setView('editor');
    },
    [reset],
  );

  const openEditEditor = useCallback(
    (item: UpdateItem) => {
      setEditingId(item.id);
      setSlugLocked(true);
      reset(updateToFormValues(item));
      setView('editor');
    },
    [reset],
  );

  useEffect(() => {
    const isNew = searchParams.get('new');
    const kindParam = searchParams.get('kind');
    const editId = searchParams.get('edit');
    if (isNew === '1') {
      openNewEditor(kindParam === 'announcement' ? 'announcement' : 'event');
      searchParams.delete('new');
      searchParams.delete('kind');
      setSearchParams(searchParams, { replace: true });
    } else if (editId && updates.length > 0) {
      const target = updates.find((u) => u.id === editId);
      if (target) {
        openEditEditor(target);
        searchParams.delete('edit');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, updates, openNewEditor, openEditEditor]);

  useEffect(() => {
    if (view !== 'editor' || slugLocked) return;
    if (!watched.title.trim()) return;
    const generated = slugifyTitle(watched.title);
    if (generated && generated !== watched.slug) {
      setValue('slug', generated, { shouldValidate: false });
    }
  }, [view, slugLocked, watched.title, watched.slug, setValue]);

  const checkSlugUnique = useCallback(
    (candidateSlug: string, currentId: string | null) => {
      const normalized = candidateSlug.trim().toLowerCase();
      return !updates.some((u) => u.slug.toLowerCase() === normalized && u.id !== currentId);
    },
    [updates],
  );

  // 30-second draft autosave
  const handleAutosaveDraft = useCallback(async (): Promise<boolean> => {
    const vals = getValues();
    if (vals.status !== 'draft') return false;
    if (vals.title.trim().length < 2 || vals.description.trim().length < 10) return false;
    const candidateSlug = vals.slug.trim() || slugifyTitle(vals.title);
    if (!candidateSlug || !checkSlugUnique(candidateSlug, editingId)) return false;

    const payload = { ...vals, slug: candidateSlug, status: 'draft' as const };
    if (editingId) {
      await updateUpdate(editingId, payload);
    } else {
      const createdId = await createUpdate(payload);
      setEditingId(createdId);
      setSlugLocked(true);
    }
    reset(vals, { keepValues: true, keepDirty: false });
    return true;
  }, [getValues, editingId, checkSlugUnique, reset]);

  const autosave = useDraftAutosave({
    enabled: view === 'editor' && isDirty && watched.status === 'draft',
    onSave: handleAutosaveDraft,
  });

  const onSubmit = async (values: UpdateFormValues) => {
    if (!checkSlugUnique(values.slug, editingId)) {
      setError('slug', {
        type: 'manual',
        message: 'Another event or announcement already uses this slug.',
      });
      return;
    }

    if (values.endDate && values.endDate < values.date) {
      setError('endDate', {
        type: 'manual',
        message: 'End date cannot be earlier than the start date.',
      });
      return;
    }

    setSaving(true);
    try {
      const previous = editingId ? updates.find((u) => u.id === editingId) : null;
      if (editingId) {
        await updateUpdate(editingId, values);
        const statusChanged = previous && previous.status !== values.status;
        await writeAudit({
          action: statusChanged
            ? values.status === 'published'
              ? 'publish'
              : 'unpublish'
            : 'update',
          resourceType: 'updates',
          resourceId: editingId,
          summary: `${
            statusChanged
              ? values.status === 'published'
                ? 'Published'
                : 'Unpublished'
              : 'Updated'
          } ${values.kind} "${values.title}"`,
        });
        toast.success('Update saved', `"${values.title}" has been saved.`);
      } else {
        const createdId = await createUpdate(values);
        setEditingId(createdId);
        setSlugLocked(true);
        await writeAudit({
          action: values.status === 'published' ? 'publish' : 'create',
          resourceType: 'updates',
          resourceId: createdId,
          summary: `Created ${values.status} ${values.kind} "${values.title}"`,
        });
        toast.success(
          values.status === 'published' ? 'Update published' : 'Draft saved',
          `"${values.title}" is now recorded.`,
        );
      }
      reset(values);
      autosave.markSavedNow();
    } catch (err) {
      toast.error(
        'Could not save update',
        err instanceof Error ? err.message : 'Your unsaved edits remain intact.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.length === 0) return;
    setDeleting(true);
    try {
      for (const item of deleteTarget) {
        await deleteUpdate(item.id);
        await writeAudit({
          action: 'delete',
          resourceType: 'updates',
          resourceId: item.id,
          summary: `Deleted ${item.kind} "${item.title}"`,
        });
      }
      toast.success(
        deleteTarget.length === 1 ? 'Update deleted' : `${deleteTarget.length} updates deleted`,
      );
      if (editingId && deleteTarget.some((u) => u.id === editingId)) {
        setView('list');
        setEditingId(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkStatus = async (
    rows: UpdateItem[],
    status: 'published' | 'draft',
    clearSelection: () => void,
  ) => {
    try {
      for (const row of rows) {
        if (row.status !== status) {
          await setUpdateStatus(row.id, status);
          await writeAudit({
            action: status === 'published' ? 'publish' : 'unpublish',
            resourceType: 'updates',
            resourceId: row.id,
            summary: `${status === 'published' ? 'Published' : 'Unpublished'} ${row.kind} "${row.title}"`,
          });
        }
      }
      clearSelection();
      toast.success(`Updated ${rows.length} ${rows.length === 1 ? 'item' : 'items'}`);
    } catch (err) {
      toast.error('Bulk update failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const filteredUpdates = useMemo(() => {
    return updates.filter((u) => {
      if (filter === 'event') return u.kind === 'event';
      if (filter === 'announcement') return u.kind === 'announcement';
      if (filter === 'upcoming') return u.kind === 'event' && u.date >= todayIso;
      if (filter === 'past') return u.kind === 'event' && u.date < todayIso;
      if (filter === 'draft') return u.status === 'draft';
      return true;
    });
  }, [updates, filter, todayIso]);

  const columns: DataTableColumn<UpdateItem>[] = useMemo(
    () => [
      {
        id: 'title',
        header: 'Title',
        sortable: true,
        sortValue: (row) => row.title.toLowerCase(),
        render: (row) => (
          <div className="min-w-0 max-w-md">
            <div className="flex items-center gap-1.5">
              {row.pinned ? <Pin className="h-3 w-3 shrink-0 text-accent-text" aria-label="Pinned" /> : null}
              <button
                type="button"
                onClick={() => openEditEditor(row)}
                className="truncate text-left font-medium text-ink transition-colors hover:text-primary"
              >
                {row.title}
              </button>
            </div>
            <p className="mt-0.5 truncate text-xs text-muted">
              {row.location || stripHtmlToText(row.shortDescription || row.description).slice(0, 72)}
            </p>
          </div>
        ),
      },
      {
        id: 'kind',
        header: 'Type',
        sortable: true,
        sortValue: (row) => row.kind,
        render: (row) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={row.kind === 'event' ? 'primary' : 'neutral'}>
              {row.kind === 'event' ? 'Event' : 'Announcement'}
            </Badge>
            {row.officialNotice ? <StatusBadge status="official" /> : null}
          </div>
        ),
      },
      {
        id: 'date',
        header: 'Date',
        sortable: true,
        sortValue: (row) => row.date,
        render: (row) => (
          <div className="whitespace-nowrap text-xs tabular-nums text-muted">
            <p>{formatAcademicDate(row.date)}</p>
            {row.kind === 'event' ? (
              <p className="mt-0.5 text-[11px]">
                {row.date >= todayIso ? 'Upcoming' : 'Past event'}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: 'status',
        header: 'Status',
        sortable: true,
        sortValue: (row) => row.status,
        render: (row) => <StatusBadge status={row.status} />,
      },
    ],
    [openEditEditor, todayIso],
  );

  const bulkActions: DataTableBulkAction<UpdateItem>[] = [
    {
      id: 'publish',
      label: 'Publish',
      tone: 'primary',
      onAction: (rows, clear) => handleBulkStatus(rows, 'published', clear),
    },
    {
      id: 'draft',
      label: 'Move to draft',
      tone: 'outline',
      onAction: (rows, clear) => handleBulkStatus(rows, 'draft', clear),
    },
    {
      id: 'delete',
      label: 'Delete',
      tone: 'danger',
      onAction: (rows, clear) => {
        setDeleteTarget(rows);
        clear();
      },
    },
  ];

  // =========================================================================
  // EDITOR VIEW
  // =========================================================================
  if (view === 'editor') {
    const isEvent = watched.kind === 'event';
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => (isDirty ? setDiscardOpen(true) : setView('list'))}
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All updates</span>
            </Button>
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                {editingId ? 'Edit Update' : isEvent ? 'New Event' : 'New Announcement'}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {autosave.saving
                  ? 'Saving draft…'
                  : autosave.lastSavedLabel
                    ? autosave.lastSavedLabel
                    : isDirty
                      ? 'Unsaved changes'
                      : 'Up to date'}
                {autosave.error ? ` · ${autosave.error}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {editingId && watched.status === 'published' && watched.slug ? (
              <a
                href={`/updates/${watched.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary hover:border-primary/40"
              >
                <span>View on site</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}

            <Button
              type="button"
              variant="primary"
              size="sm"
              loading={saving}
              onClick={handleSubmit(onSubmit)}
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{watched.status === 'published' ? 'Save & Publish' : 'Save Draft'}</span>
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Kind" htmlFor="upd-kind" required>
                  <AdminSelect id="upd-kind" {...register('kind')}>
                    <option value="event">Event (colloquium, lecture, workshop)</option>
                    <option value="announcement">Announcement / Notice</option>
                  </AdminSelect>
                </FormField>

                <FormField label="Status" htmlFor="upd-status" required>
                  <AdminSelect id="upd-status" {...register('status')}>
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </AdminSelect>
                </FormField>
              </div>

              <FormField label="Title" htmlFor="upd-title" required error={errors.title?.message}>
                <AdminInput
                  id="upd-title"
                  placeholder={
                    isEvent
                      ? 'e.g. Annual Colloquium on Islamic Educational Leadership'
                      : 'e.g. Call for Papers — Postgraduate Monograph Series'
                  }
                  hasError={Boolean(errors.title)}
                  {...register('title')}
                />
              </FormField>

              <FormField
                label="URL Slug"
                htmlFor="upd-slug"
                required
                error={errors.slug?.message}
                hint={`Public URL: /updates/${watched.slug || 'update-slug'}`}
              >
                <AdminInput
                  id="upd-slug"
                  hasError={Boolean(errors.slug)}
                  {...register('slug', { onChange: () => setSlugLocked(true) })}
                />
              </FormField>

              <FormField
                label="Short Summary (Card Teaser)"
                htmlFor="upd-short"
                hint="Optional brief plain-text summary shown on homepage and listing cards."
                error={errors.shortDescription?.message}
              >
                <AdminTextarea
                  id="upd-short"
                  rows={2}
                  placeholder="Concise one-sentence summary for cards..."
                  {...register('shortDescription')}
                />
              </FormField>

              <FormField
                label="Full Details"
                required
                error={errors.description?.message}
                hint="Supports formatted paragraphs, headings, lists, links, and inline images."
              >
                <Controller
                  control={control}
                  name="description"
                  render={({ field }) => (
                    <RichTextEditor
                      value={field.value}
                      onChange={field.onChange}
                      uploadFolder="posts"
                      minHeightClass="min-h-[260px]"
                      placeholder="Enter complete event schedule, speaker details, or official announcement text..."
                    />
                  )}
                />
              </FormField>
            </div>
          </div>

          <div className="space-y-5 lg:col-span-4">
            <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
              <h3 className="font-serif text-base font-medium text-ink">
                {isEvent ? 'Schedule & Venue' : 'Notice Metadata'}
              </h3>

              <FormField
                label={isEvent ? 'Event Date' : 'Notice Date'}
                htmlFor="upd-date"
                required
                error={errors.date?.message}
              >
                <AdminInput id="upd-date" type="date" hasError={Boolean(errors.date)} {...register('date')} />
              </FormField>

              {isEvent ? (
                <>
                  <FormField
                    label="End Date (Optional, multi-day events)"
                    htmlFor="upd-end-date"
                    error={errors.endDate?.message}
                  >
                    <AdminInput
                      id="upd-end-date"
                      type="date"
                      hasError={Boolean(errors.endDate)}
                      {...register('endDate')}
                    />
                  </FormField>

                  <FormField label="Time" htmlFor="upd-time" hint="e.g. 10:00 AM – 01:00 PM IST">
                    <AdminInput id="upd-time" placeholder="10:00 AM – 01:00 PM" {...register('time')} />
                  </FormField>
                </>
              ) : null}

              <FormField
                label={isEvent ? 'Venue / Location' : 'Issuing Office (Optional)'}
                htmlFor="upd-location"
              >
                <AdminInput
                  id="upd-location"
                  placeholder={
                    isEvent
                      ? 'e.g. Seminar Hall, Darul Huda Campus'
                      : 'e.g. Office of the Head of Department'
                  }
                  {...register('location')}
                />
              </FormField>

              <FormField
                label={isEvent ? 'Registration or External Link' : 'Related Link (Optional)'}
                htmlFor="upd-link"
                error={errors.link?.message}
                hint="Accepts https://, /, or mailto: links."
              >
                <AdminInput
                  id="upd-link"
                  placeholder="https://... or mailto:education@dhiu.in"
                  hasError={Boolean(errors.link)}
                  {...register('link')}
                />
              </FormField>
            </div>

            <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
              <h3 className="font-serif text-base font-medium text-ink">
                {isEvent ? 'Event Poster / Cover Image' : 'Notice Image (Optional)'}
              </h3>
              <Controller
                control={control}
                name="coverImage"
                render={({ field }) => (
                  <ImageUploader
                    folder="updates"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    showAltText
                    altText={watched.coverAlt ?? ''}
                    onAltTextChange={(alt) => setValue('coverAlt', alt, { shouldDirty: true })}
                    helperText="Shown on News & Events cards and event detail headers."
                  />
                )}
              />
            </div>

            <div className="space-y-3 rounded-sm border border-border bg-surface p-5">
              <h3 className="font-serif text-base font-medium text-ink">Visibility & Highlights</h3>

              <Controller
                control={control}
                name="pinned"
                render={({ field }) => (
                  <AdminToggle
                    id="upd-pinned"
                    checked={Boolean(field.value)}
                    onChange={field.onChange}
                    label="Pin to top"
                    description="Keeps this item prioritized at the top of News & Events."
                  />
                )}
              />

              {!isEvent ? (
                <Controller
                  control={control}
                  name="officialNotice"
                  render={({ field }) => (
                    <AdminToggle
                      id="upd-official"
                      checked={Boolean(field.value)}
                      onChange={field.onChange}
                      label="Official departmental notice"
                      description="Displays an Official Notice badge on public listings."
                    />
                  )}
                />
              ) : null}
            </div>

            {editingId ? (
              <div className="rounded-sm border border-danger/25 bg-surface p-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full border-danger/35 text-danger hover:bg-danger/10"
                  onClick={() => {
                    const current = updates.find((u) => u.id === editingId);
                    if (current) setDeleteTarget([current]);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete update</span>
                </Button>
              </div>
            ) : null}
          </div>
        </form>

        <ConfirmDialog
          open={discardOpen}
          title="Discard unsaved changes?"
          description="You have unsaved edits in this item. Leaving now will discard changes made since your last save."
          confirmLabel="Discard & leave"
          onCancel={() => setDiscardOpen(false)}
          onConfirm={() => {
            setDiscardOpen(false);
            reset(getEmptyUpdateValues());
            setView('list');
          }}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete update?"
          description="This permanently removes the notice or event from Firestore."
          confirmLabel="Delete permanently"
          loading={deleting}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleConfirmDelete()}
        />
      </div>
    );
  }

  // =========================================================================
  // LIST VIEW
  // =========================================================================
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Department Notices & Calendar
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Updates</h2>
          <p className="mt-1 text-sm text-muted">
            Publish academic events, colloquia, registration links, and official announcements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => openNewEditor('announcement')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New announcement</span>
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={() => openNewEditor('event')}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New event</span>
          </Button>
        </div>
      </div>

      <DataTable
        data={filteredUpdates}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        searchPlaceholder="Search by title, venue, or summary..."
        searchFilter={(row, q) =>
          row.title.toLowerCase().includes(q) ||
          row.location.toLowerCase().includes(q) ||
          (row.shortDescription ?? '').toLowerCase().includes(q)
        }
        bulkActions={bulkActions}
        filtersSlot={
          <div className="flex flex-wrap items-center gap-1 rounded-sm border border-border bg-surface p-1 text-xs">
            {(
              [
                ['all', 'All'],
                ['event', 'Events'],
                ['upcoming', 'Upcoming'],
                ['past', 'Past'],
                ['announcement', 'Announcements'],
                ['draft', 'Drafts'],
              ] as [UpdateFilter, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-xs px-2.5 py-1 font-medium transition-colors ${
                  filter === key ? 'bg-primary text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
        rowActions={(row) => (
          <>
            <button
              type="button"
              onClick={() => openEditEditor(row)}
              className="rounded-xs border border-border bg-surface px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary"
            >
              Edit
            </button>
            {row.status === 'published' ? (
              <a
                href={`/updates/${row.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                title="View on site"
                aria-label={`View ${row.title} on site`}
                className="rounded-xs border border-border bg-surface p-1.5 text-muted transition-colors hover:border-primary/40 hover:text-primary"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            ) : null}
            <button
              type="button"
              title="Delete update"
              aria-label={`Delete ${row.title}`}
              onClick={() => setDeleteTarget([row])}
              className="rounded-xs border border-border bg-surface p-1.5 text-muted transition-colors hover:border-danger/40 hover:text-danger"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </>
        )}
        renderMobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={row.kind === 'event' ? 'primary' : 'neutral'}>
                {row.kind === 'event' ? 'Event' : 'Announcement'}
              </Badge>
              <StatusBadge status={row.status} />
              {row.pinned ? <StatusBadge status="pinned" /> : null}
            </div>
            <button
              type="button"
              onClick={() => openEditEditor(row)}
              className="block text-left font-serif text-base font-medium text-ink hover:text-primary"
            >
              {row.title}
            </button>
            <p className="text-xs text-muted">
              {formatAcademicDate(row.date)}
              {row.location ? ` · ${row.location}` : ''}
            </p>
          </div>
        )}
        emptyTitle="No updates match this filter"
        emptyDescription="Add an upcoming event or official departmental announcement."
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget && deleteTarget.length > 1
            ? `Delete ${deleteTarget.length} updates?`
            : 'Delete update?'
        }
        description="This action permanently removes the selected records from Firestore."
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
