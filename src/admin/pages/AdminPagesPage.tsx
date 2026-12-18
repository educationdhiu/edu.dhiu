import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  FileEdit,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { DepartmentPageShell } from '../../components/shared/DepartmentPageShell';
import { Badge, Button, Skeleton } from '../../components/ui';
import { useAuth, usePages } from '../../hooks';
import { pageFormSchema, zodFormResolver, type PageFormValues } from '../../lib/adminSchemas';
import { SEED_PAGES } from '../../lib/firebase/seedData';
import { savePageContent } from '../../services';
import {
  DEPARTMENT_PAGE_IDS,
  VALIDATION_LIMITS,
  type DepartmentPageContent,
  type PageId,
} from '../../types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AdminInput, AdminSelect, AdminTextarea, FormField } from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { RichTextEditor } from '../components/RichTextEditor';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChanges';

const PAGE_LABELS: Record<PageId, { label: string; path: string }> = {
  home: { label: 'Home (Metadata & Hero)', path: '/' },
  about: { label: 'About the Department', path: '/about' },
  'vision-mission': { label: 'Vision & Mission', path: '/vision-mission' },
  programs: { label: 'Academic Programs', path: '/programs' },
  faculty: { label: 'Faculty Directory', path: '/faculty' },
  research: { label: 'Research & Publications', path: '/research' },
  journal: { label: 'Departmental Journal', path: '/journal' },
  updates: { label: 'Events & News', path: '/updates' },
  gallery: { label: 'Campus Gallery', path: '/gallery' },
  contact: { label: 'Contact Office', path: '/contact' },
};

function pageToFormValues(page: DepartmentPageContent): PageFormValues {
  return {
    slug: page.slug,
    eyebrow: page.eyebrow ?? '',
    title: page.title ?? '',
    subtitle: page.subtitle ?? '',
    heroImage: page.heroImage ?? '',
    heroAlt: page.heroAlt ?? '',
    body: page.body ?? '',
    items: (page.items ?? []).map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle ?? '',
      description: item.description,
      badge: item.badge ?? '',
      link: item.link ?? '',
    })),
    ctaLabel: page.ctaLabel ?? '',
    ctaHref: page.ctaHref ?? '',
    seoDescription: page.seoDescription ?? '',
    status: page.status === 'draft' ? 'draft' : 'published',
  };
}

function getSeedForPage(pageId: PageId): DepartmentPageContent {
  const found = SEED_PAGES.find((p) => p.id === pageId) ?? SEED_PAGES[0];
  return {
    id: found.id,
    ...structuredClone(found.data),
  };
}

