import { ArrowRight } from 'lucide-react';
import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import { ButtonLink, Card, Container, ScrollReveal, ThemeEyebrow } from '../components/ui';
import {
  useDocumentHead,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';

export function ProgramsPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page, loading } = usePageContent('programs');

  useDocumentHead({
    title: page.title || 'Academic Programs',
    description: page.seoDescription || page.subtitle,
    settings,
    ogImage: page.heroImage || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Academic Programs', path: '/programs' },
    ],
  });

  return (
    <DepartmentPageShell page={page} loading={loading} breadcrumbLabel="Academic Programs">
      {home.spotlight?.title ? (
        <section className="border-t border-border bg-surface py-12 sm:py-16">
          <Container>
            <ScrollReveal>
              <Card className="bg-sand p-7 sm:p-10">
                <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <ThemeEyebrow label={home.spotlight.eyebrow || 'Spotlight Track'} />
                    <h2 className="mt-3 font-serif text-2xl font-bold text-primary sm:text-3xl">
                      {home.spotlight.title}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-ink/85 sm:text-base">
                      {home.spotlight.description}
                    </p>
                    {home.spotlight.bullets?.length > 0 ? (
                      <ul className="mt-4 space-y-2 text-sm text-ink">
                        {home.spotlight.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent"
                            />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  <div className="flex flex-col items-start gap-3 lg:col-span-4 lg:items-end">
                    <ButtonLink to="/faculty" variant="primary">
                      <span>Meet Our Mentors</span>
                      <ArrowRight className="h-4 w-4 text-accent-light" aria-hidden="true" />
                    </ButtonLink>
                    <ButtonLink to="/contact" variant="outline">
                      <span>Admissions Inquiry</span>
                    </ButtonLink>
                  </div>
                </div>
              </Card>
            </ScrollReveal>
          </Container>
        </section>
      ) : null}
    </DepartmentPageShell>
  );
}

export default ProgramsPage;
