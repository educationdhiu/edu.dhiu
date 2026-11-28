import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { Button, Skeleton } from '../../components/ui';
import { useSiteSettings } from '../../hooks';
import {
  siteSettingsFormSchema,
  zodFormResolver,
  type SiteSettingsFormValues,
} from '../../lib/adminSchemas';
import { saveSiteSettings } from '../../services';
import type { SiteSettings } from '../../types';
import {
  AdminInput,
  AdminTextarea,
  AdminToggle,
  FormField,
} from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';
import { useUnsavedChangesWarning } from '../hooks/useUnsavedChanges';

function settingsToFormValues(s: SiteSettings): SiteSettingsFormValues {
  return {
    departmentName: s.departmentName,
    departmentShortName: s.departmentShortName,
    universityName: s.universityName,
    logo: s.logo ?? '',
    favicon: s.favicon ?? '',
    tagline: s.tagline,
    contactEmail: s.contactEmail,
    phone: s.phone ?? '',
    address: s.address,
    mapLink: s.mapLink ?? '',
    footerText: s.footerText,
    socialLinks: {
      website: s.socialLinks?.website ?? '',
      facebook: s.socialLinks?.facebook ?? '',
      instagram: s.socialLinks?.instagram ?? '',
      youtube: s.socialLinks?.youtube ?? '',
      linkedin: s.socialLinks?.linkedin ?? '',
    },
    customSocialLinks: s.customSocialLinks ?? [],
    seo: {
      siteTitle: s.seo?.siteTitle ?? '',
      description: s.seo?.description ?? '',
      ogImage: s.seo?.ogImage ?? '',
    },
    navigation: (s.navigation ?? []).map((item, idx) => ({
      id: item.id,
      label: item.label,
      link: item.link,
      order: item.order ?? idx + 1,
      visible: item.visible !== false,
    })),
    announcementBanner: {
      enabled: Boolean(s.announcementBanner?.enabled),
      text: s.announcementBanner?.text ?? '',
      linkLabel: s.announcementBanner?.linkLabel ?? '',
      linkHref: s.announcementBanner?.linkHref ?? '',
    },
    maintenanceMode: Boolean(s.maintenanceMode),
    maintenanceMessage: s.maintenanceMessage ?? '',
  };
}

