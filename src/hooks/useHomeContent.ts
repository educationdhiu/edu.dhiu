import { FALLBACK_HOME, usePublicDataContext } from './PublicDataContext';

export function useHomeContent() {
  const ctx = usePublicDataContext();
  if (ctx) {
    return ctx.homeContent;
  }
  return {
    data: FALLBACK_HOME,
    loading: false,
    error: null as Error | null,
    isFromFirestore: false,
  };
}
