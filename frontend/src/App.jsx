import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import ModulePage from './pages/ModulePage';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
function Guard({ children, roles }) {
  const { user, ready } = useAuth();
  if (!ready)
    return (
      <div className="grid min-h-screen place-items-center text-sm text-brand-600">
        Preparing your workspace...
      </div>
    );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
function Shell() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Guard>
            <AppLayout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />
        {[
          'customers',
          'employees',
          'departments',
          'tasks',
          'requests',
          'reports',
          'activity',
          'notifications',
        ].map((m) => (
          <Route key={m} path={m} element={<ModulePage module={m} />} />
        ))}
        <Route
          path="users"
          element={
            <Guard roles={['admin']}>
              <ModulePage module="users" />
            </Guard>
          }
        />
        <Route
          path="settings"
          element={
            <Guard roles={['admin']}>
              <Settings />
            </Guard>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Shell />
      </AuthProvider>
    </BrowserRouter>
  );
}
