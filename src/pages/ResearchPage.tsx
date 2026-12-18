import { ArrowRight, ArrowUpRight, BookMarked } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import { Badge, ButtonLink, Card, Container, ScrollReveal, ThemeEyebrow } from '../components/ui';
import {
  useDocumentHead,
  useFaculty,
  usePageContent,
  usePosts,
  usePublicSiteSettings,
} from '../hooks';
import { formatAcademicDate, stripDepartmentPublicText } from '../lib/format';

export function ResearchPage() {
  const { data: settings } = usePublicSiteSettings();
  const { page, loading } = usePageContent('research');
  const { data: posts } = usePosts();
  const { data: faculty } = useFaculty();

  useDocumentHead({
    title: page.title || 'Research & Publications',
    description: page.seoDescription || page.subtitle,
    settings,
    ogImage: page.heroImage || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Research & Publications', path: '/research' },
    ],
  });

  const researchNotes = useMemo(
    () => posts.filter((p) => p.status === 'published' && p.type === 'research note'),
    [posts],
  );

  const facultyPublications = useMemo(() => {
    const entries: {
      facultyName: string;
      facultySlug: string;
      title: string;
      venue: string;
      year: string;
      url?: string;
    }[] = [];

    for (const member of faculty) {
      if (!member.visible) continue;
      for (const pub of member.publications || []) {
        entries.push({
          facultyName: member.name,
          facultySlug: member.slug,
          title: pub.title,
          venue: pub.venue,
          year: pub.year,
          url: pub.url,
        });
      }
    }
    return entries.sort((a, b) => (b.year || '').localeCompare(a.year || ''));
  }, [faculty]);

  return (
    <DepartmentPageShell page={page} loading={loading} breadcrumbLabel="Research & Publications">
      {/* Published Faculty Scholarship */}
      {facultyPublications.length > 0 ? (
        <section className="border-t border-border bg-surface py-12 sm:py-16">
          <Container>
            <ScrollReveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <ThemeEyebrow label="Faculty Bibliography" />
                  <h2 className="mt-2.5 font-serif text-2xl font-bold text-primary sm:text-3xl">
                    Recent Faculty Publications
                  </h2>
                </div>
                <ButtonLink to="/faculty" variant="outline" size="sm">
                  <span>All Faculty Profiles</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </ButtonLink>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
                {facultyPublications.map((pub, idx) => (
                  <Card key={`${pub.facultySlug}-${idx}`} interactive className="flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="primary">{pub.year || 'Publication'}</Badge>
                        <Link
                          to={`/faculty/${pub.facultySlug}`}
                          className="text-xs font-semibold text-accent-text hover:text-primary"
                        >
                          {pub.facultyName}
                        </Link>
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-primary">
                        {stripDepartmentPublicText(pub.title)}
                      </h3>
                      {pub.venue ? (
                        <p className="mt-1.5 text-sm italic text-muted">
                          {stripDepartmentPublicText(pub.venue)}
                        </p>
                      ) : null}
                    </div>
                    {pub.url ? (
                      <div className="mt-4 pt-3 border-t border-border">
                        <a
                          href={pub.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text hover:text-primary"
                        >
                          <span>Read external record</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </div>
                    ) : null}
                  </Card>
                ))}
              </div>
            </ScrollReveal>
          </Container>
        </section>
      ) : null}

      {/* Published Research Notes from Departmental Journal */}
      {researchNotes.length > 0 ? (
        <section className="border-t border-border bg-bg py-12 sm:py-16">
          <Container>
            <ScrollReveal>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <ThemeEyebrow label="Journal Working Papers" />
                  <h2 className="mt-2.5 font-serif text-2xl font-bold text-primary sm:text-3xl">
                    Academic Research Notes
                  </h2>
                </div>
                <ButtonLink to="/journal?type=research+note" variant="secondary" size="sm">
                  <span>Open in Journal</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </ButtonLink>
              </div>

              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {researchNotes.map((post) => (
                  <Card key={post.id} interactive className="flex flex-col justify-between bg-surface">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-accent-text">
                          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                          Research Note
                        </span>
                        <time dateTime={post.date}>{formatAcademicDate(post.date)}</time>
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-primary">
                        <Link to={`/journal/${post.slug}`} className="hover:text-accent-text">
                          {stripDepartmentPublicText(post.title)}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-3 text-sm text-muted">
                        {stripDepartmentPublicText(post.excerpt)}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-3 text-xs">
                      <span className="font-medium text-ink">{post.author}</span>
                      <Link
                        to={`/journal/${post.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-accent-text hover:text-primary"
                      >
                        <span>Read</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollReveal>
          </Container>
        </section>
      ) : null}
    </DepartmentPageShell>
  );
}

export default ResearchPage;
