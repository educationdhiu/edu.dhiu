import { Images, Maximize2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import {
  Badge,
  CardSkeleton,
  Container,
  Modal,
  StaggerGroup,
  StaggerItem,
} from '../components/ui';
import { useDocumentHead, useGallery, usePageContent, usePublicSiteSettings } from '../hooks';
import { stripDepartmentPublicText } from '../lib/format';
import type { GalleryItem } from '../types';

export function GalleryPage() {
  const { data: settings } = usePublicSiteSettings();
  const { page, loading: pageLoading } = usePageContent('gallery');
  const { data: gallery, loading: galleryLoading } = useGallery();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);

  useDocumentHead({
    title: page.title || 'Campus Gallery',
    description: page.seoDescription || page.subtitle,
    settings,
    ogImage: page.heroImage || gallery[0]?.image || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Campus Gallery', path: '/gallery' },
    ],
  });

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of gallery) {
      if (item.category?.trim()) set.add(item.category.trim());
    }
    return ['All', ...Array.from(set)];
  }, [gallery]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return gallery;
    return gallery.filter((item) => item.category.trim() === selectedCategory);
  }, [gallery, selectedCategory]);

  return (
    <DepartmentPageShell page={page} loading={pageLoading} breadcrumbLabel="Campus Gallery">
      <section className="py-10 sm:py-14">
        <Container>
          {categories.length > 1 ? (
            <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-border pb-6">
              {categories.map((cat) => {
                const selected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-primary bg-primary text-sand-soft'
                        : 'border-border bg-surface text-muted hover:border-accent/50 hover:text-primary'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          ) : null}

          {galleryLoading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface px-6 py-14 text-center">
              <Images className="mx-auto h-6 w-6 text-muted/70" aria-hidden="true" />
              <p className="mt-3 font-serif text-xl font-bold text-primary">
                No gallery images published yet
              </p>
              <p className="mt-1 text-sm text-muted">
                Campus and colloquium photographs will appear here once added from the Admin Gallery.
              </p>
            </div>
          ) : (
            <StaggerGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => {
                const posX = item.photoPosition?.x ?? 50;
                const posY = item.photoPosition?.y ?? 50;
                return (
                  <StaggerItem key={item.id}>
                    <figure className="group overflow-hidden rounded-2xl border border-border bg-surface shadow-[var(--shadow-subtle)] transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/55 hover:shadow-[var(--shadow-elevated)]">
                      <button
                        type="button"
                        onClick={() => setActivePhoto(item)}
                        className="relative block aspect-[4/3] w-full overflow-hidden bg-sand text-left focus:outline-none"
                      >
                        <img
                          src={item.image}
                          alt={stripDepartmentPublicText(item.altText || item.title)}
                          loading="lazy"
                          style={{ objectPosition: `${posX}% ${posY}%` }}
                          className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                        />
                        <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/85 text-sand-soft opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                      <figcaption className="p-5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge tone="accent">{stripDepartmentPublicText(item.category)}</Badge>
                          {item.featured ? <Badge tone="primary">Featured</Badge> : null}
                        </div>
                        <h2 className="mt-2.5 font-serif text-lg font-bold leading-snug text-primary">
                          {stripDepartmentPublicText(item.title)}
                        </h2>
                        {item.caption ? (
                          <p className="mt-1.5 line-clamp-2 text-sm text-muted">
                            {stripDepartmentPublicText(item.caption)}
                          </p>
                        ) : null}
                      </figcaption>
                    </figure>
                  </StaggerItem>
                );
              })}
            </StaggerGroup>
          )}
        </Container>
      </section>

      <Modal
        open={Boolean(activePhoto)}
        onClose={() => setActivePhoto(null)}
        title={activePhoto ? stripDepartmentPublicText(activePhoto.title) : 'Photograph'}
        description={activePhoto ? stripDepartmentPublicText(activePhoto.category) : undefined}
        maxWidth="lg"
      >
        {activePhoto ? (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-xl border border-border bg-primary">
              <img
                src={activePhoto.image}
                alt={stripDepartmentPublicText(activePhoto.altText || activePhoto.title)}
                className="max-h-[60vh] w-full object-contain"
              />
            </div>
            {activePhoto.caption ? (
              <p className="text-sm leading-relaxed text-ink">
                {stripDepartmentPublicText(activePhoto.caption)}
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </DepartmentPageShell>
  );
}

export default GalleryPage;
