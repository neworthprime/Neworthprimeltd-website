import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface SmartImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  loading?: 'eager' | 'lazy';
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  fallbackSubtitle,
  loading = 'eager',
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#080D1B] via-[#131C31] to-[#1B4332] text-white p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 text-[#D4AA54] mb-3 opacity-90" />
        {fallbackTitle && (
          <p className="font-display text-xl font-semibold tracking-tight text-white">
            {fallbackTitle}
          </p>
        )}
        {fallbackSubtitle && (
          <p className="text-xs text-stone-300 mt-1">{fallbackSubtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
