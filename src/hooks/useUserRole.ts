'use client';

import { useState, useCallback } from 'react';
import { clearAdminToken, getAdminToken } from '@/lib/api';

export type UserRole = 'visitor' | 'staff' | 'curator';

export function getStoredWritePin(): string | null {
  return null;
}

export function useUserRole() {
  const [role, setRole] = useState<UserRole>(() => {
    if (typeof window === 'undefined') return 'visitor';
    return getAdminToken() ? 'curator' : 'visitor';
  });

  const loginWithPin = useCallback((): UserRole | null => {
    return null;
  }, []);

  const loginAsCurator = useCallback((): boolean => {
    return false;
  }, []);

  const logoutToVisitor = useCallback(() => {
    clearAdminToken();
    setRole('visitor');
  }, []);

  return {
    role,
    isCurator: role === 'curator',
    isStaff: false,
    isDeveloper: role === 'curator',
    loginWithPin,
    loginAsCurator,
    logoutToVisitor,
  };
}
