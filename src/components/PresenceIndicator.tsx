'use client';

import React from 'react';
import type { PresenceUser } from '../types/spreadsheet';

interface PresenceIndicatorProps {
  users: PresenceUser[];
}

/** Deterministically map a user color hex to a status emoji */
const getStatusEmoji = (color: string): string => {
  const colorEmojiMap: Record<string, string> = {
    '#22c55e': '🟢',
    '#3b82f6': '🔵',
    '#f97316': '🟠',
    '#ec4899': '🟣',
    '#a855f7': '🟣',
    '#eab308': '🟡',
  };
  return colorEmojiMap[color] ?? '🟢';
};

/**
 * PresenceIndicator — shows a panel listing all active users in the document.
 *
 * Example output:
 *   Active Users
 *   🟢 Lally
 *   🔵 Rahul
 */
export const PresenceIndicator: React.FC<PresenceIndicatorProps> = ({ users }) => {
  const activeUsers = users.filter((u) => u.isOnline);

  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 min-w-[180px] shadow-lg">
      <h3 className="text-[11px] font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500 mb-3">
        Active Users
      </h3>
      {activeUsers.length === 0 ? (
        <p className="text-[12px] text-zinc-400 dark:text-zinc-500 italic">No users online</p>
      ) : (
        <ul className="space-y-2">
          {activeUsers.map((user) => (
            <li key={user.id} className="flex items-center gap-2">
              <span className="text-base leading-none" aria-hidden="true">
                {getStatusEmoji(user.color)}
              </span>
              <span
                className="text-[13px] font-semibold truncate max-w-[130px]"
                style={{ color: user.color }}
                title={user.displayName}
              >
                {user.displayName}
              </span>
              {user.currentCellId && (
                <span className="ml-auto text-[10px] font-mono text-zinc-400 dark:text-zinc-600 bg-zinc-100 dark:bg-zinc-800 px-1 rounded">
                  {user.currentCellId}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default PresenceIndicator;
