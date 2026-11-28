import { useEffect, useState } from 'react';
import { subscribeContactMessages } from '../services';
import type { ContactMessage } from '../types';
import { useAuth } from './useAuth';

export function useMessages() {
  const { authReady, isAdmin } = useAuth();
  const [data, setData] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!authReady) return;
    if (!isAdmin) {
      setData([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeContactMessages(
      (messages) => {
        setData(messages);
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

  const unreadCount = data.filter((m) => m.status === 'unread').length;

  return { data, unreadCount, loading, error };
}
