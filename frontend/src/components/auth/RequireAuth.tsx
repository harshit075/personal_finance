import { PropsWithChildren } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Navigate, useLocation } from 'react-router-dom';
import { getMe } from '../../lib/auth';

export function RequireAuth({ children }: PropsWithChildren) {
  const location = useLocation();
  const { data, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
    retry: false
  });

  if (isLoading) {
    return (
      <div className="min-h-screen grid place-items-center text-slate-300">
        Loading…
      </div>
    );
  }

  if (!data?.user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

