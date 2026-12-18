import { ArrowLeft, ArrowRight, Clock, List } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  ButtonLink,
  Card,
  Container,
  FacultyPortrait,
  MediaFrame,
  ShareButtons,
  Skeleton,
} from '../components/ui';
import {
  useDocumentHead,
  useFaculty,
  usePostBySlug,
  usePosts,
  usePublicSiteSettings,
} from '../hooks';
import {
  calculateReadingTimeMinutes,
  capitalizeLabel,
  formatAcademicDate,
  getInitials,
  prepareArticleContent,
  stripDepartmentPublicHtml,
  stripDepartmentPublicText,
} from '../lib/format';
import { incrementPostViewOnce } from '../services';

export function JournalDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data: settings } = usePublicSiteSettings();
  const { data: post, loading, error, isFromFirestore } = usePostBySlug(slug);
  const { data: allPosts } = usePosts();
  const { data: faculty } = useFaculty();

  const [readProgress, setReadProgress] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');

  const prepared = useMemo(() => {
    if (!post) return { html: '', headings: [] };
    const result = prepareArticleContent(post.body);
    return {
      html: stripDepartmentPublicHtml(result.html),
      headings: result.headings.map((h) => ({
        ...h,
        text: stripDepartmentPublicText(h.text),
      })),
    };
  }, [post]);

  const readingMinutes = useMemo(
    () => (post ? calculateReadingTimeMinutes(post.body) : 1),
    [post],
  );

  // Match visible faculty member by author name for Author Box cross-linking
  const matchedFaculty = useMemo(() => {
    if (!post) return null;
    const authorLower = post.author.trim().toLowerCase();
    return (
      faculty.find(
        (member) =>
          member.visible &&
          (member.name.trim().toLowerCase() === authorLower ||
            authorLower.includes(member.name.trim().toLowerCase())),
      ) ?? null
    );
  }, [faculty, post]);

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const postTagSet = new Set(post.tags.map((t) => t.toLowerCase()));
    return allPosts
      .filter((candidate) => candidate.status === 'published' && candidate.id !== post.id)
      .map((candidate) => {
        const sharedTags = candidate.tags.filter((t) => postTagSet.has(t.toLowerCase())).length;
        const sameType = candidate.type === post.type ? 2 : 0;
        return { post: candidate, score: sharedTags * 3 + sameType };
      })
      .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
      .slice(0, 3)
      .map((entry) => entry.post);
  }, [allPosts, post]);

  const cleanTitle = post ? stripDepartmentPublicText(post.title) : '';
  const cleanExcerpt = post ? stripDepartmentPublicText(post.excerpt) : '';

  useDocumentHead({
    title: post ? cleanTitle : loading ? 'Loading Article' : 'Article Not Found',
    description: cleanExcerpt || undefined,
    settings,
    ogType: post ? 'article' : 'website',
    ogImage: post?.coverImage,
    noIndex: !loading && !post,
    article: post
      ? {
          headline: cleanTitle,
          author: post.author,
          datePublished: post.date,
          description: cleanExcerpt,
          image: post.coverImage,
          tags: post.tags,
        }
      : undefined,
    breadcrumbs: post
      ? [
          { name: 'Home', path: '/' },
          { name: 'Journal', path: '/journal' },
          { name: cleanTitle, path: `/journal/${post.slug}` },
        ]
      : undefined,
  });

  // Session-deduplicated viewCount increment on real Firestore published articles
  useEffect(() => {
    if (post && isFromFirestore && post.status === 'published') {
      void incrementPostViewOnce(post.id);
    }
  }, [post?.id, post?.status, isFromFirestore]);

  // Reading progress indicator
  useEffect(() => {
    const updateProgress = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(0);
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setReadProgress(ratio);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [post?.id]);

  // Active H2 heading spy for sticky desktop Table of Contents
  useEffect(() => {
    if (prepared.headings.length === 0) return;
    setActiveHeadingId(prepared.headings[0].id);

    const elements = prepared.headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: '-96px 0px -65% 0px', threshold: 0 },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [prepared.headings, post?.id]);

  if (loading) {
    return (
      <div className="bg-bg py-12 sm:py-16">
        <Container className="max-w-3xl">
          <Skeleton className="h-3 w-48" />
          <Skeleton className="mt-6 h-10 w-5/6" />
          <Skeleton className="mt-4 h-4 w-56" />
          <Skeleton className="mt-8 aspect-[16/9] w-full" />
          <div className="mt-10 space-y-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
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
            <h1 className="font-serif text-2xl font-medium text-ink">Unable to load article</h1>
            <p className="mt-2 text-sm text-muted">
              A connection error occurred while retrieving this publication.
            </p>
            <div className="mt-6">
              <ButtonLink to="/journal" variant="outline" size="sm">
                Back to Journal
              </ButtonLink>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="bg-bg py-20 sm:py-28">
        <Container className="max-w-xl text-center">
          <p className="font-sans text-xs font-medium tracking-[0.14em] uppercase text-accent-text">
            404 · Publication Unavailable
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Article not found
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            The requested journal article may have been moved, unpublished, or the address may be
            incorrect.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <ButtonLink to="/journal" variant="primary">
              Browse the Journal
            </ButtonLink>
            <ButtonLink to="/" variant="outline">
              Return Home
            </ButtonLink>
          </div>
        </Container>
      </div>
    );
  }

  const showToc = prepared.headings.length >= 2;
  const authorRoleDisplay = stripDepartmentPublicText(
    matchedFaculty?.designation || post.authorRole || 'Scholarly Journal Contributor',
  );

  return (
    <div className="bg-bg">
      {/* Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed left-0 right-0 top-16 z-40 h-[2px] bg-border/50"
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-75"
          style={{ transform: `scaleX(${readProgress})` }}
        />
      </div>

      {/* Article Header */}
      <header className="border-b border-border bg-surface py-10 sm:py-14">
        <Container className="max-w-4xl">
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Journal', to: '/journal' },
              { label: cleanTitle },
            ]}
          />

          <div className="mt-6">
            <Badge tone="primary">{capitalizeLabel(post.type)}</Badge>

            <h1 className="mt-4 font-serif text-3xl font-medium leading-[1.15] tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.65rem]">
              {cleanTitle}
            </h1>

            <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
              {cleanExcerpt}
            </p>

            {/* Author & Meta */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary-soft font-serif text-sm font-medium text-primary"
                >
                  {getInitials(post.author)}
                </span>
                <div>
                  {matchedFaculty ? (
                    <Link
                      to={`/faculty/${matchedFaculty.slug}`}
                      className="text-sm font-medium text-ink transition-colors hover:text-primary"
                    >
                      {post.author}
                    </Link>
                  ) : (
                    <p className="text-sm font-medium text-ink">{post.author}</p>
                  )}
                  <p className="text-xs text-muted">{authorRoleDisplay}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs text-muted">
                <time dateTime={post.date} className="tabular-nums">
                  {formatAcademicDate(post.date)}
                </time>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-accent-text" aria-hidden="true" />
                  <span>{readingMinutes} min read</span>
                </span>
              </div>
            </div>
          </div>
        </Container>
      </header>

      {/* Cover Image */}
      {post.coverImage ? (
        <div className="border-b border-border bg-bg py-8 sm:py-10">
          <Container className="max-w-4xl">
            <figure>
              <MediaFrame
                src={post.coverImage}
                alt={stripDepartmentPublicText(post.coverAlt || post.coverCaption || cleanTitle)}
                fallbackLabel={cleanTitle}
                aspectClassName="aspect-[16/9]"
                priority
              />
              {post.coverCaption ? (
                <figcaption className="mt-3 text-center text-xs leading-relaxed text-muted">
                  {stripDepartmentPublicText(post.coverCaption)}
                </figcaption>
              ) : null}
            </figure>
          </Container>
        </div>
      ) : null}

      {/* Distraction-free Reading Body + Desktop Sticky TOC */}
      <section className="py-10 sm:py-14">
        <Container className={showToc ? 'max-w-6xl' : 'max-w-3xl'}>
          <div
            className={
              showToc
                ? 'grid grid-cols-1 gap-12 xl:grid-cols-[minmax(0,720px)_240px] xl:justify-center'
                : 'mx-auto max-w-[720px]'
            }
          >
            {/* Article Prose Column (strictly max 720px) */}
            <article className="mx-auto w-full max-w-[720px]">
              <div
                className="scholarly-prose"
                dangerouslySetInnerHTML={{ __html: prepared.html }}
              />

              {/* Tags */}
              {post.tags.length > 0 ? (
                <div className="mt-10 border-t border-border pt-6">
                  <p className="text-[11px] font-medium tracking-[0.1em] uppercase text-muted">
                    Topics
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <Link
                        key={tag}
                        to={`/journal?tag=${encodeURIComponent(tag)}`}
                        className="rounded-xs border border-border bg-surface px-2.5 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Share & Back link */}
              <div className="mt-8 flex flex-col gap-5 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                <ShareButtons title={cleanTitle} summary={cleanExcerpt} />
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-accent-text"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Journal</span>
                </Link>
              </div>

              {/* Author Box */}
              <div className="mt-10 rounded-sm border border-border bg-surface p-6 sm:p-7">
                <p className="font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                  About the Author
                </p>
                <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="w-16 shrink-0">
                    <FacultyPortrait
                      src={matchedFaculty?.photo}
                      name={matchedFaculty?.name || post.author}
                      position={matchedFaculty?.photoPosition}
                      aspectClassName="aspect-[4/5]"
                      size="sm"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-serif text-xl font-medium text-ink">
                      {matchedFaculty ? matchedFaculty.name : post.author}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-muted">{authorRoleDisplay}</p>
                    {matchedFaculty?.shortBio ? (
                      <p className="mt-2.5 text-sm leading-relaxed text-muted">
                        {stripDepartmentPublicText(matchedFaculty.shortBio)}
                      </p>
                    ) : null}
                    {matchedFaculty ? (
                      <div className="mt-3.5">
                        <Link
                          to={`/faculty/${matchedFaculty.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-accent-text"
                        >
                          <span>View faculty profile</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </article>

            {/* Sticky Table of Contents (large screens only, hidden on mobile) */}
            {showToc ? (
              <aside aria-label="Table of contents" className="hidden xl:block">
                <div className="sticky top-24 border-l border-border pl-5">
                  <p className="flex items-center gap-1.5 font-sans text-[11px] font-medium tracking-[0.12em] uppercase text-accent-text">
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>On this page</span>
                  </p>
                  <nav className="mt-3.5">
                    <ul className="space-y-2.5 text-xs leading-snug">
                      {prepared.headings.map((heading) => {
                        const isActive = activeHeadingId === heading.id;
                        return (
                          <li key={heading.id}>
                            <a
                              href={`#${heading.id}`}
                              className={`block transition-colors ${
                                isActive
                                  ? 'font-medium text-primary'
                                  : 'text-muted hover:text-ink'
                              }`}
                            >
                              {heading.text}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                </div>
              </aside>
            ) : null}
          </div>
        </Container>
      </section>

      {/* Continue Reading */}
      {relatedPosts.length > 0 ? (
        <section className="border-t border-border bg-surface py-12 sm:py-16">
          <Container>
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
                  Scholarly Journal
                </p>
                <h2 className="mt-1.5 font-serif text-2xl font-medium text-ink">
                  Continue reading
                </h2>
              </div>
              <Link
                to="/journal"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:text-accent-text"
              >
                <span>All publications</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-7 grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {relatedPosts.map((related) => (
                <Card
                  key={related.id}
                  interactive
                  className="flex h-full flex-col justify-between p-0 overflow-hidden"
                >
                  <div>
                    <Link to={`/journal/${related.slug}`} className="block">
                      <MediaFrame
                        src={related.coverImage}
                        alt={stripDepartmentPublicText(related.title)}
                        fallbackLabel={stripDepartmentPublicText(related.title)}
                        aspectClassName="aspect-[16/10]"
                        className="rounded-none border-0 border-b border-border"
                      />
                    </Link>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <Badge tone="primary">{capitalizeLabel(related.type)}</Badge>
                        <span className="text-[11px] tabular-nums text-muted">
                          {formatAcademicDate(related.date)}
                        </span>
                      </div>
                      <h3 className="mt-3 font-serif text-lg font-medium leading-snug text-ink">
                        <Link
                          to={`/journal/${related.slug}`}
                          className="transition-colors hover:text-primary"
                        >
                          {stripDepartmentPublicText(related.title)}
                        </Link>
                      </h3>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
                        {stripDepartmentPublicText(related.excerpt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border px-5 py-3.5">
                    <span className="truncate text-xs text-muted">{related.author}</span>
                    <Link
                      to={`/journal/${related.slug}`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:text-accent-text"
                    >
                      <span>Read</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </div>
  );
}

export default JournalDetailPage;
