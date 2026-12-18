import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Compass,
  ExternalLink,
  Globe,
  GraduationCap,
  GripVertical,
  Heart,
  Layers,
  RotateCcw,
  Save,
  Target,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button, HighlightText, Skeleton } from '../../components/ui';
import { useHomeContent } from '../../hooks';
import { deleteDepartmentAssetByUrl } from '../../lib/firebase';
import { SEED_HOME_CONTENT } from '../../lib/firebase/seedData';
import { saveHomeContent } from '../../services';
import {
  DEFAULT_HOME_SECTION_ORDER,
  DEFAULT_HOME_SECTION_VISIBILITY,
  type HomeContent,
  type HomeContentInput,
  type HomeSectionKey,
  type PillarIconName,
} from '../../types';
import { ChipsInput } from '../components/ChipsInput';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  AdminInput,
  AdminSelect,
  AdminTextarea,
  AdminToggle,
  FormField,
} from '../components/FormField';
import { ImageUploader } from '../components/ImageUploader';
import { useToast } from '../components/ToastProvider';
import { useAuditWriter } from '../hooks/useAuditWriter';

type EditorTab =
  | 'layout'
  | 'hero'
  | 'spotlight'
  | 'about'
  | 'pullQuote'
  | 'updatesSection'
  | 'campusSection'
  | 'facultySection'
  | 'journalSection'
  | 'contact';

const SECTION_LABELS: Record<HomeSectionKey, string> = {
  hero: 'Hero & Academic Spotlight',
  about: 'About, Four Pillars & Pull Quote',
  updates: 'News & Events Preview',
  campus: 'Campus Life & Gallery',
  faculty: 'Faculty Showcase',
  journal: 'Journal Preview',
  contact: 'Contact & Enquiry Section',
};

const PILLAR_ICON_OPTIONS: { value: PillarIconName; label: string }[] = [
  { value: 'compass', label: 'Compass (Vision)' },
  { value: 'book', label: 'Open Book (Academic)' },
  { value: 'layers', label: 'Layers (Pedagogy)' },
  { value: 'target', label: 'Target (Mission)' },
  { value: 'graduation', label: 'Graduation Cap' },
  { value: 'award', label: 'Award / Distinction' },
  { value: 'globe', label: 'Globe / Outreach' },
  { value: 'heart', label: 'Heart / Values' },
];

const PILLAR_ICON_COMPONENTS = {
  compass: Compass,
  book: BookOpen,
  layers: Layers,
  target: Target,
  graduation: GraduationCap,
  award: Award,
  globe: Globe,
  heart: Heart,
};

const TABS: { id: EditorTab; label: string }[] = [
  { id: 'layout', label: 'Order & Visibility' },
  { id: 'hero', label: 'Hero & Stats' },
  { id: 'spotlight', label: 'Spotlight' },
  { id: 'about', label: 'About & Pillars' },
  { id: 'pullQuote', label: 'Pull Quote' },
  { id: 'updatesSection', label: 'Updates Intro' },
  { id: 'campusSection', label: 'Campus Section' },
  { id: 'facultySection', label: 'Faculty Intro' },
  { id: 'journalSection', label: 'Journal Intro' },
  { id: 'contact', label: 'Contact Section' },
];

function stripMeta(home: HomeContent): HomeContentInput {
  return {
    hero: structuredClone(home.hero),
    about: structuredClone(home.about),
    pillars: structuredClone(home.pillars),
    pullQuote: structuredClone(home.pullQuote),
    spotlight: structuredClone(home.spotlight),
    updatesSection: structuredClone(home.updatesSection),
    campusSection: structuredClone(home.campusSection),
    facultySection: structuredClone(home.facultySection),
    journalSection: structuredClone(home.journalSection),
    contact: structuredClone(home.contact),
    sectionOrder: [...(home.sectionOrder ?? DEFAULT_HOME_SECTION_ORDER)],
    sectionVisibility: {
      ...DEFAULT_HOME_SECTION_VISIBILITY,
      ...(home.sectionVisibility ?? {}),
    },
  };
}

