import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Breadcrumb,
  ButtonAnchor,
  ButtonLink,
  Card,
  Container,
  MediaFrame,
  ScrollReveal,
  Skeleton,
  StaggerGroup,
  StaggerItem,
  ThemeEyebrow,
} from '../ui';
import { sanitizeRichHtml, sanitizeUrl } from '../../lib/format';
import type { DepartmentPageContent } from '../../types';

interface DepartmentPageShellProps {
  page: DepartmentPageContent;
  loading?: boolean;
  breadcrumbLabel?: string;
  children?: ReactNode;
}

function isExternalUrl(href: string): boolean {
  return href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:');
}

export function DepartmentPageShell({
  page,
  loading = false,
  breadcrumbLabel,
  children,
}: DepartmentPageShellProps) {
  const safeHeroImage = sanitizeUrl(page.heroImage, {
    allowRelative: true,
    allowMailto: false,
    allowHash: false,
  });
  const safeCtaHref = sanitizeUrl(page.ctaHref, {
    allowRelative: true,
    allowMailto: true,
    allowHash: true,
  });
  const cleanBody = page.body ? sanitizeRichHtml(page.body) : '';

  return (
    <div className="bg-bg">
      {/* Editorial Hero Header */}
      <section className="relative overflow-hidden border-b border-border bg-surface py-12 sm:py-16">
        <div
          aria-hidden="true"
          className="theme-dot-pattern pointer-events-none absolute right-6 top-6 hidden h-20 w-44 opacity-55 lg:block"
        />
        <Container className="relative">
          <Breadcrumb
            items={[
              { label: 'Home', to: '/' },
              { label: breadcrumbLabel || page.title },
            ]}
          />

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-5 w-5/6" />
              </div>
              <div className="lg:col-span-5">
                <Skeleton className="h-60 w-full rounded-2xl" />
              </div>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className={safeHeroImage ? 'lg:col-span-7' : 'lg:col-span-9'}>
                {page.eyebrow ? <ThemeEyebrow label={page.eyebrow} /> : null}
                <h1 className="mt-3 font-serif text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-primary sm:text-4xl lg:text-[2.75rem]">
                  {page.title}
                </h1>
                {page.subtitle ? (
                  <p className="mt-4 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                    {page.subtitle}
                  </p>
                ) : null}

                {page.ctaLabel && safeCtaHref ? (
                  <div className="mt-6">
                    {isExternalUrl(safeCtaHref) ? (
                      <ButtonAnchor
                        href={safeCtaHref}
                        target={safeCtaHref.startsWith('http') ? '_blank' : undefined}
                        rel={safeCtaHref.startsWith('http') ? 'noopener noreferrer' : undefined}
                        variant="secondary"
                        size="md"
                      >
                        <span>{page.ctaLabel}</span>
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </ButtonAnchor>
                    ) : (
                      <ButtonLink to={safeCtaHref} variant="secondary" size="md">
                        <span>{page.ctaLabel}</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </ButtonLink>
                    )}
                  </div>
                ) : null}
              </div>

              {safeHeroImage ? (
                <div className="lg:col-span-5">
                  <div className="relative pb-2 pr-2">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-0 right-0 h-20 w-20 rounded-2xl bg-accent/80"
                    />
                    <MediaFrame
                      src={safeHeroImage}
                      alt={page.heroAlt || page.title}
                      fallbackLabel={page.title}
                      aspectClassName="aspect-[4/3]"
                      priority
                      className="relative shadow-[var(--shadow-elevated)]"
                    />
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </Container>
      </section>

      {/* Main Rich Narrative & Structured Cards */}
      {(cleanBody || page.items.length > 0) && !loading ? (
        <section className="py-12 sm:py-16">
          <Container>
            {cleanBody ? (
              <ScrollReveal>
                <div className="rounded-2xl border border-border bg-surface p-7 shadow-[var(--shadow-subtle)] sm:p-10">
                  <div
                    className="scholarly-prose mx-auto max-w-4xl"
                    dangerouslySetInnerHTML={{ __html: cleanBody }}
                  />
                </div>
              </ScrollReveal>
            ) : null}

            {page.items.length > 0 ? (
              <StaggerGroup
                className={`${cleanBody ? 'mt-10' : ''} grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3`}
              >
                {page.items.map((item, idx) => {
                  const safeItemLink = sanitizeUrl(item.link, {
                    allowRelative: true,
                    allowMailto: true,
                    allowHash: true,
                  });
                  return (
                    <StaggerItem key={item.id || idx}>
                      <Card interactive className="flex h-full flex-col justify-between bg-surface">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            {item.badge ? (
                              <Badge tone="accent">{item.badge}</Badge>
                            ) : (
                              <Badge tone="primary">
                                {String(idx + 1).padStart(2, '0')}
                              </Badge>
                            )}
                          </div>

                          <h2 className="mt-4 font-serif text-xl font-bold leading-snug text-primary">
                            {item.title}
                          </h2>
                          {item.subtitle ? (
                            <p className="mt-1 text-xs font-semibold uppercase tracking-[0.06em] text-accent-text">
                              {item.subtitle}
                            </p>
                          ) : null}
                          <p className="mt-3 text-sm leading-relaxed text-muted">
                            {item.description}
                          </p>
                        </div>

                        {safeItemLink ? (
                          <div className="mt-6 border-t border-border pt-4">
                            {isExternalUrl(safeItemLink) ? (
                              <a
                                href={safeItemLink}
                                target={safeItemLink.startsWith('http') ? '_blank' : undefined}
                                rel={safeItemLink.startsWith('http') ? 'noopener noreferrer' : undefined}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text transition-colors hover:text-primary"
                              >
                                <span>Learn more</span>
                                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            ) : (
                              <Link
                                to={safeItemLink}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-text transition-colors hover:text-primary"
                              >
                                <span>Explore section</span>
                                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            )}
                          </div>
                        ) : null}
                      </Card>
                    </StaggerItem>
                  );
                })}
              </StaggerGroup>
            ) : null}
          </Container>
        </section>
      ) : null}

      {children}
    </div>
  );
}
