import { useEffect, useRef, useState } from 'react';
import { getInitials } from '../../lib/format';
import type { PhotoPosition } from '../../types';

interface FacultyPortraitProps {
  src?: string;
  name: string;
  position?: PhotoPosition;
  aspectClassName?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  priority?: boolean;
}

const INITIALS_SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-base',
  md: 'text-3xl sm:text-4xl',
  lg: 'text-4xl sm:text-5xl',
};

/**
 * Reusable scholarly portrait frame (4:5 default) with custom focal-point framing,
 * lazy loading + skeleton shimmer while loading, and an architectural initials monogram fallback.
 * Reused across public faculty cards, profile headers, author boxes, and admin previews.
 */
export function FacultyPortrait({
  src,
  name,
  position,
  aspectClassName = 'aspect-[4/5]',
  className = '',
  size = 'md',
  priority = false,
}: FacultyPortraitProps) {
  const trimmedSrc = src?.trim() ?? '';
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [trimmedSrc]);

  const showImage = trimmedSrc.length > 0 && !failed;
  const posX = typeof position?.x === 'number' ? Math.min(100, Math.max(0, position.x)) : 50;
  const posY = typeof position?.y === 'number' ? Math.min(100, Math.max(0, position.y)) : 20;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-border bg-primary-soft/60 ${aspectClassName} ${className}`}
    >
      {showImage ? (
        <>
          {!loaded ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 animate-pulse bg-border/70"
            />
          ) : null}
          <img
            ref={imgRef}
            src={trimmedSrc}
            alt={name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setLoaded(true)}
            onError={() => {
              setFailed(true);
              setLoaded(true);
            }}
            style={{ objectPosition: `${posX}% ${posY}%` }}
            className={`h-full w-full object-cover transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <div
          role="img"
          aria-label={`Portrait monogram for ${name}`}
          className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-primary-soft via-bg to-accent-soft/50 p-4 text-center"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 rounded-xs border border-primary/15"
          />
          <span
            className={`font-serif font-medium tracking-wider text-primary ${INITIALS_SIZE[size]}`}
          >
            {getInitials(name)}
          </span>
        </div>
      )}
    </div>
  );
}
