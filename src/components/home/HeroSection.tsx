import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import { sanitizeUrl } from '../../lib/format';
import type { HomeContent, SiteSettings } from '../../types';
import { ButtonAnchor, ButtonLink, Container, HighlightText, MediaFrame, Skeleton, ThemeEyebrow } from '../ui';

interface HeroSectionProps {
  home: HomeContent;
  settings: SiteSettings;
  loading: boolean;
}

function isExternalHref(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:');
}

export function HeroSection({ home, settings, loading }: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const { hero, spotlight, pillars } = home;
  const primaryHref =
    sanitizeUrl(hero.primaryButtonLink, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/updates';
  const secondaryHref =
    sanitizeUrl(hero.secondaryButtonLink, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/journal';
  const spotlightHref =
    sanitizeUrl(spotlight.linkHref, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/#about';

  // Ribbon items derived strictly from Firestore pillars & spotlight (no hardcoded topics)
  const ribbonItems =
    pillars.length > 0
      ? pillars.map((p) => p.title)
      : [settings.departmentShortName, settings.universityName];

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative flex flex-col justify-between overflow-x-clip bg-bg lg:min-h-[calc(100svh-100px)]"
    >
      {/* Subtle geometric dot accents matching the reference canvas */}
      <div
        aria-hidden="true"
        className="theme-dot-pattern pointer-events-none absolute left-1/2 top-3 hidden h-16 w-40 -translate-x-1/2 opacity-70 lg:block"
      />
      <div
        aria-hidden="true"
        className="theme-dot-pattern pointer-events-none absolute bottom-14 left-10 hidden h-14 w-36 opacity-65 lg:block"
      />

      <Container className="relative flex flex-1 items-center py-8 sm:py-10 lg:py-8">
        {loading ? (
          <div className="grid w-full grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-4/5" />
              <Skeleton className="h-5 w-full max-w-xl" />
              <div className="flex gap-3 pt-3">
                <Skeleton className="h-11 w-40 rounded-full" />
                <Skeleton className="h-11 w-36 rounded-full" />
              </div>
            </div>
            <div className="lg:col-span-5">
              <Skeleton className="h-72 w-full rounded-3xl" />
            </div>
          </div>
        ) : (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left column: Hero statement & CTAs */}
            <div className="min-w-0 lg:col-span-7">
              <ThemeEyebrow label={hero.eyebrow || settings.departmentName} />

              <h1
                id="hero-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:text-4xl lg:text-[2.75rem] xl:text-[3.15rem]"
              >
                <HighlightText
                  text={hero.headline}
                  highlightedWords={hero.highlightedWords}
                  highlightClassName="not-italic text-primary"
                />
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                {hero.subtext}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-5">
                {isExternalHref(primaryHref) ? (
                  <ButtonAnchor
                    href={primaryHref}
                    target={primaryHref.startsWith('http') ? '_blank' : undefined}
                    rel={primaryHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                    variant="primary"
                    size="md"
                  >
                    <span>{hero.primaryButtonLabel}</span>
                    <ArrowUpRight className="h-4 w-4 text-accent" aria-hidden="true" />
                  </ButtonAnchor>
                ) : (
                  <ButtonLink to={primaryHref} variant="primary" size="md">
                    <span>{hero.primaryButtonLabel}</span>
                    <ArrowRight className="h-4 w-4 text-accent" aria-hidden="true" />
                  </ButtonLink>
                )}

                {isExternalHref(secondaryHref) ? (
                  <a
                    href={secondaryHref}
                    target={secondaryHref.startsWith('http') ? '_blank' : undefined}
                    rel={secondaryHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-ink/40 decoration-[1.5px] underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                  >
                    <span>{hero.secondaryButtonLabel}</span>
                  </a>
                ) : (
                  <Link
                    to={secondaryHref}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline decoration-ink/40 decoration-[1.5px] underline-offset-4 transition-colors hover:text-primary hover:decoration-primary"
                  >
                    <span>{hero.secondaryButtonLabel}</span>
                  </Link>
                )}
              </div>
            </div>

            {/* Right column: Signature Forest-Green & Lime Visual Showcase / Spotlight */}
            <aside aria-label={spotlight.eyebrow || 'Academic Spotlight'} className="min-w-0 lg:col-span-5">
              <div className="relative pb-2 pr-2">
                {/* Subtle lime geometric accent corner contained cleanly inside card wrapper */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 h-20 w-20 rounded-3xl bg-accent/85"
                />

                <div className="relative overflow-hidden rounded-3xl bg-primary p-5 text-white shadow-[var(--shadow-elevated)]">
                  {hero.image || spotlight.image ? (
                    <div className="mb-3.5">
                      <MediaFrame
                        src={spotlight.image || hero.image}
                        alt={spotlight.title || settings.departmentName}
                        fallbackLabel={settings.departmentShortName}
                        aspectClassName="aspect-[16/9] max-h-40 sm:max-h-44"
                        priority
                        className="rounded-2xl border-white/15 bg-primary-surface"
                      />
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-2.5">
                    <ThemeEyebrow label={spotlight.eyebrow || 'Academic Focus'} dark />
                    <span className="truncate text-[11px] text-white/65">{settings.universityName}</span>
                  </div>

                  <h2 className="mt-3 font-serif text-lg font-bold leading-snug text-white sm:text-xl">
                    {spotlight.title}
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/75 sm:text-[13px]">
                    {spotlight.description}
                  </p>

                  {spotlight.bullets && spotlight.bullets.length > 0 ? (
                    <ul className="mt-3 space-y-1.5 border-t border-white/15 pt-3 text-xs text-white/90">
                      {spotlight.bullets.slice(0, 3).map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          />
                          <span className="line-clamp-1 leading-snug">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="mt-3.5 border-t border-white/15 pt-3">
                    {isExternalHref(spotlightHref) ? (
                      <a
                        href={spotlightHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-white sm:text-sm"
                      >
                        <span>{spotlight.linkLabel}</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={spotlightHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-white sm:text-sm"
                      >
                        <span>{spotlight.linkLabel}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </aside>
          </motion.div>
        )}
      </Container>

      {/* Signature Full-Width Dark Forest-Green & Lime Focus Ribbon */}
      {!loading && ribbonItems.length > 0 ? (
        <div className="border-y border-primary-hover bg-primary text-white">
          <Container className="py-3">
            <ul className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sm:justify-between">
              {ribbonItems.map((label, index) => (
                <li
                  key={`${label}-${index}`}
                  className="inline-flex items-center gap-3 font-serif text-xs font-semibold tracking-[-0.01em] text-white sm:text-sm"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4 shrink-0 text-accent"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <path d="M10 2v16M2 10h16M4.3 4.3l11.4 11.4M15.7 4.3L4.3 15.7" />
                  </svg>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </Container>
        </div>
      ) : null}
    </section>
  );
}
