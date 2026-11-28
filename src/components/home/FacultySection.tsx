import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { formatQualificationsSummary } from '../../services/faculty';
import type { FacultyMember, HomeContent } from '../../types';
import {
  ButtonLink,
  CardSkeleton,
  Container,
  FacultyPortrait,
  HighlightText,
  ScrollReveal,
  ThemeEyebrow,
} from '../ui';

interface FacultySectionProps {
  section: HomeContent['facultySection'];
  faculty: FacultyMember[];
  loading: boolean;
  error: Error | null;
}

export function FacultySection({ section, faculty, loading, error }: FacultySectionProps) {
  const visibleFaculty = useMemo(
    () =>
      faculty
        .filter((member) => member.visible)
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name)),
    [faculty],
  );

  const featuredFaculty = visibleFaculty.slice(0, 3);
  const hasMoreFaculty = visibleFaculty.length > 3;

  return (
    <section
      id="faculty"
      aria-labelledby="faculty-heading"
      className="relative scroll-mt-20 bg-primary text-white"
    >
      {/* Signature subtle diagonal hatch trim at top & bottom matching the reference dark band */}
      <div aria-hidden="true" className="theme-hatch-strip h-6 w-full border-b border-white/10" />

      <Container className="py-16 sm:py-24">
        <ScrollReveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {section.eyebrow ? <ThemeEyebrow label={section.eyebrow} dark /> : null}
              <h2
                id="faculty-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.025em] text-white sm:text-4xl"
              >
                <HighlightText
                  text={section.heading}
                  highlightedWords={section.highlightedWords}
                  highlightClassName="not-italic text-accent"
                />
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/75 sm:text-base">
                {section.intro}
              </p>
            </div>

            <div className="shrink-0">
              <ButtonLink to="/faculty" variant="white" size="md">
                <span>Faculty directory</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>

          {error ? (
            <div className="mt-8 rounded-2xl border border-white/20 bg-primary-surface p-6 text-sm text-white">
              Unable to load faculty profiles right now.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : featuredFaculty.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-white/15 bg-primary-surface p-10 text-center text-sm text-white/75">
              Faculty profiles are currently being prepared by the department office.
            </div>
          ) : (
            <>
              <div className="mt-10 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
                {featuredFaculty.map((member, index) => {
                  const qualificationsLine = formatQualificationsSummary(member.qualifications);
                  // Center card highlighted in signature electric lime matching the reference 3-card band
                  const isLimeFeatured = featuredFaculty.length === 3 && index === 1;

                  return (
                    <article
                      key={member.id}
                      className={`flex h-full flex-col justify-between rounded-2xl border p-5 transition-transform duration-200 hover:-translate-y-1 sm:p-6 ${
                        isLimeFeatured
                          ? 'border-accent bg-accent text-ink shadow-[var(--shadow-elevated)]'
                          : 'border-white/12 bg-primary-surface text-white'
                      }`}
                    >
                      <div className={isLimeFeatured ? 'flex flex-col' : ''}>
                        {/* Featured center lime card puts copy above portrait just like the reference image */}
                        {!isLimeFeatured ? (
                          <Link to={`/faculty/${member.slug}`} className="group block">
                            <FacultyPortrait
                              src={member.photo}
                              name={member.name}
                              position={member.photoPosition}
                              aspectClassName="aspect-[4/3]"
                              className="rounded-xl border-white/15 transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                          </Link>
                        ) : null}

                        <div className={isLimeFeatured ? '' : 'mt-5'}>
                          <p
                            className={`font-sans text-xs font-semibold ${
                              isLimeFeatured ? 'text-primary' : 'text-accent'
                            }`}
                          >
                            {member.designation}
                          </p>

                          <h3
                            className={`mt-1.5 font-serif text-xl font-bold leading-snug ${
                              isLimeFeatured ? 'text-ink' : 'text-white'
                            }`}
                          >
                            <Link
                              to={`/faculty/${member.slug}`}
                              className={`transition-colors ${
                                isLimeFeatured ? 'hover:text-primary' : 'hover:text-accent'
                              }`}
                            >
                              {member.name}
                            </Link>
                          </h3>

                          {qualificationsLine ? (
                            <p
                              className={`mt-1.5 text-xs leading-relaxed ${
                                isLimeFeatured ? 'text-ink/75' : 'text-white/70'
                              }`}
                            >
                              {qualificationsLine}
                            </p>
                          ) : null}

                          {member.researchInterests.length > 0 ? (
                            <p
                              className={`mt-3 line-clamp-2 text-xs leading-relaxed ${
                                isLimeFeatured ? 'text-ink/80' : 'text-white/75'
                              }`}
                            >
                              {member.researchInterests.slice(0, 3).join(' · ')}
                            </p>
                          ) : null}
                        </div>

                        {isLimeFeatured ? (
                          <div className="mt-5">
                            <Link
                              to={`/faculty/${member.slug}`}
                              className="mb-5 inline-flex items-center gap-1.5 text-xs font-bold text-ink transition-colors hover:text-primary"
                            >
                              <span>View profile</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                            <Link to={`/faculty/${member.slug}`} className="group block">
                              <FacultyPortrait
                                src={member.photo}
                                name={member.name}
                                position={member.photoPosition}
                                aspectClassName="aspect-[4/3]"
                                className="rounded-xl border-primary/15 transition-transform duration-300 group-hover:scale-[1.01]"
                              />
                            </Link>
                          </div>
                        ) : null}
                      </div>

                      {!isLimeFeatured ? (
                        <div className="mt-6 border-t border-white/12 pt-4">
                          <Link
                            to={`/faculty/${member.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-white"
                          >
                            <span>View profile</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>

              {hasMoreFaculty ? (
                <div className="mt-10 flex justify-center">
                  <ButtonLink to="/faculty" variant="white">
                    <span>View all faculty ({visibleFaculty.length})</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                </div>
              ) : null}
            </>
          )}
        </ScrollReveal>
      </Container>

      <div aria-hidden="true" className="theme-hatch-strip h-6 w-full border-t border-white/10" />
    </section>
  );
}
