import React, { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../state/useAuthStore';
import { refreshAccessToken } from '../hooks/api';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const username = useAuthStore((s) => s.username);
  const logout = useAuthStore((s) => s.logout);

  const location = useLocation();
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated());
  const [checkingSession, setCheckingSession] = useState(false);

  useEffect(() => {
    if (useAuthStore.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsub = useAuthStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    const hasAccess = isAuthenticated && Boolean(token);
    if (hasAccess) return;

    // Only attempt silent refresh if there was a prior session hint and no active in-memory token.
    if (!user && !username) return;

    let active = true;
    setCheckingSession(true);

    refreshAccessToken()
      .catch(() => {
        if (!active) return;
        logout();
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [hydrated, isAuthenticated, token, user, username, logout]);

  if (!hydrated || checkingSession) {
    return (
      <div className="h-dvh w-full flex items-center justify-center bg-gray-950 text-sm text-gray-400">
        Restoring session...
      </div>
    );
  }

  const hasAccess = isAuthenticated && Boolean(token);
  if (!hasAccess) {
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;