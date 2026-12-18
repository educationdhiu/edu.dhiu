import { useEffect, useMemo, useState } from 'react';
import { sanitizePublicPageContent } from '../lib/format';
import { subscribePages } from '../services';
import type { DepartmentPageContent, PageId } from '../types';
import { FALLBACK_PAGES, usePublicDataContext } from './PublicDataContext';

interface UsePagesOptions {
  includeDrafts?: boolean;
}

export function usePages(options: UsePagesOptions = {}) {
  const ctx = usePublicDataContext();
  const [pages, setPages] = useState<DepartmentPageContent[]>(FALLBACK_PAGES);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isFromFirestore, setIsFromFirestore] = useState(false);

  const useShared = !options.includeDrafts && ctx !== null;

  useEffect(() => {
    if (useShared) return;

    const unsubscribe = subscribePages(
      { includeDrafts: Boolean(options.includeDrafts) },
      (items) => {
        setPages(items);
        setLoading(false);
        setError(null);
        setIsFromFirestore(items.length > 0);
      },
      (err) => {
        setError(err);
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [options.includeDrafts, useShared]);

  if (useShared && ctx) {
    return {
      ...ctx.pages,
      pages: ctx.pages.data,
    };
  }

  return { pages, data: pages, loading, error, isFromFirestore };
}

export function usePageContent(pageId: PageId) {
  const result = usePages();
  const fallback = FALLBACK_PAGES.find((p) => p.id === pageId) ?? FALLBACK_PAGES[0];
  const rawPage = result.data.find((p) => p.id === pageId) ?? fallback;
  const page = useMemo(() => sanitizePublicPageContent(rawPage), [rawPage]);
  return {
    page,
    loading: result.loading,
    error: result.error,
    isFromFirestore: result.isFromFirestore,
  };
}
