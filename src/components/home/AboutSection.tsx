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
import { SEED_HOME_CONTENT } from '../../lib/firebase/seedData';
import type { HomeContent, PillarIconName } from '../../types';
import {
  AnimatedCounter,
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

const PILLAR_ICONS: Record<PillarIconName, LucideIcon> = {
  compass: Compass,
  book: BookOpen,
  layers: Layers,
  target: Target,
  graduation: GraduationCap,
  award: Award,
  globe: Globe,
  heart: Heart,
};

const DEFAULT_ICON_ORDER: PillarIconName[] = ['compass', 'book', 'layers', 'target'];

export function AboutSection({ home, loading }: AboutSectionProps) {
  const { about, pullQuote, hero } = home;
  const stats = hero.stats ?? [];
  const pillars = home.pillars && home.pillars.length > 0 ? home.pillars : SEED_HOME_CONTENT.pillars;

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
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Skeleton className="h-56 w-full rounded-2xl lg:col-span-5" />
              <Skeleton className="h-56 w-full rounded-2xl lg:col-span-7" />
            </div>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
              <Skeleton className="h-56 w-full rounded-2xl" />
            </div>
          </div>
        ) : (
          <ScrollReveal>
            <div className="mx-auto max-w-2xl text-center">
              {about.eyebrow ? <ThemeEyebrow label={about.eyebrow} centered /> : null}
              <h2
                id="about-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.02em] text-primary sm:text-4xl"
              >
                <HighlightText
                  text={about.heading}
                  highlightedWords={about.highlightedWords}
                  highlightClassName="italic text-accent-text"
                />
              </h2>
            </div>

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
                    className={`text-sm leading-[1.82] text-muted sm:text-base ${
                      about.image ? '' : 'lg:col-span-7'
                    }`}
                  >
                    {about.body}
                  </p>
                </div>
              </div>
            </div>

            {pillars.length > 0 ? (
              <div
                aria-label="Core academic pillars"
                className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
              >
                {pillars.map((pillar, idx) => {
                  const iconKey =
                    pillar.icon ?? DEFAULT_ICON_ORDER[idx % DEFAULT_ICON_ORDER.length];
                  const Icon = PILLAR_ICONS[iconKey] ?? Compass;
                  const badgeNumber = String(idx + 1).padStart(2, '0');

                  return (
                    <article
                      key={pillar.id || badgeNumber}
                      className="group flex h-full flex-col rounded-2xl border border-border bg-bg/75 p-6 shadow-[var(--shadow-subtle)] transition-all duration-300 hover:-translate-y-1 hover:border-accent/60 hover:bg-surface hover:shadow-[var(--shadow-elevated)]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-accent-light shadow-sm transition-colors duration-200 group-hover:bg-accent group-hover:text-primary"
                        >
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="inline-flex h-7 min-w-8 items-center justify-center rounded-full border border-border bg-surface px-2.5 font-serif text-xs font-bold tabular-nums text-primary transition-colors duration-200 group-hover:border-accent/50 group-hover:text-accent-text">
                          {badgeNumber}
                        </span>
                      </div>

                      <div className="mt-5 flex-1">
                        <h3 className="font-serif text-lg font-bold leading-snug tracking-[-0.01em] text-primary">
                          {pillar.title}
                        </h3>
                        <p className="mt-2.5 text-sm leading-relaxed text-muted">
                          {pillar.description}
                        </p>
                      </div>

                      {pillar.tag ? (
                        <div className="mt-6 flex items-center justify-between border-t border-border/80 pt-3.5">
                          <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-accent-text">
                            {pillar.tag}
                          </span>
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-accent transition-transform duration-200 group-hover:scale-125"
                          />
                        </div>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            ) : null}

            {stats.length > 0 ? (
              <dl className="mt-14 grid grid-cols-2 items-center gap-y-8 border-t border-border pt-12 lg:flex lg:items-center lg:justify-between lg:gap-4">
                {stats.map((stat, idx) => {
                  const isStaticPillarNumber =
                    stat.label.toLowerCase().includes('pillar') ||
                    stat.value.trim() === '04' ||
                    stat.value.trim() === '4';
                  return (
                    <Fragment key={stat.label}>
                      <div className="px-2 text-center lg:flex-1 lg:text-left">
                        <dd className="font-serif text-3xl font-bold tracking-[-0.02em] tabular-nums text-primary sm:text-4xl">
                          {isStaticPillarNumber ? (
                            <span>{stat.value}</span>
                          ) : (
                            <AnimatedCounter value={stat.value} />
                          )}
                        </dd>
                        <dt className="mt-1.5 text-sm font-semibold text-accent-text">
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
                  );
                })}
              </dl>
            ) : null}

            {pullQuote.text ? (
              <figure className="mt-14 overflow-hidden rounded-3xl bg-primary px-6 py-10 text-center text-sand-soft shadow-[var(--shadow-elevated)] sm:px-12 sm:py-12">
                <blockquote className="mx-auto max-w-3xl font-serif text-xl font-medium italic leading-relaxed text-sand-soft sm:text-2xl">
                  &ldquo;{pullQuote.text}&rdquo;
                </blockquote>
                <figcaption className="mt-5 text-xs font-medium text-sand/85">
                  <span className="font-semibold text-accent-light">{pullQuote.attribution}</span>
                  {pullQuote.role ? (
                    <>
                      <span className="mx-2 text-sand/40" aria-hidden="true">&middot;</span>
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
