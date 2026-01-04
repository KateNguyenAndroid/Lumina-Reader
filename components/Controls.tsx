
import React from 'react';
import { Settings, Moon, Sun, Type, BookOpen, X, Bookmark as BookmarkIcon, Trash2, Search, ArrowRight, Download, FileDown, Eye, Baby, GraduationCap, Accessibility, Sparkles, FolderOpen, FileText, Home, Edit3, Globe, PenTool, List, MousePointer2, AlignLeft } from 'lucide-react';
import { Theme, FontSize, FontFamily, ReaderSettings, BookData, Bookmark } from '../types';

interface ControlsProps {
  settings: ReaderSettings;
  onUpdateSettings: (newSettings: Partial<ReaderSettings>) => void;
  onGoToLibrary: () => void;
  book: BookData;
  onUpdateBook: (data: Partial<BookData>) => void;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  isResearchOpen: boolean;
  onToggleResearch: () => void;
  isTOCOpen: boolean;
  onToggleTOC: () => void;
  onOpenFile: () => void;
}

export const Controls: React.FC<ControlsProps> = ({ 
    settings, 
    onUpdateSettings, 
    onGoToLibrary, 
    book, 
    onUpdateBook,
    isSearchOpen,
    onToggleSearch,
    isResearchOpen,
    onToggleResearch,
    isTOCOpen,
    onToggleTOC,
    onOpenFile
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const isBookmarked = book.bookmarks?.some(b => b.page === book.currentPage);
  const isDark = settings.theme === Theme.DARK;

  const toggleBookmark = () => {
      const bookmarks = book.bookmarks || [];
      const page = book.currentPage;
      
      let newBookmarks: Bookmark[];
      if (bookmarks.some(b => b.page === page)) {
          newBookmarks = bookmarks.filter(b => b.page !== page);
      } else {
          newBookmarks = [...bookmarks, { page, note: "" }].sort((a, b) => a.page - b.page);
      }
      onUpdateBook({ bookmarks: newBookmarks });
  };

  const updateBookmarkNote = (page: number, note: string) => {
      const newBookmarks = (book.bookmarks || []).map(b => 
          b.page === page ? { ...b, note } : b
      );
      onUpdateBook({ bookmarks: newBookmarks });
  };

  const jumpToPage = (page: number) => {
      onUpdateBook({ currentPage: page });
      setIsOpen(false);
  };

  const handleExportPdf = () => {
      window.print();
  };

  const handleExportWord = () => {
      const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset="utf-8"><title>${book.title}</title></head><body>`;
      const postHtml = "</body></html>";
      const content = book.htmlContent || book.content; 
      const html = preHtml + content + postHtml;
      const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${book.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.doc`;
      link.click();
  };

  const presets = [
    { id: 'dark', label: 'Dark Mode', icon: Moon, settings: { theme: Theme.DARK, fontFamily: FontFamily.SANS, fontSize: FontSize.MEDIUM } },
    { id: 'elder', label: 'Elderly', icon: Accessibility, settings: { theme: Theme.LIGHT, fontFamily: FontFamily.SANS, fontSize: FontSize.XLARGE } },
    { id: 'eye', label: 'Eye Care', icon: Eye, settings: { theme: Theme.SEPIA, fontFamily: FontFamily.SERIF, fontSize: FontSize.LARGE } },
    { id: 'student', label: 'Student', icon: GraduationCap, settings: { theme: Theme.LIGHT, fontFamily: FontFamily.SERIF, fontSize: FontSize.MEDIUM } },
  ];

  return (
    <>
      <div className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isOpen ? 'translate-y-0' : '-translate-y-full hover:translate-y-0'} bg-opacity-95 backdrop-blur-md border-b shadow-2xl 
        ${settings.theme === Theme.DARK ? 'bg-[#1a1a1e] border-white/5 text-white' : 
          settings.theme === Theme.SEPIA ? 'bg-[#f4ecd8] border-[#eaddc5] text-[#5b4636]' : 
          'bg-white border-gray-200 text-gray-800'}`}>
        
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
                <button 
                  onClick={onGoToLibrary} 
                  className={`p-2 rounded-full transition-colors flex items-center gap-2 group ${settings.theme === Theme.DARK ? 'hover:bg-white/5' : 'hover:bg-gray-100'}`} 
                  title="Library Workspace"
                >
                    <Home size={18} className="group-hover:scale-110 transition-transform" />
                    <span className="hidden sm:inline text-[9px] font-black uppercase tracking-widest opacity-60">Library</span>
                </button>
                <div className="h-4 w-px bg-gray-300 dark:bg-white/10 mx-2 hidden sm:block"></div>
                <h1 className="text-sm font-semibold truncate max-w-[150px] md:max-w-md opacity-90">{book.title}</h1>
            </div>

            <div className="flex items-center gap-2">
                <button 
                    onClick={onOpenFile}
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/5 text-indigo-400' : 'hover:bg-gray-200/50 text-indigo-600'}`}
                    title="Open Document"
                >
                    <FolderOpen size={20} />
                </button>
                <button 
                    onClick={onToggleTOC}
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/5' : 'hover:bg-gray-200/50'} ${isTOCOpen ? 'text-indigo-500 bg-indigo-50/10' : ''}`}
                    title="Table of Contents"
                >
                    <List size={20} />
                </button>
                <button 
                    onClick={onToggleResearch}
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/5' : 'hover:bg-gray-200/50'} ${isResearchOpen ? 'text-indigo-500 bg-indigo-50/10' : ''}`}
                    title="Research Topic"
                >
                    <Globe size={20} />
                </button>
                <button 
                    onClick={onToggleSearch}
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/5' : 'hover:bg-gray-200/50'} ${isSearchOpen ? 'text-indigo-500' : ''}`}
                    title="Search"
                >
                    <Search size={20} />
                </button>
                <button 
                    onClick={toggleBookmark}
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/5' : 'hover:bg-gray-200/50'}`}
                    title="Bookmark Page"
                >
                    <BookmarkIcon size={20} fill={isBookmarked ? "currentColor" : "none"} className={isBookmarked ? "text-yellow-500" : ""} />
                </button>
                <button 
                    onClick={() => setIsOpen(!isOpen)} 
                    className={`p-2 rounded-full transition-colors ${settings.theme === Theme.DARK ? 'hover:bg-white/10' : 'hover:bg-gray-200/50'} ${isOpen ? 'bg-indigo-600 text-white shadow-lg' : ''}`}
                    title="Reader Settings & Notes"
                >
                    <Settings size={20} />
                </button>
            </div>
        </div>

        {isOpen && (
             <div className="max-w-4xl mx-auto px-4 py-8 max-h-[calc(100vh-80px)] overflow-y-auto no-scrollbar animate-in slide-in-from-top-2">
                
                {/* Mode Presets */}
                <div className="mb-10 pb-10 border-b border-gray-200 dark:border-white/5">
                     <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 flex items-center gap-2 mb-6">
                        <Sparkles size={14} className="text-indigo-500" /> Curated Reading Modes
                     </label>
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {presets.map(preset => (
                            <button
                                key={preset.id}
                                onClick={() => onUpdateSettings(preset.settings)}
                                className={`flex flex-col items-center gap-4 p-5 rounded-3xl transition-all group text-center border-2
                                    ${isDark ? 'bg-white/5 border-transparent hover:border-indigo-500/50 hover:bg-white/10' : 'bg-black/5 border-transparent hover:border-indigo-500/50 hover:bg-white hover:shadow-2xl hover:scale-105'}`}
                            >
                                <div className={`p-4 rounded-2xl transition-colors ${isDark ? 'bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white' : 'bg-white text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white'}`}>
                                    <preset.icon size={22} />
                                </div>
                                <span className="text-[11px] font-black uppercase tracking-widest">{preset.label}</span>
                            </button>
                        ))}
                     </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
                    {/* Left Column: UI Preferences */}
                    <div className="md:col-span-4 space-y-10">
                        <div className="space-y-5">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Canvas Theme</label>
                            <div className="grid grid-cols-3 gap-2 p-1 bg-black/5 dark:bg-black/20 rounded-2xl">
                                <button onClick={() => onUpdateSettings({ theme: Theme.LIGHT })} className={`py-3 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest ${settings.theme === Theme.LIGHT ? 'bg-white text-gray-900 shadow-xl' : 'text-gray-400 hover:text-gray-600'}`}>Light</button>
                                <button onClick={() => onUpdateSettings({ theme: Theme.SEPIA })} className={`py-3 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest ${settings.theme === Theme.SEPIA ? 'bg-[#f4ecd8] text-[#5b4636] shadow-xl' : 'text-gray-400 hover:text-[#5b4636]'}`}>Sepia</button>
                                <button onClick={() => onUpdateSettings({ theme: Theme.DARK })} className={`py-3 rounded-xl transition-all text-[10px] font-black uppercase tracking-widest ${settings.theme === Theme.DARK ? 'bg-[#24242b] text-indigo-400 shadow-xl' : 'text-gray-400 hover:text-white'}`}>Dark</button>
                            </div>
                        </div>

                        <div className="space-y-6">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 flex items-center gap-2">
                                <MousePointer2 size={12} className="text-indigo-500" /> Interface Tuning
                            </label>
                            
                            <div className="space-y-4 p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-transparent hover:border-indigo-500/20 transition-colors">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Bar Thickness</span>
                                        <span className="text-[9px] font-black text-indigo-500 tabular-nums">{settings.progressBarHeight}px</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="1" 
                                        max="12" 
                                        step="1"
                                        value={settings.progressBarHeight || 3}
                                        onChange={(e) => onUpdateSettings({ progressBarHeight: parseInt(e.target.value) })}
                                        className="w-full h-1 appearance-none bg-gray-200 dark:bg-white/10 rounded-lg cursor-pointer accent-indigo-500"
                                    />
                                </div>

                                <div className="space-y-2 pt-2">
                                    <div className="flex justify-between items-center px-1">
                                        <span className="text-[9px] font-black uppercase tracking-widest opacity-60">Update Speed</span>
                                        <span className="text-[9px] font-black text-indigo-500 tabular-nums">{settings.progressBarTransition}ms</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0" 
                                        max="2000" 
                                        step="50"
                                        value={settings.progressBarTransition || 500}
                                        onChange={(e) => onUpdateSettings({ progressBarTransition: parseInt(e.target.value) })}
                                        className="w-full h-1 appearance-none bg-gray-200 dark:bg-white/10 rounded-lg cursor-pointer accent-indigo-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Export Actions</label>
                            <div className="grid grid-cols-2 gap-3">
                                <button 
                                    onClick={handleExportPdf} 
                                    className="py-4 rounded-2xl bg-indigo-600 text-white shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 transition-all flex flex-col items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest"
                                >
                                    <FileDown size={18} /> Save PDF
                                </button>
                                <button 
                                    onClick={handleExportWord} 
                                    className={`py-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest
                                        ${isDark ? 'border-white/10 hover:border-indigo-500 hover:text-indigo-400' : 'border-indigo-100 hover:bg-indigo-50 text-indigo-600'}`}
                                >
                                    <FileText size={18} /> Word Doc
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Typography & Annotations */}
                    <div className="md:col-span-8 space-y-12">
                        <div className="space-y-8">
                            <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">Typography</label>
                            <div className="space-y-8 p-6 rounded-[2.5rem] bg-black/5 dark:bg-white/5 border border-transparent hover:border-indigo-500/10 transition-colors">
                                <div className="space-y-4">
                                    <label className="text-[9px] font-black uppercase tracking-widest opacity-60">Font Family</label>
                                    <div className="flex gap-4">
                                        <button onClick={() => onUpdateSettings({ fontFamily: FontFamily.SERIF })} className={`flex-1 py-4 rounded-2xl border-2 font-serif transition-all text-sm font-bold ${settings.fontFamily === FontFamily.SERIF ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-transparent bg-black/5 dark:bg-white/5 opacity-60'}`}>Classic Serif</button>
                                        <button onClick={() => onUpdateSettings({ fontFamily: FontFamily.SANS })} className={`flex-1 py-4 rounded-2xl border-2 font-sans transition-all text-sm font-bold ${settings.fontFamily === FontFamily.SANS ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'border-transparent bg-black/5 dark:bg-white/5 opacity-60'}`}>Modern Sans</button>
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex justify-between items-center">
                                        <label className="text-[9px] font-black uppercase tracking-widest opacity-60 flex items-center gap-2">
                                            <AlignLeft size={12} className="text-indigo-500" /> Paragraph Spacing
                                        </label>
                                        <span className="text-[9px] font-black text-indigo-500 tabular-nums">{settings.paragraphSpacing?.toFixed(1)}rem</span>
                                    </div>
                                    <input 
                                        type="range" 
                                        min="0.5" 
                                        max="4.0" 
                                        step="0.1"
                                        value={settings.paragraphSpacing || 1.5}
                                        onChange={(e) => onUpdateSettings({ paragraphSpacing: parseFloat(e.target.value) })}
                                        className="w-full h-1 appearance-none bg-gray-200 dark:bg-white/10 rounded-lg cursor-pointer accent-indigo-500"
                                    />
                                    <p className="text-[8px] font-bold text-gray-400 uppercase tracking-tighter text-center">Adjust vertical gap between thought blocks</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-5">
                            <div className="flex items-center justify-between mb-2">
                                <label className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40 flex items-center gap-2">
                                    <PenTool size={14} className="text-indigo-500" /> Document Annotations
                                </label>
                                <span className="text-[9px] font-black text-indigo-400 bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20 uppercase tracking-widest">
                                    {book.bookmarks?.length || 0} Saved
                                </span>
                            </div>
                            
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-3 no-scrollbar">
                                {(book.bookmarks || []).map(b => (
                                    <div key={b.page} className={`flex flex-col p-5 rounded-[2rem] border transition-all group shadow-sm
                                        ${isDark ? 'bg-[#24242b] border-white/5 hover:border-indigo-500/30' : 'bg-white border-gray-100 hover:border-indigo-200'}`}>
                                        <div className="flex items-center justify-between mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-2xl bg-indigo-500 text-white flex items-center justify-center text-[10px] font-black shadow-lg shadow-indigo-500/20">
                                                    {b.page}
                                                </div>
                                                <span className="text-[9px] font-black tracking-[0.2em] text-zinc-500 uppercase">Page Marker</span>
                                            </div>
                                            <div className="flex gap-1">
                                                <button onClick={() => jumpToPage(b.page)} className={`p-2 rounded-xl transition-all ${isDark ? 'hover:bg-white/5 text-zinc-400 hover:text-indigo-400' : 'hover:bg-indigo-50 text-gray-400 hover:text-indigo-600'}`} title="Jump to page"><ArrowRight size={18} /></button>
                                                <button onClick={() => onUpdateBook({ bookmarks: book.bookmarks.filter(bm => bm.page !== b.page) })} className={`p-2 rounded-xl transition-all ${isDark ? 'hover:bg-red-500/10 text-zinc-400 hover:text-red-500' : 'hover:bg-red-50 text-gray-400 hover:text-red-500'}`} title="Delete note"><Trash2 size={18} /></button>
                                            </div>
                                        </div>
                                        <textarea
                                            value={b.note || ""}
                                            onChange={(e) => updateBookmarkNote(b.page, e.target.value)}
                                            placeholder="Note your insight..."
                                            className={`w-full bg-transparent border-none focus:ring-0 text-sm p-0 resize-none min-h-[100px] font-serif italic leading-relaxed placeholder:opacity-20
                                                ${isDark ? 'text-zinc-300' : 'text-gray-600'}`}
                                        />
                                    </div>
                                ))}
                                
                                {(!book.bookmarks || book.bookmarks.length === 0) && (
                                    <div className={`col-span-full py-20 rounded-[3rem] border-4 border-dashed flex flex-col items-center justify-center space-y-4 opacity-40
                                        ${isDark ? 'border-white/5' : 'border-gray-50'}`}>
                                        <div className="p-5 rounded-full bg-indigo-500/10 text-indigo-500">
                                            <PenTool size={48} strokeWidth={1} />
                                        </div>
                                        <p className="text-[11px] font-black uppercase tracking-[0.3em]">No Annotations recorded</p>
                                        <button onClick={() => toggleBookmark()} className="text-[10px] font-black text-indigo-500 hover:underline tracking-widest">TAP TO MARK CURRENT PAGE</button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
             </div>
        )}
      </div>

      {!isOpen && (
          <div className="fixed top-0 left-0 right-0 h-10 z-40 transition-all hover:bg-indigo-500/5 cursor-pointer flex items-center justify-center group" onClick={() => setIsOpen(true)}>
             <div className="w-12 h-1 bg-gray-200 dark:bg-white/10 rounded-full group-hover:bg-indigo-500/50 transition-colors" />
          </div>
      )}
    </>
  );
};
