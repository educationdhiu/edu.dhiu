import { useEffect, useState } from 'react';
import { subscribeAdmins } from '../services';
import type { AdminUser } from '../types';
import { useAuth } from './useAuth';

export function useAdmins() {
  const { authReady, isAdmin } = useAuth();
  const [data, setData] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!isAdmin) {
      setData([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeAdmins(
      (admins) => {
        setData(admins);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [authReady, isAdmin]);

  return { data, loading, error };
}
