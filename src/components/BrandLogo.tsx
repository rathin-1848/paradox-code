import React from 'react';

interface BrandLogoProps {
  size?: number;
  showWordmark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({size = 28, showWordmark = true}) => {
  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#0F172A" />
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="12"
          stroke="#7C3AED"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <circle
          cx="32"
          cy="32"
          r="19"
          stroke="url(#pcBrandGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="88 26"
        />
        <path
          d="M26 25L19 32L26 39"
          stroke="#F8FAFC"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M38 25L45 32L38 39"
          stroke="#22D3EE"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M34 23L30 41"
          stroke="#7C3AED"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="pcBrandGrad" x1="13" y1="13" x2="51" y2="51" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7C3AED" />
            <stop offset="0.5" stopColor="#6366F1" />
            <stop offset="1" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
          Paradox Code
        </span>
      )}
    </div>
  );
};
