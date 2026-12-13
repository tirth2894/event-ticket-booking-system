import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { AdminRoute, ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { EventsPage } from '@/pages/EventsPage';

const AuthPage = lazy(() =>
  import('@/pages/AuthPage').then((mod) => ({ default: mod.AuthPage })),
);
const MyBookingsPage = lazy(() =>
  import('@/pages/MyBookingsPage').then((mod) => ({
    default: mod.MyBookingsPage,
  })),
);
const AdminPage = lazy(() =>
  import('@/pages/AdminPage').then((mod) => ({ default: mod.AdminPage })),
);

function RouteLoadingFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="h-8 w-44 animate-pulse rounded-md bg-muted" />
      <div className="mt-4 h-32 animate-pulse rounded-md border border-border bg-muted/40" />
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
        <Navbar />
        <main>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<EventsPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminPage />
                  </AdminRoute>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </AuthProvider>
  );
}

export default App;
