/**
 * Spreadsheet Formula Engine
 * Supports cell references (A1, B2), SUM(A1:B5), and basic arithmetic.
 */

type CellValues = Record<string, string>;

export const evaluateFormula = (
  formula: string,
  cells: CellValues,
  visited: Set<string> = new Set(),
  depth: number = 0
): string => {
  if (!formula.startsWith('=')) return formula;
  if (depth > 100) return '#ERROR'; // Prevent max call stack

  const expression = formula.slice(1).toUpperCase().trim();
  if (!expression) return '';

  try {
    // 1. Handle SUM(A1:B5)
    let processedExpr = expression.replace(/SUM\(([A-Z]+[0-9]+):([A-Z]+[0-9]+)\)/g, (_, start, end) => {
      const rangeValues = getRangeValues(start, end, cells, visited, depth + 1);
      return `(${rangeValues.join('+')})`;
    });

    // 2. Replace cell references (e.g., A1, B2) with their evaluated values
    processedExpr = processedExpr.replace(/\b([A-Z]+[0-9]+)\b/g, (match) => {
      // Prevent circular references
      if (visited.has(match)) {
        throw new Error('Circular Reference');
      }

      const cellValue = cells[match] || '0';
      
      // If the referenced cell also has a formula, evaluate it first
      if (cellValue.startsWith('=')) {
        const nextVisited = new Set(visited);
        nextVisited.add(match);
        const evaluated = evaluateFormula(cellValue, cells, nextVisited, depth + 1);
        if (evaluated === '#ERROR' || evaluated === '#CIRCULAR!') return '0';
        return `(${evaluated})`;
      }

      const num = parseFloat(cellValue);
      return isNaN(num) ? '0' : num.toString();
    });

    // 3. Safe evaluation using arithmetic parser or simple Function (with caution)
    if (!/^[0-9+\-*/().\s]+$/.test(processedExpr)) {
      return '#ERROR';
    }

    // Only run if expression is not empty
    if (!processedExpr.trim()) return '#ERROR';

    const result = Function(`"use strict"; return (${processedExpr});`)();
    
    if (result === Infinity || result === -Infinity || isNaN(result)) return '#ERROR';
    
    // Round to 2 decimal places if it's a long float
    return Number.isInteger(result) ? String(result) : parseFloat(result.toFixed(2)).toString();
  } catch (error: any) {
    if (error.message === 'Circular Reference') return '#CIRCULAR!';
    return '#ERROR';
  }
};

/**
 * Gets numerical values for a range like A1:B5
 */
const getRangeValues = (
  start: string,
  end: string,
  cells: CellValues,
  visited: Set<string>,
  depth: number
): string[] => {
  const startCol = start.match(/[A-Z]+/)?.[0] || '';
  const startRow = parseInt(start.match(/[0-9]+/)?.[0] || '0');
  const endCol = end.match(/[A-Z]+/)?.[0] || '';
  const endRow = parseInt(end.match(/[0-9]+/)?.[0] || '0');

  if (!startCol || !endCol || !startRow || !endRow) return ['0'];

  const startColIdx = colToIdx(startCol);
  const endColIdx = colToIdx(endCol);

  const colCount = Math.abs(endColIdx - startColIdx) + 1;
  const rowCount = Math.abs(endRow - startRow) + 1;
  if (colCount * rowCount > 1000) return ['0']; // Prevent freeze on huge ranges

  const values: string[] = [];
  
  for (let c = Math.min(startColIdx, endColIdx); c <= Math.max(startColIdx, endColIdx); c++) {
    for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
      const cellId = `${idxToCol(c)}${r}`;
      
      if (visited.has(cellId)) continue;

      const rawValue = cells[cellId] || '0';
      let val = '0';

      if (rawValue.startsWith('=')) {
        const evaluated = evaluateFormula(rawValue, cells, new Set([...visited, cellId]), depth + 1);
        val = (evaluated === '#ERROR' || evaluated === '#CIRCULAR!') ? '0' : evaluated;
      } else {
        const num = parseFloat(rawValue);
        val = isNaN(num) ? '0' : num.toString();
      }
      values.push(val);
    }
  }

  return values.length > 0 ? values : ['0'];
};

/**
 * Extract an array of all referenced cell IDs from a formula string.
 */
export const getReferencedCells = (formula: string): string[] => {
  if (!formula.startsWith('=')) return [];
  const expression = formula.slice(1).toUpperCase().trim();
  const refs = new Set<string>();

  // Extract from SUM(A1:B5)
  const withoutSums = expression.replace(/SUM\(([A-Z]+[0-9]+):([A-Z]+[0-9]+)\)/g, (_, start, end) => {
    const startCol = start.match(/[A-Z]+/)?.[0] || '';
    const startRow = parseInt(start.match(/[0-9]+/)?.[0] || '0');
    const endCol = end.match(/[A-Z]+/)?.[0] || '';
    const endRow = parseInt(end.match(/[0-9]+/)?.[0] || '0');

    if (startCol && endCol && startRow && endRow) {
      const startColIdx = colToIdx(startCol);
      const endColIdx = colToIdx(endCol);
      const colCount = Math.abs(endColIdx - startColIdx) + 1;
      const rowCount = Math.abs(endRow - startRow) + 1;
      
      if (colCount * rowCount <= 1000) {
        for (let c = Math.min(startColIdx, endColIdx); c <= Math.max(startColIdx, endColIdx); c++) {
          for (let r = Math.min(startRow, endRow); r <= Math.max(startRow, endRow); r++) {
            refs.add(`${idxToCol(c)}${r}`);
          }
        }
      }
    }
    return '';
  });

  // Extract regular cell references
  withoutSums.replace(/\b([A-Z]+[0-9]+)\b/g, (match) => {
    refs.add(match);
    return match;
  });

  return Array.from(refs);
};

export const colToIdx = (col: string): number => {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx;
};

export const idxToCol = (idx: number): string => {
  let col = '';
  while (idx > 0) {
    const rem = (idx - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    idx = Math.floor((idx - rem) / 26);
  }
  return col;
};
