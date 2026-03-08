import React, { useState, useEffect } from 'react';
import type { CellFormatting } from '../types/spreadsheet';

interface CellProps {
  row: number;
  column: string;
  value: string;
  displayValue: string;
  format?: CellFormatting;
  isSelected?: boolean;
  isHighlighted?: boolean;
  presenceColors?: string[];
  onSelect: () => void;
  onChange: (next: string) => void;
  onNavigate?: (dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => void;
}

export const Cell: React.FC<CellProps> = ({ 
  row, 
  column, 
  value, 
  displayValue, 
  format, 
  isSelected,
  isHighlighted,
  presenceColors,
  onSelect,
  onChange,
  onNavigate
}) => {
  const [focused, setFocused] = useState(false);
  const isFormula = value.startsWith('=');

  const cellStyle: React.CSSProperties = {
    fontWeight: format?.bold ? 'bold' : 'normal',
    color: format?.color || 'inherit',
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onNavigate?.(e.shiftKey ? 'UP' : 'DOWN');
    } else if (e.key === 'Tab') {
      e.preventDefault();
      onNavigate?.(e.shiftKey ? 'LEFT' : 'RIGHT');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      onNavigate?.('UP');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      onNavigate?.('DOWN');
    } else if (e.key === 'ArrowLeft' && (e.target as HTMLInputElement).selectionStart === 0) {
      onNavigate?.('LEFT');
    } else if (e.key === 'ArrowRight' && (e.target as HTMLInputElement).selectionStart === value.length) {
      onNavigate?.('RIGHT');
    }
  };

  let extraClasses = 'hover:bg-zinc-50 dark:hover:bg-zinc-900/40';
  if (focused) {
    extraClasses = 'z-10 ring-2 ring-inset ring-emerald-500 bg-emerald-50/10 dark:bg-emerald-500/5';
  } else if (isSelected) {
    extraClasses = 'z-0 ring-1 ring-inset ring-emerald-400 bg-emerald-50/5 dark:bg-emerald-500/5';
  } else if (isHighlighted) {
    extraClasses = 'bg-amber-50/50 dark:bg-amber-500/10';
  }

  // Generate presence border string
  const customBorder = presenceColors && presenceColors.length > 0
    ? { boxShadow: `inset 0 0 0 2px ${presenceColors[0]}` }
    : {};

  return (
    <div
      onClick={onSelect}
      className={`relative h-10 min-w-[100px] border-r border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 transition-colors ${extraClasses}`}
      style={customBorder}
    >
      <input
        className="h-full w-full px-3 text-[13px] outline-none bg-transparent selection:bg-emerald-100 dark:selection:bg-emerald-900/50"
        style={cellStyle}
        value={focused ? value : (isFormula ? displayValue : value)}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          setFocused(true);
          onSelect();
        }}
        onBlur={() => setFocused(false)}
        aria-label={`${column}${row}`}
      />
      {/* Presence User Tag */}
      {presenceColors && presenceColors.length > 0 && !focused && (
         <div 
           className="absolute -top-[1px] -left-[1px] w-2 h-2 rounded-br"
           style={{ backgroundColor: presenceColors[0] }}
         />
      )}
      {isFormula && !focused && (
        <div 
          className="pointer-events-none absolute inset-0 flex items-center px-3 text-[13px] bg-transparent"
          style={cellStyle}
        >
          {displayValue}
        </div>
      )}
      {isFormula && (
        <span className={`pointer-events-none absolute top-1 right-1.5 flex h-4 items-center rounded px-1 text-[9px] font-bold uppercase tracking-tighter transition-opacity ${
          focused ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 opacity-100' : 'opacity-0'
        }`}>
          fx
        </span>
      )}
    </div>
  );
};

export default Cell;

