import {
  ArrowLeft,
  CalendarClock,
  Copy,
  ExternalLink,
  Eye,
  PenLine,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, MediaFrame } from '../../components/ui';
import { useFaculty, usePosts } from '../../hooks';
import { postFormSchema, zodFormResolver, type PostFormValues } from '../../lib/adminSchemas';
import { deleteDepartmentAssetByUrl } from '../../lib/firebase';
import {
  calculateReadingTimeMinutes,
  capitalizeLabel,
  formatAcademicDate,
  getInitials,
  getTodayIsoDate,
  sanitizeRichHtml,
} from '../../lib/format';
import { slugifyTitle } from '../../lib/slug';
import {
  createPost,
  deletePost,
  isPostPubliclyVisible,
  setPostStatus,
  updatePost,
} from '../../services';
import type { Post, PostType } from '../../types';
import { ChipsInput } from '../components/ChipsInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DataTable, type DataTableBulkAction, type DataTableColumn } from '../components/DataTable';
import { AdminInput, AdminSelect, AdminTextarea, FormField } from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { RichTextEditor } from '../components/RichTextEditor';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';
import { useDraftAutosave } from '../hooks/useDraftAutosave';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChanges';

const POST_TYPES: PostType[] = ['article', 'research note', 'interview', 'student voice'];

function getEmptyPostValues(): PostFormValues {
  return {
    title: '',
    slug: '',
    type: 'article',
    author: '',
    authorRole: '',
    date: getTodayIsoDate(),
    coverImage: '',
    coverAlt: '',
    coverCaption: '',
    excerpt: '',
    body: '',
    status: 'draft',
    scheduledPublishAt: '',
    tags: [],
  };
}

function postToFormValues(post: Post): PostFormValues {
  return {
    title: post.title,
    slug: post.slug,
    type: post.type,
    author: post.author,
    authorRole: post.authorRole ?? '',
    date: post.date,
    coverImage: post.coverImage ?? '',
    coverAlt: post.coverAlt ?? '',
    coverCaption: post.coverCaption ?? '',
    excerpt: post.excerpt,
    body: post.body,
    status: post.status,
    scheduledPublishAt: post.scheduledPublishAt ?? '',
    tags: post.tags ?? [],
  };
}

function isPostScheduledFuture(post: Pick<Post, 'status' | 'scheduledPublishAt'>): boolean {
  return post.status === 'published' && Boolean(post.scheduledPublishAt?.trim()) && !isPostPubliclyVisible(post);
}

