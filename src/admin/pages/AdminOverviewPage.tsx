import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Database,
  Eye,
  FileEdit,
  FileText,
  FolderOpen,
  GraduationCap,
  ImagePlus,
  Mail,
  Plus,
  UserPlus,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Skeleton } from '../../components/ui';
import {
  useAuditLogs,
  useAuth,
  useFaculty,
  useMessages,
  usePages,
  usePosts,
  useUpdates,
} from '../../hooks';
import { formatAcademicDate, getTodayIsoDate } from '../../lib/format';
import { DEPARTMENT_PAGE_IDS, type AuditAction } from '../../types';
import { StatusBadge } from '../components/StatusBadge';

const ACTION_LABELS: Record<AuditAction, string> = {
  sign_in: 'Sign in',
  sign_out: 'Sign out',
  password_changed: 'Password updated',
  create: 'Created',
  update: 'Updated',
  delete: 'Deleted',
  publish: 'Published',
  unpublish: 'Unpublished',
  role_change: 'Role changed',
  seed: 'Data sync',
};

function formatAuditTimestamp(value: unknown): string {
  if (!value) return 'Just now';
  let date: Date | null = null;
  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'object' && value !== null) {
    const ts = value as { toDate?: () => Date; seconds?: number };
    if (typeof ts.toDate === 'function') {
      date = ts.toDate();
    } else if (typeof ts.seconds === 'number') {
      date = new Date(ts.seconds * 1000);
    }
  }
  if (date && !Number.isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  }
  return 'Recent';
}

