import { useEffect, useMemo, useState } from 'react';
import { subscribeUpdateBySlug, subscribeUpdates } from '../services';
import type { UpdateItem } from '../types';
import { usePublicDataContext } from './PublicDataContext';
import { useAuth } from './useAuth';

export function useUpdates(options?: { includeDrafts?: boolean }) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeDrafts = Boolean(options?.includeDrafts && isAdmin);
  const useSharedCache = !includeDrafts && Boolean(ctx);

  const [data, setData] = useState<UpdateItem[]>([]);
  const [isFromFirestore, setIsFromFirestore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (useSharedCache || !authReady) return;
    setLoading(true);
    const unsubscribe = subscribeUpdates(
      { includeDrafts },
      (items) => {
        setData(includeDrafts ? items : items.filter((item) => item.status === 'published'));
        setIsFromFirestore(true);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [authReady, includeDrafts, useSharedCache]);

  if (useSharedCache && ctx) {
    return ctx.updates;
  }

  return { data, loading, error, isFromFirestore };
}

export function useUpdateBySlug(slug: string | undefined, options?: { includeDrafts?: boolean }) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeDrafts = Boolean(options?.includeDrafts && isAdmin);
  const useSharedCache = !includeDrafts && Boolean(ctx);

  const [data, setData] = useState<UpdateItem | null>(null);
  const [isFromFirestore, setIsFromFirestore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (useSharedCache) return;
    if (!authReady || !slug) {
      if (!slug) {
        setData(null);
        setIsFromFirestore(false);
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeUpdateBySlug(
      slug,
      { includeDrafts },
      (item, fromFirestore) => {
        if (item && (includeDrafts || item.status === 'published')) {
          setData(item);
          setIsFromFirestore(fromFirestore);
        } else {
          setData(null);
          setIsFromFirestore(false);
        }
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );
    return () => unsubscribe();
  }, [authReady, slug, includeDrafts, useSharedCache]);

  const cachedResult = useMemo(() => {
    if (!useSharedCache || !ctx) return null;
    if (!slug) {
      return { data: null, loading: false, error: null as Error | null, isFromFirestore: false };
    }
    const match = ctx.updates.data.find((u) => u.slug === slug) ?? null;
    return {
      data: match,
      loading: ctx.updates.loading,
      error: ctx.updates.error,
      isFromFirestore: Boolean(match && ctx.updates.isFromFirestore),
    };
  }, [useSharedCache, ctx, slug]);

  if (cachedResult) {
    return cachedResult;
  }

  return { data, loading, error, isFromFirestore };
}
