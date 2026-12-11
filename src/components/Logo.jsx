import { useId } from 'react';

export function LogoMark({ size = 34 }) {
  // A unique gradient id per instance: a hidden copy with the same id would break the visible one.
  const gid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <path d="M8 34h13l6-16 9 28 7-18 4 6h9" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PulseLine({ className = 'pulse-line' }) {
  return (
    <svg className={className} viewBox="0 0 340 40" aria-hidden="true" focusable="false">
      <path
        d="M0 22h70l12-16 14 32 14-26 10 10h32l8-8 10 14 10-8h160"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength="1"
      />
    </svg>
  );
}

export default function Logo({ className = 'topbar__brand' }) {
  return (
    <span className={className}>
      <LogoMark />
      <span>Pulse</span>
    </span>
  );
}
