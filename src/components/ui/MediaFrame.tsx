import { useEffect, useState } from 'react';
import { getInitials, sanitizeUrl } from '../../lib/format';

interface MediaFrameProps {
  src?: string;
  alt: string;
  fallbackLabel?: string;
  aspectClassName?: string;
  className?: string;
  priority?: boolean;
  zoomOnHover?: boolean;
  width?: number;
  height?: number;
}

/**
 * Resilient editorial media container that guarantees zero broken image frames
 * and supports subtle hover zoom and above-the-fold priority hints.
 */
export function MediaFrame({
  src,
  alt,
  fallbackLabel,
  aspectClassName = 'aspect-[4/3]',
  className = '',
  priority = false,
  zoomOnHover = true,
  width = 1200,
  height = 900,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = sanitizeUrl(src, { allowRelative: true, allowMailto: false, allowHash: false });
  useEffect(() => {
    setFailed(false);
  }, [safeSrc]);
  const showImage = Boolean(safeSrc && !failed);

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-border bg-sand-soft ${aspectClassName} ${className}`}
    >
      {showImage ? (
        <img
          src={safeSrc}
          alt={alt}
          width={width}
          height={height}
          referrerPolicy="no-referrer"
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : undefined}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${
            zoomOnHover
              ? 'transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]'
              : ''
          }`}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-sand via-bg to-accent-soft/65 p-6 text-center">
          <span className="font-serif text-2xl font-medium tracking-wide text-primary">
            {getInitials(fallbackLabel || alt)}
          </span>
          {fallbackLabel ? (
            <span className="mt-2 max-w-[14rem] text-xs leading-snug text-muted">
              {fallbackLabel}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
