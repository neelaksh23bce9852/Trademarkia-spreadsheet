'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot, updateDoc } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import { SpreadsheetGrid } from '../../../components/SpreadsheetGrid';
import { Toolbar } from '../../../components/Toolbar';
import { AuthOverlay } from '../../../components/AuthOverlay';
import { useSpreadsheet } from '../../../hooks/useSpreadsheet';
import type { SpreadsheetDocument } from '../../../types/spreadsheet';

const DocumentPage = () => {
  const params = useParams<{ id: string }>();
  const documentId = params?.id;
  const router = useRouter();

  const [docMeta, setDocMeta] = useState<SpreadsheetDocument | null>(null);
  const { 
    cells, 
    updateCell, 
    updateCellFormat,
    presenceUsers, 
    isSaving,
    selectedCellId,
    setSelectedCellId,
    undo,
    clearEntireSheet,
    insertRow,
    insertColumn,
    sortColumn,
    showGridLines,
    setShowGridLines,
    exportToCSV
  } = useSpreadsheet(documentId);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const perfEntries = window.performance.getEntriesByType('navigation');
      if (perfEntries.length > 0 && (perfEntries[0] as PerformanceNavigationTiming).type === 'reload') {
        router.push('/dashboard');
      }
    }
  }, [router]);

  useEffect(() => {
    if (!documentId) return;
    const docRef = doc(db, 'documents', documentId);

    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data() as Omit<SpreadsheetDocument, 'id'>;
      setDocMeta({
        id: snapshot.id,
        ...data,
      });
    });

    return () => unsubscribe();
  }, [documentId]);

  const handleChangeTitle = async (nextTitle: string) => {
    setDocMeta((prev) => (prev ? { ...prev, title: nextTitle } : prev));
    if (!documentId) return;
    const docRef = doc(db, 'documents', documentId);
    await updateDoc(docRef, {
      title: nextTitle,
    });
  };

  if (!documentId) {
    return (
      <div className="flex h-screen items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="text-sm font-medium text-zinc-500">Document not found or missing ID.</div>
      </div>
    );
  }

  return (
    <AuthOverlay>
    <main className="flex flex-col h-screen bg-zinc-50 dark:bg-zinc-950">
      <Toolbar
        title={docMeta?.title ?? 'Untitled Spreadsheet'}
        onChangeTitle={handleChangeTitle}
        isSaving={isSaving}
        presenceUsers={presenceUsers}
        selectedCellId={selectedCellId}
        onUndo={undo}
        onClearSheet={clearEntireSheet}
        onInsertRow={() => selectedCellId && insertRow(parseInt(selectedCellId.match(/[0-9]+/)?.[0] || '1'))}
        onInsertColumn={() => selectedCellId && insertColumn(selectedCellId.match(/[A-Z]+/)?.[0] || 'A')}
        onFormatBold={() => selectedCellId && updateCellFormat(selectedCellId, { bold: !cells[selectedCellId]?.format?.bold })}
        onFormatColor={(color: string) => selectedCellId && updateCellFormat(selectedCellId, { color })}
        onSortColumn={() => selectedCellId && sortColumn(selectedCellId.match(/[A-Z]+/)?.[0] || 'A')}
        onToggleGridLines={() => setShowGridLines(!showGridLines)}
        onClearCell={() => selectedCellId && updateCell(selectedCellId, '')}
        onClearAllData={clearEntireSheet}
        onExportCSV={exportToCSV}
      />
      <div className="flex-1 overflow-hidden p-6">
        <div className="h-full flex flex-col max-w-7xl mx-auto">
          <SpreadsheetGrid 
            values={cells} 
            onChangeCell={updateCell} 
            selectedCellId={selectedCellId}
            onSelectCell={setSelectedCellId}
            showGridLines={showGridLines}
            presenceUsers={presenceUsers}
          />
        </div>
      </div>
    </main>
    </AuthOverlay>
  );
};

export default DocumentPage;
