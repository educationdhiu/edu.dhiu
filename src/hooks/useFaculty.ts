import { useEffect, useMemo, useState } from 'react';
import { subscribeFaculty, subscribeFacultyBySlug } from '../services';
import type { FacultyMember } from '../types';
import { usePublicDataContext } from './PublicDataContext';
import { useAuth } from './useAuth';

export function useFaculty(options?: { includeHidden?: boolean }) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeHidden = Boolean(options?.includeHidden && isAdmin);
  const useSharedCache = !includeHidden && Boolean(ctx);

  const [data, setData] = useState<FacultyMember[]>([]);
  const [isFromFirestore, setIsFromFirestore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (useSharedCache || !authReady) return;
    setLoading(true);
    const unsubscribe = subscribeFaculty(
      { includeHidden },
      (members) => {
        setData(includeHidden ? members : members.filter((m) => m.visible));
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
  }, [authReady, includeHidden, useSharedCache]);

  if (useSharedCache && ctx) {
    return ctx.faculty;
  }

  return { data, loading, error, isFromFirestore };
}

export function useFacultyBySlug(
  slugOrId: string | undefined,
  options?: { includeHidden?: boolean },
) {
  const ctx = usePublicDataContext();
  const { authReady, isAdmin } = useAuth();
  const includeHidden = Boolean(options?.includeHidden && isAdmin);
  const useSharedCache = !includeHidden && Boolean(ctx);

  const [data, setData] = useState<FacultyMember | null>(null);
  const [isFromFirestore, setIsFromFirestore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (useSharedCache) return;
    if (!authReady || !slugOrId) {
      if (!slugOrId) {
        setData(null);
        setIsFromFirestore(false);
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    const unsubscribe = subscribeFacultyBySlug(
      slugOrId,
      { includeHidden },
      (member, fromFirestore) => {
        if (member && (includeHidden || member.visible)) {
          setData(member);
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
  }, [authReady, slugOrId, includeHidden, useSharedCache]);

  const cachedResult = useMemo(() => {
    if (!useSharedCache || !ctx) return null;
    if (!slugOrId) {
      return { data: null, loading: false, error: null as Error | null, isFromFirestore: false };
    }
    const match =
      ctx.faculty.data.find((f) => f.visible && (f.slug === slugOrId || f.id === slugOrId)) ?? null;
    return {
      data: match,
      loading: ctx.faculty.loading,
      error: ctx.faculty.error,
      isFromFirestore: Boolean(match && ctx.faculty.isFromFirestore),
    };
  }, [useSharedCache, ctx, slugOrId]);

  if (cachedResult) {
    return cachedResult;
  }

  return { data, loading, error, isFromFirestore };
}

/** Backwards-compatible alias for earlier imports */
export function useFacultyById(id: string | undefined) {
  return useFacultyBySlug(id);
}
