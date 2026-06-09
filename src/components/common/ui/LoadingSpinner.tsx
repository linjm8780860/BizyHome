'use client';

interface LoadingSpinnerProps {
  size?: number;
  className?: string;
}

export default function LoadingSpinner({ size = 48, className = '' }: LoadingSpinnerProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={`animate-spin ${className}`}
      style={{ animationDuration: '1.2s' }}
    >
      <circle
        cx="24"
        cy="24"
        r="20"
        fill="none"
        stroke="url(#spinnerGradient)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="spinnerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(110, 41, 246, 0)" />
          <stop offset="100%" stopColor="#6E29F6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
