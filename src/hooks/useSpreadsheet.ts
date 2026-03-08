import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  getDocs,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { CellData, PresenceUser, CellFormatting } from '../types/spreadsheet';

type CellMap = Record<string, CellData>;

const getLocalIdentityUser = (): PresenceUser => {
  if (typeof window === 'undefined') {
    return { id: 'ssr', displayName: 'Loading...', color: '#9ca3af', isOnline: true };
  }
  const stored = window.localStorage.getItem('sheet-user');
  if (stored) {
    try {
      return JSON.parse(stored) as PresenceUser;
    } catch {}
  }
  return { id: crypto.randomUUID(), displayName: 'Anonymous', color: '#9ca3af', isOnline: true };
};

// Helper for column conversion
const colToIdx = (col: string): number => {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx;
};

const idxToCol = (idx: number): string => {
  let col = '';
  while (idx > 0) {
    const rem = (idx - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    idx = Math.floor((idx - rem) / 26);
  }
  return col;
};

const getCellParts = (id: string) => {
  const colMatch = id.match(/[A-Z]+/);
  const rowMatch = id.match(/[0-9]+/);
  return {
    col: colMatch ? colMatch[0] : '',
    row: rowMatch ? parseInt(rowMatch[0]) : 0,
  };
};

export const useSpreadsheet = (documentId: string | string[] | undefined) => {
  const docId = Array.isArray(documentId) ? documentId[0] : documentId ?? '';
  const [cells, setCells] = useState<CellMap>({});
  const [presenceUsers, setPresenceUsers] = useState<PresenceUser[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedCellId, setSelectedCellId] = useState<string | null>(null);
  const [showGridLines, setShowGridLines] = useState(true);
  
  // Undo/Redo history
  const history = useRef<CellMap[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const currentUser = useMemo(() => getLocalIdentityUser(), []);

  // Subscribe to cell data
  useEffect(() => {
    if (!docId) return;
    const cellsRef = collection(db, 'documents', docId, 'cells');
    const unsubscribe = onSnapshot(cellsRef, (snapshot) => {
      const next: CellMap = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as CellData;
        next[data.id] = data;
      });
      setCells(next);
    }, (error) => {
      console.error('[Firestore] Cell snapshot error:', error);
    });

    return () => unsubscribe();
  }, [docId]);

  // Subscribe to presence
  useEffect(() => {
    if (!docId) return;
    const presenceRef = collection(db, 'documents', docId, 'presence');

    const userDocRef = doc(presenceRef, currentUser.id);
    setDoc(
      userDocRef,
      {
        ...currentUser,
        isOnline: true,
        lastActiveAt: serverTimestamp(),
      },
      { merge: true },
    ).catch(() => {});

    const unsubscribe = onSnapshot(presenceRef, (snapshot) => {
      const users: PresenceUser[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as PresenceUser;
        users.push(data);
      });
      setPresenceUsers(users);
    }, (error) => {
      console.error('[Firestore] Presence snapshot error:', error);
    });

    const handleBeforeUnload = () => {
      setDoc(userDocRef, { isOnline: false, lastActiveAt: serverTimestamp() }, { merge: true }).catch(() => undefined);
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      // Mark offline on unmount (tab switch / navigation)
      setDoc(userDocRef, { isOnline: false, lastActiveAt: serverTimestamp() }, { merge: true }).catch(() => undefined);
      unsubscribe();
    };
  }, [docId, currentUser]);

  // Synchronize cursor position
  useEffect(() => {
    if (!docId || !currentUser.id) return;
    const userDocRef = doc(db, 'documents', docId, 'presence', currentUser.id);
    updateDoc(userDocRef, { currentCellId: selectedCellId || null }).catch(() => {});
  }, [docId, selectedCellId, currentUser.id]);

  const saveToHistory = useCallback((state: CellMap) => {
    // Basic local undo history
    const slice = history.current.slice(0, historyIndex + 1);
    slice.push({ ...state });
    if (slice.length > 50) slice.shift(); // Keep last 50 edits
    history.current = slice;
    setHistoryIndex(slice.length - 1);
  }, [historyIndex]);

  const updateCell = useCallback(
    async (cellId: string, value: string) => {
      if (!docId) return;

      // Save previous state for undo
      saveToHistory(cells);

      const newData: CellData = {
        ...cells[cellId],
        id: cellId,
        value,
      };

      // Optimistic local update
      setCells((prev) => ({
        ...prev,
        [cellId]: newData,
      }));

      setIsSaving(true);
      try {
        const cellRef = doc(db, 'documents', docId, 'cells', cellId);
        await setDoc(cellRef, newData, { merge: true });
        const docRef = doc(db, 'documents', docId);
        await updateDoc(docRef, { updatedAt: serverTimestamp() }).catch(() => undefined);
      } catch (err) {
        console.error('[Firestore] updateCell error:', err);
      } finally {
        setIsSaving(false);
      }
    },
    [docId, cells, saveToHistory],
  );

  const updateCellFormat = useCallback(
    async (cellId: string, format: CellFormatting) => {
      if (!docId) return;

      const currentCell = cells[cellId] || { id: cellId, value: '' };
      const nextFormat = { ...(currentCell.format || {}), ...format };
      
      const newData: CellData = {
        ...currentCell,
        format: nextFormat,
      };

      setCells((prev) => ({
        ...prev,
        [cellId]: newData,
      }));

      setIsSaving(true);
      try {
        const cellRef = doc(db, 'documents', docId, 'cells', cellId);
        await setDoc(cellRef, newData, { merge: true });
      } catch (err) {
        console.error('[Firestore] updateCellFormat error:', err);
      } finally {
        setIsSaving(false);
      }
    },
    [docId, cells]
  );

  const undo = useCallback(async () => {
    if (!docId || historyIndex < 0) return;
    
    const prevState = history.current[historyIndex];
    if (!prevState) return;

    setIsSaving(true);
    try {
      const batch = writeBatch(db);
      Object.keys(prevState).forEach(id => {
        const cellRef = doc(db, 'documents', docId, 'cells', id);
        batch.set(cellRef, prevState[id]);
      });
      await batch.commit();
      setHistoryIndex(historyIndex - 1);
    } catch (err) {
      console.error('[Firestore] undo error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [docId, historyIndex]);

  const clearEntireSheet = useCallback(async () => {
    if (!docId) return;
    setIsSaving(true);
    try {
      const cellsRef = collection(db, 'documents', docId, 'cells');
      const snapshot = await getDocs(cellsRef);
      const batch = writeBatch(db);
      snapshot.forEach(d => batch.delete(d.ref));
      await batch.commit();
      setCells({});
    } catch (err) {
      console.error('[Firestore] clearEntireSheet error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [docId]);

  const insertRow = useCallback(async (atRow: number) => {
    if (!docId) return;
    setIsSaving(true);
    try {
      const batch = writeBatch(db);

      // Shift cells down
      Object.keys(cells).forEach(id => {
        const { col, row } = getCellParts(id);
        if (row >= atRow) {
          const nextId = `${col}${row + 1}`;
          const nextData = { ...cells[id], id: nextId };
          batch.set(doc(db, 'documents', docId, 'cells', nextId), nextData);
        }
      });

      // Delete originals that were shifted
      Object.keys(cells).forEach(id => {
        const { row } = getCellParts(id);
        if (row >= atRow) {
          batch.delete(doc(db, 'documents', docId, 'cells', id));
        }
      });

      await batch.commit();
    } catch (err) {
      console.error('[Firestore] insertRow error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [docId, cells]);

  const insertColumn = useCallback(async (atCol: string) => {
    if (!docId) return;
    setIsSaving(true);
    try {
      const atColIdx = colToIdx(atCol);
      const batch = writeBatch(db);
      
      Object.keys(cells).forEach(id => {
        const { col, row } = getCellParts(id);
        const colIdx = colToIdx(col);
        if (colIdx >= atColIdx) {
          const nextCol = idxToCol(colIdx + 1);
          const nextId = `${nextCol}${row}`;
          const nextData = { ...cells[id], id: nextId };
          batch.set(doc(db, 'documents', docId, 'cells', nextId), nextData);
          batch.delete(doc(db, 'documents', docId, 'cells', id));
        }
      });

      await batch.commit();
    } catch (err) {
      console.error('[Firestore] insertColumn error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [docId, cells]);

  const sortColumn = useCallback(async (col: string) => {
    if (!docId) return;
    setIsSaving(true);
    
    // Get all rows that have data in this column
    const rowsWithData = Object.keys(cells)
      .map(getCellParts)
      .filter(p => p.col === col)
      .sort((a, b) => a.row - b.row);
    
    if (rowsWithData.length === 0) {
       setIsSaving(false);
       return;
    }

    const startRow = Math.min(...rowsWithData.map(r => r.row));
    const endRow = Math.max(...rowsWithData.map(r => r.row));
    
    const rowRange = Array.from({ length: endRow - startRow + 1 }, (_, i) => startRow + i);
    
    // Sort logic


    const allCols = Array.from(new Set(Object.keys(cells).map(id => getCellParts(id).col)));

    // Correct Sort rows:
    const rowsMap = rowRange.map(row => {
       const rowData: Record<string, CellData> = {};
       allCols.forEach(c => {
          if (cells[`${c}${row}`]) rowData[c] = cells[`${c}${row}`];
       });
       return { 
         originalRow: row,
         sortValue: cells[`${col}${row}`]?.value || '',
         data: rowData 
       };
    });

    rowsMap.sort((a, b) => a.sortValue.localeCompare(b.sortValue, undefined, { numeric: true }));

    const batchOp = writeBatch(db);
    rowsMap.forEach((rowData, index) => {
       const targetRow = rowRange[index];
       allCols.forEach(c => {
          const newId = `${c}${targetRow}`;
          const data = rowData.data[c];
          if (data) {
             const newData = { ...data, id: newId };
             batchOp.set(doc(db, 'documents', docId, 'cells', newId), newData);
          } else {
             batchOp.delete(doc(db, 'documents', docId, 'cells', newId));
          }
       });
    });

    try {
      await batchOp.commit();
    } catch (err) {
      console.error('[Firestore] sortColumn error:', err);
    } finally {
      setIsSaving(false);
    }
  }, [docId, cells]);

  const exportToCSV = useCallback(() => {
    const allCols = Array.from(new Set(Object.keys(cells).map((id) => getCellParts(id).col)));
    const allRows = Array.from(new Set(Object.keys(cells).map((id) => getCellParts(id).row)));
    if (!allCols.length || !allRows.length) return;

    const maxCol = Math.max(...allCols.map(colToIdx));
    const maxRow = Math.max(...allRows);

    let csvContent = "";
    
    for (let r = 1; r <= maxRow; r++) {
      const rowData = [];
      for (let c = 1; c <= maxCol; c++) {
        const id = `${idxToCol(c)}${r}`;
        let val = cells[id]?.value || '';
        // Evalaute formulas before export would be better, but simple value export is fine
        rowData.push(`"${val.replace(/"/g, '""')}"`);
      }
      csvContent += rowData.join(",") + "\r\n";
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `spreadsheet_export.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [cells]);


  return {
    cells,
    updateCell,
    updateCellFormat,
    presenceUsers,
    isSaving,
    currentUser,
    selectedCellId,
    setSelectedCellId,
    undo,
    clearEntireSheet,
    insertRow,
    insertColumn,
    sortColumn,
    showGridLines,
    setShowGridLines,
    exportToCSV,
  };
};

export default useSpreadsheet;

