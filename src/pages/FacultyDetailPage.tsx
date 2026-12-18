import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Clock,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  ButtonLink,
  Container,
  FacultyPortrait,
  Skeleton,
} from '../components/ui';
import {
  useDocumentHead,
  useFaculty,
  useFacultyBySlug,
  usePosts,
  usePublicSiteSettings,
} from '../hooks';
import {
  calculateReadingTimeMinutes,
  capitalizeLabel,
  formatAcademicDate,
  sanitizeRichHtml,
  stripDepartmentPublicHtml,
  stripDepartmentPublicText,
  stripHtmlToText,
} from '../lib/format';
import { formatQualificationsSummary } from '../services/faculty';

function isSafeExternalUrl(url: string): boolean {
  const trimmed = url.trim();
  return trimmed.startsWith('https://') || trimmed.startsWith('http://');
}

export function FacultyDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: settings } = usePublicSiteSettings();
  const { data: member, loading, error } = useFacultyBySlug(slug);
  const { data: allFaculty } = useFaculty();
  const { data: allPosts } = usePosts();

  const visibleFaculty = useMemo(
    () =>
      allFaculty
        .filter((f) => f.visible)
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
    [allFaculty],
  );

  const { prevMember, nextMember } = useMemo(() => {
    if (!member || visibleFaculty.length <= 1) {
      return { prevMember: null, nextMember: null };
    }
    const idx = visibleFaculty.findIndex((f) => f.id === member.id);
    if (idx === -1) return { prevMember: null, nextMember: null };
    return {
      prevMember: idx > 0 ? visibleFaculty[idx - 1] : null,
      nextMember: idx < visibleFaculty.length - 1 ? visibleFaculty[idx + 1] : null,
    };
  }, [member, visibleFaculty]);

  // Automatically find published journal posts authored by this faculty member
  const authoredPosts = useMemo(() => {
    if (!member) return [];
    const nameLower = member.name.trim().toLowerCase();
    return allPosts
      .filter(
        (post) =>
          post.status === 'published' &&
          (post.author.trim().toLowerCase() === nameLower ||
            post.author.trim().toLowerCase().includes(nameLower)),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [allPosts, member]);

  const sanitizedBio = useMemo(
    () =>
      member && stripHtmlToText(member.biography)
        ? stripDepartmentPublicHtml(sanitizeRichHtml(member.biography))
        : '',
    [member],
  );

  const qualificationsSummary = useMemo(
    () => (member ? stripDepartmentPublicText(formatQualificationsSummary(member.qualifications)) : ''),
    [member],
  );

  const safeLinks = useMemo(
    () => (member ? member.links.filter((link) => isSafeExternalUrl(link.url)) : []),
    [member],
  );

  const cleanDesignation = member ? stripDepartmentPublicText(member.designation) : '';
  const cleanRole = member?.departmentRole ? stripDepartmentPublicText(member.departmentRole) : '';
  const cleanShortBio = member?.shortBio ? stripDepartmentPublicText(member.shortBio) : '';

  const metaDescription = member
    ? cleanShortBio || stripDepartmentPublicText(stripHtmlToText(member.biography)).slice(0, 160)
    : undefined;

  useDocumentHead({
    title: member ? member.name : loading ? 'Loading Profile' : 'Profile Not Found',
    description: metaDescription,
    settings,
    ogType: member ? 'profile' : 'website',
    ogImage: member?.photo || undefined,
    noIndex: !loading && !member,
    person: member
      ? {
          name: member.name,
          jobTitle: cleanDesignation,
          description: metaDescription,
          email: member.email || undefined,
          telephone: member.phone || undefined,
          image: member.photo || undefined,
          sameAs: safeLinks.map((l) => l.url),
          knowsAbout: member.researchInterests,
        }
      : undefined,
    breadcrumbs: member
      ? [
          { name: 'Home', path: '/' },
          { name: 'Faculty', path: '/faculty' },
          { name: member.name, path: `/faculty/${member.slug}` },
        ]
      : undefined,
  });

  if (loading) {
    return (
      <div className="bg-bg py-12 sm:py-16">
        <Container>
          <Skeleton className="h-3 w-48" />
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-12">
            <div className="md:col-span-4 lg:col-span-3">
              <Skeleton className="aspect-[4/5] w-full" />
            </div>
            <div className="space-y-4 md:col-span-8 lg:col-span-9">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-10 w-2/3" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="mt-6 h-28 w-full" />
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
            <h1 className="font-serif text-2xl font-medium text-ink">Unable to load profile</h1>
            <p className="mt-2 text-sm text-muted">
              A connection error occurred while retrieving this faculty profile.
            </p>
            <div className="mt-6">
              <ButtonLink to="/faculty" variant="outline" size="sm">
                Back to Faculty
              </ButtonLink>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (!member) {
    return (
      <div className="bg-bg py-20 sm:py-28">
        <Container className="max-w-xl text-center">
          <p className="font-sans text-xs font-medium tracking-[0.14em] uppercase text-accent-text">
            404 · Profile Unavailable
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Faculty profile not found
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            The requested faculty profile does not exist or is currently unavailable on the public
            directory.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <ButtonLink to="/faculty" variant="primary">
              Browse Faculty Directory
            </ButtonLink>
            <ButtonLink to="/" variant="outline">
              Return Home
            </ButtonLink>
          </div>
        </Container>
      </div>
    );
  }

  const hasSidebarContent = Boolean(
    member.officeHours || member.email || member.phone || safeLinks.length > 0 || settings.address,
  );

  return (
    <div className="bg-bg">
      {/* Refined Profile Header */}
      <section className="border-b border-border bg-surface py-10 sm:py-14">
        <Container>
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Faculty', to: '/faculty' },
              { label: member.name },
            ]}
          />

          <div className="mt-8 grid grid-cols-1 items-start gap-8 md:grid-cols-12 lg:gap-12">
            {/* Large 4:5 Portrait */}
            <div className="mx-auto w-full max-w-[280px] md:mx-0 md:max-w-none md:col-span-4 lg:col-span-3">
              <FacultyPortrait
                src={member.photo}
                name={member.name}
                position={member.photoPosition}
                aspectClassName="aspect-[4/5]"
                size="lg"
                priority
              />
            </div>

            {/* Identity, Qualifications, Contact, External Links */}
            <div className="md:col-span-8 lg:col-span-9">
              {cleanRole && cleanRole.toLowerCase() !== cleanDesignation.toLowerCase() ? (
                <Badge tone="accent" className="mb-3">
                  {cleanRole}
                </Badge>
              ) : null}

              <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                {cleanDesignation}
              </p>

              <h1 className="mt-2 font-serif text-3xl font-medium leading-[1.14] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.65rem]">
                {member.name}
              </h1>

              {qualificationsSummary ? (
                <p className="mt-3 flex items-start gap-2 text-sm text-muted sm:text-base">
                  <GraduationCap
                    className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                    aria-hidden="true"
                  />
                  <span>{qualificationsSummary}</span>
                </p>
              ) : null}

              {cleanShortBio ? (
                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink/85 sm:text-[15px]">
                  {cleanShortBio}
                </p>
              ) : null}

              {/* Contact Buttons & External Academic Links */}
              {member.email || member.phone || safeLinks.length > 0 ? (
                <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-border pt-6">
                  {member.email ? (
                    <a
                      href={`mailto:${member.email}`}
                      className="inline-flex items-center gap-2 rounded-sm bg-primary px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-primary-hover"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Email</span>
                    </a>
                  ) : null}

                  {member.phone ? (
                    <a
                      href={`tel:${member.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-2 rounded-sm border border-border bg-bg px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Phone className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                      <span>{member.phone}</span>
                    </a>
                  ) : null}

                  {safeLinks.map((ext) => (
                    <a
                      key={`${ext.label}-${ext.url}`}
                      href={ext.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-surface px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                    >
                      <span>{ext.label}</span>
                      <ExternalLink className="h-3 w-3 text-accent-text" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </Container>
      </section>

      {/* Profile Sections + Sticky Sidebar */}
      <section className="py-10 sm:py-14">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Main Scholarly Content Column */}
            <div className="space-y-10 lg:col-span-8">
              {/* 1. Biography */}
              {sanitizedBio ? (
                <section
                  aria-labelledby="faculty-bio-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    Profile
                  </p>
                  <h2
                    id="faculty-bio-heading"
                    className="mt-1 font-serif text-2xl font-medium text-ink"
                  >
                    Biography
                  </h2>
                  <div
                    className="scholarly-prose mt-5"
                    dangerouslySetInnerHTML={{ __html: sanitizedBio }}
                  />
                </section>
              ) : null}

              {/* 2. Qualifications */}
              {member.qualifications.length > 0 ? (
                <section
                  aria-labelledby="faculty-qualifications-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    Academic Credentials
                  </p>
                  <h2
                    id="faculty-qualifications-heading"
                    className="mt-1 font-serif text-2xl font-medium text-ink"
                  >
                    Qualifications
                  </h2>

                  <ol className="mt-6 space-y-5 border-l border-border pl-6">
                    {member.qualifications.map((entry, idx) => (
                      <li
                        key={`${entry.degree}-${entry.field}-${idx}`}
                        className="relative"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-accent bg-surface"
                        />
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-serif text-lg font-medium text-ink">
                            {entry.degree}
                            {entry.field ? (
                              <span className="font-sans text-sm font-normal text-muted">
                                {' '}
                                — {entry.field}
                              </span>
                            ) : null}
                          </h3>
                          {entry.year ? (
                            <span className="text-xs font-medium tabular-nums text-accent-text">
                              {entry.year}
                            </span>
                          ) : null}
                        </div>
                        {entry.institution ? (
                          <p className="mt-1 text-sm text-muted">{entry.institution}</p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {/* 3. Research Interests */}
              {member.researchInterests.length > 0 ? (
                <section
                  aria-labelledby="faculty-research-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    Areas of Inquiry
                  </p>
                  <h2
                    id="faculty-research-heading"
                    className="mt-1 font-serif text-2xl font-medium text-ink"
                  >
                    Research Interests
                  </h2>

                  <div className="mt-5 flex flex-wrap gap-2">
                    {member.researchInterests.map((interest) => (
                      <Link
                        key={interest}
                        to={`/faculty?interest=${encodeURIComponent(interest)}`}
                        className="rounded-xs border border-border bg-bg px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-primary/40 hover:bg-primary-soft hover:text-primary"
                      >
                        {interest}
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}

              {/* 4. Teaching Areas */}
              {member.teachingAreas.length > 0 ? (
                <section
                  aria-labelledby="faculty-teaching-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    Curriculum & Mentorship
                  </p>
                  <h2
                    id="faculty-teaching-heading"
                    className="mt-1 font-serif text-2xl font-medium text-ink"
                  >
                    Teaching Areas
                  </h2>

                  <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {member.teachingAreas.map((area) => (
                      <li
                        key={area}
                        className="flex items-start gap-2.5 rounded-xs border border-border bg-bg/60 px-4 py-3 text-sm text-ink"
                      >
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                        />
                        <span>{area}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {/* 5. Selected Publications (hidden when empty) */}
              {member.publications.length > 0 ? (
                <section
                  aria-labelledby="faculty-publications-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    Scholarship
                  </p>
                  <h2
                    id="faculty-publications-heading"
                    className="mt-1 font-serif text-2xl font-medium text-ink"
                  >
                    Selected Publications
                  </h2>

                  <ol className="mt-5 divide-y divide-border">
                    {member.publications.map((pub, idx) => {
                      const hasSafeUrl = Boolean(pub.url && isSafeExternalUrl(pub.url));
                      return (
                        <li
                          key={`${pub.title}-${idx}`}
                          className="py-4 first:pt-2 last:pb-0"
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="font-serif text-lg font-medium leading-snug text-ink">
                              {hasSafeUrl ? (
                                <a
                                  href={pub.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-baseline gap-1.5 transition-colors hover:text-primary"
                                >
                                  <span>{pub.title}</span>
                                  <ExternalLink
                                    className="h-3.5 w-3.5 shrink-0 text-accent-text"
                                    aria-hidden="true"
                                  />
                                </a>
                              ) : (
                                pub.title
                              )}
                            </h3>
                            {pub.year ? (
                              <span className="text-xs font-medium tabular-nums text-accent-text">
                                {pub.year}
                              </span>
                            ) : null}
                          </div>
                          {pub.venue ? (
                            <p className="mt-1 text-xs italic text-muted">{pub.venue}</p>
                          ) : null}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ) : null}

              {/* 6. Writings in the Journal (auto-matched from published posts) */}
              {authoredPosts.length > 0 ? (
                <section
                  aria-labelledby="faculty-journal-heading"
                  className="rounded-sm border border-border bg-surface p-6 sm:p-8"
                >
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                        Scholarly Publication
                      </p>
                      <h2
                        id="faculty-journal-heading"
                        className="mt-1 font-serif text-2xl font-medium text-ink"
                      >
                        Writings in the Journal
                      </h2>
                    </div>
                    <BookOpen className="h-5 w-5 text-accent-text/80" aria-hidden="true" />
                  </div>

                  <ul className="mt-5 divide-y divide-border">
                    {authoredPosts.map((post) => (
                      <li key={post.id} className="py-5 first:pt-3 last:pb-1">
                        <Link to={`/journal/${post.slug}`} className="group block">
                          <div className="flex flex-wrap items-center gap-2.5 text-xs text-muted">
                            <Badge tone="primary">{capitalizeLabel(post.type)}</Badge>
                            <time dateTime={post.date} className="tabular-nums">
                              {formatAcademicDate(post.date)}
                            </time>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {calculateReadingTimeMinutes(post.body)} min read
                            </span>
                          </div>
                          <h3 className="mt-2 font-serif text-xl font-medium leading-snug text-ink transition-colors group-hover:text-primary">
                            {stripDepartmentPublicText(post.title)}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                            {stripDepartmentPublicText(post.excerpt)}
                          </p>
                          <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary group-hover:text-accent-text">
                            <span>Read publication</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>

            {/* Compact Sticky Sidebar: Office Hours & Contact */}
            {hasSidebarContent ? (
              <aside className="lg:col-span-4">
                <div className="sticky top-24 rounded-sm border border-border bg-surface p-6 shadow-xs">
                  <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                    Office & Contact
                  </p>
                  <h2 className="mt-1 font-serif text-xl font-medium text-ink">
                    Academic Consultation
                  </h2>

                  <dl className="mt-5 space-y-4 border-t border-border pt-5 text-sm">
                    {member.officeHours ? (
                      <div className="flex items-start gap-3">
                        <Clock
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <div>
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Office Hours
                          </dt>
                          <dd className="mt-0.5 text-ink">{member.officeHours}</dd>
                        </div>
                      </div>
                    ) : null}

                    {member.email ? (
                      <div className="flex items-start gap-3">
                        <Mail
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Email
                          </dt>
                          <dd className="mt-0.5 truncate">
                            <a
                              href={`mailto:${member.email}`}
                              className="font-medium text-primary hover:underline"
                            >
                              {member.email}
                            </a>
                          </dd>
                        </div>
                      </div>
                    ) : null}

                    {member.phone ? (
                      <div className="flex items-start gap-3">
                        <Phone
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <div>
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Telephone
                          </dt>
                          <dd className="mt-0.5">
                            <a
                              href={`tel:${member.phone.replace(/\s+/g, '')}`}
                              className="text-ink hover:text-primary"
                            >
                              {member.phone}
                            </a>
                          </dd>
                        </div>
                      </div>
                    ) : null}

                    {settings.address ? (
                      <div className="flex items-start gap-3">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent-text"
                          aria-hidden="true"
                        />
                        <div>
                          <dt className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                            Academic Office
                          </dt>
                          <dd className="mt-0.5 text-xs leading-relaxed text-muted">
                            {settings.address}
                          </dd>
                        </div>
                      </div>
                    ) : null}
                  </dl>

                  {safeLinks.length > 0 ? (
                    <div className="mt-6 border-t border-border pt-5">
                      <p className="text-[11px] font-medium tracking-[0.08em] uppercase text-muted">
                        Academic Profiles
                      </p>
                      <ul className="mt-2.5 space-y-2">
                        {safeLinks.map((ext) => (
                          <li key={`side-${ext.label}-${ext.url}`}>
                            <a
                              href={ext.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-accent-text"
                            >
                              <span>{ext.label}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </aside>
            ) : null}
          </div>

          {/* Previous / Next Faculty & Back to Faculty Navigation */}
          <nav
            aria-label="Faculty profile navigation"
            className="mt-14 border-t border-border pt-8"
          >
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-3">
              <div>
                {prevMember ? (
                  <Link
                    to={`/faculty/${prevMember.slug}`}
                    className="group inline-flex flex-col text-left"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.08em] uppercase text-muted group-hover:text-primary">
                      <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                      <span>Previous</span>
                    </span>
                    <span className="mt-1 font-serif text-base font-medium text-ink group-hover:text-primary">
                      {prevMember.name}
                    </span>
                  </Link>
                ) : null}
              </div>

              <div className="flex sm:justify-center">
                <ButtonLink to="/faculty" variant="outline" size="sm">
                  Back to Faculty
                </ButtonLink>
              </div>

              <div className="sm:text-right">
                {nextMember ? (
                  <Link
                    to={`/faculty/${nextMember.slug}`}
                    className="group inline-flex flex-col sm:items-end text-left sm:text-right"
                  >
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium tracking-[0.08em] uppercase text-muted group-hover:text-primary">
                      <span>Next</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                    <span className="mt-1 font-serif text-base font-medium text-ink group-hover:text-primary">
                      {nextMember.name}
                    </span>
                  </Link>
                ) : null}
              </div>
            </div>
          </nav>
        </Container>
      </section>
    </div>
  );
}

export default FacultyDetailPage;
