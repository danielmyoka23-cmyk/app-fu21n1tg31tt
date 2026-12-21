import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import IntersectObserver from '@/components/common/IntersectObserver';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/components/common/ThemeProvider';
import { RouteGuard } from '@/components/common/RouteGuard';
import { OfflineScreen } from '@/components/common/OfflineScreen';
import { pauseAllMedia } from '@/lib/audioController';

import { routes } from './routes';

function MediaLifecycle() {
  const location = useLocation();

  useEffect(() => {
    pauseAllMedia();
  }, [location.pathname]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) pauseAllMedia();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    (window as unknown as { __mychuoReady?: boolean }).__mychuoReady = true;
  }, []);

  return null;
}

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <OfflineScreen />
      <Router>
        <MediaLifecycle />
        <AuthProvider>
          <RouteGuard>
            <IntersectObserver />
            <div className="flex min-h-screen flex-col">
              <main className="flex-grow">
                <Routes>
                  {routes.map((route) => (
                    <Route key={route.path} path={route.path} element={route.element} />
                  ))}
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
            </div>
            <Toaster position="top-center" richColors />
          </RouteGuard>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
};

export default App;
