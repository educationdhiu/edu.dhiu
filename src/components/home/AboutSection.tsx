import {
  Award,
  BookOpen,
  Compass,
  Globe,
  GraduationCap,
  Heart,
  Layers,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { Fragment } from 'react';
import type { HomeContent, PillarIconName } from '../../types';
import {
  Badge,
  Card,
  Container,
  HighlightText,
  MediaFrame,
  ScrollReveal,
  Skeleton,
  ThemeEyebrow,
  ThemeStatDivider,
} from '../ui';

interface AboutSectionProps {
  home: HomeContent;
  loading: boolean;
}

const PILLAR_ICON_MAP: Record<PillarIconName, LucideIcon> = {
  compass: Compass,
  book: BookOpen,
  layers: Layers,
  target: Target,
  graduation: GraduationCap,
  award: Award,
  globe: Globe,
  heart: Heart,
};

const PILLAR_ID_FALLBACK_ICONS: Record<string, LucideIcon> = {
  vision: Compass,
  'academic-focus': BookOpen,
  approach: Layers,
  mission: Target,
};

const FALLBACK_ICON_LIST: LucideIcon[] = [Compass, BookOpen, Layers, Target];

export function AboutSection({ home, loading }: AboutSectionProps) {
  const { about, pillars, pullQuote, hero } = home;
  const stats = hero.stats ?? [];

  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-24"
    >
      <Container>
        {loading ? (
          <div className="space-y-8">
            <div className="mx-auto max-w-2xl space-y-3 text-center">
              <Skeleton className="mx-auto h-4 w-36" />
              <Skeleton className="mx-auto h-10 w-full" />
              <Skeleton className="mx-auto h-5 w-5/6" />
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-52 w-full rounded-2xl" />
              ))}
            </div>
          </div>
        ) : (
          <ScrollReveal>
            {/* Centered Reference-Style Section Header */}
            <div className="mx-auto max-w-2xl text-center">
              {about.eyebrow ? <ThemeEyebrow label={about.eyebrow} centered /> : null}
              <h2
                id="about-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.025em] text-ink sm:text-4xl"
              >
                <HighlightText
                  text={about.heading}
                  highlightedWords={about.highlightedWords}
                  highlightClassName="not-italic text-primary"
                />
              </h2>
            </div>

            {/* 2-Column Editorial Overview (Image if present + Lead/Body) */}
            <div className="mt-12 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              {about.image ? (
                <div className="lg:col-span-5">
                  <figure>
                    <MediaFrame
                      src={about.image}
                      alt={about.imageCaption || about.heading}
                      fallbackLabel={about.eyebrow || 'About'}
                      aspectClassName="aspect-[4/3]"
                      className="rounded-2xl"
                    />
                    {about.imageCaption ? (
                      <figcaption className="mt-2.5 text-xs text-muted">
                        {about.imageCaption}
                      </figcaption>
                    ) : null}
                  </figure>
                </div>
              ) : null}

              <div className={about.image ? 'lg:col-span-7' : 'lg:col-span-12'}>
                <div
                  className={
                    about.image
                      ? 'space-y-4'
                      : 'grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10'
                  }
                >
                  <p
                    className={`text-base font-medium leading-relaxed text-ink sm:text-lg ${
                      about.image ? '' : 'lg:col-span-5'
                    }`}
                  >
                    {about.lead}
                  </p>
                  <p
                    className={`text-sm leading-[1.8] text-muted sm:text-base ${
                      about.image ? '' : 'lg:col-span-7'
                    }`}
                  >
                    {about.body}
                  </p>
                </div>
              </div>
            </div>

            {/* Four equal-height modern pillar cards */}
            {pillars.length > 0 ? (
              <div className="mt-12 grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {pillars.map((pillar, index) => {
                  const Icon =
                    (pillar.icon ? PILLAR_ICON_MAP[pillar.icon] : undefined) ??
                    PILLAR_ID_FALLBACK_ICONS[pillar.id] ??
                    FALLBACK_ICON_LIST[index % FALLBACK_ICON_LIST.length];

                  return (
                    <Card
                      key={pillar.id}
                      interactive
                      className="flex h-full flex-col justify-between bg-bg/60"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent font-serif text-xs font-bold tabular-nums text-ink">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-accent">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                        </div>

                        <h3 className="mt-5 font-serif text-lg font-bold text-ink">
                          {pillar.title}
                        </h3>

                        <p className="mt-2.5 text-sm leading-relaxed text-muted">
                          {pillar.description}
                        </p>
                      </div>

                      <div className="mt-6 pt-3">
                        <Badge tone="primary">{pillar.tag}</Badge>
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : null}

            {/* Signature 4-Column Bold Metrics Strip with Geometric Lime/Forest Dividers */}
            {stats.length > 0 ? (
              <dl className="mt-14 grid grid-cols-2 items-center gap-y-8 border-t border-border pt-12 lg:flex lg:items-center lg:justify-between lg:gap-4">
                {stats.map((stat, idx) => (
                  <Fragment key={stat.label}>
                    <div className="px-2 text-center lg:flex-1 lg:text-left">
                      <dd className="font-serif text-3xl font-bold tracking-[-0.03em] tabular-nums text-ink sm:text-4xl">
                        {stat.value}
                      </dd>
                      <dt className="mt-1.5 text-sm font-semibold text-primary">
                        {stat.label}
                      </dt>
                      {stat.detail ? (
                        <dd className="mt-0.5 text-xs leading-snug text-muted">{stat.detail}</dd>
                      ) : null}
                    </div>
                    {idx < stats.length - 1 ? (
                      <ThemeStatDivider className="hidden lg:flex" />
                    ) : null}
                  </Fragment>
                ))}
              </dl>
            ) : null}

            {/* Full-width Forest Green Pull Quote Card */}
            {pullQuote.text ? (
              <figure className="mt-14 overflow-hidden rounded-3xl bg-primary px-6 py-10 text-center text-white sm:px-12 sm:py-12">
                <blockquote className="mx-auto max-w-3xl font-serif text-xl font-medium leading-relaxed text-white sm:text-2xl">
                  &ldquo;{pullQuote.text}&rdquo;
                </blockquote>
                <figcaption className="mt-5 text-xs font-medium text-white/75">
                  <span className="font-semibold text-accent">{pullQuote.attribution}</span>
                  {pullQuote.role ? (
                    <>
                      <span className="mx-2 text-white/40" aria-hidden="true">&middot;</span>
                      <span>{pullQuote.role}</span>
                    </>
                  ) : null}
                </figcaption>
              </figure>
            ) : null}
          </ScrollReveal>
        )}
      </Container>
    </section>
  );
}
