import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Mail,
  PenLine,
  Phone,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { Badge, Button, Card, FacultyPortrait, Skeleton } from '../../components/ui';
import { useFaculty } from '../../hooks';
import { facultyFormSchema, zodFormResolver, type FacultyFormValues } from '../../lib/adminSchemas';
import { deleteDepartmentAssetByUrl } from '../../lib/firebase';
import { slugifyTitle } from '../../lib/slug';
import {
  createFacultyMember,
  deleteFacultyMember,
  formatQualificationsSummary,
  reorderFacultyMembers,
  setFacultyVisibility,
  updateFacultyMember,
} from '../../services';
import type { FacultyMember } from '../../types';
import { ChipsInput } from '../components/ChipsInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  AdminInput,
  AdminTextarea,
  AdminToggle,
  FormField,
} from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { RichTextEditor } from '../components/RichTextEditor';
import { StatusBadge } from '../components/StatusBadge';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChanges';

function getEmptyFacultyValues(): FacultyFormValues {
  return {
    name: '',
    slug: '',
    designation: '',
    departmentRole: '',
    photo: '',
    photoPosition: { x: 50, y: 20 },
    shortBio: '',
    biography: '',
    qualifications: [{ degree: '', field: '', institution: '', year: '' }],
    researchInterests: [],
    teachingAreas: [],
    email: '',
    phone: '',
    officeHours: '',
    links: [],
    publications: [],
    visible: true,
  };
}

function memberToFormValues(member: FacultyMember): FacultyFormValues {
  return {
    name: member.name,
    slug: member.slug,
    designation: member.designation,
    departmentRole: member.departmentRole ?? '',
    photo: member.photo ?? '',
    photoPosition: member.photoPosition ?? { x: 50, y: 20 },
    shortBio: member.shortBio ?? '',
    biography: member.biography ?? '',
    qualifications:
      member.qualifications.length > 0
        ? member.qualifications.map((q) => ({
            degree: q.degree,
            field: q.field ?? '',
            institution: q.institution ?? '',
            year: q.year ?? '',
          }))
        : [],
    researchInterests: member.researchInterests ?? [],
    teachingAreas: member.teachingAreas ?? [],
    email: member.email ?? '',
    phone: member.phone ?? '',
    officeHours: member.officeHours ?? '',
    links: member.links ?? [],
    publications:
      member.publications.map((p) => ({
        title: p.title,
        venue: p.venue ?? '',
        year: p.year ?? '',
        url: p.url ?? '',
      })) ?? [],
    visible: member.visible,
  };
}