export function AdminHomepagePage() {
  const { data: liveHome, loading } = useHomeContent();
  const toast = useToast();
  const writeAudit = useAuditWriter();

  const [activeTab, setActiveTab] = useState<EditorTab>('layout');
  const [draft, setDraft] = useState<HomeContentInput>(() => stripMeta(liveHome));
  const [dirtyTabs, setDirtyTabs] = useState<Set<EditorTab>>(new Set());
  const [saving, setSaving] = useState(false);
  const [resetDialogTab, setResetDialogTab] = useState<EditorTab | null>(null);
  const [draggedSection, setDraggedSection] = useState<HomeSectionKey | null>(null);
  const pendingCleanupUrlsRef = useRef<Set<string>>(new Set());

  // Sync incoming Firestore updates for tabs that haven't been modified locally
  useEffect(() => {
    if (dirtyTabs.size === 0) {
      setDraft(stripMeta(liveHome));
    }
  }, [liveHome, dirtyTabs.size]);

  const markDirty = (tab: EditorTab) => {
    setDirtyTabs((prev) => new Set(prev).add(tab));
  };

  const queueSupersededUrl = (url: string) => {
    if (url) {
      pendingCleanupUrlsRef.current.add(url);
    }
  };

  const flushSupersededUrls = (savedState: HomeContentInput) => {
    if (pendingCleanupUrlsRef.current.size === 0) return;
    const stillReferenced = new Set(
      [savedState.hero.image, savedState.spotlight.image, savedState.about.image].filter(Boolean),
    );
    const toDelete = Array.from(pendingCleanupUrlsRef.current).filter(
      (url) => !stillReferenced.has(url),
    );
    pendingCleanupUrlsRef.current.clear();
    for (const url of toDelete) {
      void deleteDepartmentAssetByUrl(url);
    }
  };

  const persistSection = async (tab: EditorTab, nextState: HomeContentInput, auditSummary: string) => {
    setSaving(true);
    try {
      await saveHomeContent(nextState);
      flushSupersededUrls(nextState);
      await writeAudit({
        action: 'update',
        resourceType: 'homeContent',
        resourceId: 'default',
        summary: auditSummary,
      });
      setDirtyTabs((prev) => {
        const next = new Set(prev);
        next.delete(tab);
        return next;
      });
      toast.success('Homepage updated', 'Changes are now live on the public homepage.');
    } catch (err) {
      toast.error(
        'Could not save homepage section',
        err instanceof Error ? err.message : 'Your unsaved edits remain on screen.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveActiveSection = async () => {
    const label = TABS.find((t) => t.id === activeTab)?.label ?? activeTab;
    await persistSection(activeTab, draft, `Updated homepage section: ${label}`);
  };

  const handleResetSection = async () => {
    if (!resetDialogTab) return;
    const next = structuredClone(draft);
    switch (resetDialogTab) {
      case 'layout':
        next.sectionOrder = [...DEFAULT_HOME_SECTION_ORDER];
        next.sectionVisibility = { ...DEFAULT_HOME_SECTION_VISIBILITY };
        break;
      case 'hero':
        next.hero = structuredClone(SEED_HOME_CONTENT.hero);
        break;
      case 'spotlight':
        next.spotlight = structuredClone(SEED_HOME_CONTENT.spotlight);
        break;
      case 'about':
        next.about = structuredClone(SEED_HOME_CONTENT.about);
        next.pillars = structuredClone(SEED_HOME_CONTENT.pillars);
        break;
      case 'pullQuote':
        next.pullQuote = structuredClone(SEED_HOME_CONTENT.pullQuote);
        break;
      case 'updatesSection':
        next.updatesSection = structuredClone(SEED_HOME_CONTENT.updatesSection);
        break;
      case 'campusSection':
        next.campusSection = structuredClone(SEED_HOME_CONTENT.campusSection);
        break;
      case 'facultySection':
        next.facultySection = structuredClone(SEED_HOME_CONTENT.facultySection);
        break;
      case 'journalSection':
        next.journalSection = structuredClone(SEED_HOME_CONTENT.journalSection);
        break;
      case 'contact':
        next.contact = structuredClone(SEED_HOME_CONTENT.contact);
        break;
    }
    setDraft(next);
    const label = TABS.find((t) => t.id === resetDialogTab)?.label ?? resetDialogTab;
    setResetDialogTab(null);
    await persistSection(resetDialogTab, next, `Reset homepage section "${label}" to default`);
  };

  const moveSectionOrder = (index: number, delta: -1 | 1) => {
    const list = [...(draft.sectionOrder ?? DEFAULT_HOME_SECTION_ORDER)];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    setDraft((prev) => ({ ...prev, sectionOrder: list }));
    markDirty('layout');
  };

  const handleDropSection = (targetKey: HomeSectionKey) => {
    if (!draggedSection || draggedSection === targetKey) {
      setDraggedSection(null);
      return;
    }
    const list = [...(draft.sectionOrder ?? DEFAULT_HOME_SECTION_ORDER)];
    const from = list.indexOf(draggedSection);
    const to = list.indexOf(targetKey);
    if (from >= 0 && to >= 0) {
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      setDraft((prev) => ({ ...prev, sectionOrder: list }));
      markDirty('layout');
    }
    setDraggedSection(null);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const currentTabLabel = TABS.find((t) => t.id === activeTab)?.label ?? '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Landing Page CMS
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Homepage Content</h2>
          <p className="mt-1 text-sm text-muted">
            Edit each homepage section independently, control section visibility, and reorder layout blocks.
          </p>
        </div>

        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 self-start rounded-sm border border-border bg-surface px-3 py-2 text-xs font-medium text-primary hover:border-primary/40 sm:self-auto"
        >
          <span>Preview live homepage</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Two-Column Workspace: Section Selector + Active Editor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Homepage sections"
            className="flex flex-wrap gap-1 rounded-sm border border-border bg-surface p-2 lg:flex-col"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              const isTabDirty = dirtyTabs.has(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-between gap-2 rounded-xs px-3 py-2 text-left text-xs font-medium transition-colors ${
                    active
                      ? 'bg-primary text-white'
                      : 'text-muted hover:bg-bg hover:text-ink'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isTabDirty ? (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-accent' : 'bg-accent'}`}
                      title="Unsaved changes"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Form Panel */}
        <div className="space-y-5 lg:col-span-9">
          <div className="rounded-sm border border-border bg-surface">
            {/* Section Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h3 className="font-serif text-lg font-medium text-ink">{currentTabLabel}</h3>
                <p className="text-xs text-muted">
                  {dirtyTabs.has(activeTab) ? 'Unsaved changes in this section' : 'Synced with Firestore'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setResetDialogTab(activeTab)}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset section</span>
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  loading={saving}
                  onClick={() => void handleSaveActiveSection()}
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save section</span>
                </Button>
              </div>
            </div>

            <div className="space-y-6 p-5">
              {/* 1. ORDER & VISIBILITY */}
              {activeTab === 'layout' ? (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-muted">
                    Drag sections or use the arrow buttons to reorder how they appear on the public
                    homepage. Toggle any section off to hide it temporarily without losing its content.
                  </p>
                  <div className="divide-y divide-border rounded-sm border border-border">
                    {(draft.sectionOrder ?? DEFAULT_HOME_SECTION_ORDER).map((sectionKey, idx, arr) => {
                      const visible = draft.sectionVisibility?.[sectionKey] ?? true;
                      return (
                        <div
                          key={sectionKey}
                          draggable
                          onDragStart={() => setDraggedSection(sectionKey)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            handleDropSection(sectionKey);
                          }}
                          onDragEnd={() => setDraggedSection(null)}
                          className="flex flex-wrap items-center justify-between gap-3 bg-surface px-4 py-3 hover:bg-bg/45"
                        >
                          <div className="flex items-center gap-3">
                            <GripVertical className="h-4 w-4 cursor-grab text-muted" aria-hidden="true" />
                            <span className="font-mono text-xs tabular-nums text-muted">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="text-sm font-medium text-ink">
                              {SECTION_LABELS[sectionKey]}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSectionOrder(idx, -1)}
                              aria-label={`Move ${SECTION_LABELS[sectionKey]} up`}
                              className="rounded-xs border border-border p-1 text-muted hover:text-ink disabled:opacity-35"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === arr.length - 1}
                              onClick={() => moveSectionOrder(idx, 1)}
                              aria-label={`Move ${SECTION_LABELS[sectionKey]} down`}
                              className="rounded-xs border border-border p-1 text-muted hover:text-ink disabled:opacity-35"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={visible}
                              onClick={() => {
                                setDraft((prev) => ({
                                  ...prev,
                                  sectionVisibility: {
                                    ...DEFAULT_HOME_SECTION_VISIBILITY,
                                    ...(prev.sectionVisibility ?? {}),
                                    [sectionKey]: !visible,
                                  },
                                }));
                                markDirty('layout');
                              }}
                              className={`ml-2 rounded-xs border px-2.5 py-1 text-xs font-medium transition-colors ${
                                visible
                                  ? 'border-primary/30 bg-primary-soft text-primary'
                                  : 'border-border bg-bg text-muted'
                              }`}
                            >
                              {visible ? 'Visible' : 'Hidden'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* 2. HERO & STATS */}
              {activeTab === 'hero' ? (
                <div className="space-y-5">
                  {/* Live Headline Preview */}
                  <div className="rounded-sm border border-border bg-bg/65 p-5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent-text">
                      {draft.hero.eyebrow || 'Eyebrow Label'}
                    </p>
                    <h4 className="mt-2 font-serif text-2xl font-medium leading-tight text-ink">
                      <HighlightText
                        text={draft.hero.headline}
                        highlightedWords={draft.hero.highlightedWords}
                      />
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-muted">{draft.hero.subtext}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Eyebrow Label" className="sm:col-span-2">
                      <AdminInput
                        value={draft.hero.eyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, hero: { ...p.hero, eyebrow: e.target.value } }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Hero Headline" className="sm:col-span-2">
                      <AdminInput
                        value={draft.hero.headline}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, hero: { ...p.hero, headline: e.target.value } }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField
                      label="Accent Italic Highlighted Words"
                      hint="Exact words or phrases from the headline rendered in italic accent emphasis."
                      className="sm:col-span-2"
                    >
                      <ChipsInput
                        value={draft.hero.highlightedWords}
                        maxItems={6}
                        onChange={(words) => {
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, highlightedWords: words },
                          }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Supporting Subtext" className="sm:col-span-2">
                      <AdminTextarea
                        rows={3}
                        value={draft.hero.subtext}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, hero: { ...p.hero, subtext: e.target.value } }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Primary Button Label">
                      <AdminInput
                        value={draft.hero.primaryButtonLabel}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, primaryButtonLabel: e.target.value },
                          }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Primary Button Link">
                      <AdminInput
                        value={draft.hero.primaryButtonLink}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, primaryButtonLink: e.target.value },
                          }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Secondary Button Label">
                      <AdminInput
                        value={draft.hero.secondaryButtonLabel}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, secondaryButtonLabel: e.target.value },
                          }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField label="Secondary Button Link">
                      <AdminInput
                        value={draft.hero.secondaryButtonLink}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, secondaryButtonLink: e.target.value },
                          }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>

                    <FormField
                      label="Hero Visual / Background Image (Optional)"
                      hint="Uploaded to public/home/ in Firebase Storage (max 2 MB)."
                      className="sm:col-span-2"
                    >
                      <ImageUploader
                        folder="home"
                        value={draft.hero.image ?? ''}
                        onDeferDelete={queueSupersededUrl}
                        onChange={(url) => {
                          setDraft((p) => ({ ...p, hero: { ...p.hero, image: url } }));
                          markDirty('hero');
                        }}
                      />
                    </FormField>
                  </div>

                  {/* Hero Stats Row */}
                  <div className="space-y-3 border-t border-border pt-5">
                    <h4 className="font-serif text-base font-medium text-ink">
                      Hero Key Indicators (up to 4)
                    </h4>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {draft.hero.stats.map((stat, idx) => (
                        <div
                          key={idx}
                          className="space-y-2 rounded-sm border border-border bg-bg/40 p-3.5"
                        >
                          <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                            Stat #{idx + 1}
                          </p>
                          <AdminInput
                            placeholder="Label (e.g. Core Pillars)"
                            value={stat.label}
                            onChange={(e) => {
                              const stats = [...draft.hero.stats];
                              stats[idx] = { ...stats[idx], label: e.target.value };
                              setDraft((p) => ({ ...p, hero: { ...p.hero, stats } }));
                              markDirty('hero');
                            }}
                          />
                          <AdminInput
                            placeholder="Value (e.g. 04)"
                            value={stat.value}
                            onChange={(e) => {
                              const stats = [...draft.hero.stats];
                              stats[idx] = { ...stats[idx], value: e.target.value };
                              setDraft((p) => ({ ...p, hero: { ...p.hero, stats } }));
                              markDirty('hero');
                            }}
                          />
                          <AdminInput
                            placeholder="Short detail"
                            value={stat.detail}
                            onChange={(e) => {
                              const stats = [...draft.hero.stats];
                              stats[idx] = { ...stats[idx], detail: e.target.value };
                              setDraft((p) => ({ ...p, hero: { ...p.hero, stats } }));
                              markDirty('hero');
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* 3. SPOTLIGHT */}
              {activeTab === 'spotlight' ? (
                <div className="space-y-5">
                  <div className="rounded-sm border border-border bg-bg/65 p-5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent-text">
                      {draft.spotlight.eyebrow}
                    </p>
                    <h4 className="mt-1.5 font-serif text-xl font-medium text-ink">
                      {draft.spotlight.title}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {draft.spotlight.description}
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-ink">
                      {draft.spotlight.bullets.map((b, i) => (
                        <li key={i}>· {b}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Eyebrow">
                      <AdminInput
                        value={draft.spotlight.eyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, eyebrow: e.target.value },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField label="Spotlight Title">
                      <AdminInput
                        value={draft.spotlight.title}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, title: e.target.value },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField label="Description" className="sm:col-span-2">
                      <AdminTextarea
                        rows={3}
                        value={draft.spotlight.description}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, description: e.target.value },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField label="Bullet Points (up to 4)" className="sm:col-span-2">
                      <ChipsInput
                        value={draft.spotlight.bullets}
                        maxItems={4}
                        placeholder="Add spotlight bullet and press Enter..."
                        onChange={(bullets) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, bullets },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField label="Link Label">
                      <AdminInput
                        value={draft.spotlight.linkLabel}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, linkLabel: e.target.value },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField label="Link Destination">
                      <AdminInput
                        value={draft.spotlight.linkHref}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            spotlight: { ...p.spotlight, linkHref: e.target.value },
                          }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                    <FormField
                      label="Spotlight Visual Image (Optional)"
                      hint="Displayed at the top of the Academic Spotlight panel on the homepage."
                      className="sm:col-span-2"
                    >
                      <ImageUploader
                        folder="home"
                        value={draft.spotlight.image ?? ''}
                        onDeferDelete={queueSupersededUrl}
                        onChange={(url) => {
                          setDraft((p) => ({ ...p, spotlight: { ...p.spotlight, image: url } }));
                          markDirty('spotlight');
                        }}
                      />
                    </FormField>
                  </div>
                </div>
              ) : null}

              {/* 4. ABOUT & 4 PILLARS */}
              {activeTab === 'about' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Eyebrow">
                      <AdminInput
                        value={draft.about.eyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, about: { ...p.about, eyebrow: e.target.value } }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField label="Heading">
                      <AdminInput
                        value={draft.about.heading}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, about: { ...p.about, heading: e.target.value } }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField label="Highlighted Words" className="sm:col-span-2">
                      <ChipsInput
                        value={draft.about.highlightedWords}
                        maxItems={6}
                        onChange={(words) => {
                          setDraft((p) => ({
                            ...p,
                            about: { ...p.about, highlightedWords: words },
                          }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField label="Lead Statement" className="sm:col-span-2">
                      <AdminTextarea
                        rows={2}
                        value={draft.about.lead}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, about: { ...p.about, lead: e.target.value } }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField label="Detailed Paragraph" className="sm:col-span-2">
                      <AdminTextarea
                        rows={4}
                        value={draft.about.body}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, about: { ...p.about, body: e.target.value } }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField
                      label="About Section Photograph"
                      hint="Displayed alongside the departmental overview narrative on the homepage."
                      className="sm:col-span-2"
                    >
                      <ImageUploader
                        folder="home"
                        value={draft.about.image ?? ''}
                        onDeferDelete={queueSupersededUrl}
                        onChange={(url) => {
                          setDraft((p) => ({ ...p, about: { ...p.about, image: url } }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                    <FormField label="Photograph Caption" className="sm:col-span-2">
                      <AdminInput
                        value={draft.about.imageCaption ?? ''}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            about: { ...p.about, imageCaption: e.target.value },
                          }));
                          markDirty('about');
                        }}
                      />
                    </FormField>
                  </div>

                  {/* Four Pillars */}
                  <div className="space-y-3 border-t border-border pt-5">
                    <h4 className="font-serif text-base font-medium text-ink">Four Core Pillars</h4>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      {draft.pillars.map((pillar, idx) => {
                        const iconKey: PillarIconName = pillar.icon ?? 'compass';
                        const PreviewIcon = PILLAR_ICON_COMPONENTS[iconKey] ?? Compass;
                        return (
                          <div
                            key={pillar.id}
                            className="space-y-3 rounded-sm border border-border bg-bg/40 p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-serif text-xs font-medium text-accent-text">
                                Pillar {String(idx + 1).padStart(2, '0')}
                              </span>
                              <PreviewIcon className="h-4 w-4 text-primary" aria-hidden="true" />
                            </div>
                            <FormField label="Title">
                              <AdminInput
                                value={pillar.title}
                                onChange={(e) => {
                                  const nextPillars = [...draft.pillars];
                                  nextPillars[idx] = { ...nextPillars[idx], title: e.target.value };
                                  setDraft((p) => ({ ...p, pillars: nextPillars }));
                                  markDirty('about');
                                }}
                              />
                            </FormField>
                            <div className="grid grid-cols-2 gap-2.5">
                              <FormField label="Tag Label">
                                <AdminInput
                                  value={pillar.tag}
                                  onChange={(e) => {
                                    const nextPillars = [...draft.pillars];
                                    nextPillars[idx] = { ...nextPillars[idx], tag: e.target.value };
                                    setDraft((p) => ({ ...p, pillars: nextPillars }));
                                    markDirty('about');
                                  }}
                                />
                              </FormField>
                              <FormField label="Icon">
                                <AdminSelect
                                  value={pillar.icon ?? 'compass'}
                                  onChange={(e) => {
                                    const nextPillars = [...draft.pillars];
                                    nextPillars[idx] = {
                                      ...nextPillars[idx],
                                      icon: e.target.value as PillarIconName,
                                    };
                                    setDraft((p) => ({ ...p, pillars: nextPillars }));
                                    markDirty('about');
                                  }}
                                >
                                  {PILLAR_ICON_OPTIONS.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </AdminSelect>
                              </FormField>
                            </div>
                            <FormField label="Description">
                              <AdminTextarea
                                rows={3}
                                value={pillar.description}
                                onChange={(e) => {
                                  const nextPillars = [...draft.pillars];
                                  nextPillars[idx] = {
                                    ...nextPillars[idx],
                                    description: e.target.value,
                                  };
                                  setDraft((p) => ({ ...p, pillars: nextPillars }));
                                  markDirty('about');
                                }}
                              />
                            </FormField>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {/* 5. PULL QUOTE */}
              {activeTab === 'pullQuote' ? (
                <div className="space-y-5">
                  <figure className="border-y border-border bg-bg/60 px-6 py-7 text-center">
                    <blockquote className="font-serif text-lg italic leading-relaxed text-primary">
                      &ldquo;{draft.pullQuote.text}&rdquo;
                    </blockquote>
                    <figcaption className="mt-3 text-xs uppercase tracking-[0.06em] text-muted">
                      <span className="font-medium text-ink">{draft.pullQuote.attribution}</span>
                      {draft.pullQuote.role ? ` · ${draft.pullQuote.role}` : ''}
                    </figcaption>
                  </figure>

                  <FormField label="Quotation Text">
                    <AdminTextarea
                      rows={3}
                      value={draft.pullQuote.text}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          pullQuote: { ...p.pullQuote, text: e.target.value },
                        }));
                        markDirty('pullQuote');
                      }}
                    />
                  </FormField>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Attribution">
                      <AdminInput
                        value={draft.pullQuote.attribution}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            pullQuote: { ...p.pullQuote, attribution: e.target.value },
                          }));
                          markDirty('pullQuote');
                        }}
                      />
                    </FormField>
                    <FormField label="Role / Context">
                      <AdminInput
                        value={draft.pullQuote.role}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            pullQuote: { ...p.pullQuote, role: e.target.value },
                          }));
                          markDirty('pullQuote');
                        }}
                      />
                    </FormField>
                  </div>
                </div>
              ) : null}

              {/* 6, 8, 9. STANDARD SECTION INTROS (Updates, Faculty, Journal) */}
              {activeTab === 'updatesSection' ||
              activeTab === 'facultySection' ||
              activeTab === 'journalSection' ? (
                <div className="space-y-4">
                  <div className="rounded-sm border border-border bg-bg/65 p-5">
                    <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-accent-text">
                      {draft[activeTab].eyebrow}
                    </p>
                    <h4 className="mt-1.5 font-serif text-2xl font-medium text-ink">
                      <HighlightText
                        text={draft[activeTab].heading}
                        highlightedWords={draft[activeTab].highlightedWords}
                      />
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {draft[activeTab].intro}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Eyebrow">
                      <AdminInput
                        value={draft[activeTab].eyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            [activeTab]: { ...p[activeTab], eyebrow: e.target.value },
                          }));
                          markDirty(activeTab);
                        }}
                      />
                    </FormField>
                    <FormField label="Heading">
                      <AdminInput
                        value={draft[activeTab].heading}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            [activeTab]: { ...p[activeTab], heading: e.target.value },
                          }));
                          markDirty(activeTab);
                        }}
                      />
                    </FormField>
                    <FormField label="Highlighted Words" className="sm:col-span-2">
                      <ChipsInput
                        value={draft[activeTab].highlightedWords}
                        maxItems={6}
                        onChange={(words) => {
                          setDraft((p) => ({
                            ...p,
                            [activeTab]: { ...p[activeTab], highlightedWords: words },
                          }));
                          markDirty(activeTab);
                        }}
                      />
                    </FormField>
                    <FormField label="Introductory Paragraph" className="sm:col-span-2">
                      <AdminTextarea
                        rows={3}
                        value={draft[activeTab].intro}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            [activeTab]: { ...p[activeTab], intro: e.target.value },
                          }));
                          markDirty(activeTab);
                        }}
                      />
                    </FormField>
                  </div>
                </div>
              ) : null}

              {/* 7. CAMPUS SECTION */}
              {activeTab === 'campusSection' ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <FormField label="Eyebrow">
                      <AdminInput
                        value={draft.campusSection.eyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: { ...p.campusSection, eyebrow: e.target.value },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Heading">
                      <AdminInput
                        value={draft.campusSection.heading}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: { ...p.campusSection, heading: e.target.value },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Highlighted Words" className="sm:col-span-2">
                      <ChipsInput
                        value={draft.campusSection.highlightedWords}
                        maxItems={6}
                        onChange={(words) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: { ...p.campusSection, highlightedWords: words },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Section Intro" className="sm:col-span-2">
                      <AdminTextarea
                        rows={3}
                        value={draft.campusSection.intro}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: { ...p.campusSection, intro: e.target.value },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                  </div>

                  <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
                    <FormField label="Reflection Card Eyebrow">
                      <AdminInput
                        value={draft.campusSection.reflectionEyebrow}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: {
                              ...p.campusSection,
                              reflectionEyebrow: e.target.value,
                            },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Reflection Card Title">
                      <AdminInput
                        value={draft.campusSection.reflectionTitle}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: {
                              ...p.campusSection,
                              reflectionTitle: e.target.value,
                            },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Reflection Description" className="sm:col-span-2">
                      <AdminTextarea
                        rows={3}
                        value={draft.campusSection.reflectionDescription}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: {
                              ...p.campusSection,
                              reflectionDescription: e.target.value,
                            },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Reflection Link Label">
                      <AdminInput
                        value={draft.campusSection.reflectionLinkLabel}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: {
                              ...p.campusSection,
                              reflectionLinkLabel: e.target.value,
                            },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                    <FormField label="Reflection Link Href">
                      <AdminInput
                        value={draft.campusSection.reflectionLinkHref}
                        onChange={(e) => {
                          setDraft((p) => ({
                            ...p,
                            campusSection: {
                              ...p.campusSection,
                              reflectionLinkHref: e.target.value,
                            },
                          }));
                          markDirty('campusSection');
                        }}
                      />
                    </FormField>
                  </div>
                </div>
              ) : null}

              {/* 10. CONTACT SECTION */}
              {activeTab === 'contact' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <FormField label="Eyebrow">
                    <AdminInput
                      value={draft.contact.eyebrow}
                      onChange={(e) => {
                        setDraft((p) => ({ ...p, contact: { ...p.contact, eyebrow: e.target.value } }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="Heading">
                    <AdminInput
                      value={draft.contact.heading}
                      onChange={(e) => {
                        setDraft((p) => ({ ...p, contact: { ...p.contact, heading: e.target.value } }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="Highlighted Words" className="sm:col-span-2">
                    <ChipsInput
                      value={draft.contact.highlightedWords}
                      maxItems={6}
                      onChange={(words) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, highlightedWords: words },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="Description" className="sm:col-span-2">
                    <AdminTextarea
                      rows={3}
                      value={draft.contact.description}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, description: e.target.value },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="Office Hours">
                    <AdminInput
                      value={draft.contact.officeHours}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, officeHours: e.target.value },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="Website Link Label">
                    <AdminInput
                      value={draft.contact.websiteLabel}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, websiteLabel: e.target.value },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="CTA Button Label">
                    <AdminInput
                      value={draft.contact.ctaLabel}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, ctaLabel: e.target.value },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                  <FormField label="CTA Button Link">
                    <AdminInput
                      value={draft.contact.ctaHref}
                      onChange={(e) => {
                        setDraft((p) => ({
                          ...p,
                          contact: { ...p.contact, ctaHref: e.target.value },
                        }));
                        markDirty('contact');
                      }}
                    />
                  </FormField>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(resetDialogTab)}
        title="Reset this section to default?"
        description="This restores the default scholarly seed text for the selected homepage section and saves it to Firestore."
        confirmLabel="Reset section"
        tone="primary"
        loading={saving}
        onCancel={() => setResetDialogTab(null)}
        onConfirm={() => void handleResetSection()}
      />
    </div>
  );
}
