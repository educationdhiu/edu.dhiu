import { ArrowRight, BookOpen, Clock, Search, Tag, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardSkeleton,
  Container,
  HighlightText,
  MediaFrame,
  ThemeEyebrow,
} from '../components/ui';
import {
  useDocumentHead,
  usePageContent,
  usePosts,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';
import {
  calculateReadingTimeMinutes,
  capitalizeLabel,
  formatAcademicDate,
  getInitials,
  stripDepartmentPublicText,
} from '../lib/format';
import type { PostType } from '../types';

type JournalCategory = 'all' | PostType;
type JournalSort = 'newest' | 'oldest';

const PAGE_SIZE = 9;

const CATEGORY_OPTIONS: { id: JournalCategory; label: string }[] = [
  { id: 'all', label: 'All Perspectives' },
  { id: 'article', label: 'Articles and Essays' },
  { id: 'interview', label: 'Interviews and Dialogues' },
  { id: 'research note', label: 'Research and Publications' },
  { id: 'student voice', label: 'Student Voices' },
];

function parseTypeParam(value: string | null): JournalCategory {
  if (
    value === 'article' ||
    value === 'interview' ||
    value === 'research note' ||
    value === 'student voice'
  ) {
    return value;
  }
  return 'all';
}

export function JournalPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page } = usePageContent('journal');
  const { data: posts, loading, error } = usePosts();
  const [searchParams, setSearchParams] = useSearchParams();

  const [selectedCategory, setSelectedCategory] = useState<JournalCategory>(() =>
    parseTypeParam(searchParams.get('type')),
  );
  const [selectedTag, setSelectedTag] = useState<string>(() => searchParams.get('tag') ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<JournalSort>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Sync URL query params when navigating from Home reflection links or article tag links
  useEffect(() => {
    const paramType = parseTypeParam(searchParams.get('type'));
    const paramTag = searchParams.get('tag') ?? '';
    setSelectedCategory(paramType);
    setSelectedTag(paramTag);
  }, [searchParams]);

  const pageTitle = page.title || home.journalSection.heading;
  const pageEyebrow = page.eyebrow || home.journalSection.eyebrow;
  const pageIntro = page.subtitle || home.journalSection.intro;

  useDocumentHead({
    title: pageTitle || 'Scholarly Thought & Journal',
    description: page.seoDescription || pageIntro,
    settings,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Journal', path: '/journal' },
    ],
  });

  const publishedPosts = useMemo(
    () => posts.filter((post) => post.status === 'published'),
    [posts],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<JournalCategory, number> = {
      all: publishedPosts.length,
      article: 0,
      interview: 0,
      'research note': 0,
      'student voice': 0,
    };
    for (const post of publishedPosts) {
      if (post.type in counts) {
        counts[post.type] += 1;
      }
    }
    return counts;
  }, [publishedPosts]);

  const availableTags = useMemo(() => {
    const map = new Map<string, number>();
    for (const post of publishedPosts) {
      for (const tag of post.tags) {
        const clean = tag.trim();
        if (clean) {
          map.set(clean, (map.get(clean) ?? 0) + 1);
        }
      }
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag, count]) => ({ tag, count }));
  }, [publishedPosts]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = publishedPosts.filter((post) => {
      if (selectedCategory !== 'all' && post.type !== selectedCategory) return false;
      if (
        selectedTag &&
        !post.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.author.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...matched].sort((a, b) =>
      sortBy === 'oldest' ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date),
    );
  }, [publishedPosts, selectedCategory, selectedTag, searchQuery, sortBy]);

  // Featured post: latest post with a cover image within the current filtered list
  const featuredPost = useMemo(() => {
    if (filteredPosts.length === 0) return null;
    const sortedNewest = [...filteredPosts].sort((a, b) => b.date.localeCompare(a.date));
    return sortedNewest.find((p) => p.coverImage && p.coverImage.trim().length > 0) ?? null;
  }, [filteredPosts]);

  const gridPosts = useMemo(() => {
    if (!featuredPost) return filteredPosts;
    return filteredPosts.filter((p) => p.id !== featuredPost.id);
  }, [filteredPosts, featuredPost]);

  const visibleGridPosts = gridPosts.slice(0, visibleCount);
  const remainingGridCount = Math.max(0, gridPosts.length - visibleGridPosts.length);

  const handleCategorySelect = (category: JournalCategory) => {
    setSelectedCategory(category);
    setVisibleCount(PAGE_SIZE);
    const next = new URLSearchParams(searchParams);
    if (category === 'all') {
      next.delete('type');
    } else {
      next.set('type', category);
    }
    setSearchParams(next, { replace: true });
  };

  const handleTagSelect = (tag: string) => {
    setSelectedTag(tag);
    setVisibleCount(PAGE_SIZE);
    const next = new URLSearchParams(searchParams);
    if (!tag) {
      next.delete('tag');
    } else {
      next.set('tag', tag);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setSelectedTag('');
    setSortBy('newest');
    setVisibleCount(PAGE_SIZE);
    setSearchParams({}, { replace: true });
  };

  const hasActiveFilters =
    selectedCategory !== 'all' || Boolean(selectedTag) || Boolean(searchQuery.trim());

  return (
    <div className="bg-bg">
      {/* Header */}
      <section className="border-b border-border bg-surface py-12 sm:py-16">
        <Container>
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: 'Journal' },
            ]}
          />

          <div className="mt-6 max-w-3xl">
            {pageEyebrow ? <ThemeEyebrow label={pageEyebrow} /> : null}
            <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.14] tracking-[-0.02em] text-primary sm:text-4xl lg:text-[2.75rem]">
              <HighlightText
                text={pageTitle}
                highlightedWords={home.journalSection.highlightedWords}
                highlightClassName="italic text-accent-text"
              />
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              {pageIntro}
            </p>
          </div>
        </Container>
      </section>

      {/* Filters & Articles */}
      <section className="py-10 sm:py-14">
        <Container>
          {/* Category Chips */}
          <div className="border-b border-border pb-6">
            <div
              role="tablist"
              aria-label="Filter journal by category"
              className="flex flex-wrap items-center gap-2"
            >
              {CATEGORY_OPTIONS.map((option) => {
                const selected = selectedCategory === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleCategorySelect(option.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                      selected
                        ? 'border-primary bg-primary text-sand-soft'
                        : 'border-border bg-surface text-muted hover:border-accent/50 hover:text-primary'
                    }`}
                  >
                    <span>{option.label}</span>
                    <span
                      className={`tabular-nums text-[11px] ${
                        selected ? 'text-accent-light' : 'text-muted'
                      }`}
                    >
                      ({categoryCounts[option.id]})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search, Tag Filter, Sort */}
            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
                <div className="relative w-full sm:max-w-sm">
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
                    placeholder="Search title, author, excerpt, or tags..."
                    aria-label="Search journal posts"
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

                {availableTags.length > 0 ? (
                  <div className="flex items-center gap-2">
                    <Tag className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
                    <label htmlFor="journal-tag-filter" className="sr-only">
                      Filter by tag
                    </label>
                    <select
                      id="journal-tag-filter"
                      value={selectedTag}
                      onChange={(e) => handleTagSelect(e.target.value)}
                      className="w-full sm:w-auto rounded-sm border border-border bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                    >
                      <option value="">All topics & tags</option>
                      {availableTags.map(({ tag, count }) => (
                        <option key={tag} value={tag}>
                          {tag} ({count})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-4 lg:justify-end">
                <span className="text-xs tabular-nums text-muted">
                  {filteredPosts.length}{' '}
                  {filteredPosts.length === 1 ? 'publication' : 'publications'}
                </span>
                <div className="flex items-center gap-2">
                  <label htmlFor="journal-sort" className="text-xs font-medium text-muted">
                    Sort
                  </label>
                  <select
                    id="journal-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as JournalSort)}
                    className="rounded-sm border border-border bg-surface px-3 py-2 text-xs font-medium text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Active Tag Indicator */}
            {selectedTag ? (
              <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                <span>Filtered by topic:</span>
                <button
                  type="button"
                  onClick={() => handleTagSelect('')}
                  className="inline-flex items-center gap-1 rounded-xs border border-accent/40 bg-accent-soft px-2 py-0.5 font-medium text-ink hover:border-primary"
                >
                  <span>{selectedTag}</span>
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          {/* Content */}
          {error ? (
            <div className="mt-8 rounded-sm border border-danger/30 bg-surface p-6 text-sm text-danger">
              Unable to load journal publications right now. Please refresh the page shortly.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="mt-10 rounded-sm border border-border bg-surface px-6 py-14 text-center">
              <BookOpen className="mx-auto h-6 w-6 text-muted/70" aria-hidden="true" />
              <h2 className="mt-4 font-serif text-xl font-medium text-ink">
                No publications match these filters
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                Try another category, topic tag, or search keyword to explore the scholarly journal
                archive.
              </p>
              {hasActiveFilters ? (
                <div className="mt-6">
                  <Button variant="outline" size="sm" onClick={resetAllFilters}>
                    Reset all filters
                  </Button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              {/* Featured Horizontal Card */}
              {featuredPost ? (
                <article className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-subtle)] transition-all hover:border-accent/55 hover:shadow-[var(--shadow-elevated)]">
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <Link
                      to={`/journal/${featuredPost.slug}`}
                      className="group block lg:col-span-6"
                    >
                      <MediaFrame
                        src={featuredPost.coverImage}
                        alt={featuredPost.title}
                        fallbackLabel={featuredPost.title}
                        aspectClassName="aspect-[16/10] lg:aspect-auto lg:h-full"
                        className="rounded-none border-0"
                      />
                    </Link>

                    <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-6 lg:p-10">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <Badge tone="accent">Featured</Badge>
                          <Badge tone="primary">{capitalizeLabel(featuredPost.type)}</Badge>
                        </div>

                        <h2 className="mt-4 font-serif text-2xl font-medium leading-[1.2] text-ink sm:text-3xl">
                          <Link
                            to={`/journal/${featuredPost.slug}`}
                            className="transition-colors hover:text-primary"
                          >
                            {stripDepartmentPublicText(featuredPost.title)}
                          </Link>
                        </h2>

                        <p className="mt-3.5 text-sm leading-relaxed text-muted sm:text-[15px]">
                          {stripDepartmentPublicText(featuredPost.excerpt)}
                        </p>

                        {featuredPost.tags.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {featuredPost.tags.slice(0, 4).map((tag) => (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => handleTagSelect(tag)}
                                className="rounded-xs border border-border bg-bg px-2 py-0.5 text-[11px] text-muted transition-colors hover:border-primary/40 hover:text-primary"
                              >
                                {tag}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary-soft font-serif text-xs font-medium text-primary"
                          >
                            {getInitials(featuredPost.author)}
                          </span>
                          <div>
                            <p className="text-xs font-medium text-ink">{featuredPost.author}</p>
                            <p className="mt-0.5 flex items-center gap-2 text-[11px] text-muted">
                              <time dateTime={featuredPost.date}>
                                {formatAcademicDate(featuredPost.date)}
                              </time>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                {calculateReadingTimeMinutes(featuredPost.body)} min read
                              </span>
                            </p>
                          </div>
                        </div>

                        <Link
                          to={`/journal/${featuredPost.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-primary transition-colors hover:text-accent-text"
                        >
                          <span>Read piece</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              ) : null}

              {/* Responsive Grid of Remaining Posts */}
              {visibleGridPosts.length > 0 ? (
                <div className="mt-8 grid grid-cols-1 items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {visibleGridPosts.map((post) => {
                    const readingMins = calculateReadingTimeMinutes(post.body);
                    return (
                      <Card
                        key={post.id}
                        interactive
                        className="flex h-full flex-col justify-between p-0 overflow-hidden"
                      >
                        <div>
                          <Link to={`/journal/${post.slug}`} className="block group">
                            <MediaFrame
                              src={post.coverImage}
                              alt={post.title}
                              fallbackLabel={post.title}
                              aspectClassName="aspect-[16/10]"
                              className="rounded-none border-0 border-b border-border"
                            />
                          </Link>

                          <div className="p-6 pb-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge tone="primary">{capitalizeLabel(post.type)}</Badge>
                              <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                <span>{readingMins} min read</span>
                              </span>
                            </div>

                            <time
                              dateTime={post.date}
                              className="mt-3 block text-xs tabular-nums text-muted"
                            >
                              {formatAcademicDate(post.date)}
                            </time>

                            <h3 className="mt-1.5 font-serif text-xl font-medium leading-snug text-ink">
                              <Link
                                to={`/journal/${post.slug}`}
                                className="transition-colors hover:text-primary"
                              >
                                {stripDepartmentPublicText(post.title)}
                              </Link>
                            </h3>

                            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">
                              {stripDepartmentPublicText(post.excerpt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/20 bg-primary-soft font-serif text-[11px] font-medium text-primary"
                            >
                              {getInitials(post.author)}
                            </span>
                            <span className="truncate text-xs font-medium text-ink">
                              {post.author}
                            </span>
                          </div>

                          <Link
                            to={`/journal/${post.slug}`}
                            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary transition-colors hover:text-accent-text"
                          >
                            <span>Read</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : null}

              {remainingGridCount > 0 ? (
                <div className="mt-10 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    Load more ({remainingGridCount} remaining)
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

export default JournalPage;