export function AdminOverviewPage() {
  const { isSuperAdmin, can, runSeed, seeding, seedSummary } = useAuth();
  const { data: posts, loading: postsLoading } = usePosts({ includeDrafts: true });
  const { data: updates, loading: updatesLoading } = useUpdates({ includeDrafts: true });
  const { data: faculty, loading: facultyLoading } = useFaculty({ includeHidden: true });
  const { pages, loading: pagesLoading } = usePages({ includeDrafts: true });
  const { unreadCount, loading: messagesLoading } = useMessages();
  const { data: auditLogs, loading: logsLoading } = useAuditLogs(8);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);

  const statsLoading =
    postsLoading || updatesLoading || facultyLoading || pagesLoading || messagesLoading;
  const today = getTodayIsoDate();

  const metrics = useMemo(() => {
    const publishedPosts = posts.filter((p) => p.status === 'published').length;
    const draftPosts = posts.filter((p) => p.status === 'draft').length;
    const draftUpdates = updates.filter((u) => u.status === 'draft').length;
    const upcomingEvents = updates.filter(
      (u) => u.status === 'published' && u.kind === 'event' && Boolean(u.date && u.date >= today),
    ).length;
    const totalPostViews = posts.reduce((sum, p) => sum + (p.viewCount || 0), 0);
    const totalUpdateViews = updates.reduce((sum, u) => sum + (u.viewCount || 0), 0);
    const visibleFaculty = faculty.filter((f) => f.visible).length;
    const facultyPublications = faculty.reduce(
      (sum, f) => sum + (f.publications?.length || 0),
      0,
    );
    const publishedPages =
      pages.length > 0
        ? pages.filter((p) => p.status === 'published').length
        : DEPARTMENT_PAGE_IDS.length;

    return {
      totalPages: DEPARTMENT_PAGE_IDS.length,
      publishedPages,
      facultyCount: faculty.length,
      visibleFaculty,
      publishedPosts,
      totalPublications: publishedPosts + facultyPublications,
      drafts: draftPosts + draftUpdates,
      draftBreakdown: `${draftPosts} journal · ${draftUpdates} updates`,
      upcomingEvents,
      unreadMessages: unreadCount,
      totalViews: totalPostViews + totalUpdateViews,
    };
  }, [posts, updates, faculty, pages, unreadCount, today]);

  const draftItems = useMemo(() => {
    return [
      ...posts
        .filter((p) => p.status === 'draft')
        .map((p) => ({
          id: `post-${p.id}`,
          title: p.title,
          kind: 'Journal Draft',
          date: p.date,
          to: `/admin/journal?edit=${encodeURIComponent(p.id)}`,
        })),
      ...updates
        .filter((u) => u.status === 'draft')
        .map((u) => ({
          id: `upd-${u.id}`,
          title: u.title,
          kind: u.kind === 'event' ? 'Event Draft' : 'Notice Draft',
          date: u.date,
          to: `/admin/updates?edit=${encodeURIComponent(u.id)}`,
        })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [posts, updates]);

  const upcomingEventsList = useMemo(() => {
    return updates
      .filter((u) => u.status === 'published' && u.kind === 'event' && u.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [updates, today]);

  const mostReadItems = useMemo(() => {
    const combined = [
      ...posts
        .filter((p) => p.status === 'published')
        .map((p) => ({
          id: `post-${p.id}`,
          title: p.title,
          kind: 'Journal' as const,
          views: p.viewCount || 0,
          href: `/journal/${p.slug}`,
        })),
      ...updates
        .filter((u) => u.status === 'published')
        .map((u) => ({
          id: `update-${u.id}`,
          title: u.title,
          kind: u.kind === 'event' ? ('Event' as const) : ('Notice' as const),
          views: u.viewCount || 0,
          href: `/updates/${u.slug}`,
        })),
    ];
    return combined.sort((a, b) => b.views - a.views).slice(0, 6);
  }, [posts, updates]);

  const recentContentForEditors = useMemo(() => {
    return [
      ...posts.map((p) => ({
        id: `post-${p.id}`,
        title: p.title,
        kind: 'Journal',
        status: p.status,
        date: p.date,
        to: `/admin/journal?edit=${encodeURIComponent(p.id)}`,
      })),
      ...updates.map((u) => ({
        id: `update-${u.id}`,
        title: u.title,
        kind: u.kind === 'event' ? 'Event' : 'Announcement',
        status: u.status,
        date: u.date,
        to: `/admin/updates?edit=${encodeURIComponent(u.id)}`,
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [posts, updates]);

  const handleSyncSeed = async () => {
    setSeedFeedback(null);
    try {
      const result = await runSeed();
      if (result) {
        setSeedFeedback(result.message);
      }
    } catch (err) {
      setSeedFeedback(
        err instanceof Error
          ? err.message
          : 'Unable to populate Firestore collections right now. Please try again.',
      );
    }
  };

  const summaryCards = [
    {
      label: 'Total Pages',
      value: metrics.totalPages,
      sublabel: `${metrics.publishedPages} live · editable via CMS`,
      icon: FileText,
      to: '/admin/pages',
    },
    {
      label: 'Faculty Members',
      value: metrics.facultyCount,
      sublabel: `${metrics.visibleFaculty} visible on public site`,
      icon: Users,
      to: '/admin/faculty',
    },
    {
      label: 'Total Publications',
      value: metrics.totalPublications,
      sublabel: `${metrics.publishedPosts} journal · faculty papers`,
      icon: GraduationCap,
      to: '/admin/journal',
    },
    {
      label: 'Upcoming Events',
      value: metrics.upcomingEvents,
      sublabel: 'Scheduled from today',
      icon: CalendarDays,
      to: '/admin/updates',
    },
    {
      label: 'Published Posts',
      value: metrics.publishedPosts,
      sublabel: 'Live in Journal',
      icon: BookOpen,
      to: '/admin/journal',
    },
    {
      label: 'Working Drafts',
      value: metrics.drafts,
      sublabel: metrics.draftBreakdown,
      icon: FileEdit,
      to: '/admin/journal',
    },
    {
      label: 'Unread Messages',
      value: metrics.unreadMessages,
      sublabel: 'Contact enquiries',
      icon: Mail,
      to: '/admin/messages',
    },
    {
      label: 'Total Views',
      value: metrics.totalViews.toLocaleString(),
      sublabel: 'Journal & updates',
      icon: Eye,
      to: '/admin/journal',
    },
  ];

  const quickActions = [
    { label: 'New post', to: '/admin/journal?new=1', icon: Plus },
    { label: 'New event', to: '/admin/updates?new=1&kind=event', icon: CalendarDays },
    { label: 'Edit pages', to: '/admin/pages', icon: FileText },
    { label: 'Media library', to: '/admin/media', icon: FolderOpen },
    { label: 'Add faculty', to: '/admin/faculty?new=1', icon: UserPlus },
    { label: 'Upload gallery', to: '/admin/gallery?new=1', icon: ImagePlus },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
            Department Workspace
          </p>
          <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Overview</h2>
        </div>

        {can('run_seed') ? (
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              loading={seeding}
              onClick={handleSyncSeed}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Populate empty collections</span>
            </Button>
          </div>
        ) : null}
      </div>

      {/* Quick Actions Bar */}
      <section
        aria-label="Quick actions"
        className="flex flex-wrap items-center gap-2 rounded-sm border border-border bg-surface p-3"
      >
        <span className="px-2 text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
          Quick Actions
        </span>
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              to={action.to}
              className="inline-flex items-center gap-1.5 rounded-xs border border-border bg-bg/60 px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
            >
              <Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{action.label}</span>
            </Link>
          );
        })}
      </section>

      {seedFeedback || (seedSummary && seedSummary.seeded) ? (
        <div
          role="status"
          className="rounded-sm border border-primary/25 bg-primary-soft px-4 py-3 text-xs text-ink"
        >
          {seedFeedback ?? seedSummary?.message}
        </div>
      ) : null}

      {/* Summary Metric Cards */}
      <section aria-label="Department statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsLoading
          ? Array.from({ length: 8 }).map((_, idx) => (
              <div key={idx} className="rounded-xl border border-border bg-surface p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-4 h-7 w-16" />
                <Skeleton className="mt-3 h-3 w-28" />
              </div>
            ))
          : summaryCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  to={card.to}
                  className="group rounded-sm border border-border bg-surface p-5 transition-colors hover:border-primary/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted">{card.label}</span>
                    <Icon
                      className="h-4 w-4 text-muted transition-colors group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-3 font-serif text-3xl font-medium tabular-nums tracking-tight text-ink">
                    {card.value}
                  </p>
                  <p className="mt-1.5 text-[11px] text-muted">{card.sublabel}</p>
                </Link>
              );
            })}
      </section>

      {/* Drafts & Upcoming Events Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Drafts */}
        <section className="rounded-sm border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <FileEdit className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-serif text-base font-medium text-ink">Working drafts</h3>
            </div>
            <Link to="/admin/journal" className="text-xs font-medium text-primary hover:underline">
              Manage
            </Link>
          </div>
          <div className="divide-y divide-border">
            {postsLoading || updatesLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-4 w-full" />
                ))}
              </div>
            ) : draftItems.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-muted">
                No unpublished drafts right now.
              </div>
            ) : (
              draftItems.map((draft) => (
                <Link
                  key={draft.id}
                  to={draft.to}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-bg/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{draft.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {draft.kind} · {formatAcademicDate(draft.date)}
                    </p>
                  </div>
                  <StatusBadge status="draft" />
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Upcoming Events */}
        <section className="rounded-sm border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-serif text-base font-medium text-ink">Upcoming events</h3>
            </div>
            <Link to="/admin/updates" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-border">
            {updatesLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-4 w-full" />
                ))}
              </div>
            ) : upcomingEventsList.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-muted">
                No upcoming departmental events scheduled.
              </div>
            ) : (
              upcomingEventsList.map((eventItem) => (
                <Link
                  key={eventItem.id}
                  to={`/admin/updates?edit=${encodeURIComponent(eventItem.id)}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-bg/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{eventItem.title}</p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {formatAcademicDate(eventItem.date)}
                      {eventItem.location ? ` · ${eventItem.location}` : ''}
                    </p>
                  </div>
                  <StatusBadge status="upcoming" />
                </Link>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Two-Column Activity & Most Read */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <section className="rounded-sm border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-serif text-base font-medium text-ink">Recent activity</h3>
            </div>
            {isSuperAdmin ? (
              <Link
                to="/admin/activity"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            ) : null}
          </div>

          <div className="divide-y divide-border">
            {isSuperAdmin ? (
              logsLoading ? (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div key={idx} className="space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : auditLogs.length === 0 ? (
                <div className="px-5 py-10 text-center text-xs text-muted">
                  No administrative activity has been recorded yet.
                </div>
              ) : (
                auditLogs.map((entry) => (
                  <div key={entry.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          tone={
                            entry.action === 'delete'
                              ? 'danger'
                              : entry.action === 'password_changed' || entry.action === 'role_change'
                                ? 'accent'
                                : 'neutral'
                          }
                        >
                          {ACTION_LABELS[entry.action] ?? entry.action}
                        </Badge>
                        <span className="truncate text-xs font-medium text-ink">
                          {entry.actorEmail}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-muted">{entry.summary}</p>
                    </div>
                    <span className="shrink-0 text-[11px] tabular-nums text-muted">
                      {formatAuditTimestamp(entry.createdAt)}
                    </span>
                  </div>
                ))
              )
            ) : postsLoading || updatesLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-4 w-full" />
                ))}
              </div>
            ) : recentContentForEditors.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-muted">
                No recent department content records found.
              </div>
            ) : (
              recentContentForEditors.map((item) => (
                <Link
                  key={item.id}
                  to={item.to}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-bg/50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.kind} · {item.date}
                    </p>
                  </div>
                  <StatusBadge status={item.status} />
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Most Read */}
        <section className="rounded-sm border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
              <h3 className="font-serif text-base font-medium text-ink">Most read</h3>
            </div>
            <span className="text-[11px] text-muted">By recorded views</span>
          </div>

          <div className="divide-y divide-border">
            {postsLoading || updatesLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="flex items-center justify-between gap-4">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-4 w-12" />
                  </div>
                ))}
              </div>
            ) : mostReadItems.length === 0 ? (
              <div className="px-5 py-10 text-center text-xs text-muted">
                No published journal articles or updates available yet.
              </div>
            ) : (
              mostReadItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge tone={item.kind === 'Journal' ? 'primary' : 'neutral'}>
                        {item.kind}
                      </Badge>
                      <Link
                        to={item.href}
                        className="inline-flex min-w-0 items-center gap-1 truncate text-sm font-medium text-ink transition-colors hover:text-primary"
                      >
                        <span className="truncate">{item.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted">
                    {item.views.toLocaleString()} views
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
