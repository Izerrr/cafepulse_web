'use client';

import { useState, useCallback } from 'react';

export type UserRole = 'visitor' | 'staff' | 'curator';

const STORAGE_KEY = 'cafepulse_user_role';
const PIN_STORAGE_KEY = 'cafepulse_user_pin';
const CURATOR_PIN = 'cafepulse2026';
const STAFF_PIN = 'staffsolo2026';

export function getStoredWritePin(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(PIN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function useUserRole() {
  const [role, setRole] = useState<UserRole>(() => {
    if (typeof window === 'undefined') return 'visitor';
    try {
      const saved = localStorage.getItem(STORAGE_KEY) as UserRole | null;
      if (saved === 'curator' || saved === 'staff' || saved === 'visitor') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'visitor';
  });

  const loginWithPin = useCallback((pin: string): UserRole | null => {
    const clean = pin.trim();
    if (clean === CURATOR_PIN) {
      setRole('curator');
      try {
        localStorage.setItem(STORAGE_KEY, 'curator');
        localStorage.setItem(PIN_STORAGE_KEY, clean);
      } catch {
        // ignore storage errors
      }
      return 'curator';
    }
    if (clean === STAFF_PIN) {
      setRole('staff');
      try {
        localStorage.setItem(STORAGE_KEY, 'staff');
        localStorage.setItem(PIN_STORAGE_KEY, clean);
      } catch {
        // ignore storage errors
      }
      return 'staff';
    }
    return null;
  }, []);

  const loginAsCurator = useCallback(
    (pin: string): boolean => {
      return loginWithPin(pin) !== null;
    },
    [loginWithPin]
  );

  const logoutToVisitor = useCallback(() => {
    setRole('visitor');
    try {
      localStorage.setItem(STORAGE_KEY, 'visitor');
      localStorage.removeItem(PIN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  return {
    role,
    isCurator: role === 'curator' || role === 'staff',
    isStaff: role === 'staff',
    isDeveloper: role === 'curator',
    loginWithPin,
    loginAsCurator,
    logoutToVisitor,
  };
}
