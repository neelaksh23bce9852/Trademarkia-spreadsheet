import React, { useState } from 'react';
import type { PresenceUser } from '../types/spreadsheet';
import { PresenceBar } from './PresenceBar';
import { 
  ArrowLeft, 
  CloudCheck, 
  CloudSync, 
  Share2, 
  Download, 
  Settings,
  Grid3X3,
  ChevronDown,
  Plus,
  Trash2,
  RotateCcw,
  Eye,
  Type,
  Table as TableIcon,
  Filter,
  Palette,
  Bold as BoldIcon,
  Check
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useAuth } from './AuthOverlay';

interface ToolbarProps {
  title: string;
  onChangeTitle?: (next: string) => void;
  isSaving: boolean;
  presenceUsers: PresenceUser[];
  selectedCellId: string | null;
  onUndo: () => void;
  onClearSheet: () => void;
  onInsertRow: () => void;
  onInsertColumn: () => void;
  onFormatBold: () => void;
  onFormatColor: (color: string) => void;
  onSortColumn: () => void;
  onToggleGridLines: () => void;
  onClearCell: () => void;
  onClearAllData: () => void;
  onExportCSV: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  title,
  onChangeTitle,
  isSaving,
  presenceUsers,
  selectedCellId,
  onUndo,
  onClearSheet,
  onInsertRow,
  onInsertColumn,
  onFormatBold,
  onFormatColor,
  onSortColumn,
  onToggleGridLines,
  onClearCell,
  onClearAllData,
  onExportCSV,
}) => {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const { user } = useAuth();

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2000);
  };

  const menus = [
    {
      name: 'File',
      items: [
        { label: 'New Sheet', icon: Plus, action: () => window.open('/dashboard', '_blank') },
        { label: 'Rename', icon: Type, action: () => document.getElementById('title-input')?.focus() },
        { label: 'Export to CSV', icon: Download, action: onExportCSV },
        { label: 'Clear Sheet', icon: Trash2, action: onClearSheet, danger: true },
      ]
    },
    {
      name: 'Edit',
      items: [
        { label: 'Undo', icon: RotateCcw, action: onUndo },
        { label: 'Clear Selected', icon: Trash2, action: onClearCell },
      ]
    },
    {
      name: 'View',
      items: [
        { label: 'Toggle Grid Lines', icon: Eye, action: onToggleGridLines },
        { label: 'Dark Mode', icon: Palette, action: () => document.documentElement.classList.toggle('dark') },
      ]
    },
    {
      name: 'Insert',
      items: [
        { label: 'Row Below', icon: Plus, action: onInsertRow },
        { label: 'Column Right', icon: Plus, action: onInsertColumn },
      ]
    },
    {
      name: 'Format',
      items: [
        { label: 'Bold', icon: BoldIcon, action: onFormatBold },
        { label: 'Color: Emerald', action: () => onFormatColor('#10b981') },
        { label: 'Color: Blue', action: () => onFormatColor('#3b82f6') },
        { label: 'Color: Red', action: () => onFormatColor('#ef4444') },
        { label: 'Color: Default', action: () => onFormatColor('') },
      ]
    },
    {
      name: 'Data',
      items: [
        { label: 'Sort Ascending', icon: Filter, action: onSortColumn },
        { label: 'Clear All Data', icon: Trash2, action: onClearAllData, danger: true },
      ]
    }
  ];

  return (
    <div className="flex flex-col border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 sticky top-0 z-30 shadow-sm">
      <div className="flex h-14 items-center justify-between px-4">
        <div className="flex items-center gap-4 flex-1">
          <button 
            onClick={() => router.back()}
            className="p-2 mr-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 transition-colors"
            title="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          
          <button 
            onClick={() => router.push('/dashboard')}
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-600 shadow-md shadow-emerald-500/10 hover:bg-emerald-500 transition-colors cursor-pointer"
            title="Go to Dashboard"
          >
            <Grid3X3 className="h-5 w-5 text-white" />
          </button>

          <div className="flex flex-col min-w-0 max-w-sm">
            {onChangeTitle ? (
              <input
                id="title-input"
                className="text-base font-bold text-zinc-900 dark:text-white bg-transparent border-none p-0 focus:ring-0 truncate hover:text-emerald-600 transition-colors cursor-pointer"
                value={title}
                onChange={(e) => onChangeTitle(e.target.value)}
                placeholder="Untitled Spreadsheet"
              />
            ) : (
              <span className="text-base font-bold text-zinc-900 dark:text-white truncate">{title}</span>
            )}
            <div className="flex items-center gap-2 -mt-1">
              <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-1.5 rounded uppercase tracking-wider">Editor</span>
              <div className="flex items-center gap-1 text-[11px] text-zinc-400">
                {isSaving ? (
                  <>
                    <CloudSync className="h-3 w-3 animate-spin text-amber-500" />
                    <span className="animate-pulse">Saving changes...</span>
                  </>
                ) : (
                  <>
                    <CloudCheck className="h-3 w-3 text-emerald-500" />
                    <span>All changes saved</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <PresenceBar users={presenceUsers} />
          
          <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block mx-2" />
          
          <div className="flex items-center gap-1">
            <button 
              onClick={onExportCSV} 
              className="hidden sm:flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-all"
            >
              <Download className="h-4 w-4" /> Export
            </button>
            <button 
              onClick={handleShare}
              className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-500 active:scale-95 transition-all"
            >
              {shareCopied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} 
              {shareCopied ? 'Copied Link' : 'Share'}
            </button>
            
            <div className="relative">
              <button 
                onClick={() => setSettingsOpen(!settingsOpen)}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-500 transition-colors"
                title="Settings"
              >
                <Settings className="h-4 w-4" />
              </button>
              
              {settingsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setSettingsOpen(false)} />
                  <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-2xl z-50 p-4 animate-in fade-in slide-in-from-top-2 duration-200">
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white mb-4">Settings</h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Dark Theme</span>
                        <button 
                          onClick={() => document.documentElement.classList.toggle('dark')}
                          className="h-6 w-10 flex border border-zinc-200 dark:border-zinc-700 rounded-full bg-zinc-100 dark:bg-zinc-800 items-center px-1 group outline-none focus:ring-2 focus:ring-emerald-500"
                        >
                          <div className="h-4 w-4 rounded-full bg-white dark:bg-emerald-500 shadow-sm translate-x-0 dark:translate-x-4 transition-transform" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Show Grid</span>
                        <button 
                          onClick={() => {
                            onToggleGridLines();
                            setSettingsOpen(false);
                          }}
                          className="px-3 py-1 rounded bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors text-zinc-900 dark:text-zinc-300"
                        >
                          Toggle
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
            
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block mx-1" />
            
            {user && (
              <div 
                className="h-7 w-7 flex items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm ml-1"
                style={{ backgroundColor: user.color }}
                title={user.displayName}
              >
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            
          </div>
        </div>
      </div>
      
      <div className="h-10 bg-zinc-50 dark:bg-[#0c0c0e] border-t border-zinc-200 dark:border-zinc-800 flex items-center px-4 gap-1 overflow-visible">
        {menus.map((menu) => (
          <div key={menu.name} className="relative">
            <button
              onMouseEnter={() => activeMenu && setActiveMenu(menu.name)}
              onClick={() => setActiveMenu(activeMenu === menu.name ? null : menu.name)}
              className={`flex items-center gap-1 px-3 py-1 rounded text-[12px] font-medium transition-colors ${
                activeMenu === menu.name 
                  ? 'bg-zinc-200 dark:bg-zinc-800 text-emerald-600' 
                  : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {menu.name}
              <ChevronDown className="h-3 w-3 opacity-50" />
            </button>

            {activeMenu === menu.name && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => setActiveMenu(null)} 
                />
                <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  {menu.items.map((item, idx) => {
                    const ItemIcon = (item as any).icon;
                    const isDanger = (item as any).danger;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          item.action();
                          setActiveMenu(null);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left text-[11px] font-medium transition-colors ${
                          isDanger 
                            ? 'text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10' 
                            : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {ItemIcon && <ItemIcon className="h-3.5 w-3.5 opacity-70" />}
                          {item.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        ))}
        
        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800 mx-2" />
        
        {selectedCellId && (
          <div className="flex items-center gap-2 ml-2">
             <div className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider">
               {selectedCellId}
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Toolbar;

