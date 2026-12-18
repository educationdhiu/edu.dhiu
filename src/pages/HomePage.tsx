import { lazy, Suspense, type ReactNode } from 'react';
import { AboutSection, HeroSection } from '../components/home';
import { CardSkeleton, Container } from '../components/ui';
import {
  useDocumentHead,
  useFaculty,
  useGallery,
  usePosts,
  usePublicHomeContent,
  usePublicSiteSettings,
  useUpdates,
} from '../hooks';
import {
  DEFAULT_HOME_SECTION_ORDER,
  DEFAULT_HOME_SECTION_VISIBILITY,
  type HomeSectionKey,
} from '../types';

const UpdatesSection = lazy(() =>
  import('../components/home/UpdatesSection').then((m) => ({ default: m.UpdatesSection })),
);
const CampusSection = lazy(() =>
  import('../components/home/CampusSection').then((m) => ({ default: m.CampusSection })),
);
const FacultySection = lazy(() =>
  import('../components/home/FacultySection').then((m) => ({ default: m.FacultySection })),
);
const JournalSection = lazy(() =>
  import('../components/home/JournalSection').then((m) => ({ default: m.JournalSection })),
);
const ContactSection = lazy(() =>
  import('../components/home/ContactSection').then((m) => ({ default: m.ContactSection })),
);

function SectionFallback() {
  return (
    <div className="border-b border-border bg-bg py-16">
      <Container>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </Container>
    </div>
  );
}

export function HomePage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home, loading: homeLoading } = usePublicHomeContent();
  const { data: updates, loading: updatesLoading, error: updatesError } = useUpdates();
  const { data: gallery, loading: galleryLoading, error: galleryError } = useGallery();
  const { data: faculty, loading: facultyLoading, error: facultyError } = useFaculty();
  const { data: posts, loading: postsLoading, error: postsError } = usePosts();

  useDocumentHead({
    settings,
    description: home.hero.subtext || settings.seo?.description || settings.tagline,
    ogImage: home.hero.image || settings.seo?.ogImage,
  });

  const order: HomeSectionKey[] =
    Array.isArray(home.sectionOrder) && home.sectionOrder.length > 0
      ? home.sectionOrder
      : DEFAULT_HOME_SECTION_ORDER;

  const visibility = {
    ...DEFAULT_HOME_SECTION_VISIBILITY,
    ...(home.sectionVisibility ?? {}),
  };

  const renderSection = (key: HomeSectionKey): ReactNode => {
    if (!visibility[key]) return null;

    switch (key) {
      case 'hero':
        return <HeroSection key="hero" home={home} settings={settings} loading={homeLoading} />;
      case 'about':
        return <AboutSection key="about" home={home} loading={homeLoading} />;
      case 'updates':
        return (
          <Suspense key="updates" fallback={<SectionFallback />}>
            <UpdatesSection
              section={home.updatesSection}
              updates={updates}
              loading={updatesLoading}
              error={updatesError}
            />
          </Suspense>
        );
      case 'campus':
        return (
          <Suspense key="campus" fallback={<SectionFallback />}>
            <CampusSection
              section={home.campusSection}
              gallery={gallery}
              loading={galleryLoading}
              error={galleryError}
            />
          </Suspense>
        );
      case 'faculty':
        return (
          <Suspense key="faculty" fallback={<SectionFallback />}>
            <FacultySection
              section={home.facultySection}
              faculty={faculty}
              loading={facultyLoading}
              error={facultyError}
            />
          </Suspense>
        );
      case 'journal':
        return (
          <Suspense key="journal" fallback={<SectionFallback />}>
            <JournalSection
              section={home.journalSection}
              posts={posts}
              loading={postsLoading}
              error={postsError}
            />
          </Suspense>
        );
      case 'contact':
        return (
          <Suspense key="contact" fallback={<SectionFallback />}>
            <ContactSection contact={home.contact} settings={settings} />
          </Suspense>
        );
      default:
        return null;
    }
  };

  return <div>{order.map((key) => renderSection(key))}</div>;
}
