import { ContactSection } from '../components/home/ContactSection';
import { DepartmentPageShell } from '../components/shared/DepartmentPageShell';
import {
  useDocumentHead,
  usePageContent,
  usePublicHomeContent,
  usePublicSiteSettings,
} from '../hooks';

export function ContactPage() {
  const { data: settings } = usePublicSiteSettings();
  const { data: home } = usePublicHomeContent();
  const { page, loading } = usePageContent('contact');

  useDocumentHead({
    title: page.title || 'Contact Academic Office',
    description: page.seoDescription || page.subtitle || home.contact.description,
    settings,
    ogImage: page.heroImage || undefined,
    breadcrumbs: [
      { name: 'Home', path: '/' },
      { name: 'Contact', path: '/contact' },
    ],
  });

  return (
    <DepartmentPageShell page={page} loading={loading} breadcrumbLabel="Contact">
      <ContactSection contact={home.contact} settings={settings} />
    </DepartmentPageShell>
  );
}

export default ContactPage;
