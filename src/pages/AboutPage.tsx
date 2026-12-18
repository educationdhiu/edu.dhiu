import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import {
  useDocumentHead,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';

export function AboutPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page, loading } = usePageContent('about');

  useDocumentHead({
    title: page.title || 'About Us',
    description: page.seoDescription || page.subtitle || home.about.lead,
    settings,
    ogImage: page.heroImage || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'About Us', path: '/about' },
    ],
  });

  return <DepartmentPageShell page={page} loading={loading} breadcrumbLabel="About" />;
}

export default AboutPage;
