import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

const PUBLIC_ROUTES = ['/login', '/register', '/verify-email', '/forgot-password', '/owner/login'];

function isPublic(path: string) {
  return PUBLIC_ROUTES.some((route) => path === route || path.startsWith(`${route}/`));
}

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const { user, profile, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (loading) return;

    if (!user) {
      if (!isPublic(location.pathname)) {
        navigate('/login', { state: { from: location.pathname }, replace: true });
      }
      return;
    }

    if (profile && !profile.email_verified && location.pathname !== '/verify-email') {
      navigate('/verify-email', { replace: true });
      return;
    }

    if (profile?.email_verified && isPublic(location.pathname) && location.pathname !== '/owner/login') {
      navigate('/', { replace: true });
      return;
    }

    if (location.pathname.startsWith('/admin') && profile && profile.role !== 'owner') {
      navigate('/', { replace: true });
    }
  }, [user, profile, loading, location.pathname, navigate]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="ed-meta">Loading MY CHUO</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
