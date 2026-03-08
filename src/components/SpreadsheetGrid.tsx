import React, { useMemo } from 'react';
import { Cell } from './Cell';
import { evaluateFormula, getReferencedCells, colToIdx, idxToCol } from '../lib/formula';
import type { CellData, PresenceUser } from '../types/spreadsheet';

const COLUMNS = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)); // A-Z
const ROWS = Array.from({ length: 60 }, (_, i) => i + 1); // 1-60

export type CellValues = Record<string, CellData>;

interface SpreadsheetGridProps {
  values: CellValues;
  onChangeCell: (cellId: string, value: string) => void;
  selectedCellId?: string | null;
  onSelectCell: (id: string) => void;
  showGridLines?: boolean;
  presenceUsers?: PresenceUser[];
}

const getCellId = (column: string, row: number) => `${column}${row}`;

// Separate Row component for performance optimization
const SpreadsheetRow = React.memo(({ 
  row, 
  rowValues, 
  rowDisplayValues, 
  selectedCellId,
  showGridLines,
  onSelectCell,
  onChangeCell,
  highlightedCells,
  presenceMap,
  onNavigate
}: { 
  row: number; 
  rowValues: Record<string, CellData>; 
  rowDisplayValues: Record<string, string>; 
  selectedCellId?: string | null;
  showGridLines?: boolean;
  onSelectCell: (id: string) => void;
  onChangeCell: (cellId: string, value: string) => void;
  highlightedCells: Set<string>;
  presenceMap: Record<string, string[]>;
  onNavigate: (id: string, dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => void;
}) => {
  return (
    <div className={`flex group/row ${!showGridLines ? 'border-none' : ''}`}>
      <div className="w-12 h-10 flex items-center justify-center border-r border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-[11px] font-bold text-zinc-400 group-hover/row:bg-zinc-100 dark:group-hover/row:bg-zinc-800 group-hover/row:text-emerald-500 transition-colors">
        {row}
      </div>
      {COLUMNS.map((col) => {
        const cellId = getCellId(col, row);
        const cellData = rowValues[cellId];
        return (
          <Cell
            key={cellId}
            row={row}
            column={col}
            value={cellData?.value ?? ''}
            displayValue={rowDisplayValues[cellId] ?? ''}
            format={cellData?.format}
            isSelected={selectedCellId === cellId}
            isHighlighted={highlightedCells.has(cellId)}
            presenceColors={presenceMap[cellId]}
            onSelect={() => onSelectCell(cellId)}
            onChange={(next) => onChangeCell(cellId, next)}
            onNavigate={(dir) => onNavigate(cellId, dir)}
          />
        );
      })}
    </div>
  );
}, (prev, next) => {
  // Optimization: only re-render if this row's data or relevant global state changed
  return (
    JSON.stringify(prev.rowValues) === JSON.stringify(next.rowValues) &&
    JSON.stringify(prev.rowDisplayValues) === JSON.stringify(next.rowDisplayValues) &&
    prev.selectedCellId === next.selectedCellId &&
    prev.showGridLines === next.showGridLines &&
    prev.highlightedCells === next.highlightedCells &&
    JSON.stringify(prev.presenceMap) === JSON.stringify(next.presenceMap) &&
    (prev.selectedCellId ? !prev.selectedCellId.endsWith(prev.row.toString()) : true) === 
    (next.selectedCellId ? !next.selectedCellId.endsWith(next.row.toString()) : true)
  );
});

SpreadsheetRow.displayName = 'SpreadsheetRow';

export const SpreadsheetGrid: React.FC<SpreadsheetGridProps> = ({ 
  values, 
  onChangeCell, 
  selectedCellId, 
  onSelectCell,
  showGridLines = true,
  presenceUsers = []
}) => {
  // Pre-evaluate all formulas
  const displayValues = useMemo(() => {
    const results: Record<string, string> = {};
    const simpleValues: Record<string, string> = {};
    
    // Convert complex map to simple string map for formula engine
    Object.keys(values).forEach(id => {
      simpleValues[id] = values[id].value;
    });

    Object.keys(values).forEach((cellId) => {
      const raw = values[cellId].value;
      if (raw && raw.startsWith('=')) {
        results[cellId] = evaluateFormula(raw, simpleValues);
      } else {
        results[cellId] = raw || '';
      }
    });
    return results;
  }, [values]);

  const highlightedCells = useMemo(() => {
    if (!selectedCellId) return new Set<string>();
    const cellValue = values[selectedCellId]?.value;
    if (cellValue?.startsWith('=')) {
      return new Set(getReferencedCells(cellValue));
    }
    return new Set<string>();
  }, [selectedCellId, values]);

  const presenceMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    presenceUsers.forEach(user => {
      if (user.currentCellId && user.isOnline) {
        if (!map[user.currentCellId]) map[user.currentCellId] = [];
        map[user.currentCellId].push(user.color);
      }
    });
    return map;
  }, [presenceUsers]);

  const handleNavigate = (id: string, dir: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT') => {
    const colMatch = id.match(/[A-Z]+/);
    const rowMatch = id.match(/[0-9]+/);
    const col = colMatch ? colMatch[0] : 'A';
    const row = rowMatch ? parseInt(rowMatch[0]) : 1;

    let nextId = id;
    if (dir === 'DOWN') {
      nextId = `${col}${Math.min(ROWS.length, row + 1)}`;
    } else if (dir === 'UP') {
      nextId = `${col}${Math.max(1, row - 1)}`;
    } else if (dir === 'RIGHT') {
      const colIdx = colToIdx(col);
      if (colIdx < 26) nextId = `${idxToCol(colIdx + 1)}${row}`;
    } else if (dir === 'LEFT') {
      const colIdx = colToIdx(col);
      if (colIdx > 1) nextId = `${idxToCol(colIdx - 1)}${row}`;
    }

    if (nextId !== id) {
      onSelectCell(nextId);
      requestAnimationFrame(() => {
        document.querySelector<HTMLInputElement>(`input[aria-label="${nextId}"]`)?.focus();
      });
    }
  };

  return (
    <div className={`border border-zinc-200 dark:border-zinc-800 rounded-xl overflow-hidden bg-white dark:bg-zinc-950 shadow-2xl shadow-emerald-900/5 ${!showGridLines ? 'grid-lines-hidden' : ''}`}>
      {/* Column Headers */}
      <div className="flex sticky top-0 z-20 bg-zinc-50 dark:bg-zinc-900/80 backdrop-blur-sm shadow-sm">
        <div className="w-12 h-10 border-r border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900" />
        {COLUMNS.map((col) => (
          <div
            key={col}
            className="min-w-[100px] h-10 flex items-center justify-center border-b border-r border-zinc-200 dark:border-zinc-800 text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-900 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800/50"
          >
            {col}
          </div>
        ))}
      </div>

      {/* Rows */}
      <div className="max-h-[calc(100vh-140px)] overflow-auto custom-scrollbar">
        {ROWS.map((row) => {
          // Slice only the values relevant to this row
          const rowValues: Record<string, CellData> = {};
          const rowDisplayValues: Record<string, string> = {};
          COLUMNS.forEach(col => {
            const id = getCellId(col, row);
            if (values[id]) rowValues[id] = values[id];
            if (displayValues[id]) rowDisplayValues[id] = displayValues[id];
          });

          return (
            <SpreadsheetRow
              key={row}
              row={row}
              rowValues={rowValues}
              rowDisplayValues={rowDisplayValues}
              selectedCellId={selectedCellId}
              showGridLines={showGridLines}
              onSelectCell={onSelectCell}
              onChangeCell={onChangeCell}
              highlightedCells={highlightedCells}
              presenceMap={presenceMap}
              onNavigate={handleNavigate}
            />
          );
        })}
      </div>

      <style>{`
        .grid-lines-hidden .border-r,
        .grid-lines-hidden .border-b {
          border-color: transparent !important;
        }
      `}</style>
    </div>
  );
};

export default SpreadsheetGrid;

