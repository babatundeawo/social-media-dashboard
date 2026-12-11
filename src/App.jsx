import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Shell from './components/Shell.jsx';
import { PageSkeleton } from './components/Skeleton.jsx';
import { AuthProvider, useAuth } from './lib/auth.jsx';
import { FilterProvider } from './lib/filters.jsx';
import { DataProvider } from './lib/store.jsx';
import { ThemeProvider } from './lib/theme.jsx';
import { ToastProvider } from './lib/toast.jsx';
import UpdateToast from './components/UpdateToast.jsx';
import Login from './pages/Login.jsx';

const Overview = lazy(() => import('./pages/Overview.jsx'));
const Posts = lazy(() => import('./pages/Posts.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));
const Goals = lazy(() => import('./pages/Goals.jsx'));
const Accounts = lazy(() => import('./pages/Accounts.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));

function Gate() {
  const { user, ready } = useAuth();
  if (!ready && !user) {
    return (
      <div className="boot" role="status">
        <span>Loading Pulse</span>
      </div>
    );
  }
  if (!user) return <Login />;

  return (
    <DataProvider>
      <FilterProvider>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Overview />} />
              <Route path="posts" element={<Posts />} />
              <Route path="reports" element={<Reports />} />
              <Route path="goals" element={<Goals />} />
              <Route path="accounts" element={<Accounts />} />
              <Route path="settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </FilterProvider>
    </DataProvider>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <HashRouter>
            <Gate />
          </HashRouter>
          <UpdateToast />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