export function AdminSettingsPage() {
  const { data: settings, loading } = useSiteSettings();
  const toast = useToast();
  const writeAudit = useAuditWriter();
  const [saving, setSaving] = useState(false);

  const form = useForm<SiteSettingsFormValues>({
    resolver: zodFormResolver(siteSettingsFormSchema),
    defaultValues: settingsToFormValues(settings),
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = form;

  const customSocials = useFieldArray({ control, name: 'customSocialLinks' });
  const navItems = useFieldArray({ control, name: 'navigation' });

  useUnsavedChangesWarning(isDirty);

  useEffect(() => {
    if (!isDirty) {
      reset(settingsToFormValues(settings));
    }
  }, [settings, isDirty, reset]);

  const watched = watch();

  const onSubmit = async (values: SiteSettingsFormValues) => {
    setSaving(true);
    try {
      const normalizedNav = values.navigation.map((item, idx) => ({
        ...item,
        order: idx + 1,
      }));
      await saveSiteSettings({
        ...values,
        navigation: normalizedNav,
      });
      await writeAudit({
        action: 'update',
        resourceType: 'siteSettings',
        resourceId: 'default',
        summary: `Updated global site settings${values.maintenanceMode ? ' (Maintenance mode enabled)' : ''}`,
      });
      reset({ ...values, navigation: normalizedNav });
      toast.success('Site settings saved', 'Public navigation, branding, and metadata updated.');
    } catch (err) {
      toast.error(
        'Could not save settings',
        err instanceof Error ? err.message : 'Your unsaved edits remain intact.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Superadmin Configuration
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Site Settings</h2>
          <p className="mt-1 text-sm text-muted">
            Control institutional identity, branding assets, navigation menu, SEO defaults, announcement banner, and maintenance mode.
          </p>
        </div>

        <Button type="submit" variant="primary" size="sm" loading={saving}>
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save all settings</span>
        </Button>
      </div>

      {/* 1. Identity & Branding */}
      <section className="space-y-5 rounded-sm border border-border bg-surface p-5">
        <h3 className="font-serif text-lg font-medium text-ink">Identity & Branding</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Department Full Name"
            htmlFor="set-dept-name"
            required
            error={errors.departmentName?.message}
          >
            <AdminInput
              id="set-dept-name"
              hasError={Boolean(errors.departmentName)}
              {...register('departmentName')}
            />
          </FormField>

          <FormField
            label="Department Short Name (Navbar)"
            htmlFor="set-short-name"
            required
            error={errors.departmentShortName?.message}
          >
            <AdminInput
              id="set-short-name"
              hasError={Boolean(errors.departmentShortName)}
              {...register('departmentShortName')}
            />
          </FormField>

          <FormField
            label="University Name"
            htmlFor="set-uni-name"
            required
            error={errors.universityName?.message}
          >
            <AdminInput
              id="set-uni-name"
              hasError={Boolean(errors.universityName)}
              {...register('universityName')}
            />
          </FormField>

          <FormField
            label="Department Tagline"
            htmlFor="set-tagline"
            required
            error={errors.tagline?.message}
          >
            <AdminInput
              id="set-tagline"
              hasError={Boolean(errors.tagline)}
              {...register('tagline')}
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 gap-6 border-t border-border pt-5 md:grid-cols-2">
          <FormField
            label="Department Emblem / Logo"
            hint="Displayed in the header, footer, and admin login screen."
          >
            <Controller
              control={control}
              name="logo"
              render={({ field }) => (
                <ImageUploader
                  folder="branding"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  aspectClassName="aspect-[16/9]"
                />
              )}
            />
          </FormField>

          <FormField
            label="Browser Favicon"
            hint="Square PNG or WebP icon shown in browser tabs."
          >
            <Controller
              control={control}
              name="favicon"
              render={({ field }) => (
                <ImageUploader
                  folder="branding"
                  value={field.value ?? ''}
                  onChange={field.onChange}
                  aspectClassName="aspect-[16/9]"
                />
              )}
            />
          </FormField>
        </div>
      </section>

      {/* 2. Contact & Footer */}
      <section className="space-y-4 rounded-sm border border-border bg-surface p-5">
        <h3 className="font-serif text-lg font-medium text-ink">Contact & Footer</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Official Contact Email"
            htmlFor="set-email"
            required
            error={errors.contactEmail?.message}
          >
            <AdminInput
              id="set-email"
              type="email"
              hasError={Boolean(errors.contactEmail)}
              {...register('contactEmail')}
            />
          </FormField>

          <FormField label="Telephone" htmlFor="set-phone">
            <AdminInput id="set-phone" {...register('phone')} />
          </FormField>

          <FormField
            label="Postal Address"
            htmlFor="set-address"
            required
            error={errors.address?.message}
            className="sm:col-span-2"
          >
            <AdminInput
              id="set-address"
              hasError={Boolean(errors.address)}
              {...register('address')}
            />
          </FormField>

          <FormField label="Google Maps / Campus Directions Link" htmlFor="set-map" error={errors.mapLink?.message}>
            <AdminInput id="set-map" placeholder="https://maps.google.com/..." {...register('mapLink')} />
          </FormField>

          <FormField
            label="Footer Text"
            htmlFor="set-footer"
            required
            error={errors.footerText?.message}
          >
            <AdminInput
              id="set-footer"
              hasError={Boolean(errors.footerText)}
              {...register('footerText')}
            />
          </FormField>
        </div>
      </section>

      {/* 3. Social Links */}
      <section className="space-y-4 rounded-sm border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-medium text-ink">Social & Institutional Links</h3>
            <p className="text-xs text-muted">Leave any field blank to omit it from the footer.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={customSocials.fields.length >= 8}
            onClick={() => customSocials.append({ label: '', url: '' })}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add custom link</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="University Website" error={errors.socialLinks?.website?.message}>
            <AdminInput placeholder="https://www.dhiu.in" {...register('socialLinks.website')} />
          </FormField>
          <FormField label="Facebook" error={errors.socialLinks?.facebook?.message}>
            <AdminInput placeholder="https://facebook.com/..." {...register('socialLinks.facebook')} />
          </FormField>
          <FormField label="Instagram" error={errors.socialLinks?.instagram?.message}>
            <AdminInput placeholder="https://instagram.com/..." {...register('socialLinks.instagram')} />
          </FormField>
          <FormField label="YouTube" error={errors.socialLinks?.youtube?.message}>
            <AdminInput placeholder="https://youtube.com/..." {...register('socialLinks.youtube')} />
          </FormField>
          <FormField label="LinkedIn" error={errors.socialLinks?.linkedin?.message}>
            <AdminInput placeholder="https://linkedin.com/..." {...register('socialLinks.linkedin')} />
          </FormField>
        </div>

        {customSocials.fields.length > 0 ? (
          <div className="space-y-2.5 border-t border-border pt-4">
            <p className="text-xs font-medium text-ink">Additional Links</p>
            {customSocials.fields.map((fieldItem, idx) => (
              <div key={fieldItem.id} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <AdminInput
                    placeholder="Label (e.g. Research Portal)"
                    {...register(`customSocialLinks.${idx}.label`)}
                  />
                </div>
                <div className="sm:col-span-7">
                  <AdminInput
                    placeholder="https://..."
                    {...register(`customSocialLinks.${idx}.url`)}
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => customSocials.remove(idx)}
                    aria-label="Remove custom link"
                    className="rounded-sm border border-border p-2 text-muted hover:border-danger/40 hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* 4. Navigation Menu */}
      <section className="space-y-4 rounded-sm border border-border bg-surface p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-medium text-ink">Navigation Menu</h3>
            <p className="text-xs text-muted">
              Add, reorder, or hide top-level links displayed in the header and footer.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={navItems.fields.length >= 10}
            onClick={() =>
              navItems.append({
                id: `nav-${Date.now()}`,
                label: 'New Link',
                link: '/',
                order: navItems.fields.length + 1,
                visible: true,
              })
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add menu item</span>
          </Button>
        </div>

        <div className="space-y-2.5">
          {navItems.fields.map((item, idx) => (
            <div
              key={item.id}
              className="grid grid-cols-1 items-center gap-2 rounded-sm border border-border bg-bg/40 p-3 sm:grid-cols-12"
            >
              <div className="sm:col-span-4">
                <AdminInput placeholder="Label" {...register(`navigation.${idx}.label`)} />
              </div>
              <div className="sm:col-span-4">
                <AdminInput
                  placeholder="/#about or /journal"
                  {...register(`navigation.${idx}.link`)}
                />
              </div>
              <div className="flex items-center justify-end gap-1.5 sm:col-span-4">
                <Controller
                  control={control}
                  name={`navigation.${idx}.visible`}
                  render={({ field }) => (
                    <button
                      type="button"
                      onClick={() => field.onChange(!field.value)}
                      className={`rounded-xs border px-2 py-1.5 text-xs font-medium ${
                        field.value
                          ? 'border-primary/30 bg-primary-soft text-primary'
                          : 'border-border bg-surface text-muted'
                      }`}
                    >
                      {field.value ? 'Visible' : 'Hidden'}
                    </button>
                  )}
                />
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => navItems.move(idx, idx - 1)}
                  aria-label="Move navigation item up"
                  className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:text-ink disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === navItems.fields.length - 1}
                  onClick={() => navItems.move(idx, idx + 1)}
                  aria-label="Move navigation item down"
                  className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:text-ink disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => navItems.remove(idx)}
                  aria-label="Remove navigation item"
                  className="rounded-xs border border-border bg-surface p-1.5 text-muted hover:text-danger"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Announcement Banner */}
      <section className="space-y-4 rounded-sm border border-border bg-surface p-5">
        <h3 className="font-serif text-lg font-medium text-ink">Top Announcement Banner</h3>
        <Controller
          control={control}
          name="announcementBanner.enabled"
          render={({ field }) => (
            <AdminToggle
              id="set-banner-on"
              checked={Boolean(field.value)}
              onChange={field.onChange}
              label="Display site-wide announcement bar"
              description="Appears calmly above the main navigation bar across all public pages."
            />
          )}
        />

        {watched.announcementBanner.enabled && watched.announcementBanner.text ? (
          <div className="rounded-sm bg-primary px-4 py-2 text-center text-xs text-white">
            <span>{watched.announcementBanner.text}</span>
            {watched.announcementBanner.linkLabel ? (
              <span className="ml-2 underline">{watched.announcementBanner.linkLabel}</span>
            ) : null}
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Banner Message" className="sm:col-span-2">
            <AdminInput
              placeholder="e.g. Admissions open for the Postgraduate Diploma in Islamic Educational Leadership."
              {...register('announcementBanner.text')}
            />
          </FormField>
          <FormField label="Optional Link Label">
            <AdminInput placeholder="e.g. Read notice" {...register('announcementBanner.linkLabel')} />
          </FormField>
          <FormField label="Optional Link URL" error={errors.announcementBanner?.linkHref?.message}>
            <AdminInput placeholder="/updates or https://..." {...register('announcementBanner.linkHref')} />
          </FormField>
        </div>
      </section>

      {/* 6. SEO Defaults */}
      <section className="space-y-4 rounded-sm border border-border bg-surface p-5">
        <h3 className="font-serif text-lg font-medium text-ink">Search & Social Metadata (SEO)</h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <FormField label="Default Site Title">
              <AdminInput
                placeholder="Department of Educational Leadership & Management — DHIU"
                {...register('seo.siteTitle')}
              />
            </FormField>
            <FormField label="Default Meta Description">
              <AdminTextarea
                rows={3}
                placeholder="Scholarly summary displayed in search engine results and link previews..."
                {...register('seo.description')}
              />
            </FormField>
          </div>
          <div className="lg:col-span-5">
            <FormField label="Default Social Share (OG) Image">
              <Controller
                control={control}
                name="seo.ogImage"
                render={({ field }) => (
                  <ImageUploader
                    folder="branding"
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    aspectClassName="aspect-[16/9]"
                  />
                )}
              />
            </FormField>
          </div>
        </div>
      </section>

      {/* 7. Maintenance Mode */}
      <section className="space-y-4 rounded-sm border border-accent/40 bg-surface p-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-accent-text" aria-hidden="true" />
          <h3 className="font-serif text-lg font-medium text-ink">Maintenance Mode</h3>
        </div>
        <Controller
          control={control}
          name="maintenanceMode"
          render={({ field }) => (
            <AdminToggle
              id="set-maint-on"
              checked={Boolean(field.value)}
              onChange={field.onChange}
              label="Enable public maintenance page"
              description="Visitors see the notice below while signed-in administrators can still preview the live site."
            />
          )}
        />
        <FormField label="Maintenance Message">
          <AdminTextarea
            rows={3}
            placeholder="The department website is currently undergoing scheduled maintenance. Please check back shortly."
            {...register('maintenanceMessage')}
          />
        </FormField>
      </section>

      <div className="flex justify-end">
        <Button type="submit" variant="primary" loading={saving}>
          <Save className="h-4 w-4" aria-hidden="true" />
          <span>Save all settings</span>
        </Button>
      </div>
    </form>
  );
}
