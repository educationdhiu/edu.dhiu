import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import { Container, ScrollReveal } from '../components/ui';
import {
  useDocumentHead,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';

export function VisionMissionPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page, loading } = usePageContent('vision-mission');

  useDocumentHead({
    title: page.title || 'Vision & Mission',
    description: page.seoDescription || page.subtitle,
    settings,
    ogImage: page.heroImage || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Vision & Mission', path: '/vision-mission' },
    ],
  });

  return (
    <DepartmentPageShell page={page} loading={loading} breadcrumbLabel="Vision & Mission">
      {home.pullQuote.text ? (
        <section className="border-t border-border bg-surface py-12 sm:py-16">
          <Container>
            <ScrollReveal>
              <figure className="overflow-hidden rounded-3xl bg-primary px-6 py-10 text-center text-sand-soft shadow-[var(--shadow-elevated)] sm:px-12">
                <blockquote className="mx-auto max-w-3xl font-serif text-xl font-medium italic leading-relaxed text-sand-soft sm:text-2xl">
                  &ldquo;{home.pullQuote.text}&rdquo;
                </blockquote>
                <figcaption className="mt-5 text-xs font-medium text-sand/85">
                  <span className="font-semibold text-accent-light">{home.pullQuote.attribution}</span>
                  {home.pullQuote.role ? (
                    <>
                      <span className="mx-2 text-sand/40" aria-hidden="true">&middot;</span>
                      <span>{home.pullQuote.role}</span>
                    </>
                  ) : null}
                </figcaption>
              </figure>
            </ScrollReveal>
          </Container>
        </section>
      ) : null}
    </DepartmentPageShell>
  );
}

export default VisionMissionPage;
