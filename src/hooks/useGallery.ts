import type { GalleryItem } from '../types';
import { usePublicDataContext } from './PublicDataContext';

export function useGallery() {
  const ctx = usePublicDataContext();
  if (ctx) {
    return ctx.gallery;
  }
  return {
    data: [] as GalleryItem[],
    loading: false,
    error: null as Error | null,
    isFromFirestore: false,
  };
}
