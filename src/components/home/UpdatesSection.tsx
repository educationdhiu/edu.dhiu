import { ArrowRight, Calendar, MapPin } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatAcademicDate,
  getDayMonthParts,
  getTodayIsoDate,
  sanitizeUrl,
  stripDepartmentPublicText,
  stripHtmlToText,
} from '../../lib/format';
import type { HomeContent, UpdateItem } from '../../types';
import {
  ButtonLink,
  Container,
  HighlightText,
  ListRowSkeleton,
  ScrollReveal,
  ThemeEyebrow,
} from '../ui';

interface UpdatesSectionProps {
  section: HomeContent['updatesSection'];
  updates: UpdateItem[];
  loading: boolean;
  error: Error | null;
}

type UpdatesTab = 'all' | 'events' | 'announcements';

export function UpdatesSection({ section, updates, loading, error }: UpdatesSectionProps) {
  const [activeTab, setActiveTab] = useState<UpdatesTab>('all');
  const todayIso = getTodayIsoDate();

  const publishedUpdates = useMemo(
    () => updates.filter((item) => item.status === 'published'),
    [updates],
  );

  const upcomingEvents = useMemo(
    () =>
      publishedUpdates
        .filter((item) => item.kind === 'event' && item.date >= todayIso)
        .sort(
          (a, b) =>
            Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
            a.date.localeCompare(b.date),
        ),
    [publishedUpdates, todayIso],
  );

  const announcements = useMemo(
    () =>
      publishedUpdates
        .filter((item) => item.kind === 'announcement')
        .sort(
          (a, b) =>
            Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
            b.date.localeCompare(a.date),
        ),
    [publishedUpdates],
  );

  const totalCount = upcomingEvents.length + announcements.length;

  const tabs: { id: UpdatesTab; label: string; count: number }[] = [
    { id: 'all', label: 'All Updates', count: totalCount },
    { id: 'events', label: 'Upcoming Events', count: upcomingEvents.length },
    { id: 'announcements', label: 'Announcements', count: announcements.length },
  ];

  const showEvents = activeTab === 'all' || activeTab === 'events';
  const showAnnouncements = activeTab === 'all' || activeTab === 'announcements';

  return (
    <section
      id="updates"
      aria-labelledby="updates-heading"
      className="scroll-mt-20 border-b border-border bg-bg py-16 sm:py-24"
    >
      <Container>
        <ScrollReveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {section.eyebrow ? <ThemeEyebrow label={section.eyebrow} /> : null}
              <h2
                id="updates-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.02em] text-primary sm:text-4xl"
              >
                <HighlightText
                  text={section.heading}
                  highlightedWords={section.highlightedWords}
                  highlightClassName="italic text-accent-text"
                />
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                {section.intro}
              </p>
            </div>

            <div className="shrink-0">
              <ButtonLink to="/updates" variant="secondary" size="sm">
                <span>All notices</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Filter academic updates"
            className="mt-8 flex flex-wrap items-center gap-1 rounded-full border border-border bg-surface p-1.5 sm:inline-flex"
          >
            {tabs.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                    selected
                      ? 'bg-primary text-sand-soft'
                      : 'text-muted hover:text-primary'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`tabular-nums text-[11px] ${
                      selected ? 'text-accent-light' : 'text-muted'
                    }`}
                  >
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          {error ? (
            <div className="mt-8 rounded-2xl border border-danger/30 bg-surface p-6 text-sm text-danger">
              Unable to load academic updates at the moment. Please refresh the page shortly.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-2xl border border-border bg-surface p-6">
                <ListRowSkeleton />
                <ListRowSkeleton />
              </div>
              <div className="rounded-2xl border border-border bg-surface p-6">
                <ListRowSkeleton />
                <ListRowSkeleton />
              </div>
            </div>
          ) : (
            <div
              className={`mt-10 grid grid-cols-1 gap-8 ${
                activeTab === 'all' ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
              }`}
            >
              {/* Column 1: Upcoming Events */}
              {showEvents ? (
                <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-subtle)] sm:p-8">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="font-serif text-xl font-bold text-primary">Upcoming Events</h3>
                    <span className="text-xs font-medium tabular-nums text-muted">
                      {upcomingEvents.length} scheduled
                    </span>
                  </div>

                  {upcomingEvents.length === 0 ? (
                    <div className="py-10 text-center">
                      <Calendar className="mx-auto h-5 w-5 text-muted/70" aria-hidden="true" />
                      <p className="mt-3 text-sm font-semibold text-primary">
                        No upcoming events scheduled
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Check back soon or browse the archive for past symposia and colloquia.
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {upcomingEvents.map((event) => {
                        const { day, month } = getDayMonthParts(event.date);
                        const posterUrl = sanitizeUrl(event.coverImage, {
                          allowRelative: true,
                          allowMailto: false,
                          allowHash: false,
                        });
                        return (
                          <li key={event.id} className="py-5 first:pt-5 last:pb-1">
                            <Link
                              to={`/updates/${event.slug}`}
                              className="group flex items-start gap-4"
                            >
                              <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-primary py-2.5 text-center">
                                <span className="font-serif text-xl font-bold leading-none tabular-nums text-sand-soft">
                                  {day}
                                </span>
                                <span className="mt-1 font-sans text-[10px] font-bold tracking-[0.08em] text-accent-light">
                                  {month}
                                </span>
                              </div>

                              <div className="min-w-0 flex-1">
                                <h4 className="font-serif text-lg font-bold leading-snug text-ink transition-colors group-hover:text-accent-text">
                                  {stripDepartmentPublicText(event.title)}
                                </h4>
                                {event.location ? (
                                  <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
                                    <MapPin className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
                                    <span className="truncate">{stripDepartmentPublicText(event.location)}</span>
                                  </p>
                                ) : null}
                                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                                  {stripDepartmentPublicText(
                                    event.shortDescription || stripHtmlToText(event.description),
                                  )}
                                </p>
                              </div>

                              {posterUrl ? (
                                <img
                                  src={posterUrl}
                                  alt={stripDepartmentPublicText(event.coverAlt || event.title)}
                                  loading="lazy"
                                  className="hidden h-16 w-16 shrink-0 rounded-xl border border-border object-cover sm:block"
                                />
                              ) : null}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              ) : null}

              {/* Column 2: Academic Announcements */}
              {showAnnouncements ? (
                <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-subtle)] sm:p-8">
                  <div className="flex items-center justify-between border-b border-border pb-4">
                    <h3 className="font-serif text-xl font-bold text-primary">
                      Academic Announcements
                    </h3>
                    <span className="text-xs font-medium tabular-nums text-muted">
                      {announcements.length} active
                    </span>
                  </div>

                  {announcements.length === 0 ? (
                    <div className="py-10 text-center">
                      <p className="text-sm font-semibold text-primary">
                        No announcements published yet
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Official academic circulars and calls for papers will appear here.
                      </p>
                    </div>
                  ) : (
                    <ol className="divide-y divide-border">
                      {announcements.map((item, idx) => (
                        <li key={item.id} className="py-5 first:pt-5 last:pb-1">
                          <Link
                            to={`/updates/${item.slug}`}
                            className="group flex items-start gap-4 transition-transform duration-200 hover:translate-x-0.5"
                          >
                            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-xs font-bold tabular-nums text-primary">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0 flex-1">
                              <time
                                dateTime={item.date}
                                className="block text-xs font-medium tabular-nums text-muted"
                              >
                                {formatAcademicDate(item.date)}
                              </time>
                              <h4 className="mt-1 font-serif text-lg font-bold leading-snug text-ink transition-colors group-hover:text-accent-text">
                                {stripDepartmentPublicText(item.title)}
                              </h4>
                              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                                {stripDepartmentPublicText(
                                  item.shortDescription || stripHtmlToText(item.description),
                                )}
                              </p>
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ) : null}
            </div>
          )}
        </ScrollReveal>
      </Container>
    </section>
  );
}
