import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { GalleryItem, HomeContent } from '../../types';
import { Container, HighlightText, ScrollReveal, Skeleton, ThemeEyebrow } from '../ui';

interface CampusSectionProps {
  section: HomeContent['campusSection'];
  gallery: GalleryItem[];
  loading: boolean;
  error: Error | null;
}

function EditorialGalleryTile({
  item,
  featured = false,
}: {
  item: GalleryItem;
  featured?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const posX = item.photoPosition?.x ?? 50;
  const posY = item.photoPosition?.y ?? 50;

  return (
    <figure
      className={`group relative overflow-hidden rounded-2xl border border-border bg-primary ${
        featured
          ? 'aspect-[4/3] lg:col-span-6 lg:row-span-2 lg:aspect-auto lg:min-h-[440px]'
          : 'aspect-[4/3] lg:col-span-3'
      }`}
    >
      {!imgFailed && item.image ? (
        <img
          src={item.image}
          alt={item.altText || item.title}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{ objectPosition: `${posX}% ${posY}%` }}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary to-primary-hover p-6">
          <span className="font-serif text-lg font-bold text-white/85">{item.category}</span>
        </div>
      )}

      {/* Measured contrast scrim ensuring >= 4.5:1 legibility over photography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-transparent"
      />

      <figcaption className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <p className="font-sans text-xs font-semibold text-accent">{item.category}</p>
        <h3
          className={`mt-1 font-serif font-bold leading-snug text-white ${
            featured ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
          }`}
        >
          {item.title}
        </h3>
        {item.caption ? (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/80 sm:text-[13px]">
            {item.caption}
          </p>
        ) : null}
      </figcaption>
    </figure>
  );
}

export function CampusSection({ section, gallery, loading, error }: CampusSectionProps) {
  const featuredItem = gallery.find((item) => item.featured);
  const orderedItems = featuredItem
    ? [featuredItem, ...gallery.filter((item) => item.id !== featuredItem.id)].slice(0, 6)
    : gallery.slice(0, 6);
  const hasReflectionCard = Boolean(section.reflectionTitle && section.reflectionLinkHref);

  return (
    <section
      id="campus"
      aria-labelledby="campus-heading"
      className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-24"
    >
      <Container>
        <ScrollReveal>
          <div className="max-w-2xl">
            {section.eyebrow ? <ThemeEyebrow label={section.eyebrow} /> : null}
            <h2
              id="campus-heading"
              className="mt-3 font-serif text-3xl font-bold leading-[1.15] tracking-[-0.025em] text-ink sm:text-4xl"
            >
              <HighlightText
                text={section.heading}
                highlightedWords={section.highlightedWords}
              />
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
              {section.intro}
            </p>
          </div>

          {error ? (
            <div className="mt-8 rounded-2xl border border-danger/30 bg-bg p-6 text-sm text-danger">
              Unable to load campus photography at present.
            </div>
          ) : loading ? (
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
              <Skeleton className="aspect-[4/3] rounded-2xl lg:col-span-6 lg:row-span-2 lg:h-[440px]" />
              <Skeleton className="aspect-[4/3] rounded-2xl lg:col-span-3" />
              <Skeleton className="aspect-[4/3] rounded-2xl lg:col-span-3" />
              <Skeleton className="aspect-[4/3] rounded-2xl lg:col-span-3" />
              <Skeleton className="aspect-[4/3] rounded-2xl lg:col-span-3" />
            </div>
          ) : orderedItems.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-border bg-bg p-10 text-center text-sm text-muted">
              Campus gallery photographs will appear here once added by the department office.
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-12">
              {orderedItems.map((item, index) => (
                <EditorialGalleryTile key={item.id} item={item} featured={index === 0} />
              ))}

              {/* Optional Student Reflections editorial card */}
              {hasReflectionCard ? (
                <div
                  className={`flex flex-col justify-between rounded-2xl border border-primary/15 bg-primary-soft p-6 sm:col-span-2 sm:p-7 ${
                    orderedItems.length === 6 ? 'lg:col-span-9' : 'lg:col-span-12'
                  }`}
                >
                  <div>
                    {section.reflectionEyebrow ? (
                      <ThemeEyebrow label={section.reflectionEyebrow} />
                    ) : null}
                    <h3 className="mt-3 font-serif text-xl font-bold text-ink sm:text-2xl">
                      {section.reflectionTitle}
                    </h3>
                    {section.reflectionDescription ? (
                      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
                        {section.reflectionDescription}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-5">
                    <Link
                      to={section.reflectionLinkHref}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
                    >
                      <span>{section.reflectionLinkLabel || 'Read reflections'}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </ScrollReveal>
      </Container>
    </section>
  );
}