export function AdminPagesPage() {
  const { can } = useAuth();
  const { pages: livePages, loading } = usePages({ includeDrafts: true });
  const toast = useToast();
  const writeAudit = useAuditWriter();

  const [selectedId, setSelectedId] = useState<PageId>('about');
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const liveMap = useMemo(() => {
    const map = new Map<PageId, DepartmentPageContent>();
    for (const p of livePages) {
      map.set(p.id, p);
    }
    return map;
  }, [livePages]);

  const currentPageData = useMemo(
    () => liveMap.get(selectedId) ?? getSeedForPage(selectedId),
    [liveMap, selectedId],
  );
  const hasSavedDoc = liveMap.has(selectedId);

  const form = useForm<PageFormValues>({
    resolver: zodFormResolver(pageFormSchema),
    defaultValues: pageToFormValues(currentPageData),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = form;

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'items',
  });

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    reset(pageToFormValues(currentPageData));
  }, [currentPageData, reset]);

  const watched = watch();

  const previewPage: DepartmentPageContent = useMemo(
    () => ({
      id: selectedId,
      slug: watched.slug,
      eyebrow: watched.eyebrow ?? '',
      title: watched.title || PAGE_LABELS[selectedId].label,
      subtitle: watched.subtitle ?? '',
      heroImage: watched.heroImage ?? '',
      heroAlt: watched.heroAlt ?? '',
      body: watched.body ?? '',
      items: (watched.items ?? []).map((item, idx) => ({
        id: item.id || `item-${idx + 1}`,
        title: item.title,
        subtitle: item.subtitle ?? '',
        description: item.description,
        badge: item.badge ?? '',
        link: item.link ?? '',
      })),
      ctaLabel: watched.ctaLabel ?? '',
      ctaHref: watched.ctaHref ?? '',
      seoDescription: watched.seoDescription ?? '',
      status: watched.status,
    }),
    [selectedId, watched],
  );

  if (!can('manage_pages')) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <p className="font-serif text-lg font-medium text-ink">Page Management Restricted</p>
        <p className="mt-1 text-sm text-muted">
          You do not have permission to edit departmental pages.
        </p>
      </div>
    );
  }

  const onSubmit = async (values: PageFormValues) => {
    setSaving(true);
    try {
      await savePageContent(selectedId, {
        ...values,
        slug: selectedId,
      });
      await writeAudit({
        action: 'update',
        resourceType: 'pages',
        resourceId: selectedId,
        summary: `Updated department page "${PAGE_LABELS[selectedId].label}" (${values.status})`,
      });
      reset(values);
      toast.success(
        'Page updated',
        `${PAGE_LABELS[selectedId].label} is now synced to Firestore.`,
      );
    } catch (err) {
      toast.error(
        'Could not save page',
        err instanceof Error ? err.message : 'Your unsaved edits remain on screen.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = async () => {
    const seed = getSeedForPage(selectedId);
    const seedValues = pageToFormValues(seed);
    setSaving(true);
    try {
      await savePageContent(selectedId, {
        ...seedValues,
        slug: selectedId,
      });
      await writeAudit({
        action: 'update',
        resourceType: 'pages',
        resourceId: selectedId,
        summary: `Reset department page "${PAGE_LABELS[selectedId].label}" to default copy`,
      });
      reset(seedValues);
      setResetOpen(false);
      toast.success('Restored defaults', `${PAGE_LABELS[selectedId].label} restored.`);
    } catch (err) {
      toast.error(
        'Reset failed',
        err instanceof Error ? err.message : 'Could not restore default page.',
      );
    } finally {
      setSaving(false);
    }
  };

  const addStructuredItem = () => {
    if (fields.length >= VALIDATION_LIMITS.maxPageItems) return;
    append({
      id: `item-${Date.now().toString(36)}`,
      badge: '',
      title: '',
      subtitle: '',
      description: '',
      link: '',
    });
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Dynamic Public Pages CMS
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Page Management</h2>
          <p className="mt-1 text-sm text-muted">
            Edit headings, rich narrative copy, hero photography, structured blocks, and SEO metadata across all 10 departmental pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                mode === 'edit' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editor</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('preview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                mode === 'preview' ? 'bg-primary text-white' : 'text-muted hover:text-ink'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live Preview</span>
            </button>
          </div>

          <a
            href={PAGE_LABELS[selectedId].path}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-2 text-xs font-medium text-primary transition-colors hover:border-primary/40"
          >
            <span>View live route</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* Two-Column Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Page Selector */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Department pages"
            className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-surface p-2 lg:flex-col"
          >
            {DEPARTMENT_PAGE_IDS.map((pageId) => {
              const meta = PAGE_LABELS[pageId];
              const active = selectedId === pageId;
              const live = liveMap.get(pageId);
              const isDraft = live?.status === 'draft';
              return (
                <button
                  key={pageId}
                  type="button"
                  onClick={() => {
                    setSelectedId(pageId);
                    setMode('edit');
                  }}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    active ? 'bg-primary text-white' : 'text-ink/80 hover:bg-bg hover:text-primary'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate">{meta.label}</p>
                    <p
                      className={`truncate font-mono text-[10px] ${
                        active ? 'text-white/75' : 'text-muted'
                      }`}
                    >
                      {meta.path}
                    </p>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isDraft
                        ? 'bg-accent'
                        : live
                          ? active
                            ? 'bg-accent-light'
                            : 'bg-primary/60'
                          : 'bg-border'
                    }`}
                    title={
                      isDraft
                        ? 'Draft'
                        : live
                          ? 'Published in Firestore'
                          : 'Default seed active'
                    }
                  />
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Editor or Live Preview */}
        <div className="lg:col-span-9">
          {mode === 'preview' ? (
            <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-[var(--shadow-subtle)]">
              <div className="flex items-center justify-between border-b border-border bg-sand-soft px-5 py-3">
                <div className="flex items-center gap-2">
                  <Badge tone="accent">Live Preview</Badge>
                  <span className="text-xs text-muted">
                    Showing unsaved changes for {PAGE_LABELS[selectedId].path}
                  </span>
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={saving}
                  onClick={handleSubmit(onSubmit)}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save &amp; Publish</span>
                </Button>
              </div>
              <div className="max-h-[75vh] overflow-y-auto">
                <DepartmentPageShell page={previewPage} />
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-6 rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-subtle)] sm:p-6"
            >
              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif text-lg font-medium text-ink">
                      {PAGE_LABELS[selectedId].label}
                    </h3>
                    <StatusBadge status={watched.status} />
                    <Badge tone={hasSavedDoc ? 'primary' : 'neutral'}>
                      {hasSavedDoc ? 'Firestore Document' : 'Default Seed Copy'}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    Route: <span className="font-mono">{PAGE_LABELS[selectedId].path}</span>
                    {isDirty ? ' · Unsaved edits' : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setResetOpen(true)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Reset default</span>
                  </Button>
                  <Button type="submit" variant="primary" size="sm" loading={saving}>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save page</span>
                  </Button>
                </div>
              </div>

              {/* Header & SEO Fields */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Eyebrow Label" htmlFor="page-eyebrow" error={errors.eyebrow?.message}>
                  <AdminInput
                    id="page-eyebrow"
                    placeholder="e.g. Academic Mentors"
                    {...register('eyebrow')}
                  />
                </FormField>

                <FormField label="Publication Status" htmlFor="page-status">
                  <AdminSelect id="page-status" {...register('status')}>
                    <option value="published">Published (Live)</option>
                    <option value="draft">Draft (Hidden from public)</option>
                  </AdminSelect>
                </FormField>

                <FormField
                  label="Page Heading"
                  htmlFor="page-title"
                  required
                  error={errors.title?.message}
                  className="sm:col-span-2"
                >
                  <AdminInput
                    id="page-title"
                    hasError={Boolean(errors.title)}
                    {...register('title')}
                  />
                </FormField>

                <FormField
                  label="Subtitle / Lead Introduction"
                  htmlFor="page-subtitle"
                  error={errors.subtitle?.message}
                  className="sm:col-span-2"
                >
                  <AdminTextarea id="page-subtitle" rows={2} {...register('subtitle')} />
                </FormField>

                <FormField label="Hero CTA Button Label" htmlFor="page-cta-label">
                  <AdminInput
                    id="page-cta-label"
                    placeholder="e.g. Explore Programs"
                    {...register('ctaLabel')}
                  />
                </FormField>

                <FormField
                  label="Hero CTA Button Link"
                  htmlFor="page-cta-href"
                  error={errors.ctaHref?.message}
                >
                  <AdminInput
                    id="page-cta-href"
                    placeholder="/programs or https://..."
                    hasError={Boolean(errors.ctaHref)}
                    {...register('ctaHref')}
                  />
                </FormField>
              </div>

              {/* Hero Image Uploader */}
              <div className="border-t border-border pt-5">
                <FormField
                  label="Page Hero Banner Image"
                  hint="Uploaded directly to Firebase Storage under public/pages/ (max 2 MB)."
                >
                  <Controller
                    control={control}
                    name="heroImage"
                    render={({ field }) => (
                      <ImageUploader
                        folder="pages"
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        showAltText
                        altText={watched.heroAlt ?? ''}
                        onAltTextChange={(alt) => setValue('heroAlt', alt, { shouldDirty: true })}
                      />
                    )}
                  />
                </FormField>
              </div>

              {/* Rich Narrative Body */}
              <div className="border-t border-border pt-5">
                <FormField
                  label="Main Narrative Content"
                  hint="Formatted body shown below the header on the public page. Supports headings, lists, blockquotes, and inline images."
                  error={errors.body?.message}
                >
                  <Controller
                    control={control}
                    name="body"
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        uploadFolder="pages"
                        minHeightClass="min-h-[220px]"
                        placeholder="Write introductory essay, guidelines, or programme overview..."
                      />
                    )}
                  />
                </FormField>
              </div>

              {/* Structured Section Blocks / Cards */}
              <div className="space-y-4 border-t border-border pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-serif text-base font-medium text-ink">
                      Structured Content Cards ({fields.length}/{VALIDATION_LIMITS.maxPageItems})
                    </h4>
                    <p className="text-xs text-muted">
                      Rendered as responsive cards (e.g., programme tracks, pillars, research thrusts, or highlights).
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={fields.length >= VALIDATION_LIMITS.maxPageItems}
                    onClick={addStructuredItem}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add card</span>
                  </Button>
                </div>

                {fields.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-bg/50 px-5 py-8 text-center text-xs text-muted">
                    No structured cards configured for this page yet. Click &ldquo;Add card&rdquo; above if you want repeatable section cards.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {fields.map((fieldItem, idx) => (
                      <div
                        key={fieldItem.id}
                        className="space-y-3 rounded-xl border border-border bg-bg/45 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-medium text-accent-text">
                            Card #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => move(idx, idx - 1)}
                              aria-label={`Move card ${idx + 1} up`}
                              className="rounded-lg border border-border bg-surface p-1.5 text-muted hover:text-ink disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === fields.length - 1}
                              onClick={() => move(idx, idx + 1)}
                              aria-label={`Move card ${idx + 1} down`}
                              className="rounded-lg border border-border bg-surface p-1.5 text-muted hover:text-ink disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove(idx)}
                              aria-label={`Remove card ${idx + 1}`}
                              className="rounded-lg border border-border bg-surface p-1.5 text-danger hover:bg-danger/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <FormField
                            label="Badge / Tag"
                            error={errors.items?.[idx]?.badge?.message}
                          >
                            <AdminInput
                              placeholder="e.g. Pillar 01 or Core Track"
                              {...register(`items.${idx}.badge`)}
                            />
                          </FormField>
                          <FormField
                            label="Subtitle (Optional)"
                            error={errors.items?.[idx]?.subtitle?.message}
                          >
                            <AdminInput
                              placeholder="Short label under heading"
                              {...register(`items.${idx}.subtitle`)}
                            />
                          </FormField>
                          <FormField
                            label="Card Title"
                            required
                            error={errors.items?.[idx]?.title?.message}
                            className="sm:col-span-2"
                          >
                            <AdminInput
                              hasError={Boolean(errors.items?.[idx]?.title)}
                              {...register(`items.${idx}.title`)}
                            />
                          </FormField>
                          <FormField
                            label="Description"
                            required
                            error={errors.items?.[idx]?.description?.message}
                            className="sm:col-span-2"
                          >
                            <AdminTextarea
                              rows={3}
                              hasError={Boolean(errors.items?.[idx]?.description)}
                              {...register(`items.${idx}.description`)}
                            />
                          </FormField>
                          <FormField
                            label="Optional Card Link"
                            error={errors.items?.[idx]?.link?.message}
                            className="sm:col-span-2"
                          >
                            <AdminInput
                              placeholder="/faculty or https://..."
                              hasError={Boolean(errors.items?.[idx]?.link)}
                              {...register(`items.${idx}.link`)}
                            />
                          </FormField>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* SEO Metadata */}
              <div className="border-t border-border pt-5">
                <FormField
                  label="SEO Meta Description"
                  htmlFor="page-seo"
                  hint="Summary displayed in search engines and social share previews (max 320 characters)."
                  error={errors.seoDescription?.message}
                >
                  <AdminTextarea id="page-seo" rows={2} {...register('seoDescription')} />
                </FormField>
              </div>
            </form>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Restore default copy for this page?"
        description={`This replaces the current saved content for "${PAGE_LABELS[selectedId].label}" with the built-in departmental seed content.`}
        confirmLabel="Restore default"
        tone="primary"
        loading={saving}
        onCancel={() => setResetOpen(false)}
        onConfirm={() => void handleResetDefault()}
      />
    </div>
  );
}
