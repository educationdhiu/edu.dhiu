import { ArrowLeft } from 'lucide-react';
import { ButtonLink, Container } from '../components/ui';
import { useDocumentHead, usePublicSiteSettings } from '../hooks';

export function NotFoundPage() {
  const { data: settings } = usePublicSiteSettings();

  useDocumentHead({
    title: 'Page Not Found',
    description: `The requested page could not be found on ${settings.departmentName}.`,
    settings,
    noIndex: true,
  });

  return (
    <section className="py-20 sm:py-28">
      <Container width="narrow">
        <div className="rounded-sm border border-border bg-surface p-8 sm:p-12">
          <p className="font-sans text-xs font-medium tracking-[0.12em] uppercase text-accent-text">
            Error 404
          </p>
          <h1 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-4xl">
            Page not found
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-muted sm:text-base">
            The page you requested may have been moved, renamed, or removed from the academic
            archive.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <ButtonLink to="/" variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Return to Home</span>
            </ButtonLink>
            <ButtonLink to="/journal" variant="outline" size="md">
              <span>Browse Journal</span>
            </ButtonLink>
            <ButtonLink to="/faculty" variant="outline" size="md">
              <span>Faculty Directory</span>
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}
