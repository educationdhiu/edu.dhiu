import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Clock,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  Button,
  ButtonLink,
  Card,
  Container,
  MediaFrame,
  ShareButtons,
  Skeleton,
} from '../components/ui';
import { useDocumentHead, usePublicSiteSettings, useUpdateBySlug, useUpdates } from '../hooks';
import { downloadEventIcs } from '../lib/calendar';
import {
  formatAcademicDate,
  getDayMonthParts,
  getTodayIsoDate,
  sanitizeRichHtml,
  sanitizeUrl,
  stripDepartmentPublicHtml,
  stripDepartmentPublicText,
  stripHtmlToText,
} from '../lib/format';
import { incrementUpdateViewOnce } from '../services';

export function UpdateDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: settings } = usePublicSiteSettings();
  const { data: update, loading, error, isFromFirestore } = useUpdateBySlug(slug);
  const { data: allUpdates } = useUpdates();

  const todayIso = getTodayIsoDate();
  const isEvent = update?.kind === 'event';
  const isUpcoming = Boolean(update && isEvent && update.date >= todayIso);
  const cleanTitle = update ? stripDepartmentPublicText(update.title) : '';
  const cleanLocation = update?.location ? stripDepartmentPublicText(update.location) : '';
  const plainSummary = update
    ? stripDepartmentPublicText(
        update.shortDescription?.trim() || stripHtmlToText(update.description),
      ).slice(0, 180)
    : undefined;

  useDocumentHead({
    title: update ? cleanTitle : loading ? 'Loading Notice' : 'Notice Not Found',
    description: plainSummary,
    settings,
    noIndex: !loading && !update,
    event:
      update && isEvent
        ? {
            name: cleanTitle,
            startDate: update.date,
            endDate: update.endDate || undefined,
            locationName: cleanLocation || undefined,
            description: plainSummary,
          }
        : undefined,
    breadcrumbs: update
      ? [
          { name: 'Home', path: '/' },
          { name: 'News & Events', path: '/updates' },
          { name: cleanTitle, path: `/updates/${update.slug}` },
        ]
      : undefined,
  });

  useEffect(() => {
    if (update && isFromFirestore && update.status === 'published') {
      void incrementUpdateViewOnce(update.id);
    }
  }, [update?.id, update?.status, isFromFirestore]);

  const sanitizedBody = useMemo(
    () => (update ? stripDepartmentPublicHtml(sanitizeRichHtml(update.description)) : ''),
    [update],
  );

  const relatedUpdates = useMemo(() => {
    if (!update) return [];
    return allUpdates
      .filter((item) => item.status === 'published' && item.id !== update.id)
      .sort((a, b) => {
        const aSameKind = a.kind === update.kind ? 1 : 0;
        const bSameKind = b.kind === update.kind ? 1 : 0;
        if (aSameKind !== bSameKind) return bSameKind - aSameKind;
        return b.date.localeCompare(a.date);
      })
      .slice(0, 3);
  }, [allUpdates, update]);

  if (loading) {
    return (
      <div className="bg-bg py-12 sm:py-16">
        <Container>
          <Skeleton className="h-3 w-48" />
          <Skeleton className="mt-6 h-10 w-3/4" />
          <Skeleton className="mt-4 h-4 w-64" />
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-56 w-full" />
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-bg py-16">
        <Container className="max-w-2xl">
          <div className="rounded-sm border border-danger/30 bg-surface p-8 text-center">
            <h1 className="font-serif text-2xl font-medium text-ink">Unable to load notice</h1>
            <p className="mt-2 text-sm text-muted">
              A connection error occurred while retrieving this academic notice.
            </p>
            <div className="mt-6">
              <ButtonLink to="/updates" variant="outline" size="sm">
                Back to News & Events
              </ButtonLink>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (!update) {
    return (
      <div className="bg-bg py-20 sm:py-28">
        <Container className="max-w-xl text-center">
          <p className="font-sans text-xs font-medium tracking-[0.14em] uppercase text-accent-text">
            404 · Notice Unavailable
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Notice or event not found
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            The requested academic update may have been moved, unpublished, or the address may be
            incorrect.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <ButtonLink to="/updates" variant="primary">
              Browse News & Events
            </ButtonLink>
            <ButtonLink to="/" variant="outline">
              Return Home
            </ButtonLink>
          </div>
        </Container>
      </div>
    );
  }

  const externalLinkHref = update.link?.trim() || '';
  const isMailtoLink = externalLinkHref.startsWith('mailto:');
  const hasSafeExternalLink =
    externalLinkHref.startsWith('https://') ||
    externalLinkHref.startsWith('http://') ||
    isMailtoLink;

  return (
    <div className="bg-bg">
      {/* Header */}
      <section className="border-b border-border bg-surface py-10 sm:py-14">
        <Container>
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'News & Events', to: '/updates' },
              { label: cleanTitle },
            ]}
          />

          <div className="mt-6 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={isEvent ? 'primary' : 'neutral'}>
                {isEvent ? 'Event' : 'Announcement'}
              </Badge>
              {isEvent ? (
                <Badge tone={isUpcoming ? 'success' : 'neutral'}>
                  {isUpcoming ? 'Upcoming' : 'Past event'}
                </Badge>
              ) : update.officialNotice ? (
                <Badge tone="accent">Official notice</Badge>
              ) : null}
            </div>

            <h1 className="mt-4 font-serif text-3xl font-medium leading-[1.16] tracking-[-0.015em] text-ink sm:text-4xl">
              {cleanTitle}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-accent-text" aria-hidden="true" />
                <time dateTime={update.date}>
                  {formatAcademicDate(update.date)}
                  {update.endDate && update.endDate !== update.date
                    ? ` – ${formatAcademicDate(update.endDate)}`
                    : ''}
                </time>
              </span>
              {isEvent && update.time ? (
                <span className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  <span>{update.time}</span>
                </span>
              ) : null}
              {cleanLocation ? (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-accent-text" aria-hidden="true" />
                  <span>{cleanLocation}</span>
                </span>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      {/* Main Content + Sidebar */}
      <section className="py-10 sm:py-14">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Body */}
            <article className="lg:col-span-8">
              <div className="rounded-2xl border border-border bg-surface p-6 shadow-[var(--shadow-subtle)] sm:p-10">
                {sanitizeUrl(update.coverImage, {
                  allowRelative: true,
                  allowMailto: false,
                  allowHash: false,
                }) ? (
                  <div className="mb-8">
                    <MediaFrame
                      src={update.coverImage}
                      alt={stripDepartmentPublicText(update.coverAlt || cleanTitle)}
                      fallbackLabel={cleanTitle}
                      aspectClassName="aspect-[16/9]"
                      priority
                    />
                  </div>
                ) : null}

                <div
                  className="scholarly-prose"
                  dangerouslySetInnerHTML={{ __html: sanitizedBody }}
                />

                <div className="mt-10 flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <ShareButtons title={cleanTitle} summary={plainSummary} />
                  <Link
                    to="/updates"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text transition-colors hover:text-primary"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>All news and events</span>
                  </Link>
                </div>
              </div>
            </article>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              {isEvent ? (
                <div className="sticky top-24 rounded-sm border border-border bg-surface p-6 shadow-xs">
                  <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                    Event Schedule
                  </p>
                  <h2 className="mt-1.5 font-serif text-xl font-medium text-ink">
                    Attendance Details
                  </h2>

                  <dl className="mt-5 space-y-4 border-t border-border pt-5 text-sm">
                    <div className="flex items-start gap-3">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                      <div>
                        <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                          Date
                        </dt>
                        <dd className="mt-0.5 font-medium text-ink">
                          {formatAcademicDate(update.date)}
                          {update.endDate && update.endDate !== update.date
                            ? ` – ${formatAcademicDate(update.endDate)}`
                            : ''}
                        </dd>
                      </div>
                    </div>

                    {update.time ? (
                      <div className="flex items-start gap-3">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                        <div>
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Time
                          </dt>
                          <dd className="mt-0.5 text-ink">{update.time}</dd>
                        </div>
                      </div>
                    ) : null}

                    {cleanLocation ? (
                      <div className="flex items-start gap-3">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                        <div>
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Venue
                          </dt>
                          <dd className="mt-0.5 text-ink">{cleanLocation}</dd>
                        </div>
                      </div>
                    ) : null}
                  </dl>

                  <div className="mt-6 flex flex-col gap-2.5 border-t border-border pt-5">
                    {hasSafeExternalLink ? (
                      <a
                        href={externalLinkHref}
                        target={isMailtoLink ? undefined : '_blank'}
                        rel={isMailtoLink ? undefined : 'noopener noreferrer'}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                      >
                        <span>{isMailtoLink ? 'Contact Organiser' : 'Registration & Details'}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : null}

                    <Button
                      variant={hasSafeExternalLink ? 'outline' : 'primary'}
                      className="w-full"
                      onClick={() => downloadEventIcs(update, settings.departmentName)}
                    >
                      <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                      <span>Add to calendar (.ics)</span>
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="sticky top-24 rounded-sm border border-border bg-surface p-6 shadow-xs">
                  <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                    Notice Details
                  </p>
                  <dl className="mt-4 space-y-4 border-t border-border pt-4 text-sm">
                    <div>
                      <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                        Published Date
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink">
                        {formatAcademicDate(update.date)}
                      </dd>
                    </div>
                    {cleanLocation ? (
                      <div>
                        <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                          Issuing Office
                        </dt>
                        <dd className="mt-0.5 text-ink">{cleanLocation}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {hasSafeExternalLink ? (
                    <div className="mt-6 border-t border-border pt-5">
                      <a
                        href={externalLinkHref}
                        target={isMailtoLink ? undefined : '_blank'}
                        rel={isMailtoLink ? undefined : 'noopener noreferrer'}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-hover"
                      >
                        <span>{isMailtoLink ? 'Write to Editorial Office' : 'Related Link'}</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  ) : null}
                </div>
              )}
            </aside>
          </div>
        </Container>
      </section>

      {/* More Updates */}
      {relatedUpdates.length > 0 ? (
        <section className="border-t border-border bg-surface py-12 sm:py-16">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                  Academic Calendar
                </p>
                <h2 className="mt-1.5 font-serif text-2xl font-medium text-ink">More updates</h2>
              </div>
              <Link
                to="/updates"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-accent-text"
              >
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
              {relatedUpdates.map((item) => {
                const { day, month, year } = getDayMonthParts(item.date);
                return (
                  <Card key={item.id} interactive className="flex h-full flex-col justify-between">
                    <Link to={`/updates/${item.slug}`} className="group block">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone={item.kind === 'event' ? 'primary' : 'neutral'}>
                          {item.kind === 'event' ? 'Event' : 'Announcement'}
                        </Badge>
                        <span className="text-xs tabular-nums text-muted">
                          {day} {month} {year}
                        </span>
                      </div>

                      <h3 className="mt-3 font-serif text-lg font-medium leading-snug text-ink transition-colors group-hover:text-primary">
                        {stripDepartmentPublicText(item.title)}
                      </h3>

                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                        {stripDepartmentPublicText(stripHtmlToText(item.description))}
                      </p>
                    </Link>

                    <div className="mt-5 border-t border-border pt-3.5">
                      <Link
                        to={`/updates/${item.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-accent-text"
                      >
                        <span>Read details</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          </Container>
        </section>
      ) : null}
    </div>
  );
}

export default UpdateDetailPage;
