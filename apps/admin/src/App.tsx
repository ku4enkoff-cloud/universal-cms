import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider, useAuth } from '@/lib/auth';
import { RequireAuth } from '@/components/RequireAuth';
import { AdminShell } from '@/components/layout/AdminShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { PagesListPage } from '@/features/pages/PagesListPage';
import { PageEditorPage } from '@/features/pages/PageEditorPage';
import { UsersPage } from '@/features/users/UsersPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { ContentTypesPage } from '@/features/content-types/ContentTypesPage';
import { EntryEditorPage } from '@/features/content-types/EntryEditorPage';
import { MenusPage } from '@/features/menus/MenusPage';
import { MediaPage } from '@/features/media/MediaPage';
import { FormsPage } from '@/features/forms/FormsPage';
import { SeoPage } from '@/features/seo/SeoPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function UsersRoute() {
  const { canManageUsers } = useAuth();
  if (!canManageUsers) return <Navigate to="/" replace />;
  return <UsersPage />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<AdminShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="pages" element={<PagesListPage />} />
                <Route path="pages/:id" element={<PageEditorPage />} />
                <Route path="content-types" element={<ContentTypesPage />} />
                <Route path="content-types/:key/entries/:id" element={<EntryEditorPage />} />
                <Route path="menus" element={<MenusPage />} />
                <Route path="media" element={<MediaPage />} />
                <Route path="forms" element={<FormsPage />} />
                <Route path="seo" element={<SeoPage />} />
                <Route path="users" element={<UsersRoute />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster richColors position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
