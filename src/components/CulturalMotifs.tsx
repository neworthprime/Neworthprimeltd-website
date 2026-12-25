import { useId } from 'react';

export function KenteAccentStrip({ className = '' }: { className?: string }) {
  const rawId = useId();
  const patternId = `kente-weave-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div className={`w-full overflow-hidden select-none ${className}`} aria-hidden="true">
      <svg
        viewBox="0 0 1200 10"
        preserveAspectRatio="none"
        className="w-full h-[6px] block"
      >
        <defs>
          <pattern
            id={patternId}
            x="0"
            y="0"
            width="120"
            height="10"
            patternUnits="userSpaceOnUse"
          >
            <rect x="0" y="0" width="40" height="10" fill="#080D1B" />
            <rect x="40" y="0" width="24" height="10" fill="#B58938" />
            <rect x="64" y="0" width="28" height="10" fill="#1B4332" />
            <rect x="92" y="0" width="14" height="10" fill="#D4AA54" />
            <rect x="106" y="0" width="14" height="10" fill="#8C2D19" />
            <line x1="0" y1="5" x2="120" y2="5" stroke="#FAF9F6" strokeOpacity="0.25" strokeWidth="1" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="1200" height="10" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}

export function AdinkraSeal({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" />
      <rect
        x="13"
        y="13"
        width="22"
        height="22"
        transform="rotate(45 24 24)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <circle cx="24" cy="24" r="4.5" stroke="currentColor" strokeWidth="1.25" />
      <path d="M24 6V12M24 36V42M6 24H12M36 24H42" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}