export function AdminFacultyPage() {
  const { data: members, loading } = useFaculty({ includeHidden: true });
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const [searchParams, setSearchParams] = useSearchParams();

  const [view, setView] = useState<'list' | 'editor'>('list');
  const [editingMember, setEditingMember] = useState<FacultyMember | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [query, setQuery] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<FacultyMember | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);

  const form = useForm<FacultyFormValues>({
    resolver: zodFormResolver(facultyFormSchema),
    defaultValues: getEmptyFacultyValues(),
  });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    setError,
    formState: { errors, isDirty },
  } = form;

  const qualificationsArray = useFieldArray({ control, name: 'qualifications' });
  const linksArray = useFieldArray({ control, name: 'links' });
  const publicationsArray = useFieldArray({ control, name: 'publications' });

  useUnsavedChangesWarning(view === 'editor' && isDirty);

  const watched = watch();

  const openNewEditor = useCallback(() => {
    setEditingMember(null);
    setSlugLocked(false);
    setPreviewOpen(false);
    reset(getEmptyFacultyValues());
    setView('editor');
  }, [reset]);

  const openEditEditor = useCallback(
    (member: FacultyMember) => {
      setEditingMember(member);
      setSlugLocked(true);
      setPreviewOpen(false);
      reset(memberToFormValues(member));
      setView('editor');
    },
    [reset],
  );

  useEffect(() => {
    if (searchParams.get('new') === '1') {
      openNewEditor();
      searchParams.delete('new');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, openNewEditor]);

  useEffect(() => {
    if (view !== 'editor' || slugLocked) return;
    if (!watched.name.trim()) return;
    const generated = slugifyTitle(watched.name);
    if (generated && generated !== watched.slug) {
      setValue('slug', generated, { shouldValidate: false });
    }
  }, [view, slugLocked, watched.name, watched.slug, setValue]);

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.designation.toLowerCase().includes(q) ||
        m.departmentRole.toLowerCase().includes(q),
    );
  }, [members, query]);

  const canReorder = query.trim() === '';

  const persistOrder = async (nextOrdered: FacultyMember[]) => {
    setReordering(true);
    try {
      await reorderFacultyMembers(nextOrdered.map((m) => m.id));
      await writeAudit({
        action: 'update',
        resourceType: 'faculty',
        resourceId: 'order',
        summary: `Reordered ${nextOrdered.length} faculty members`,
      });
      toast.success('Faculty display order saved');
    } catch (err) {
      toast.error('Reorder failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setReordering(false);
    }
  };

  const handleDropRow = async (targetId: string) => {
    if (!draggedId || draggedId === targetId || !canReorder) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const fromIdx = members.findIndex((m) => m.id === draggedId);
    const toIdx = members.findIndex((m) => m.id === targetId);
    setDraggedId(null);
    setDragOverId(null);
    if (fromIdx < 0 || toIdx < 0) return;

    const next = [...members];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    await persistOrder(next);
  };

  const moveMember = async (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= members.length) return;
    const next = [...members];
    const [moved] = next.splice(index, 1);
    next.splice(nextIdx, 0, moved);
    await persistOrder(next);
  };

  const handleToggleVisibility = async (member: FacultyMember) => {
    try {
      const nextVisible = !member.visible;
      await setFacultyVisibility(member.id, nextVisible);
      await writeAudit({
        action: nextVisible ? 'publish' : 'unpublish',
        resourceType: 'faculty',
        resourceId: member.id,
        summary: `${nextVisible ? 'Shown' : 'Hidden'} faculty profile "${member.name}"`,
      });
      toast.success(
        nextVisible ? 'Faculty profile visible' : 'Faculty profile hidden',
        `${member.name} is now ${nextVisible ? 'live on the public site' : 'hidden from visitors'}.`,
      );
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const onSubmit = async (values: FacultyFormValues) => {
    const slugConflict = members.some(
      (m) =>
        m.slug.toLowerCase() === values.slug.trim().toLowerCase() &&
        m.id !== editingMember?.id,
    );
    if (slugConflict) {
      setError('slug', {
        type: 'manual',
        message: 'Another faculty member already uses this URL slug.',
      });
      return;
    }

    setSaving(true);
    try {
      const cleanedQualifications = values.qualifications.filter((q) => q.degree.trim().length > 0);
      const cleanedLinks = values.links.filter(
        (l) => l.label.trim().length > 0 && l.url.trim().length > 0,
      );
      const cleanedPublications = values.publications.filter((p) => p.title.trim().length > 0);

      if (editingMember) {
        await updateFacultyMember(editingMember.id, {
          ...values,
          qualifications: cleanedQualifications,
          links: cleanedLinks,
          publications: cleanedPublications,
          order: editingMember.order,
        });
        await writeAudit({
          action: 'update',
          resourceType: 'faculty',
          resourceId: editingMember.id,
          summary: `Updated faculty profile "${values.name}"`,
        });
        toast.success('Faculty profile saved');
      } else {
        const nextOrder =
          members.length > 0 ? Math.max(...members.map((m) => m.order)) + 1 : 1;
        const createdId = await createFacultyMember({
          ...values,
          qualifications: cleanedQualifications,
          links: cleanedLinks,
          publications: cleanedPublications,
          order: nextOrder,
        });
        setEditingMember({
          id: createdId,
          ...values,
          qualifications: cleanedQualifications,
          links: cleanedLinks,
          publications: cleanedPublications,
          order: nextOrder,
        });
        setSlugLocked(true);
        await writeAudit({
          action: 'create',
          resourceType: 'faculty',
          resourceId: createdId,
          summary: `Added faculty member "${values.name}"`,
        });
        toast.success('Faculty member added');
      }
      reset({
        ...values,
        qualifications: cleanedQualifications,
        links: cleanedLinks,
        publications: cleanedPublications,
      });
    } catch (err) {
      toast.error(
        'Could not save faculty profile',
        err instanceof Error ? err.message : 'Your unsaved edits remain on screen.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteFacultyMember(deleteTarget.id);
      if (deleteTarget.photo) {
        await deleteDepartmentAssetByUrl(deleteTarget.photo);
      }
      await writeAudit({
        action: 'delete',
        resourceType: 'faculty',
        resourceId: deleteTarget.id,
        summary: `Deleted faculty profile "${deleteTarget.name}"`,
      });
      toast.success('Faculty profile deleted', 'Profile and uploaded portrait removed.');
      if (editingMember?.id === deleteTarget.id) {
        setView('list');
        setEditingMember(null);
      }
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Delete failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  // =========================================================================
  // EDITOR VIEW
  // =========================================================================
  if (view === 'editor') {
    const qualSummary = formatQualificationsSummary(
      watched.qualifications.filter((q) => q.degree.trim().length > 0),
    );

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
              <span>All faculty</span>
            </Button>
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">
                {editingMember ? editingMember.name : 'Add Faculty Member'}
              </h2>
              <p className="text-xs text-muted">
                {isDirty ? 'Unsaved changes' : 'All changes saved'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewOpen((p) => !p)}
            >
              {previewOpen ? (
                <>
                  <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Edit profile</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live preview</span>
                </>
              )}
            </Button>
            {editingMember && watched.visible && watched.slug ? (
              <a
                href={`/faculty/${watched.slug}`}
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
              <span>Save profile</span>
            </Button>
          </div>
        </div>

        {previewOpen ? (
          <div className="space-y-8">
            {/* Public Faculty Card Preview */}
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.1em] text-muted">
                1. Public Listing Card Preview
              </p>
              <div className="max-w-sm">
                <Card className="overflow-hidden p-0">
                  <FacultyPortrait
                    src={watched.photo}
                    name={watched.name || 'Faculty Member'}
                    position={watched.photoPosition}
                    aspectClassName="aspect-[4/5]"
                  />
                  <div className="p-5">
                    {watched.departmentRole ? (
                      <Badge tone="accent">{watched.departmentRole}</Badge>
                    ) : null}
                    <h3 className="mt-2 font-serif text-xl font-medium text-ink">
                      {watched.name || 'Full Name'}
                    </h3>
                    <p className="mt-0.5 text-xs font-medium text-primary">
                      {watched.designation || 'Designation'}
                    </p>
                    {qualSummary ? (
                      <p className="mt-2 text-xs text-muted">{qualSummary}</p>
                    ) : null}
                    {watched.shortBio ? (
                      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
                        {watched.shortBio}
                      </p>
                    ) : null}
                  </div>
                </Card>
              </div>
            </div>

            {/* Public Profile Header Preview */}
            <div>
              <p className="mb-3 text-xs font-medium uppercase tracking-[0.1em] text-muted">
                2. Public Profile Header Preview
              </p>
              <div className="rounded-sm border border-border bg-surface p-6 sm:p-8">
                <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12">
                  <div className="md:col-span-4 lg:col-span-3">
                    <FacultyPortrait
                      src={watched.photo}
                      name={watched.name || 'Faculty Member'}
                      position={watched.photoPosition}
                      aspectClassName="aspect-[4/5]"
                    />
                  </div>
                  <div className="md:col-span-8 lg:col-span-9">
                    {watched.departmentRole ? (
                      <Badge tone="accent">{watched.departmentRole}</Badge>
                    ) : null}
                    <h1 className="mt-3 font-serif text-3xl font-medium text-ink">
                      {watched.name || 'Faculty Name'}
                    </h1>
                    <p className="mt-1 text-sm font-medium text-primary">
                      {watched.designation || 'Academic Designation'}
                    </p>
                    {qualSummary ? (
                      <p className="mt-2 text-sm text-muted">{qualSummary}</p>
                    ) : null}
                    <div className="mt-5 flex flex-wrap gap-4 border-t border-border pt-4 text-xs text-muted">
                      {watched.email ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-accent-text" />
                          {watched.email}
                        </span>
                      ) : null}
                      {watched.phone ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-accent-text" />
                          {watched.phone}
                        </span>
                      ) : null}
                      {watched.officeHours ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-accent-text" />
                          {watched.officeHours}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left / Main */}
            <div className="space-y-6 lg:col-span-8">
              {/* Basic Identity */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Identity & Biography</h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Full Name" htmlFor="fac-name" required error={errors.name?.message}>
                    <AdminInput
                      id="fac-name"
                      placeholder="e.g. Shafeeq Hudawi Karimukku"
                      hasError={Boolean(errors.name)}
                      {...register('name')}
                    />
                  </FormField>

                  <FormField
                    label="Profile Slug"
                    htmlFor="fac-slug"
                    required
                    error={errors.slug?.message}
                    hint={`/faculty/${watched.slug || 'faculty-slug'}`}
                  >
                    <AdminInput
                      id="fac-slug"
                      hasError={Boolean(errors.slug)}
                      {...register('slug', { onChange: () => setSlugLocked(true) })}
                    />
                  </FormField>

                  <FormField
                    label="Academic Designation"
                    htmlFor="fac-desig"
                    required
                    error={errors.designation?.message}
                  >
                    <AdminInput
                      id="fac-desig"
                      placeholder="e.g. Assistant Professor"
                      hasError={Boolean(errors.designation)}
                      {...register('designation')}
                    />
                  </FormField>

                  <FormField label="Department Role" htmlFor="fac-role">
                    <AdminInput
                      id="fac-role"
                      placeholder="e.g. Head of the Programme"
                      {...register('departmentRole')}
                    />
                  </FormField>
                </div>

                <FormField
                  label="Short Bio (for Faculty Cards)"
                  htmlFor="fac-short-bio"
                  hint="Plain text summary displayed on homepage and directory cards."
                >
                  <AdminTextarea
                    id="fac-short-bio"
                    rows={2}
                    placeholder="Concise two-sentence academic overview..."
                    {...register('shortBio')}
                  />
                </FormField>

                <FormField label="Full Academic Biography" hint="Rich text rendered on the profile page.">
                  <Controller
                    control={control}
                    name="biography"
                    render={({ field }) => (
                      <RichTextEditor
                        value={field.value ?? ''}
                        onChange={field.onChange}
                        uploadFolder="faculty"
                        minHeightClass="min-h-[200px]"
                        placeholder="Write academic background, teaching philosophy, and scholarly focus..."
                      />
                    )}
                  />
                </FormField>
              </div>

              {/* Qualifications */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-medium text-ink">
                      Academic Qualifications
                    </h3>
                    <p className="text-xs text-muted">Degrees and diplomas in display order.</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={qualificationsArray.fields.length >= 10}
                    onClick={() =>
                      qualificationsArray.append({ degree: '', field: '', institution: '', year: '' })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add degree</span>
                  </Button>
                </div>

                {qualificationsArray.fields.length === 0 ? (
                  <p className="text-xs text-muted">No qualifications added yet.</p>
                ) : (
                  <div className="space-y-3">
                    {qualificationsArray.fields.map((fieldItem, idx) => (
                      <div
                        key={fieldItem.id}
                        className="rounded-sm border border-border bg-bg/40 p-3.5"
                      >
                        <div className="mb-2.5 flex items-center justify-between">
                          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                            Qualification #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => qualificationsArray.move(idx, idx - 1)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-ink disabled:opacity-35"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === qualificationsArray.fields.length - 1}
                              onClick={() => qualificationsArray.move(idx, idx + 1)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-ink disabled:opacity-35"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => qualificationsArray.remove(idx)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-danger"
                              aria-label="Remove qualification"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <AdminInput
                            placeholder="Degree (e.g. PhD, M.A., Hudawi)"
                            {...register(`qualifications.${idx}.degree`)}
                          />
                          <AdminInput
                            placeholder="Field of study (e.g. Education)"
                            {...register(`qualifications.${idx}.field`)}
                          />
                          <AdminInput
                            placeholder="Institution (e.g. Darul Huda Islamic University)"
                            {...register(`qualifications.${idx}.institution`)}
                          />
                          <AdminInput
                            placeholder="Year (optional, e.g. 2021)"
                            {...register(`qualifications.${idx}.year`)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Research & Teaching */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">
                  Research Interests & Teaching Areas
                </h3>
                <FormField label="Research Interests">
                  <Controller
                    control={control}
                    name="researchInterests"
                    render={({ field }) => (
                      <ChipsInput
                        value={field.value}
                        onChange={field.onChange}
                        maxItems={12}
                        placeholder="Type a research interest and press Enter..."
                      />
                    )}
                  />
                </FormField>

                <FormField label="Teaching Areas">
                  <Controller
                    control={control}
                    name="teachingAreas"
                    render={({ field }) => (
                      <ChipsInput
                        value={field.value}
                        onChange={field.onChange}
                        maxItems={12}
                        placeholder="Type a course or seminar topic and press Enter..."
                      />
                    )}
                  />
                </FormField>
              </div>

              {/* Publications */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-medium text-ink">
                      Selected Publications
                    </h3>
                    <p className="text-xs text-muted">
                      Departmental journal articles by this author are also linked automatically.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={publicationsArray.fields.length >= 30}
                    onClick={() =>
                      publicationsArray.append({ title: '', venue: '', year: '', url: '' })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add publication</span>
                  </Button>
                </div>

                {publicationsArray.fields.length === 0 ? (
                  <p className="text-xs text-muted">No external publications listed yet.</p>
                ) : (
                  <div className="space-y-3">
                    {publicationsArray.fields.map((fieldItem, idx) => (
                      <div
                        key={fieldItem.id}
                        className="rounded-sm border border-border bg-bg/40 p-3.5"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                            Publication #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => publicationsArray.move(idx, idx - 1)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-ink disabled:opacity-35"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === publicationsArray.fields.length - 1}
                              onClick={() => publicationsArray.move(idx, idx + 1)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-ink disabled:opacity-35"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => publicationsArray.remove(idx)}
                              className="rounded-xs border border-border bg-surface p-1 text-muted hover:text-danger"
                              aria-label="Remove publication"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <AdminInput
                              placeholder="Publication title"
                              {...register(`publications.${idx}.title`)}
                            />
                          </div>
                          <AdminInput
                            placeholder="Journal, publisher, or conference"
                            {...register(`publications.${idx}.venue`)}
                          />
                          <AdminInput
                            placeholder="Year (e.g. 2024)"
                            {...register(`publications.${idx}.year`)}
                          />
                          <div className="sm:col-span-2">
                            <AdminInput
                              placeholder="Optional URL (https://...)"
                              {...register(`publications.${idx}.url`)}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="space-y-6 lg:col-span-4">
              {/* Portrait & Framing */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Portrait & Framing</h3>
                <Controller
                  control={control}
                  name="photo"
                  render={({ field }) => (
                    <ImageUploader
                      folder="faculty"
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      photoPosition={watched.photoPosition ?? { x: 50, y: 20 }}
                      onPhotoPositionChange={(pos) =>
                        setValue('photoPosition', pos, { shouldDirty: true })
                      }
                      showFocalPoint
                      aspectClassName="aspect-[4/5]"
                      helperText="Click or drag on the portrait to center the face."
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="visible"
                  render={({ field }) => (
                    <AdminToggle
                      id="fac-visible"
                      checked={Boolean(field.value)}
                      onChange={field.onChange}
                      label="Visible on public site"
                      description="Hide temporarily without deleting this faculty record."
                    />
                  )}
                />
              </div>

              {/* Contact Details */}
              <div className="space-y-4 rounded-sm border border-border bg-surface p-5">
                <h3 className="font-serif text-base font-medium text-ink">Contact & Office</h3>

                <FormField label="Institutional Email" htmlFor="fac-email" error={errors.email?.message}>
                  <AdminInput
                    id="fac-email"
                    type="email"
                    placeholder="name@dhiu.in"
                    hasError={Boolean(errors.email)}
                    {...register('email')}
                  />
                </FormField>

                <FormField label="Phone (Optional)" htmlFor="fac-phone">
                  <AdminInput id="fac-phone" placeholder="+91 ..." {...register('phone')} />
                </FormField>

                <FormField label="Office Hours" htmlFor="fac-hours">
                  <AdminInput
                    id="fac-hours"
                    placeholder="e.g. Mon–Thu, 2:00 PM – 4:00 PM"
                    {...register('officeHours')}
                  />
                </FormField>
              </div>

              {/* External Links */}
              <div className="space-y-3 rounded-sm border border-border bg-surface p-5">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-medium text-ink">Academic Profiles</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={linksArray.fields.length >= 8}
                    onClick={() => linksArray.append({ label: '', url: '' })}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add link</span>
                  </Button>
                </div>

                {linksArray.fields.length === 0 ? (
                  <p className="text-xs text-muted">
                    Add University Profile, Google Scholar, ORCID, or LinkedIn links.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {linksArray.fields.map((linkItem, idx) => (
                      <div key={linkItem.id} className="space-y-2 rounded-sm border border-border bg-bg/40 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <AdminInput
                            placeholder="Label (e.g. Google Scholar)"
                            {...register(`links.${idx}.label`)}
                          />
                          <button
                            type="button"
                            onClick={() => linksArray.remove(idx)}
                            aria-label="Remove link"
                            className="rounded-xs border border-border bg-surface p-2 text-muted hover:text-danger"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <AdminInput
                          placeholder="https://..."
                          {...register(`links.${idx}.url`)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {editingMember ? (
                <div className="rounded-sm border border-danger/25 bg-surface p-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full border-danger/35 text-danger hover:bg-danger/10"
                    onClick={() => setDeleteTarget(editingMember)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete faculty profile</span>
                  </Button>
                </div>
              ) : null}
            </div>
          </form>
        )}

        <ConfirmDialog
          open={discardOpen}
          title="Discard unsaved changes?"
          description="You have unsaved edits to this faculty profile. Leaving now will discard them."
          confirmLabel="Discard & leave"
          onCancel={() => setDiscardOpen(false)}
          onConfirm={() => {
            setDiscardOpen(false);
            reset(getEmptyFacultyValues());
            setView('list');
          }}
        />

        <ConfirmDialog
          open={Boolean(deleteTarget)}
          title="Delete faculty profile?"
          description={`"${deleteTarget?.name ?? ''}" and any uploaded portrait in Storage will be permanently removed.`}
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
            Academic Staff
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Faculty</h2>
          <p className="mt-1 text-sm text-muted">
            Manage faculty profiles, portrait framing, qualifications, and directory display order.
          </p>
        </div>

        <Button type="button" variant="primary" size="sm" onClick={openNewEditor}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add faculty</span>
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search faculty by name or designation..."
            className="w-full rounded-sm border border-border bg-surface py-2 pr-3 pl-9 text-sm text-ink placeholder:text-muted/65 focus:border-primary focus:outline-none"
          />
        </div>
        {canReorder && members.length > 1 ? (
          <p className="text-xs text-muted">
            Drag rows or use arrows to change display order.{reordering ? ' Saving…' : ''}
          </p>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-sm border border-border bg-surface">
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="font-serif text-lg font-medium text-ink">No faculty profiles found</p>
            <p className="mt-1 text-xs text-muted">Add a faculty member to populate the directory.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredMembers.map((member) => {
              const globalIdx = members.findIndex((m) => m.id === member.id);
              return (
                <div
                  key={member.id}
                  draggable={canReorder}
                  onDragStart={() => setDraggedId(member.id)}
                  onDragOver={(e) => {
                    if (!canReorder) return;
                    e.preventDefault();
                    setDragOverId(member.id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    void handleDropRow(member.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`flex flex-col gap-4 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    dragOverId === member.id ? 'bg-primary-soft/60' : 'hover:bg-bg/45'
                  } ${draggedId === member.id ? 'opacity-55' : ''}`}
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    {canReorder ? (
                      <span
                        title="Drag to reorder"
                        className="hidden cursor-grab text-muted hover:text-ink sm:inline-flex"
                      >
                        <GripVertical className="h-4 w-4" aria-hidden="true" />
                      </span>
                    ) : null}

                    <div className="w-12 shrink-0">
                      <FacultyPortrait
                        src={member.photo}
                        name={member.name}
                        position={member.photoPosition}
                        aspectClassName="aspect-[4/5]"
                        size="sm"
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditEditor(member)}
                          className="truncate text-left font-serif text-base font-medium text-ink hover:text-primary"
                        >
                          {member.name}
                        </button>
                        <StatusBadge status={member.visible ? 'visible' : 'hidden'} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {member.designation}
                        {member.departmentRole ? ` · ${member.departmentRole}` : ''}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted/85">
                        /faculty/{member.slug} · Order #{member.order}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {canReorder ? (
                      <>
                        <button
                          type="button"
                          disabled={globalIdx <= 0 || reordering}
                          onClick={() => void moveMember(globalIdx, -1)}
                          title="Move up"
                          aria-label={`Move ${member.name} up`}
                          className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:border-primary/40 hover:text-ink disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={globalIdx >= members.length - 1 || reordering}
                          onClick={() => void moveMember(globalIdx, 1)}
                          title="Move down"
                          aria-label={`Move ${member.name} down`}
                          className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:border-primary/40 hover:text-ink disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => void handleToggleVisibility(member)}
                      title={member.visible ? 'Hide from public site' : 'Show on public site'}
                      className="inline-flex items-center gap-1 rounded-xs border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-muted transition-colors hover:border-primary/40 hover:text-ink"
                    >
                      {member.visible ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Show</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditEditor(member)}
                      className="rounded-xs border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      Edit
                    </button>

                    {member.visible ? (
                      <a
                        href={`/faculty/${member.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="View public profile"
                        className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:border-primary/40 hover:text-primary"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(member)}
                      aria-label={`Delete ${member.name}`}
                      className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:border-danger/40 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete faculty profile?"
        description={`"${deleteTarget?.name ?? ''}" and any uploaded portrait in Storage will be permanently removed.`}
        confirmLabel="Delete permanently"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
