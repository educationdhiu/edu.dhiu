import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Skeleton } from '../components/ui';
import { useAuth } from '../hooks';
import { AdminLayout } from './AdminLayout';
import { AccessDeniedView } from './components/AccessDeniedView';
import { ForcePasswordChangeView } from './components/ForcePasswordChangeView';
import { ToastProvider } from './components/ToastProvider';
import { AdminAccountPage } from './pages/AdminAccountPage';
import { AdminActivityPage } from './pages/AdminActivityPage';
import { AdminAdminsPage } from './pages/AdminAdminsPage';
import { AdminFacultyPage } from './pages/AdminFacultyPage';
import { AdminGalleryPage } from './pages/AdminGalleryPage';
import { AdminGuidePage } from './pages/AdminGuidePage';
import { AdminHomepagePage } from './pages/AdminHomepagePage';
import { AdminJournalPage } from './pages/AdminJournalPage';
import { AdminMediaPage } from './pages/AdminMediaPage';
import { AdminMessagesPage } from './pages/AdminMessagesPage';
import { AdminOverviewPage } from './pages/AdminOverviewPage';
import { AdminPagesPage } from './pages/AdminPagesPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { AdminUpdatesPage } from './pages/AdminUpdatesPage';

function AdminGuardSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="w-full max-w-sm space-y-4 rounded-sm border border-border bg-surface p-8">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    </div>
  );
}

/**
 * Lazy-loaded Administration bundle root.
 * Enforces authentication, role authorization, active status, and mandatory
 * first-login password replacement before rendering the dashboard shell.
 */
export default function AdminApp() {
  const { user, isAdmin, isSuperAdmin, mustChangePassword, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return <AdminGuardSkeleton />;
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return <AccessDeniedView />;
  }

  if (mustChangePassword) {
    return <ForcePasswordChangeView />;
  }

  return (
    <ToastProvider>
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="journal" element={<AdminJournalPage />} />
          <Route path="updates" element={<AdminUpdatesPage />} />
          <Route path="gallery" element={<AdminGalleryPage />} />
          <Route path="faculty" element={<AdminFacultyPage />} />
          <Route path="homepage" element={<AdminHomepagePage />} />
          <Route path="pages" element={<AdminPagesPage />} />
          <Route path="media" element={<AdminMediaPage />} />
          <Route path="messages" element={<AdminMessagesPage />} />
          <Route path="guide" element={<AdminGuidePage />} />
          <Route path="account" element={<AdminAccountPage />} />

          {/* Superadmin-only routes */}
          <Route
            path="settings"
            element={isSuperAdmin ? <AdminSettingsPage /> : <Navigate to="/admin" replace />}
          />
          <Route
            path="admins"
            element={isSuperAdmin ? <AdminAdminsPage /> : <Navigate to="/admin" replace />}
          />
          <Route
            path="activity"
            element={isSuperAdmin ? <AdminActivityPage /> : <Navigate to="/admin" replace />}
          />

          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    </ToastProvider>
  );
}
