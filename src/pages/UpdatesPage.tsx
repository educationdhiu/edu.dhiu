import {
  ArrowRight,
  Bell,
  Calendar,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  Container,
  HighlightText,
  ListRowSkeleton,
  ThemeEyebrow,
} from '../components/ui';
import {
  useDocumentHead,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
  useUpdates,
} from '../hooks';
import {
  formatAcademicDate,
  getDayMonthParts,
  getTodayIsoDate,
  sanitizeUrl,
  stripDepartmentPublicText,
  stripHtmlToText,
} from '../lib/format';
import type { UpdateItem } from '../types';

type UpdatesFilterTab = 'all' | 'upcoming' | 'past' | 'announcements';
type UpdatesSort = 'newest' | 'oldest' | 'soonest';

const PAGE_SIZE = 12;

function isUpcomingEvent(item: UpdateItem, todayIso: string): boolean {
  return item.kind === 'event' && item.date >= todayIso;
}

function isPastEvent(item: UpdateItem, todayIso: string): boolean {
  return item.kind === 'event' && item.date < todayIso;
}

export function UpdatesPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page } = usePageContent('updates');
  const { data: updates, loading, error } = useUpdates();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = ((): UpdatesFilterTab => {
    const raw = searchParams.get('tab');
    if (raw === 'upcoming' || raw === 'past' || raw === 'announcements') return raw;
    return 'all';
  })();

  const [activeTab, setActiveTab] = useState<UpdatesFilterTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<UpdatesSort>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const todayIso = getTodayIsoDate();
  const pageTitle = page.title || home.updatesSection.heading;
  const pageEyebrow = page.eyebrow || home.updatesSection.eyebrow;
  const pageIntro = page.subtitle || home.updatesSection.intro;

  useDocumentHead({
    title: pageTitle || 'News & Events',
    description: page.seoDescription || pageIntro,
    settings,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'News & Events', path: '/updates' },
    ],
  });

  const publishedUpdates = useMemo(
    () => updates.filter((item) => item.status === 'published'),
    [updates],
  );

  const counts = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    let announcements = 0;
    for (const item of publishedUpdates) {
      if (item.kind === 'announcement') {
        announcements += 1;
      } else if (item.date >= todayIso) {
        upcoming += 1;
      } else {
        past += 1;
      }
    }
    return {
      all: publishedUpdates.length,
      upcoming,
      past,
      announcements,
    };
  }, [publishedUpdates, todayIso]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const byTab = publishedUpdates.filter((item) => {
      if (activeTab === 'upcoming') return isUpcomingEvent(item, todayIso);
      if (activeTab === 'past') return isPastEvent(item, todayIso);
      if (activeTab === 'announcements') return item.kind === 'announcement';
      return true;
    });

    const bySearch = q
      ? byTab.filter((item) => {
          const plainDesc = stripHtmlToText(item.description).toLowerCase();
          return (
            item.title.toLowerCase().includes(q) ||
            plainDesc.includes(q) ||
            item.location.toLowerCase().includes(q)
          );
        })
      : byTab;

    return [...bySearch].sort((a, b) => {
      const pinnedDiff = Number(Boolean(b.pinned)) - Number(Boolean(a.pinned));
      if (pinnedDiff !== 0) return pinnedDiff;
      if (sortBy === 'oldest') {
        return a.date.localeCompare(b.date);
      }
      if (sortBy === 'soonest') {
        const aUpcoming = isUpcomingEvent(a, todayIso);
        const bUpcoming = isUpcomingEvent(b, todayIso);
        if (aUpcoming && !bUpcoming) return -1;
        if (!aUpcoming && bUpcoming) return 1;
        if (aUpcoming && bUpcoming) return a.date.localeCompare(b.date);
        return b.date.localeCompare(a.date);
      }
      return b.date.localeCompare(a.date);
    });
  }, [publishedUpdates, activeTab, searchQuery, sortBy, todayIso]);

  const displayedItems = filteredAndSorted.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredAndSorted.length - displayedItems.length);

  const handleTabChange = (tab: UpdatesFilterTab) => {
    setActiveTab(tab);
    setVisibleCount(PAGE_SIZE);
    if (tab === 'upcoming') {
      setSortBy('soonest');
    } else if (sortBy === 'soonest' && tab !== 'all') {
      setSortBy('newest');
    }
    if (tab === 'all') {
      searchParams.delete('tab');
    } else {
      searchParams.set('tab', tab);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const tabs: { id: UpdatesFilterTab; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'upcoming', label: 'Upcoming Events', count: counts.upcoming },
    { id: 'past', label: 'Past Events', count: counts.past },
    { id: 'announcements', label: 'Announcements', count: counts.announcements },
  ];

  const emptyStateCopy: Record<UpdatesFilterTab, { title: string; body: string }> = {
    all: {
      title: 'No notices or events match your query',
      body: 'Try broadening your search terms or clearing active filters.',
    },
    upcoming: {
      title: 'No upcoming events scheduled',
      body: 'New colloquia, workshops, and symposia will appear here as soon as dates are announced.',
    },
    past: {
      title: 'No past events recorded',
      body: 'Completed academic lectures and symposia will be archived here.',
    },
    announcements: {
      title: 'No academic announcements found',
      body: 'Official notices, calls for manuscripts, and academic schedules will appear here.',
    },
  };

  return (
    <div className="bg-bg">
      {/* Page Header */}
      <section className="border-b border-border bg-surface py-12 sm:py-16">
        <Container>
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'News & Events' },
            ]}
          />

          <div className="mt-6 max-w-3xl">
            {pageEyebrow ? <ThemeEyebrow label={pageEyebrow} /> : null}
            <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.14] tracking-[-0.02em] text-primary sm:text-4xl lg:text-[2.75rem]">
              <HighlightText
                text={pageTitle}
                highlightedWords={home.updatesSection.highlightedWords}
                highlightClassName="italic text-accent-text"
              />
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              {pageIntro}
            </p>
          </div>
        </Container>
      </section>

      {/* Controls & Listing */}
      <section className="py-10 sm:py-14">
        <Container>
          {/* Tabs, Search, Sort */}
          <div className="flex flex-col gap-4 border-b border-border pb-6">
            <div
              role="tablist"
              aria-label="Filter news and events"
              className="flex flex-wrap items-center gap-1 rounded-full border border-border bg-surface p-1.5 self-start"
            >
              {tabs.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleTabChange(tab.id)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                      selected ? 'bg-primary text-sand-soft' : 'text-muted hover:text-primary'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        selected ? 'text-white/80' : 'text-muted'
                      }`}
                    >
                      ({tab.count})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {/* Search input */}
              <div className="relative w-full sm:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  placeholder="Search notices, events, or venues..."
                  aria-label="Search updates by title or description"
                  className="w-full rounded-sm border border-border bg-surface py-2.5 pl-9 pr-9 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-xs p-1 text-muted hover:text-ink"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>

              {/* Sort select & Result count */}
              <div className="flex items-center justify-between gap-4 sm:justify-end">
                <span className="text-xs tabular-nums text-muted">
                  {filteredAndSorted.length}{' '}
                  {filteredAndSorted.length === 1 ? 'item' : 'items'}
                </span>
                <div className="flex items-center gap-2">
                  <label htmlFor="updates-sort" className="text-xs font-medium text-muted">
                    Sort
                  </label>
                  <select
                    id="updates-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as UpdatesSort)}
                    className="rounded-sm border border-border bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                    <option value="soonest">Soonest event first</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Content Area */}
          {error ? (
            <div className="mt-8 rounded-sm border border-danger/30 bg-surface p-6 text-sm text-danger">
              Unable to load academic updates at this time. Please refresh the page shortly.
            </div>
          ) : loading ? (
            <div className="mt-8 rounded-sm border border-border bg-surface p-6">
              <ListRowSkeleton />
              <ListRowSkeleton />
              <ListRowSkeleton />
              <ListRowSkeleton />
            </div>
          ) : displayedItems.length === 0 ? (
            <div className="mt-10 rounded-sm border border-border bg-surface px-6 py-14 text-center">
              <Calendar className="mx-auto h-6 w-6 text-muted/70" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-xl font-medium text-ink">
                {searchQuery ? 'No matching updates found' : emptyStateCopy[activeTab].title}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {searchQuery
                  ? `No published notices or events matched "${searchQuery}".`
                  : emptyStateCopy[activeTab].body}
              </p>
              {searchQuery || activeTab !== 'all' ? (
                <div className="mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      handleTabChange('all');
                    }}
                  >
                    View all updates
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <div className="mt-8 space-y-4">
                {displayedItems.map((item) => {
                  const cleanTitle = stripDepartmentPublicText(item.title);
                  const cleanLocation = stripDepartmentPublicText(item.location);
                  const plainSummary = stripDepartmentPublicText(
                    item.shortDescription?.trim() || stripHtmlToText(item.description),
                  );

                  if (item.kind === 'event') {
                    const { day, month, year } = getDayMonthParts(item.date);
                    const upcoming = item.date >= todayIso;
                    const posterUrl = sanitizeUrl(item.coverImage, {
                      allowRelative: true,
                      allowMailto: false,
                      allowHash: false,
                    });

                    return (
                      <Card key={item.id} interactive className="p-5 sm:p-6">
                        <Link
                          to={`/updates/${item.slug}`}
                          className="group flex flex-col gap-5 sm:flex-row sm:items-start"
                        >
                          {/* Date Block */}
                          <div className="flex shrink-0 items-center gap-3 sm:w-20 sm:flex-col sm:gap-0 rounded-xl bg-primary px-3.5 py-3 text-center">
                            <span className="font-serif text-2xl font-bold leading-none tabular-nums text-sand-soft">
                              {day}
                            </span>
                            <span className="font-sans text-[11px] font-bold tracking-[0.12em] uppercase text-accent-light sm:mt-1">
                              {month}
                            </span>
                            <span className="font-sans text-[11px] tabular-nums text-sand/75 sm:mt-0.5">
                              {year}
                            </span>
                          </div>

                          {/* Details */}
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone="primary">Event</Badge>
                              <Badge tone={upcoming ? 'success' : 'neutral'}>
                                {upcoming ? 'Upcoming' : 'Past'}
                              </Badge>
                              {item.pinned ? <Badge tone="accent">Pinned</Badge> : null}
                            </div>

                            <h2 className="mt-2.5 font-serif text-xl font-bold leading-snug text-primary transition-colors group-hover:text-accent-text sm:text-[1.35rem]">
                              {cleanTitle}
                            </h2>

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted">
                              {item.time ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <Clock className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                                  <span>{item.time}</span>
                                </span>
                              ) : null}
                              {cleanLocation ? (
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                                  <span>{cleanLocation}</span>
                                </span>
                              ) : null}
                            </div>

                            {plainSummary ? (
                              <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
                                {plainSummary}
                              </p>
                            ) : null}

                            <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text transition-colors group-hover:text-primary">
                              <span>Event details</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </div>

                          {posterUrl ? (
                            <img
                              src={posterUrl}
                              alt={stripDepartmentPublicText(item.coverAlt || cleanTitle)}
                              loading="lazy"
                              className="h-28 w-full shrink-0 rounded-xl border border-border object-cover sm:h-24 sm:w-24"
                            />
                          ) : null}
                        </Link>
                      </Card>
                    );
                  }

                  // Announcement card
                  return (
                    <Card key={item.id} interactive className="p-5 sm:p-6">
                      <Link to={`/updates/${item.slug}`} className="group block">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">Announcement</Badge>
                            {item.officialNotice ? (
                              <Badge tone="accent">Official notice</Badge>
                            ) : null}
                            {item.pinned ? <Badge tone="primary">Pinned</Badge> : null}
                          </div>
                          <time
                            dateTime={item.date}
                            className="inline-flex items-center gap-1.5 text-xs tabular-nums text-muted"
                          >
                            <Bell className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                            <span>{formatAcademicDate(item.date)}</span>
                          </time>
                        </div>

                        <h2 className="mt-3 font-serif text-xl font-medium leading-snug text-ink transition-colors group-hover:text-primary sm:text-[1.35rem]">
                          {cleanTitle}
                        </h2>

                        {plainSummary ? (
                          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-muted">
                            {plainSummary}
                          </p>
                        ) : null}

                        <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors group-hover:text-accent-text">
                          <span>Read notice</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </Link>
                    </Card>
                  );
                })}
              </div>

              {remainingCount > 0 ? (
                <div className="mt-10 flex flex-col items-center gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Load more ({remainingCount} remaining)
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </Container>
      </section>
    </div>
  );
}

export default UpdatesPage;
