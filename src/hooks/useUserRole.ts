'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { clearAdminToken, getAdminToken } from '@/lib/api';

export type UserRole = 'visitor' | 'staff' | 'curator';

export function getStoredWritePin(): string | null {
  return null;
}

function subscribeRole(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', cb);
  window.addEventListener('cafepulse_role_changed', cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener('cafepulse_role_changed', cb);
  };
}

function getRoleSnapshot(): UserRole {
  return getAdminToken() ? 'curator' : 'visitor';
}

function getServerRoleSnapshot(): UserRole {
  return 'visitor';
}

export function useUserRole() {
  const role = useSyncExternalStore(subscribeRole, getRoleSnapshot, getServerRoleSnapshot);

  const loginWithPin = useCallback((): UserRole | null => {
    return null;
  }, []);

  const loginAsCurator = useCallback((): boolean => {
    return false;
  }, []);

  const logoutToVisitor = useCallback(() => {
    clearAdminToken();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('cafepulse_role_changed'));
    }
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
