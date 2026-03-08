'use client';

import React, { useState } from 'react';
import type { PresenceUser } from '../types/spreadsheet';
import { PresenceIndicator } from './PresenceIndicator';

interface PresenceBarProps {
  users: PresenceUser[];
}

export const PresenceBar: React.FC<PresenceBarProps> = ({ users }) => {
  const [showIndicator, setShowIndicator] = useState(false);
  const activeUsers = users.filter((u) => u.isOnline);

  if (!activeUsers.length) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800/50 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
        <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 dark:bg-zinc-600" />
        No active users
      </div>
    );
  }

  return (
    <div className="relative flex items-center gap-2">
      <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider hidden sm:block mr-1">
        Active
      </span>
      {/* Stacked avatar row — click to toggle full PresenceIndicator */}
      <button
        onClick={() => setShowIndicator((v) => !v)}
        className="flex -space-x-1 group focus:outline-none"
        aria-label="Show active users"
        title="Show active users"
      >
        {activeUsers.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-center w-7 h-7 rounded-full border-2 border-white dark:border-zinc-950 text-[10px] font-bold text-white shadow-sm group-hover:scale-105 transition-transform"
            style={{ backgroundColor: user.color }}
          >
            {user.displayName.charAt(0).toUpperCase()}
          </div>
        ))}
        <div className="flex items-center justify-center w-7 h-7 rounded-full border-2 border-white dark:border-zinc-950 bg-zinc-200 dark:bg-zinc-700 text-[10px] font-bold text-zinc-500 dark:text-zinc-300 shadow-sm ml-0.5">
          {activeUsers.length}
        </div>
      </button>

      {/* Dropdown PresenceIndicator panel */}
      {showIndicator && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowIndicator(false)} />
          <div className="absolute top-full right-0 mt-3 z-50">
            <PresenceIndicator users={users} />
          </div>
        </>
      )}
    </div>
  );
};

export default PresenceBar;
