import { useEffect, useMemo, useState } from 'react';
import { subscribePostBySlug, subscribePosts } from '../services';
import type { Post } from '../types';
import { usePublicDataContext } from './PublicDataContext';
import { useAuth } from './useAuth';

export function usePosts(options?: { includeDrafts?: boolean }) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeDrafts = Boolean(options?.includeDrafts && isAdmin);
  const useSharedCache = !includeDrafts && Boolean(ctx);

  const [data, setData] = useState<Post[]>([]);
  const [isFromFirestore, setIsFromFirestore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (useSharedCache || !authReady) return;
    setLoading(true);
    const unsubscribe = subscribePosts(
      { includeDrafts },
      (items) => {
        setData(includeDrafts ? items : items.filter((post) => post.status === 'published'));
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
    return ctx.posts;
  }

  return { data, loading, error, isFromFirestore };
}

export function usePostBySlug(slug: string | undefined, options?: { includeDrafts?: boolean }) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeDrafts = Boolean(options?.includeDrafts && isAdmin);
  const useSharedCache = !includeDrafts && Boolean(ctx);

  const [data, setData] = useState<Post | null>(null);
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
    const unsubscribe = subscribePostBySlug(
      slug,
      { includeDrafts },
      (post, fromFirestore) => {
        if (post && (includeDrafts || post.status === 'published')) {
          setData(post);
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
    const match = ctx.posts.data.find((item) => item.slug === slug) ?? null;
    return {
      data: match,
      loading: ctx.posts.loading,
      error: ctx.posts.error,
      isFromFirestore: Boolean(match && ctx.posts.isFromFirestore),
    };
  }, [useSharedCache, ctx, slug]);

  if (cachedResult) {
    return cachedResult;
  }

  return { data, loading, error, isFromFirestore };
}
