import { useMemo } from 'react';
import { sanitizePublicSiteSettings } from '../lib/format';
import { usePublicDataContext, FALLBACK_SETTINGS } from './PublicDataContext';

export function useSiteSettings() {
  const ctx = usePublicDataContext();
  if (ctx) {
    return ctx.siteSettings;
  }
  return {
    data: FALLBACK_SETTINGS,
    loading: false,
    error: null as Error | null,
    isFromFirestore: false,
  };
}

export function usePublicSiteSettings() {
  const result = useSiteSettings();
  return useMemo(
    () => ({
      ...result,
      data: sanitizePublicSiteSettings(result.data),
    }),
    [result],
  );
}
