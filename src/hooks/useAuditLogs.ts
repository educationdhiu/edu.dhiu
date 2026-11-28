import { useEffect, useState } from 'react';
import { subscribeAuditLogs } from '../services';
import type { AuditLog } from '../types';
import { useAuth } from './useAuth';

export function useAuditLogs(maxItems = 50) {
  const { authReady, isSuperAdmin, role } = useAuth();
  const [data, setData] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!isSuperAdmin) {
      setData([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeAuditLogs(
      role,
      (logs) => {
        setData(logs);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
      maxItems,
    );
    return () => unsubscribe();
  }, [authReady, isSuperAdmin, role, maxItems]);

  return { data, loading, error };
}
