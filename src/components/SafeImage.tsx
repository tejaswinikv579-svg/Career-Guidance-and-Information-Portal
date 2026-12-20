import { useState } from 'react';
import { GraduationCap } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

/**
 * Image wrapper enforcing referrerPolicy and a clean CSS fallback so
 * broken image icons can never appear.
 */
export function SafeImage({ src, alt, className = '', fallbackLabel }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className={`cgp-img-fallback ${className}`} role="img" aria-label={alt}>
        <GraduationCap size={32} strokeWidth={1.6} aria-hidden="true" />
        <span className="fw-semibold small">{fallbackLabel || alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}
