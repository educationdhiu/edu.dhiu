import {
  BookOpen,
  CalendarDays,
  FileText,
  FolderOpen,
  Home,
  Images,
  Mail,
  Shield,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../hooks';

interface GuideSection {
  title: string;
  subtitle: string;
  to?: string;
  linkLabel?: string;
  icon: LucideIcon;
  superAdminOnly?: boolean;
  steps: string[];
}

const GUIDE_SECTIONS: GuideSection[] = [
  {
    title: 'Publishing a Journal Story',
    subtitle: 'Articles, interviews, research notes, and student voices',
    to: '/admin/journal',
    linkLabel: 'Open Journal Manager',
    icon: BookOpen,
    steps: [
      'Select "New Post" and enter the title, category, author name, publication date, and a short summary (excerpt) for cards and search engines.',
      'Upload a cover image (JPG, PNG, WebP, or AVIF up to 2 MB) and write descriptive alt text for screen readers.',
      'Draft the body using the rich text editor. Headings (H2) automatically build the reader Table of Contents on the public article page.',
      'Keep Status on "Draft" while editing. Click "Preview" at any time, or set a future Scheduled Publish Date to release the piece automatically when that date arrives.',
      'Change Status to "Published" and save to make the article immediately visible on the website.',
    ],
  },
  {
    title: 'Adding an Event or Announcement',
    subtitle: 'Seminars, colloquia, calls for papers, and official notices',
    to: '/admin/updates',
    linkLabel: 'Open Updates Manager',
    icon: CalendarDays,
    steps: [
      'Select "New Update" and choose either "Event" (includes venue, time, end date, and Add-to-Calendar export) or "Announcement" (supports an Official Notice label).',
      'Events are categorised automatically as "Upcoming" or "Past" based on the event date — no manual status switching is needed after an event concludes.',
      'Toggle "Pinned" on urgent notices to keep them at the top of the public News & Events list.',
      'Add an optional registration link or department email (mailto:) to show an action button on the event detail page.',
    ],
  },
  {
    title: 'Updating Homepage Content & Section Order',
    subtitle: 'Hero, Academic Spotlight, Four Pillars, Pull Quote, and Contact details',
    to: '/admin/homepage',
    linkLabel: 'Open Homepage Editor',
    icon: Home,
    steps: [
      'Choose a section tab on the left (Hero & Stats, Spotlight, About & Pillars, Pull Quote, or any section introduction) and save each section independently.',
      'Upload or replace banner photographs directly inside Hero, Spotlight, and About tabs.',
      'Use "Accent Italic Highlighted Words" to emphasise one or two key phrases in serif section headings.',
      'Open "Order & Visibility" to drag sections into a new order or temporarily hide a section without deleting its text.',
      'Use "Reset section" only if you wish to restore a section back to its original departmental copy.',
    ],
  },
  {
    title: 'Editing Departmental Pages & Structured Sections',
    subtitle: 'About, Vision & Mission, Programs, Research, Contact & SEO headers',
    to: '/admin/pages',
    linkLabel: 'Open Page Manager',
    icon: FileText,
    steps: [
      'Select any of the 10 departmental routes (About, Vision & Mission, Academic Programs, Faculty, Research, Journal, Updates, Gallery, Contact, or Home metadata) from the left index.',
      'Update the eyebrow, page heading, subtitle, hero banner image, rich narrative essay, and add or reorder structured content cards.',
      'Switch to the "Live Preview" tab before saving to review typography, imagery, and card hierarchy.',
    ],
  },
  {
    title: 'Managing Firebase Storage Media Library',
    subtitle: 'Central vault for uploaded images across all folders',
    to: '/admin/media',
    linkLabel: 'Open Media Library',
    icon: FolderOpen,
    steps: [
      'Browse assets across all seven Storage folders (home, pages, gallery, posts, faculty, updates, branding) or filter by category.',
      'Drag and drop one or multiple optimized images directly into any target folder, preview them full-size, or copy their permanent Storage URLs.',
      'Delete unused images safely with confirmation to keep departmental Storage clean.',
    ],
  },
  {
    title: 'Managing Faculty Profiles & Portrait Framing',
    subtitle: 'Scholar directory, qualifications, teaching areas, and publications',
    to: '/admin/faculty',
    linkLabel: 'Open Faculty Manager',
    icon: Users,
    steps: [
      'Add or edit a faculty member to manage their designation, department role, degrees, research interests, teaching areas, selected publications, and external academic links (ORCID, Google Scholar).',
      'After uploading a portrait (up to 8 MB), click or drag the focal point picker so faces remain centred cleanly on both cards and profile headers.',
      'Use the up/down arrows on the Faculty list to control display order, or toggle visibility off to hide a profile from the public directory without deleting it.',
      'Journal articles whose author name matches a faculty member are linked automatically under "Articles in the Department Journal" on their profile.',
    ],
  },
  {
    title: 'Uploading & Curating Campus Gallery Images',
    subtitle: 'Department photography and visual highlights',
    to: '/admin/gallery',
    linkLabel: 'Open Gallery Manager',
    icon: Images,
    steps: [
      'Upload JPG, PNG, WebP, or AVIF images (up to 5 MB). Images are compressed automatically in the browser before upload so pages load quickly on mobile networks.',
      'Always enter clear alt text and a short caption so every photograph is accessible and well contextualised.',
      'Mark one photograph as "Featured" to highlight it prominently in the Campus Life section of the homepage.',
      'Deleting or replacing an uploaded image automatically removes the previous file from Firebase Storage.',
    ],
  },
  {
    title: 'Reading & Exporting Contact Enquiries',
    subtitle: 'Public correspondence inbox',
    to: '/admin/messages',
    linkLabel: 'Open Messages Inbox',
    icon: Mail,
    steps: [
      'Messages submitted from the homepage contact form appear in real time with an unread badge in the sidebar.',
      'Selecting an unread message marks it as read automatically. Use "Reply by email" to respond directly from your mail client with the subject pre-filled.',
      'Archive resolved correspondence to keep the main inbox tidy, or click "Export CSV" to download the currently filtered enquiries for departmental records.',
    ],
  },
  {
    title: 'Superadmin Responsibilities',
    subtitle: 'Site Settings, Administrator Accounts, and Activity Log',
    to: '/admin/admins',
    linkLabel: 'Open Administrators',
    icon: Shield,
    superAdminOnly: true,
    steps: [
      'Site Settings: update the department name, logo, favicon, social links, navigation order, default social share image, top announcement banner, or maintenance mode.',
      'Adding a new administrator: first create the user in Firebase Console (Authentication -> Users -> Add user) and copy their UID, then add their UID, email, name, and role (Editor or Superadmin) under Admins.',
      'Revoking access: toggle an administrator to Disabled under Admins. Their access is revoked immediately on the next request without waiting for a token refresh.',
      'Activity Log: review a chronological record of sign-ins, content publications, deletions, and role updates for institutional accountability.',
    ],
  },
];

export function AdminGuidePage() {
  const { isSuperAdmin } = useAuth();

  const visibleSections = GUIDE_SECTIONS.filter(
    (section) => !section.superAdminOnly || isSuperAdmin,
  );

  return (
    <div className="space-y-6">
      <div className="max-w-3xl">
        <p className="font-sans text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
          Departmental Handbook
        </p>
        <h2 className="mt-1 font-serif text-2xl font-medium text-ink">
          Administrator Guide
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          A plain-language reference for editors and superadmins managing the Department of
          Educational Leadership &amp; Management website. Every change saved here updates the
          public website immediately.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5">
        {visibleSections.map((section, index) => {
          const Icon = section.icon;
          return (
            <section
              key={section.title}
              className="rounded-sm border border-border bg-surface p-5 sm:p-6"
            >
              <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm bg-primary-soft text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="font-mono text-[11px] text-muted">
                      {String(index + 1).padStart(2, '0')}
                      {section.superAdminOnly ? ' · Superadmin only' : ''}
                    </p>
                    <h3 className="font-serif text-lg font-medium text-ink">{section.title}</h3>
                    <p className="text-xs text-muted">{section.subtitle}</p>
                  </div>
                </div>

                {section.to && section.linkLabel ? (
                  <Link
                    to={section.to}
                    className="inline-flex shrink-0 items-center self-start rounded-sm border border-border bg-bg/60 px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:border-primary/40 hover:bg-primary-soft sm:self-center"
                  >
                    {section.linkLabel}
                  </Link>
                ) : null}
              </div>

              <ol className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/90">
                {section.steps.map((step, stepIdx) => (
                  <li key={stepIdx} className="flex items-start gap-3">
                    <span className="mt-0.5 font-mono text-xs font-medium text-accent-text">
                      {stepIdx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>

      <section className="rounded-sm border border-border bg-primary-soft/45 p-5 sm:p-6">
        <h3 className="font-serif text-base font-medium text-ink">Good editorial habits</h3>
        <ul className="mt-3 space-y-2 text-xs leading-relaxed text-muted">
          <li>
            · Always keep unfinished articles and notices in <strong>Draft</strong> status until
            dates, names, and links have been proofread.
          </li>
          <li>
            · Write concise alt text for every uploaded image so visually impaired visitors and
            search engines understand each photograph.
          </li>
          <li>
            · Change your password promptly from{' '}
            <Link to="/admin/account" className="font-medium text-primary underline underline-offset-2">
              Account &amp; security
            </Link>{' '}
            if you ever sign in on a shared university workstation, and always click{' '}
            <strong>Sign out</strong> when finished.
          </li>
        </ul>
      </section>
    </div>
  );
}
