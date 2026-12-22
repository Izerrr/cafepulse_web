'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { X, ShieldCheck, ArrowRight, LogOut } from 'lucide-react';
import { UserRole } from '@/hooks/useUserRole';

interface UserAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  role: UserRole;
  onLoginCurator?: (pin: string) => boolean;
  onLogoutVisitor: () => void;
  pendingActionMessage?: string | null;
  onSuccessAuth?: () => void;
}

export const UserAccessModal: React.FC<UserAccessModalProps> = ({
  isOpen,
  onClose,
  role,
  onLogoutVisitor,
  pendingActionMessage,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isAdmin = role === 'curator' || role === 'staff';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-roast-950/55 backdrop-blur-sm" onClick={onClose} />

      <div
        role="dialog"
        aria-modal="true"
        className="relative z-10 w-full max-w-md rounded-3xl border border-canvas-border bg-white p-6 shadow-2xl space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-crema-500/15 text-crema-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-roast-900">
                {isAdmin ? 'Sesi Admin Aktif' : 'Akses Admin Diperlukan'}
              </h2>
              <p className="text-[11px] text-roast-500">CafePulse Solo</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-canvas-border text-roast-400 hover:text-roast-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-roast-600">
          {pendingActionMessage ||
            'Pengelolaan kafe, impor Google Maps, dan moderasi ulasan sekarang dipusatkan di Panel Admin dengan login email dan password.'}
        </p>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-canvas-border">
          {isAdmin ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onLogoutVisitor();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Keluar Admin</span>
              </button>
              <Link
                href="/admin"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
              >
                <span>Buka Panel Admin</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-canvas-border px-4 py-2 text-xs font-semibold text-roast-700 hover:bg-canvas-surface transition-colors"
              >
                Tutup
              </button>
              <Link
                href="/admin"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-4 py-2 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
              >
                <span>Login di /admin</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
