import { ArrowRight, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  calculateReadingTimeMinutes,
  capitalizeLabel,
  formatAcademicDate,
  getInitials,
  stripDepartmentPublicText,
} from '../../lib/format';
import type { HomeContent, Post, PostType } from '../../types';
import {
  Badge,
  Button,
  ButtonLink,
  CardSkeleton,
  Container,
  HighlightText,
  MediaFrame,
  ScrollReveal,
  ThemeEyebrow,
} from '../ui';

interface JournalSectionProps {
  section: HomeContent['journalSection'];
  posts: Post[];
  loading: boolean;
  error: Error | null;
}

type JournalFilter = 'all' | PostType;

const CATEGORY_FILTERS: { value: JournalFilter; label: string }[] = [
  { value: 'all', label: 'All Perspectives' },
  { value: 'article', label: 'Articles and Essays' },
  { value: 'interview', label: 'Interviews and Dialogues' },
  { value: 'research note', label: 'Research and Publications' },
  { value: 'student voice', label: 'Student Voices' },
];

export function JournalSection({ section, posts, loading, error }: JournalSectionProps) {
  const [category, setCategory] = useState<JournalFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const publishedPosts = useMemo(
    () => posts.filter((post) => post.status === 'published'),
    [posts],
  );

  const countsByType = useMemo(() => {
    const counts: Record<JournalFilter, number> = {
      all: publishedPosts.length,
      article: 0,
      interview: 0,
      'research note': 0,
      'student voice': 0,
    };
    for (const post of publishedPosts) {
      counts[post.type] = (counts[post.type] ?? 0) + 1;
    }
    return counts;
  }, [publishedPosts]);

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return publishedPosts
      .filter((post) => (category === 'all' ? true : post.type === category))
      .filter((post) => {
        if (!query) return true;
        const inTitle = post.title.toLowerCase().includes(query);
        const inAuthor = post.author.toLowerCase().includes(query);
        const inTags = post.tags.some((tag) => tag.toLowerCase().includes(query));
        return inTitle || inAuthor || inTags;
      })
      .slice(0, 6);
  }, [publishedPosts, category, searchQuery]);

  return (
    <section
      id="journal"
      aria-labelledby="journal-heading"
      className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-24"
    >
      <Container>
        <ScrollReveal>
          <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {section.eyebrow ? <ThemeEyebrow label={section.eyebrow} /> : null}
              <h2
                id="journal-heading"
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
              <ButtonLink to="/journal" variant="secondary" size="sm">
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </ButtonLink>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter journal entries by perspective"
              className="flex flex-wrap items-center gap-2"
            >
              {CATEGORY_FILTERS.map((item) => {
                const selected = category === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setCategory(item.value)}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary text-sand-soft'
                        : 'border-border bg-sand-soft text-muted hover:border-accent/50 hover:text-primary'
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        selected ? 'text-accent-light' : 'text-muted'
                      }`}
                    >
                      ({countsByType[item.value]})
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full shrink-0 lg:w-72">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="home-journal-search" className="sr-only">
                Search journal by title, author, or tag
              </label>
              <input
                id="home-journal-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search title, author, or tag..."
                className="min-h-10 w-full rounded-full border border-border bg-bg pl-10 pr-9 text-sm text-ink placeholder:text-muted/70 transition-colors focus:border-accent focus:bg-surface focus:outline-none"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear journal search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted hover:text-primary"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </div>

          {error ? (
            <div className="mt-8 rounded-2xl border border-danger/30 bg-bg p-6 text-sm text-danger">
              Unable to load journal entries right now.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : publishedPosts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-border bg-bg p-10 text-center">
              <p className="font-serif text-lg font-bold text-primary">
                No journal articles published yet
              </p>
              <p className="mt-1.5 text-sm text-muted">
                Essays, research notes, faculty interviews, and student reflections will appear here
                once published by the academic office.
              </p>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-border bg-bg p-10 text-center">
              <p className="font-serif text-lg font-bold text-primary">
                No journal entries match your filter
              </p>
              <p className="mt-1.5 text-sm text-muted">
                Try clearing the search query or selecting All Perspectives.
              </p>
              <div className="mt-5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setCategory('all');
                    setSearchQuery('');
                  }}
                >
                  Reset filters
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2">
              {filteredPosts.map((post) => {
                const readMinutes = calculateReadingTimeMinutes(post.body);
                return (
                  <article
                    key={post.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-border bg-sand-soft/55 shadow-[var(--shadow-subtle)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/55 hover:bg-surface hover:shadow-[var(--shadow-elevated)]"
                  >
                    <Link to={`/journal/${post.slug}`} className="block p-3 pb-0">
                      <MediaFrame
                        src={post.coverImage}
                        alt={post.title}
                        fallbackLabel={capitalizeLabel(post.type)}
                        aspectClassName="aspect-[16/10]"
                        className="rounded-xl border-0"
                      />
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-muted">
                          <Badge tone="accent">{capitalizeLabel(post.type)}</Badge>
                          <time dateTime={post.date} className="tabular-nums">
                            {formatAcademicDate(post.date)}
                          </time>
                          <span aria-hidden="true">&middot;</span>
                          <span className="tabular-nums">{readMinutes} min read</span>
                        </div>

                        <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-primary">
                          <Link
                            to={`/journal/${post.slug}`}
                            className="transition-colors hover:text-accent-text"
                          >
                            {stripDepartmentPublicText(post.title)}
                          </Link>
                        </h3>

                        <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">
                          {stripDepartmentPublicText(post.excerpt)}
                        </p>
                      </div>

                      <div className="mt-6 flex items-center justify-between gap-4 border-t border-border pt-4">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-serif text-[11px] font-bold text-accent-light"
                          >
                            {getInitials(post.author)}
                          </span>
                          <span className="truncate text-xs font-medium text-muted">
                            {post.author}
                          </span>
                        </div>

                        <Link
                          to={`/journal/${post.slug}`}
                          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-accent-text transition-colors hover:text-primary"
                        >
                          <span>Read</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </ScrollReveal>
      </Container>
    </section>
  );
}