export function AdminJournalPage() {
  const { data: posts, loading } = usePosts({ includeDrafts: true });
  const { data: faculty } = useFaculty({ includeHidden: true });
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<'list' | 'editor'>('list');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);

  // Filters
  const [typeFilter, setTypeFilter] = useState<'all' | PostType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'scheduled'>('all');

  // Dialogs
  const [deleteTarget, setDeleteTarget] = useState<Post[] | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [discardDialogOpen, setDiscardDialogOpen] = useState(false);

  const form = useForm<PostFormValues>({
    resolver: zodFormResolver(postFormSchema),
    defaultValues: getEmptyPostValues(),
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

  const watchedValues = watch();

  const openNewEditor = useCallback(() => {
    setEditingPostId(null);
    setSlugLocked(false);
    setPreviewMode(false);
    reset(getEmptyPostValues());
    setView('editor');
  }, [reset]);

  const openEditEditor = useCallback(
    (post: Post) => {
      setEditingPostId(post.id);
      setSlugLocked(true);
      setPreviewMode(false);
      reset(postToFormValues(post));
      setView('editor');
    },
    [reset],
  );

  // Support deep link from Overview Quick Actions (?new=1 or ?edit=<id>)
  useEffect(() => {
    const isNew = searchParams.get('new');
    const editId = searchParams.get('edit');
    if (isNew === '1') {
      openNewEditor();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    } else if (editId && posts.length > 0) {
      const target = posts.find((p) => p.id === editId);
      if (target) {
        openEditEditor(target);
        searchParams.delete('edit');
        setSearchParams(searchParams, { replace: true });
      }
    }
  }, [searchParams, setSearchParams, posts, openNewEditor, openEditEditor]);

  // Auto-generate slug from title while unlocked
  useEffect(() => {
    if (view !== 'editor' || slugLocked) return;
    if (!watchedValues.title.trim()) return;
    const generated = slugifyTitle(watchedValues.title);
    if (generated && generated !== watchedValues.slug) {
      setValue('slug', generated, { shouldValidate: false });
    }
  }, [view, slugLocked, watchedValues.title, watchedValues.slug, setValue]);

  const checkSlugUnique = useCallback(
    (candidateSlug: string, currentId: string | null) => {
      const normalized = candidateSlug.trim().toLowerCase();
      return !posts.some(
        (p) => p.slug.toLowerCase() === normalized && p.id !== currentId,
      );
    },
    [posts],
  );

  const existingTags = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => p.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [posts]);

  // 30-second draft autosave
  const handleAutosaveDraft = useCallback(async (): Promise<boolean> => {
    const vals = getValues();
    if (vals.status !== 'draft') return false;
    if (vals.title.trim().length < 2 || vals.body.trim().length < 20) return false;
    const candidateSlug = vals.slug.trim() || slugifyTitle(vals.title);
    if (!candidateSlug || !checkSlugUnique(candidateSlug, editingPostId)) return false;

    const safeExcerpt =
      vals.excerpt.trim().length >= 10
        ? vals.excerpt.trim()
        : `${vals.title.trim()} — working draft.`;

    const payload = {
      ...vals,
      slug: candidateSlug,
      excerpt: safeExcerpt,
      status: 'draft' as const,
    };

    if (editingPostId) {
      await updatePost(editingPostId, payload);
    } else {
      const createdId = await createPost(payload);
      setEditingPostId(createdId);
      setSlugLocked(true);
    }
    reset(vals, { keepValues: true, keepDirty: false });
    return true;
  }, [getValues, editingPostId, checkSlugUnique, reset]);

  const autosave = useDraftAutosave({
    enabled: view === 'editor' && isDirty && watchedValues.status === 'draft',
    onSave: handleAutosaveDraft,
  });

  const onSubmit = async (values: PostFormValues) => {
    if (!checkSlugUnique(values.slug, editingPostId)) {
      setError('slug', {
        type: 'manual',
        message: 'Another article already uses this slug. Choose a unique URL slug.',
      });
      return;
    }

    setSaving(true);
    try {
      const previous = editingPostId ? posts.find((p) => p.id === editingPostId) : null;
      if (editingPostId) {
        await updatePost(editingPostId, values);
        const statusChanged = previous && previous.status !== values.status;
        await writeAudit({
          action: statusChanged
            ? values.status === 'published'
              ? 'publish'
              : 'unpublish'
            : 'update',
          resourceType: 'posts',
          resourceId: editingPostId,
          summary: `${
            statusChanged
              ? values.status === 'published'
                ? 'Published'
                : 'Unpublished'
              : 'Updated'
          } journal post "${values.title}"`,
        });
        toast.success('Journal post saved', `"${values.title}" has been updated.`);
      } else {
        const createdId = await createPost(values);
        setEditingPostId(createdId);
        setSlugLocked(true);
        await writeAudit({
          action: values.status === 'published' ? 'publish' : 'create',
          resourceType: 'posts',
          resourceId: createdId,
          summary: `Created ${values.status} journal post "${values.title}"`,
        });
        toast.success(
          values.status === 'published' ? 'Article published' : 'Draft created',
          `"${values.title}" is now saved.`,
        );
      }
      reset(values);
      autosave.markSavedNow();
    } catch (err) {
      toast.error(
        'Could not save article',
        err instanceof Error ? err.message : 'Your unsaved edits remain on screen.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (post: Post) => {
    try {
      let suffix = 1;
      let nextSlug = `${post.slug}-copy`;
      while (!checkSlugUnique(nextSlug, null)) {
        suffix += 1;
        nextSlug = `${post.slug}-copy-${suffix}`;
      }
      const createdId = await createPost({
        title: `${post.title} (Copy)`,
        slug: nextSlug,
        type: post.type,
        author: post.author,
        authorRole: post.authorRole ?? '',
        date: getTodayIsoDate(),
        coverImage: post.coverImage,
        coverAlt: post.coverAlt ?? '',
        coverCaption: post.coverCaption ?? '',
        excerpt: post.excerpt,
        body: post.body,
        status: 'draft',
        scheduledPublishAt: '',
        tags: [...post.tags],
      });
      await writeAudit({
        action: 'create',
        resourceType: 'posts',
        resourceId: createdId,
        summary: `Duplicated journal post "${post.title}" as draft`,
      });
      toast.success('Post duplicated as draft', `Created "${post.title} (Copy)".`);
    } catch (err) {
      toast.error('Duplicate failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleteTarget.length === 0) return;
    setDeleting(true);
    try {
      for (const item of deleteTarget) {
        await deletePost(item.id);
        if (item.coverImage) {
          void deleteDepartmentAssetByUrl(item.coverImage);
        }
        await writeAudit({
          action: 'delete',
          resourceType: 'posts',
          resourceId: item.id,
          summary: `Deleted journal post "${item.title}"`,
        });
      }
      toast.success(
        deleteTarget.length === 1 ? 'Article deleted' : `${deleteTarget.length} articles deleted`,
      );
      if (editingPostId && deleteTarget.some((p) => p.id === editingPostId)) {
        setView('list');
        setEditingPostId(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkStatus = async (
    rows: Post[],
    nextStatus: 'published' | 'draft',
    clearSelection: () => void,
  ) => {
    try {
      for (const row of rows) {
        if (row.status !== nextStatus) {
          await setPostStatus(row.id, nextStatus);
          await writeAudit({
            action: nextStatus === 'published' ? 'publish' : 'unpublish',
            resourceType: 'posts',
            resourceId: row.id,
            summary: `${nextStatus === 'published' ? 'Published' : 'Unpublished'} journal post "${row.title}"`,
          });
        }
      }
      clearSelection();
      toast.success(
        nextStatus === 'published' ? 'Posts published' : 'Posts moved to draft',
        `Updated ${rows.length} ${rows.length === 1 ? 'article' : 'articles'}.`,
      );
    } catch (err) {
      toast.error('Bulk update failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const requestLeaveEditor = () => {
    if (isDirty) {
      setDiscardDialogOpen(true);
    } else {
      setView('list');
    }
  };

  const filteredPosts = useMemo(() => {
    return posts.filter((post) => {
      if (typeFilter !== 'all' && post.type !== typeFilter) return false;
      if (statusFilter === 'draft' && post.status !== 'draft') return false;
      if (statusFilter === 'scheduled' && !isPostScheduledFuture(post)) return false;
      if (statusFilter === 'published' && (post.status !== 'published' || isPostScheduledFuture(post))) {
        return false;
      }
      return true;
    });
  }, [posts, typeFilter, statusFilter]);

  const columns: DataTableColumn<Post>[] = useMemo(
    () => [
      {
        id: 'title',
        header: 'Title',
        sortable: true,
        sortValue: (row) => row.title.toLowerCase(),
        render: (row) => (
          <div className="min-w-0 max-w-md">
            <button
              type="button"
              onClick={() => openEditEditor(row)}
              className="text-left font-medium text-ink transition-colors hover:text-primary"
            >
              {row.title}
            </button>
            <p className="mt-0.5 truncate text-xs text-muted">
              {row.author} · /{row.slug}
            </p>
          </div>
        ),
      },
      {
        id: 'type',
        header: 'Type',
        sortable: true,
        sortValue: (row) => row.type,
        render: (row) => <Badge tone="neutral">{capitalizeLabel(row.type)}</Badge>,
      },
      {
        id: 'status',
        header: 'Status',
        sortable: true,
        sortValue: (row) => (isPostScheduledFuture(row) ? 'scheduled' : row.status),
        render: (row) =>
          isPostScheduledFuture(row) ? (
            <StatusBadge status="scheduled" label={`Scheduled ${row.scheduledPublishAt?.slice(0, 10)}`} />
          ) : (
            <StatusBadge status={row.status} />
          ),
      },
      {
        id: 'date',
        header: 'Date',
        sortable: true,
        sortValue: (row) => row.date,
        render: (row) => (
          <span className="whitespace-nowrap text-xs tabular-nums text-muted">
            {formatAcademicDate(row.date)}
          </span>
        ),
      },
      {
        id: 'views',
        header: 'Views',
        align: 'right',
        sortable: true,
        sortValue: (row) => row.viewCount ?? 0,
        render: (row) => (
          <span className="font-mono text-xs tabular-nums text-muted">
            {(row.viewCount ?? 0).toLocaleString()}
          </span>
        ),
      },
    ],
    [openEditEditor],
  );

  const bulkActions: DataTableBulkAction<Post>[] = [
    {
      id: 'publish',
      label: 'Publish',
      tone: 'primary',
      onAction: (rows, clear) => handleBulkStatus(rows, 'published', clear),
    },
    {
      id: 'unpublish',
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
    const isPublished = watchedValues.status === 'published';
    const readingMinutes = calculateReadingTimeMinutes(watchedValues.body);

    return (
      <div className="space-y-6">
        {/* Top bar */}
        <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={requestLeaveEditor}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>All posts</span>
            </Button>
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                {editingPostId ? 'Edit Journal Post' : 'New Journal Post'}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                {autosave.saving ? (
                  <span>Saving draft…</span>
                ) : autosave.lastSavedLabel ? (
                  <span>{autosave.lastSavedLabel}</span>
                ) : isDirty ? (
                  <span>Unsaved changes</span>
                ) : (
                  <span>Up to date</span>
                )}
                {autosave.error ? <span className="text-danger">· {autosave.error}</span> : null}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewMode((prev) => !prev)}
            >
              {previewMode ? (
                <>
                  <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to editor</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Public preview</span>
                </>
              )}
            </Button>

            {editingPostId && isPublished && watchedValues.slug ? (
              <a
                href={`/journal/${watchedValues.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary/40"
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
              <span>{isPublished ? 'Save & Publish' : 'Save Draft'}</span>
            </Button>
          </div>
        </div>

        {previewMode ? (
          <div className="mx-auto max-w-4xl rounded-sm border border-border bg-surface p-6 sm:p-10">
            <Badge tone="primary">{capitalizeLabel(watchedValues.type)}</Badge>
            <h1 className="mt-4 font-serif text-3xl font-medium leading-[1.15] text-ink sm:text-4xl">
              {watchedValues.title || 'Untitled Article'}
            </h1>
            {watchedValues.excerpt ? (
              <p className="mt-4 text-base leading-relaxed text-muted">{watchedValues.excerpt}</p>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-primary/20 bg-primary-soft font-serif text-xs font-medium text-primary">
                  {getInitials(watchedValues.author || 'Author')}
                </span>
                <div>
                  <p className="text-sm font-medium text-ink">
                    {watchedValues.author || 'Department Contributor'}
                  </p>
                  {watchedValues.authorRole ? (
                    <p className="text-xs text-muted">{watchedValues.authorRole}</p>
                  ) : null}
                </div>
              </div>
              <div className="text-xs text-muted">
                {formatAcademicDate(watchedValues.date)} · {readingMinutes} min read
              </div>
            </div>

            {watchedValues.coverImage ? (
              <figure className="my-8">
                <MediaFrame
                  src={watchedValues.coverImage}
                  alt={watchedValues.coverAlt || watchedValues.coverCaption || watchedValues.title}
                  fallbackLabel={watchedValues.title}
                  aspectClassName="aspect-[16/9]"
                />
                {watchedValues.coverCaption ? (
                  <figcaption className="mt-2.5 text-center text-xs text-muted">
                    {watchedValues.coverCaption}
                  </figcaption>
                ) : null}
              </figure>
            ) : null}

            <div
              className="scholarly-prose mx-auto mt-8 max-w-[720px]"
              dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(watchedValues.body) }}
            />

            {watchedValues.tags.length > 0 ? (
              <div className="mt-8 flex flex-wrap gap-2 border-t border-border pt-6">
                {watchedValues.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-xs border border-border bg-bg px-2.5 py-1 text-xs text-muted"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Primary Column */}
            <div className="space-y-5 lg:col-span-8">
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <FormField label="Article Title" htmlFor="post-title" required error={errors.title?.message}>
                  <AdminInput
                    id="post-title"
                    placeholder="e.g. Moral Purpose and Pedagogical Authority in Islamic Education"
                    hasError={Boolean(errors.title)}
                    {...register('title')}
                  />
                </FormField>

                <FormField
                  label="URL Slug"
                  htmlFor="post-slug"
                  required
                  error={errors.slug?.message}
                  hint={`Public URL: /journal/${watchedValues.slug || 'article-slug'}`}
                  action={
                    <button
                      type="button"
                      onClick={() => {
                        const regenerated = slugifyTitle(watchedValues.title);
                        if (regenerated) {
                          setValue('slug', regenerated, { shouldDirty: true, shouldValidate: true });
                        }
                      }}
                      className="text-[11px] font-medium text-primary hover:underline"
                    >
                      Regenerate from title
                    </button>
                  }
                >
                  <AdminInput
                    id="post-slug"
                    placeholder="moral-purpose-pedagogical-authority"
                    hasError={Boolean(errors.slug)}
                    {...register('slug', {
                      onChange: () => setSlugLocked(true),
                    })}
                  />
                </FormField>

                <FormField
                  label="Excerpt / Summary"
                  htmlFor="post-excerpt"
                  required
                  error={errors.excerpt?.message}
                  hint="Displayed on journal listing cards, home previews, and search meta descriptions."
                >
                  <AdminTextarea
                    id="post-excerpt"
                    rows={3}
                    placeholder="Concise two-sentence summary of the essay or research note..."
                    hasError={Boolean(errors.excerpt)}
                    {...register('excerpt')}
                  />
                </FormField>

                <FormField
                  label="Body Content"
                  required
                  error={errors.body?.message}
                  hint="Use H2 headings to automatically generate the public sticky Table of Contents."
                >
                  <Controller
                    control={control}
                    name="body"
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value}
                        onChange={field.onChange}
                        uploadFolder="posts"
                        minHeightClass="min-h-[340px]"
                        placeholder="Compose your essay, seminar note, or interview..."
                      />
                    )}
                  />
                </FormField>
              </div>
            </div>

            {/* Sidebar Column */}
            <div className="space-y-5 lg:col-span-4">
              {/* Publishing Card */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Publication Settings</h3>

                <FormField label="Status" htmlFor="post-status" required>
                  <AdminSelect id="post-status" {...register('status')}>
                    <option value="draft">Draft (hidden from public)</option>
                    <option value="published">Published (live on site)</option>
                  </AdminSelect>
                </FormField>

                <FormField label="Publication Date" htmlFor="post-date" required error={errors.date?.message}>
                  <AdminInput id="post-date" type="date" hasError={Boolean(errors.date)} {...register('date')} />
                </FormField>

                <FormField
                  label="Scheduled Publish Date (Optional)"
                  htmlFor="post-schedule"
                  hint="If set to a future date & time while status is Published, the article remains hidden until that time."
                >
                  <div className="relative">
                    <AdminInput
                      id="post-schedule"
                      type="datetime-local"
                      {...register('scheduledPublishAt')}
                    />
                  </div>
                  {watchedValues.scheduledPublishAt ? (
                    <button
                      type="button"
                      onClick={() => setValue('scheduledPublishAt', '', { shouldDirty: true })}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink"
                    >
                      <CalendarClock className="h-3 w-3" aria-hidden="true" />
                      <span>Clear schedule</span>
                    </button>
                  ) : null}
                </FormField>

                <FormField label="Category / Type" htmlFor="post-type" required>
                  <AdminSelect id="post-type" {...register('type')}>
                    {POST_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {capitalizeLabel(t)}
                      </option>
                    ))}
                  </AdminSelect>
                </FormField>
              </div>

              {/* Author Card */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Attribution</h3>

                <FormField label="Author Name" htmlFor="post-author" required error={errors.author?.message}>
                  <AdminInput
                    id="post-author"
                    list="faculty-author-suggestions"
                    placeholder="Select faculty or enter contributor name"
                    hasError={Boolean(errors.author)}
                    {...register('author', {
                      onChange: (e) => {
                        const match = faculty.find(
                          (f) => f.name.toLowerCase() === String(e.target.value).trim().toLowerCase(),
                        );
                        if (match) {
                          setValue('authorRole', match.designation, { shouldDirty: true });
                        }
                      },
                    })}
                  />
                  <datalist id="faculty-author-suggestions">
                    {faculty.map((f) => (
                      <option key={f.id} value={f.name} />
                    ))}
                  </datalist>
                </FormField>

                {faculty.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {faculty.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setValue('author', f.name, { shouldDirty: true, shouldValidate: true });
                          setValue('authorRole', f.designation, { shouldDirty: true });
                        }}
                        className="rounded-xs border border-border bg-bg px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                ) : null}

                <FormField label="Author Role / Affiliation" htmlFor="post-author-role">
                  <AdminInput
                    id="post-author-role"
                    placeholder="e.g. Assistant Professor, PG Research Scholar"
                    {...register('authorRole')}
                  />
                </FormField>
              </div>

              {/* Cover Image */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Cover Image</h3>
                <Controller
                  control={control}
                  name="coverImage"
                  render={({ field }) => (
                    <ImageUploader
                      folder="posts"
                      value={field.value ?? ''}
                      onChange={(url) => field.onChange(url)}
                      altText={watchedValues.coverAlt ?? ''}
                      onAltTextChange={(alt) => setValue('coverAlt', alt, { shouldDirty: true })}
                      showAltText
                      aspectClassName="aspect-[16/9]"
                    />
                  )}
                />
                <FormField label="Cover Caption" htmlFor="post-cover-caption">
                  <AdminInput
                    id="post-cover-caption"
                    placeholder="Optional caption shown beneath the cover photograph..."
                    {...register('coverCaption')}
                  />
                </FormField>
              </div>

              {/* Tags */}
              <div className="space-y-3 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Topics & Tags</h3>
                <Controller
                  control={control}
                  name="tags"
                  render={({ field }) => (
                    <ChipsInput
                      value={field.value}
                      onChange={field.onChange}
                      maxItems={10}
                      suggestions={existingTags}
                      placeholder="Add topic tag and press Enter..."
                    />
                  )}
                />
              </div>

              {editingPostId ? (
                <div className="rounded-sm border border-danger/25 bg-surface p-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full border-danger/35 text-danger hover:bg-danger/10"
                    onClick={() => {
                      const current = posts.find((p) => p.id === editingPostId);
                      if (current) setDeleteTarget([current]);
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete this post</span>
                  </Button>
                </div>
              ) : null}
            </div>
          </form>
        )}

        <ConfirmDialog
          open={discardDialogOpen}
          title="Discard unsaved changes?"
          description="You have unsaved edits in this journal post. Leaving now will discard changes made since your last save."
          confirmLabel="Discard & leave"
          onCancel={() => setDiscardDialogOpen(false)}
          onConfirm={() => {
            setDiscardDialogOpen(false);
            reset(getEmptyPostValues());
            setView('list');
          }}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete journal post?"
          description="This permanently removes the article from Firestore and deletes any uploaded cover image from Storage."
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
            Editorial Content
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Journal</h2>
          <p className="mt-1 text-sm text-muted">
            Manage scholarly articles, research notes, interviews, and student essays.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={openNewEditor}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New post</span>
        </Button>
      </div>

      <DataTable
        data={filteredPosts}
        columns={columns}
        getRowId={(row) => row.id}
        loading={loading}
        searchPlaceholder="Search by title, author, slug, or tag..."
        searchFilter={(row, q) =>
          row.title.toLowerCase().includes(q) ||
          row.author.toLowerCase().includes(q) ||
          row.slug.toLowerCase().includes(q) ||
          row.tags.some((t) => t.toLowerCase().includes(q))
        }
        initialSort={{ columnId: 'date', direction: 'desc' }}
        bulkActions={bulkActions}
        filtersSlot={
          <>
            <AdminSelect
              aria-label="Filter by post type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | PostType)}
              className="w-auto min-w-[140px] py-2 text-xs"
            >
              <option value="all">All types</option>
              {POST_TYPES.map((t) => (
                <option key={t} value={t}>
                  {capitalizeLabel(t)}
                </option>
              ))}
            </AdminSelect>

            <AdminSelect
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'published' | 'draft' | 'scheduled')
              }
              className="w-auto min-w-[130px] py-2 text-xs"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="scheduled">Scheduled</option>
              <option value="draft">Draft</option>
            </AdminSelect>
          </>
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
            <button
              type="button"
              title="Duplicate as draft"
              aria-label={`Duplicate ${row.title}`}
              onClick={() => void handleDuplicate(row)}
              className="rounded-xs border border-border bg-surface p-1.5 text-muted transition-colors hover:border-primary/40 hover:text-primary"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {row.status === 'published' ? (
              <a
                href={`/journal/${row.slug}`}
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
              title="Delete post"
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
              <Badge tone="neutral">{capitalizeLabel(row.type)}</Badge>
              <StatusBadge status={isPostScheduledFuture(row) ? 'scheduled' : row.status} />
            </div>
            <button
              type="button"
              onClick={() => openEditEditor(row)}
              className="block text-left font-serif text-base font-medium text-ink hover:text-primary"
            >
              {row.title}
            </button>
            <p className="text-xs text-muted">
              {row.author} · {formatAcademicDate(row.date)} · {(row.viewCount ?? 0).toLocaleString()} views
            </p>
          </div>
        )}
        emptyTitle="No journal posts found"
        emptyDescription="Create a new article or adjust your active filters."
        emptyAction={
          <Button type="button" variant="primary" size="sm" onClick={openNewEditor}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create first post</span>
          </Button>
        }
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget && deleteTarget.length > 1
            ? `Delete ${deleteTarget.length} journal posts?`
            : 'Delete journal post?'
        }
        description="Selected articles and their uploaded cover images will be permanently removed."
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
