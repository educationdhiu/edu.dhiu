import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { PublicLayout } from './components/layout/PublicLayout';
import { Container, ErrorBoundary, Skeleton } from './components/ui';
import { AuthProvider, PublicDataProvider } from './hooks';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const VisionMissionPage = lazy(() => import('./pages/VisionMissionPage'));
const ProgramsPage = lazy(() => import('./pages/ProgramsPage'));
const ResearchPage = lazy(() => import('./pages/ResearchPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const UpdatesPage = lazy(() => import('./pages/UpdatesPage'));
const UpdateDetailPage = lazy(() => import('./pages/UpdateDetailPage'));
const JournalPage = lazy(() => import('./pages/JournalPage'));
const JournalDetailPage = lazy(() => import('./pages/JournalDetailPage'));
const FacultyPage = lazy(() => import('./pages/FacultyPage'));
const FacultyDetailPage = lazy(() => import('./pages/FacultyDetailPage'));
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminApp = lazy(() => import('./admin/AdminApp'));

function RouteLoadingFallback() {
  return (
    <div className="bg-bg py-16">
      <Container>
        <Skeleton className="h-3 w-36" />
        <Skeleton className="mt-5 h-9 w-2/3 max-w-xl" />
        <Skeleton className="mt-4 h-4 w-full max-w-2xl" />
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      </Container>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <PublicDataProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                {/* Public Departmental Website */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/vision-mission" element={<VisionMissionPage />} />
                  <Route path="/programs" element={<ProgramsPage />} />
                  <Route path="/research" element={<ResearchPage />} />
                  <Route path="/gallery" element={<GalleryPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/updates" element={<UpdatesPage />} />
                  <Route path="/updates/:slug" element={<UpdateDetailPage />} />
                  <Route path="/journal" element={<JournalPage />} />
                  <Route path="/journal/:slug" element={<JournalDetailPage />} />
                  <Route path="/faculty" element={<FacultyPage />} />
                  <Route path="/faculty/:slug" element={<FacultyDetailPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Administration Authentication & Lazy-Loaded Dashboard Bundle */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/*" element={<AdminApp />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </PublicDataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
