import { Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { AdminRoute, ProtectedRoute } from '@/components/ProtectedRoute';
import { AuthProvider } from '@/context/AuthContext';
import { AdminPage } from '@/pages/AdminPage';
import { AuthPage } from '@/pages/AuthPage';
import { EventsPage } from '@/pages/EventsPage';
import { MyBookingsPage } from '@/pages/MyBookingsPage';

export function App() {
  return (
    <AuthProvider>
      <div className="min-h-screen w-full overflow-x-clip bg-background text-foreground">
        <Navbar />
        <main>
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
        </main>
      </div>
    </AuthProvider>
  );
}

export default App;
