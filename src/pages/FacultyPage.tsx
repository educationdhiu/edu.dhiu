import { ArrowRight, Search, Users, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardSkeleton,
  Container,
  FacultyPortrait,
  HighlightText,
  ThemeEyebrow,
} from '../components/ui';
import {
  useDocumentHead,
  useFaculty,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';
import { stripDepartmentPublicText } from '../lib/format';
import { formatQualificationsSummary } from '../services/faculty';

export function FacultyPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page } = usePageContent('faculty');
  const { data: faculty, loading, error } = useFaculty();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInterest, setSelectedInterest] = useState<string>(
    () => searchParams.get('interest') ?? '',
  );

  useEffect(() => {
    setSelectedInterest(searchParams.get('interest') ?? '');
  }, [searchParams]);

  const pageTitle = page.title || home.facultySection.heading;
  const pageEyebrow = page.eyebrow || home.facultySection.eyebrow;
  const pageIntro = page.subtitle || home.facultySection.intro;

  useDocumentHead({
    title: pageTitle || 'Faculty & Scholars',
    description: page.seoDescription || pageIntro,
    settings,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Faculty', path: '/faculty' },
    ],
  });

  const visibleFaculty = useMemo(
    () =>
      faculty
        .filter((member) => member.visible)
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
    [faculty],
  );

  const interestOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const member of visibleFaculty) {
      for (const interest of member.researchInterests) {
        const clean = interest.trim();
        if (clean) {
          map.set(clean, (map.get(clean) ?? 0) + 1);
        }
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([interest, count]) => ({ interest, count }));
  }, [visibleFaculty]);

  const filteredFaculty = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visibleFaculty.filter((member) => {
      if (
        selectedInterest &&
        !member.researchInterests.some(
          (interest) => interest.toLowerCase() === selectedInterest.toLowerCase(),
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        member.name.toLowerCase().includes(q) ||
        member.designation.toLowerCase().includes(q) ||
        member.departmentRole.toLowerCase().includes(q) ||
        member.researchInterests.some((interest) => interest.toLowerCase().includes(q)) ||
        member.teachingAreas.some((area) => area.toLowerCase().includes(q))
      );
    });
  }, [visibleFaculty, searchQuery, selectedInterest]);

  const handleInterestSelect = (interest: string) => {
    const nextValue = selectedInterest === interest ? '' : interest;
    setSelectedInterest(nextValue);
    const nextParams = new URLSearchParams(searchParams);
    if (nextValue) {
      nextParams.set('interest', nextValue);
    } else {
      nextParams.delete('interest');
    }
    setSearchParams(nextParams, { replace: true });
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedInterest('');
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters = Boolean(searchQuery.trim() || selectedInterest);

  return (
    <div className="bg-bg">
      {/* Page Header */}
      <section className="border-b border-border bg-surface py-12 sm:py-16">
        <Container>
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Faculty' },
            ]}
          />

          <div className="mt-6 max-w-3xl">
            {pageEyebrow ? <ThemeEyebrow label={pageEyebrow} /> : null}
            <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.14] tracking-[-0.02em] text-primary sm:text-4xl lg:text-[2.75rem]">
              <HighlightText
                text={pageTitle}
                highlightedWords={home.facultySection.highlightedWords}
                highlightClassName="italic text-accent-text"
              />
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              {pageIntro}
            </p>
          </div>
        </Container>
      </section>

      {/* Search, Interest Filter, & Faculty Grid */}
      <section className="py-10 sm:py-14">
        <Container>
          {/* Controls */}
          <div className="border-b border-border pb-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-md">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search faculty by name or research interest..."
                  aria-label="Search faculty by name or research interest"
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

              <p className="text-xs tabular-nums text-muted">
                {filteredFaculty.length}{' '}
                {filteredFaculty.length === 1 ? 'faculty member' : 'faculty members'}
              </p>
            </div>

            {interestOptions.length > 0 ? (
              <div className="mt-4">
                <p className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                  Filter by Research Interest
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleInterestSelect('')}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      !selectedInterest
                        ? 'border-primary bg-primary text-sand-soft'
                        : 'border-border bg-surface text-muted hover:border-accent/50 hover:text-primary'
                    }`}
                  >
                    All Interests
                  </button>
                  {interestOptions.map(({ interest }) => {
                    const active = selectedInterest.toLowerCase() === interest.toLowerCase();
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => handleInterestSelect(interest)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-primary bg-primary text-sand-soft'
                            : 'border-border bg-surface text-muted hover:border-accent/50 hover:text-primary'
                        }`}
                      >
                        {interest}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          {/* Content */}
          {error ? (
            <div className="mt-8 rounded-sm border border-danger/30 bg-surface p-6 text-sm text-danger">
              Unable to load the faculty directory right now. Please refresh the page shortly.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredFaculty.length === 0 ? (
            <div className="mt-10 rounded-sm border border-border bg-surface px-6 py-14 text-center">
              <Users className="mx-auto h-6 w-6 text-muted/70" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-xl font-medium text-ink">
                {hasActiveFilters
                  ? 'No faculty profiles match your filter'
                  : 'Faculty profiles coming soon'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {hasActiveFilters
                  ? 'Try clearing your search keyword or selecting another research interest.'
                  : 'Faculty profiles will appear here once published by the academic office.'}
              </p>
              {hasActiveFilters ? (
                <div className="mt-6">
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset filters
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 items-stretch gap-7 md:grid-cols-2 lg:grid-cols-3">
              {filteredFaculty.map((member) => {
                const qualificationsLine = formatQualificationsSummary(member.qualifications);

                return (
                  <Card
                    key={member.id}
                    interactive
                    className="flex h-full flex-col justify-between p-6"
                  >
                    <div>
                      <Link to={`/faculty/${member.slug}`} className="group block">
                        <FacultyPortrait
                          src={member.photo}
                          name={member.name}
                          position={member.photoPosition}
                          aspectClassName="aspect-[4/5]"
                          className="transition-transform duration-300 group-hover:scale-[1.01]"
                        />
                      </Link>

                      <div className="mt-5">
                        {member.departmentRole &&
                        member.departmentRole.toLowerCase() !==
                          member.designation.toLowerCase() ? (
                          <Badge tone="accent" className="mb-2">
                            {stripDepartmentPublicText(member.departmentRole)}
                          </Badge>
                        ) : null}

                        <p className="font-sans text-xs font-medium tracking-[0.06em] uppercase text-accent-text">
                          {stripDepartmentPublicText(member.designation)}
                        </p>

                        <h2 className="mt-1.5 font-serif text-2xl font-medium leading-snug text-ink">
                          <Link
                            to={`/faculty/${member.slug}`}
                            className="transition-colors hover:text-primary"
                          >
                            {member.name}
                          </Link>
                        </h2>

                        {qualificationsLine ? (
                          <p className="mt-1.5 text-xs leading-relaxed text-muted">
                            {stripDepartmentPublicText(qualificationsLine)}
                          </p>
                        ) : null}

                        {member.shortBio ? (
                          <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-muted">
                            {stripDepartmentPublicText(member.shortBio)}
                          </p>
                        ) : null}

                        {member.researchInterests.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-4">
                            {member.researchInterests.slice(0, 3).map((interest) => (
                              <button
                                key={interest}
                                type="button"
                                onClick={() => handleInterestSelect(interest)}
                                className="rounded-xs border border-border bg-bg px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/40 hover:text-primary"
                              >
                                {interest}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-border pt-4">
                      <Link
                        to={`/faculty/${member.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-accent-text"
                      >
                        <span>View profile</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </Container>
      </section>
    </div>
  );
}

export default FacultyPage;
