'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, LogIn } from 'lucide-react';
import type { PresenceUser } from '../types/spreadsheet';

// ─── Shared helpers ────────────────────────────────────────────────────────

const LEGACY_KEY        = 'sheet-user';
const STORAGE_KEY_NAME  = 'displayName';
const STORAGE_KEY_COLOR = 'userColor';

const COLOR_PALETTE = ['#22c55e', '#3b82f6', '#f97316', '#ec4899', '#a855f7', '#eab308'];

const randomColor = () =>
  COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]!;

/**
 * Reads identity from localStorage.
 * Prefers the new separate keys (displayName / userColor) written by
 * UserIdentityModal, but falls back to the old `sheet-user` JSON blob.
 * Returns null if no valid identity exists at all.
 */
export const getLocalUser = (): PresenceUser | null => {
  if (typeof window === 'undefined') return null;

  // ── Try new format first ──────────────────────────────────────────────────
  const storedName = window.localStorage.getItem(STORAGE_KEY_NAME)?.trim();
  if (storedName && storedName.length >= 2) {
    const color = window.localStorage.getItem(STORAGE_KEY_COLOR) ?? randomColor();

    // Also ensure the legacy key is in sync (used by useSpreadsheet)
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (!legacy) {
      const legacyUser = { id: crypto.randomUUID(), displayName: storedName, color, isOnline: true };
      window.localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyUser));
    }

    // Return a PresenceUser built from the new keys
    try {
      const existing = legacy ? (JSON.parse(legacy) as PresenceUser) : null;
      return {
        id: existing?.id ?? crypto.randomUUID(),
        displayName: storedName,
        color,
        isOnline: true,
      };
    } catch {
      return { id: crypto.randomUUID(), displayName: storedName, color, isOnline: true };
    }
  }

  // ── Fall back to legacy format ────────────────────────────────────────────
  try {
    const stored = window.localStorage.getItem(LEGACY_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as PresenceUser;
      if (parsed?.displayName?.trim().length >= 2) {
        // Migrate to new keys
        window.localStorage.setItem(STORAGE_KEY_NAME, parsed.displayName.trim());
        window.localStorage.setItem(STORAGE_KEY_COLOR, parsed.color ?? randomColor());
        return parsed;
      }
    }
  } catch {
    // ignore corrupt data
  }

  return null;
};

// ─── useAuth hook ──────────────────────────────────────────────────────────

export const useAuth = () => {
  const [user, setUser] = useState<PresenceUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getLocalUser());
    setLoading(false);
  }, []);

  return { user, loading };
};

// ─── AuthOverlay component ─────────────────────────────────────────────────

/**
 * Full-screen identity gate used on the document editor page.
 * If a user identity exists in localStorage it renders children immediately.
 * Otherwise it shows an inline identity form (same as old behaviour) as a
 * fallback for users who land directly on /document/:id without going through
 * the dashboard.
 */
export const AuthOverlay = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500" />
      </div>
    );
  }

  if (user) {
    return <>{children}</>;
  }

  const handleIdentitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Please enter your name to continue.');
      return;
    }
    if (trimmed.length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (trimmed.length > 20) {
      setError('Name must be at most 20 characters.');
      return;
    }

    const color = randomColor();
    const newUser: PresenceUser = {
      id: crypto.randomUUID(),
      displayName: trimmed,
      color,
      isOnline: true,
    };

    // Persist in both formats
    window.localStorage.setItem(STORAGE_KEY_NAME, trimmed);
    window.localStorage.setItem(STORAGE_KEY_COLOR, color);
    window.localStorage.setItem(LEGACY_KEY, JSON.stringify(newUser));
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-50/80 dark:bg-zinc-950/80 backdrop-blur-md p-4">
      <div className="max-w-md w-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-8">
        <div className="flex justify-center mb-6">
          <div className="h-12 w-12 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600">
            <LogIn className="w-6 h-6" />
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-zinc-900 dark:text-white mb-2">
          Welcome to SheetSync
        </h2>
        <p className="text-center text-zinc-500 dark:text-zinc-400 mb-8 text-sm">
          Please enter a display name to continue and collaborate.
        </p>

        <form onSubmit={handleIdentitySubmit} className="flex flex-col gap-3">
          <input
            type="text"
            placeholder="Enter your display name"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(null); }}
            maxLength={25}
            className={`w-full bg-zinc-50 dark:bg-zinc-950 border rounded-xl px-4 py-3 outline-none transition-all dark:text-zinc-50 ${
              error
                ? 'border-red-400 focus:border-red-500 focus:ring-1 focus:ring-red-500'
                : 'border-zinc-200 dark:border-zinc-800 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500'
            }`}
            autoFocus
          />

          {error && (
            <p role="alert" className="text-[12px] font-medium text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg border border-red-200 dark:border-red-800">
              ⚠ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-3 px-4 rounded-xl font-bold transition-all disabled:opacity-50 disabled:hover:bg-emerald-600"
          >
            Join Workspace <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
