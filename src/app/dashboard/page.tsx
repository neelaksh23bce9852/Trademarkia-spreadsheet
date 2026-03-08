'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { SpreadsheetDocument } from '../../types/spreadsheet';
import {
  Plus,
  FileText,
  Clock,
  User,
  ChevronRight,
  LayoutGrid,
  Search,
  MoreVertical,
  LogOut,
  Trash2,
} from 'lucide-react';
import { AuthOverlay, useAuth } from '../../components/AuthOverlay';
import {
  UserIdentityModal,
  getStoredDisplayName,
  getStoredColor,
} from '../../components/UserIdentityModal';

const DashboardPage = () => {
  const router = useRouter();
  const [documents, setDocuments] = useState<SpreadsheetDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();

  // ── Identity modal state ──────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  /**
   * After identity is confirmed, we need to execute the deferred action
   * (create a new doc  OR  navigate to an existing one).
   */
  const pendingAction = useRef<(() => Promise<void>) | null>(null);

  // ── Firestore subscription ────────────────────────────────────────────────
  useEffect(() => {
    const docsRef = collection(db, 'documents');
    const q = query(docsRef, orderBy('updatedAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items: SpreadsheetDocument[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data() as Omit<SpreadsheetDocument, 'id'>;
          items.push({ id: docSnap.id, ...data });
        });
        setDocuments(items);
        setLoading(false);
      },
      (err) => {
        console.error('[Firestore] documents snapshot error:', err);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Wraps any action that requires a user identity.
   * If the user has no stored name, open the modal first and defer the action.
   */
  const requireIdentity = (action: () => Promise<void>) => {
    const name = getStoredDisplayName();
    if (name) {
      // Identity already exists — run immediately
      action();
    } else {
      // Store the action to run after the modal completes
      pendingAction.current = action;
      setModalOpen(true);
    }
  };

  const handleModalComplete = (displayName: string, _color: string) => {
    setModalOpen(false);
    // Fire the deferred action now that identity is saved
    if (pendingAction.current) {
      pendingAction.current();
      pendingAction.current = null;
    }
  };

  // ── Document actions ──────────────────────────────────────────────────────
  const handleDeleteDocument = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this sheet?')) {
      try {
        await deleteDoc(doc(db, 'documents', id));
      } catch (err) {
        console.error('[Firestore] delete error:', err);
      }
    }
  };

  const doCreateDocument = async () => {
    const name  = getStoredDisplayName() ?? 'Anonymous';
    const docsRef = collection(db, 'documents');
    const docRef = await addDoc(docsRef, {
      title: 'Untitled Sheet',
      authorName: name,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    router.push(`/document/${docRef.id}`);
  };

  const doOpenDocument = async (id: string) => {
    router.push(`/document/${id}`);
  };

  const handleCreateDocument = () => requireIdentity(doCreateDocument);
  const handleOpenDocument   = (id: string) => requireIdentity(() => doOpenDocument(id));

  // ── Reset identity (sign out) ─────────────────────────────────────────────
  const handleSignOut = () => {
    localStorage.removeItem('displayName');
    localStorage.removeItem('userColor');
    localStorage.removeItem('sheet-user');
    window.location.reload();
  };

  // ── Derived state ─────────────────────────────────────────────────────────
  const filteredDocs = documents.filter((doc) =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const currentColor = user?.color ?? getStoredColor();

  return (
    <AuthOverlay>
      {/* Identity modal — renders on top of everything when open */}
      <UserIdentityModal open={modalOpen} onComplete={handleModalComplete} />

      <main className="min-h-screen bg-[#f8fafc] dark:bg-zinc-950 font-sans">
        {/* ── Navigation Header ─────────────────────────────────────────── */}
        <nav className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex h-16 items-center justify-between">
              {/* Logo */}
              <div 
                onClick={() => router.push('/dashboard')}
                className="flex items-center gap-3 cursor-pointer group"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 shadow-lg shadow-emerald-500/20 group-hover:bg-emerald-500 transition-colors">
                  <LayoutGrid className="h-6 w-6 text-white" />
                </div>
                <span className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white">
                  Sheet<span className="text-emerald-600">Sync</span>
                </span>
              </div>

              {/* Right side */}
              <div className="flex items-center gap-4">
                {/* Search */}
                <div className="relative hidden sm:block">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    placeholder="Search documents..."
                    className="w-64 rounded-full border-none bg-zinc-100 dark:bg-zinc-800 py-2 pl-10 pr-4 text-sm focus:ring-2 focus:ring-emerald-500 dark:text-zinc-200 outline-none"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>

                {/* User avatar + name */}
                {user ? (
                  <div className="flex items-center gap-2 group relative">
                    <div
                      className="h-8 w-8 flex items-center justify-center rounded-full text-xs font-bold text-white shadow-sm ring-2 ring-white dark:ring-zinc-950 transition-transform group-hover:scale-105"
                      style={{ backgroundColor: currentColor }}
                      title={user.displayName}
                    >
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                    <span className="hidden md:block text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                      {user.displayName}
                    </span>
                    <button
                      onClick={handleSignOut}
                      title="Change name / sign out"
                      className="ml-1 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => { pendingAction.current = doCreateDocument; setModalOpen(true); }}
                    className="text-sm font-semibold text-emerald-600 hover:text-emerald-500 transition-colors"
                  >
                    Set name →
                  </button>
                )}
              </div>
            </div>
          </div>
        </nav>

        {/* ── Main Content ──────────────────────────────────────────────── */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12">
            <div>
              <h1 className="text-4xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                Your Workspace
              </h1>
              <p className="mt-2 text-lg text-zinc-500 dark:text-zinc-400">
                {user
                  ? `Welcome back, ${user.displayName}! Pick up where you left off.`
                  : 'Pick up where you left off or create something new.'}
              </p>
            </div>

            <button
              type="button"
              id="btn-new-document"
              onClick={handleCreateDocument}
              className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-zinc-900 dark:bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-2xl transition-all hover:bg-zinc-800 dark:hover:bg-emerald-500 active:scale-95"
            >
              <Plus className="h-5 w-5" />
              <span>New Document</span>
              <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-500 group-hover:translate-x-full" />
            </button>
          </header>

          {/* ── Document grid ─────────────────────────────────────────── */}
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-emerald-500/30 border-t-emerald-500" />
            </div>
          ) : filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 shadow-sm">
              <div className="h-20 w-20 rounded-full bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center mb-6">
                <FileText className="h-10 w-10 text-zinc-300 dark:text-zinc-600" />
              </div>
              <h3 className="text-xl font-semibold text-zinc-900 dark:text-white mb-2">
                No documents found
              </h3>
              <p className="text-zinc-500 dark:text-zinc-400 max-w-xs text-center mb-8">
                {searchQuery
                  ? "We couldn't find any documents matching your search."
                  : "You haven't created any spreadsheets yet. Start by creating one!"}
              </p>
              {!searchQuery && (
                <button
                  onClick={handleCreateDocument}
                  className="text-emerald-600 font-semibold hover:text-emerald-500 transition-colors"
                >
                  Create your first sheet &rarr;
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredDocs.map((docItem) => {
                const updated =
                  docItem.updatedAt && typeof docItem.updatedAt.toDate === 'function'
                    ? docItem.updatedAt.toDate()
                    : null;

                return (
                  <div
                    key={docItem.id}
                    className="group relative flex flex-col rounded-2xl bg-white dark:bg-zinc-900 p-6 shadow-sm border border-zinc-100 dark:border-zinc-800 transition-all hover:shadow-xl hover:-translate-y-1 hover:border-emerald-500/30"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center">
                        <FileText className="h-6 w-6 text-emerald-600" />
                      </div>
                      <button 
                        onClick={(e) => handleDeleteDocument(docItem.id, e)}
                        className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/10 text-zinc-400 hover:text-red-500 transition-colors z-10"
                        title="Delete spreadsheet"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <h2 className="mb-2 line-clamp-1 text-lg font-bold text-zinc-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                      {docItem.title || 'Untitled Spreadsheet'}
                    </h2>

                    <div className="mt-auto space-y-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                        <User className="h-3.5 w-3.5" />
                        <span>{docItem.authorName || 'Anonymous User'}</span>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-zinc-50 dark:border-zinc-800">
                        <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            {updated
                              ? `Modified ${updated.toLocaleDateString()}`
                              : 'No updates yet'}
                          </span>
                        </div>
                        <button
                          id={`btn-open-${docItem.id}`}
                          onClick={() => handleOpenDocument(docItem.id)}
                          className="flex items-center gap-1 text-xs font-bold text-emerald-600 hover:gap-2 transition-all"
                        >
                          Open <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Card-level click area (top 70%) — defers to button below */}
                    <div
                      className="absolute inset-x-0 top-0 h-[70%] cursor-pointer"
                      onClick={() => handleOpenDocument(docItem.id)}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </AuthOverlay>
  );
};

export default DashboardPage;
