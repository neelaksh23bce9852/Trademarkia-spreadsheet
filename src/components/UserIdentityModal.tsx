'use client';

import React, { useEffect, useRef, useState } from 'react';
import { UserRound, ArrowRight, Sparkles } from 'lucide-react';

// ─── Constants ────────────────────────────────────────────────────────────────

const STORAGE_KEY_NAME  = 'displayName';
const STORAGE_KEY_COLOR = 'userColor';
const LEGACY_KEY        = 'sheet-user';

const COLOR_PALETTE = [
  '#22c55e', // green
  '#3b82f6', // blue
  '#f97316', // orange
  '#ec4899', // pink
  '#a855f7', // purple
  '#eab308', // yellow
  '#14b8a6', // teal
  '#f43f5e', // rose
] as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

const randomColor = (): string =>
  COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]!;

/**
 * Read display name from localStorage.
 * Falls back to the old `sheet-user` JSON blob for backward compatibility.
 */
export const getStoredDisplayName = (): string | null => {
  if (typeof window === 'undefined') return null;

  const name = window.localStorage.getItem(STORAGE_KEY_NAME);
  if (name && name.trim().length >= 2) return name.trim();

  // backward-compat: read old format
  try {
    const legacy = window.localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as { displayName?: string };
      if (parsed?.displayName && parsed.displayName.trim().length >= 2) {
        // Migrate to new keys
        window.localStorage.setItem(STORAGE_KEY_NAME, parsed.displayName.trim());
        const color = (parsed as { color?: string }).color ?? randomColor();
        window.localStorage.setItem(STORAGE_KEY_COLOR, color);
        return parsed.displayName.trim();
      }
    }
  } catch {
    // ignore corrupt data
  }

  return null;
};

export const getStoredColor = (): string => {
  if (typeof window === 'undefined') return COLOR_PALETTE[0]!;
  return window.localStorage.getItem(STORAGE_KEY_COLOR) ?? COLOR_PALETTE[0]!;
};

/** Persist name + color and sync legacy key so existing code keeps working. */
export const saveIdentity = (displayName: string): string => {
  const color = randomColor();
  window.localStorage.setItem(STORAGE_KEY_NAME, displayName);
  window.localStorage.setItem(STORAGE_KEY_COLOR, color);

  // Keep the legacy `sheet-user` key in sync so useSpreadsheet / AuthOverlay work
  const legacyUser = {
    id: crypto.randomUUID(),
    displayName,
    color,
    isOnline: true,
  };
  window.localStorage.setItem(LEGACY_KEY, JSON.stringify(legacyUser));

  return color;
};

// ─── Validation ───────────────────────────────────────────────────────────────

const validate = (name: string): string | null => {
  const trimmed = name.trim();
  if (!trimmed)             return 'Please enter your name to continue.';
  if (trimmed.length < 2)  return 'Name must be at least 2 characters.';
  if (trimmed.length > 20) return 'Name must be at most 20 characters.';
  return null;
};

// ─── Props ────────────────────────────────────────────────────────────────────

interface UserIdentityModalProps {
  /** Called once the identity has been saved. */
  onComplete: (displayName: string, color: string) => void;
  /** If true the modal renders; otherwise nothing is rendered. */
  open: boolean;
}

// ─── Component ────────────────────────────────────────────────────────────────

export const UserIdentityModal: React.FC<UserIdentityModalProps> = ({
  onComplete,
  open,
}) => {
  const [name,   setName]   = useState('');
  const [error,  setError]  = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus the input whenever the modal opens
  useEffect(() => {
    if (open) {
      setName('');
      setError(null);
      setSaving(false);
      // Small delay ensures the DOM is mounted
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate(name);
    if (validationError) {
      setError(validationError);
      inputRef.current?.focus();
      return;
    }
    setSaving(true);
    const color = saveIdentity(name.trim());
    onComplete(name.trim(), color);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (error) setError(null); // clear error on next keystroke
  };

  const remaining = 20 - name.trim().length;
  const isOverLimit = name.trim().length > 20;

  return (
    /* Backdrop — pointer-events block the rest of the UI */
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="identity-modal-title"
    >
      {/* Card */}
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl overflow-hidden">

        {/* Decorative top gradient strip */}
        <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />

        <div className="p-8">
          {/* Icon */}
          <div className="flex justify-center mb-5">
            <div className="relative">
              <div className="h-16 w-16 rounded-2xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center shadow-lg shadow-emerald-500/10 ring-1 ring-emerald-200 dark:ring-emerald-800">
                <UserRound className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 flex items-center justify-center shadow">
                <Sparkles className="w-2.5 h-2.5 text-white" />
              </div>
            </div>
          </div>

          {/* Heading */}
          <h2
            id="identity-modal-title"
            className="text-2xl font-extrabold text-center text-zinc-900 dark:text-white mb-1 tracking-tight"
          >
            Enter your display name
          </h2>
          <p className="text-center text-zinc-500 dark:text-zinc-400 text-sm mb-7">
            Your name will be visible to collaborators in real time.
          </p>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
            <div className="relative">
              <input
                ref={inputRef}
                id="identity-name-input"
                type="text"
                autoComplete="nickname"
                placeholder="e.g. Lally"
                value={name}
                onChange={handleChange}
                maxLength={25} // soft cap in HTML, hard cap via validation
                aria-describedby={error ? 'identity-error' : undefined}
                aria-invalid={!!error}
                className={`w-full rounded-xl border px-4 py-3.5 text-sm font-medium outline-none transition-all
                  bg-zinc-50 dark:bg-zinc-950
                  dark:text-zinc-50 placeholder:text-zinc-400
                  ${error
                    ? 'border-red-400 dark:border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/30'
                    : 'border-zinc-200 dark:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/25'
                  }`}
              />
              {/* Character counter */}
              <span
                className={`absolute right-3 bottom-3 text-[10px] font-mono tabular-nums transition-colors
                  ${isOverLimit ? 'text-red-500' : 'text-zinc-400'}`}
              >
                {remaining < 10 ? `${Math.max(remaining, 0)} left` : ''}
              </span>
            </div>

            {/* Error message */}
            {error && (
              <p
                id="identity-error"
                role="alert"
                className="flex items-center gap-1.5 text-[12px] font-medium text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg border border-red-200 dark:border-red-800"
              >
                <span className="text-sm">⚠</span>
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={saving || isOverLimit}
              className="mt-1 w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white py-3.5 px-4 rounded-xl text-sm font-bold tracking-wide shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  Setting up…
                </span>
              ) : (
                <>
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Fine print */}
          <p className="mt-5 text-center text-[11px] text-zinc-400 dark:text-zinc-600">
            Stored locally · No account required
          </p>
        </div>
      </div>
    </div>
  );
};

export default UserIdentityModal;
