import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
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
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const cardParallaxY = useTransform(scrollYProgress, [0, 1], [0, prefersReducedMotion ? 0 : 28]);

  const { hero, spotlight } = home;
  const primaryHref =
    sanitizeUrl(hero.primaryButtonLink, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/updates';
  const secondaryHref =
    sanitizeUrl(hero.secondaryButtonLink, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/journal';
  const spotlightHref =
    sanitizeUrl(spotlight.linkHref, { allowRelative: true, allowMailto: true, allowHash: true }) ||
    '/#about';

  return (
    <section
      ref={sectionRef}
      id="hero"
      aria-labelledby="hero-heading"
      className="relative flex flex-col justify-center overflow-x-clip border-b border-border bg-bg lg:min-h-[min(78svh,680px)]"
    >
      {/* Subtle geometric dot clusters over Soft Cream canvas */}
      <div
        aria-hidden="true"
        className="theme-dot-pattern pointer-events-none absolute left-1/2 top-3 hidden h-16 w-40 -translate-x-1/2 opacity-70 lg:block"
      />
      <div
        aria-hidden="true"
        className="theme-dot-pattern pointer-events-none absolute bottom-10 left-10 hidden h-14 w-36 opacity-65 lg:block"
      />

      <Container className="relative flex flex-1 items-center py-10 sm:py-14 lg:py-16">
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
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
          >
            {/* Left column: Editorial statement & Coral primary CTA */}
            <div className="min-w-0 lg:col-span-7">
              <ThemeEyebrow label={hero.eyebrow || settings.departmentName} />

              <h1
                id="hero-heading"
                className="mt-3 font-serif text-3xl font-bold leading-[1.08] tracking-[-0.025em] text-primary text-balance sm:text-4xl lg:text-[2.75rem] xl:text-[3.25rem]"
              >
                <HighlightText
                  text={hero.headline}
                  highlightedWords={hero.highlightedWords}
                  highlightClassName="italic text-accent-text underline decoration-accent/55 decoration-2 underline-offset-4"
                />
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
                {hero.subtext}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                {isExternalHref(primaryHref) ? (
                  <ButtonAnchor
                    href={primaryHref}
                    target={primaryHref.startsWith('http') ? '_blank' : undefined}
                    rel={primaryHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                    variant="secondary"
                    size="md"
                  >
                    <span>{hero.primaryButtonLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonAnchor>
                ) : (
                  <ButtonLink to={primaryHref} variant="secondary" size="md">
                    <span>{hero.primaryButtonLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </ButtonLink>
                )}

                {isExternalHref(secondaryHref) ? (
                  <ButtonAnchor
                    href={secondaryHref}
                    target={secondaryHref.startsWith('http') ? '_blank' : undefined}
                    rel={secondaryHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                    variant="sand"
                    size="md"
                  >
                    <span>{hero.secondaryButtonLabel}</span>
                  </ButtonAnchor>
                ) : (
                  <ButtonLink to={secondaryHref} variant="sand" size="md">
                    <span>{hero.secondaryButtonLabel}</span>
                  </ButtonLink>
                )}
              </div>
            </div>

            {/* Right column: Navy Blue Showcase Card with Coral corner frame & subtle scroll parallax */}
            <motion.aside
              style={{ y: cardParallaxY }}
              aria-label={spotlight.eyebrow || 'Academic Spotlight'}
              className="min-w-0 lg:col-span-5"
            >
              <div className="relative pb-2.5 pr-2.5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 right-0 h-24 w-24 rounded-3xl bg-accent/90"
                />

                <div className="relative overflow-hidden rounded-3xl bg-primary p-5 text-sand-soft shadow-[var(--shadow-elevated)]">
                  {(() => {
                    const spotlightMediaSrc =
                      spotlight.image !== undefined ? spotlight.image : hero.image;
                    if (!spotlightMediaSrc) return null;
                    return (
                      <div className="mb-3.5">
                        <MediaFrame
                          key={spotlightMediaSrc}
                          src={spotlightMediaSrc}
                          alt={spotlight.title || settings.departmentName}
                          fallbackLabel={settings.departmentShortName}
                          aspectClassName="aspect-[16/9] max-h-40 sm:max-h-44"
                          priority
                          className="rounded-2xl border-sand/15 bg-primary-surface"
                        />
                      </div>
                    );
                  })()}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand/15 pb-2.5">
                    <ThemeEyebrow label={spotlight.eyebrow || 'Academic Focus'} dark />
                    <span className="text-right text-[11px] leading-snug text-sand/75">
                      {settings.universityName}
                    </span>
                  </div>

                  <h2 className="mt-3 font-serif text-lg font-bold leading-snug text-sand-soft sm:text-xl">
                    {spotlight.title}
                  </h2>

                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-sand/85 sm:text-[13px]">
                    {spotlight.description}
                  </p>

                  {spotlight.bullets && spotlight.bullets.length > 0 ? (
                    <ul className="mt-3 space-y-1.5 border-t border-sand/15 pt-3 text-xs text-sand-soft/90">
                      {spotlight.bullets.slice(0, 3).map((bullet, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-light"
                          />
                          <span className="line-clamp-1 leading-snug">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  ) : null}

                  <div className="mt-3.5 border-t border-sand/15 pt-3">
                    {isExternalHref(spotlightHref) ? (
                      <a
                        href={spotlightHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-light transition-colors hover:text-white sm:text-sm"
                      >
                        <span>{spotlight.linkLabel}</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={spotlightHref}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-light transition-colors hover:text-white sm:text-sm"
                      >
                        <span>{spotlight.linkLabel}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </Container>
    </section>
  );
}
