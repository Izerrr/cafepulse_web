'use client';

import { useEffect, useState } from 'react';

const MOBILE_QUERY = '(max-width: 1023px)';

/**
 * Returns null until mounted on the client (SSR-safe, avoids hydration mismatch
 * and prevents mounting both desktop and mobile Leaflet maps simultaneously).
 */
export function useIsMobile(): boolean | null {
  const [isMobile, setIsMobile] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}
