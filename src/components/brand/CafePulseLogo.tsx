import React from 'react';

interface CafePulseLogoMarkProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Single source of truth for the cafepulse. "Pulse Steam" brand mark:
 * rising coffee steam that transforms into a crema heartbeat pulse above an espresso cup.
 */
export default function CafePulseLogoMark({
  className = 'h-6 w-6',
  inverted = false,
}: CafePulseLogoMarkProps) {
  const cupColor = inverted ? '#FFFFFF' : '#1E1714';
  const steamColor = inverted ? '#E08E45' : '#C86237';

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M9 13.5H13.5L16.2 7L19.8 16L22.5 10.5L24.5 13.5H27.5"
        stroke={steamColor}
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 18.5H28.5V23.5C28.5 29.3 24 33.5 18.5 33.5C13 33.5 8.5 29.3 8.5 23.5V18.5Z"
        fill={cupColor}
      />
      <path
        d="M28.5 20.5H31C33.1 20.5 34.5 22 34.5 24C34.5 26 33.1 27.5 31 27.5H28"
        stroke={cupColor}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
