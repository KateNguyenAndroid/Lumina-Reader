
import React, { useState, useEffect } from 'react';
import { Loader2, Plus, X, Home, RotateCw } from 'lucide-react';
import { Library } from './components/Library';
import { Reader } from './components/Reader';
import { Controls } from './components/Controls';
import { ResearchPanel } from './components/ResearchPanel';
import { TOCPanel } from './components/TOCPanel';
import { BookData, ReaderSettings, Theme, FontSize, FontFamily } from './types';
import { processDocument } from './services/geminiService';

function App() {
  const [books, setBooks] = useState<BookData[]>(() => {
    try {
      const saved = localStorage.getItem('lumina_books_collection');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load library from storage", e);
      return [];
    }
  });
  
  const [activeBookId, setActiveBookId] = useState<string | null>(() => {
    return localStorage.getItem('lumina_active_book_id');
  });

  const [viewMode, setViewMode] = useState<'library' | 'reader'>(activeBookId ? 'reader' : 'library');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isResearchOpen, setIsResearchOpen] = useState(false);
  const [isTOCOpen, setIsTOCOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  
  const [settings, setSettings] = useState<ReaderSettings>(() => {
    const saved = localStorage.getItem('lumina_reader_settings');
    const defaults = {
      theme: Theme.SEPIA,
      fontSize: FontSize.MEDIUM,
      fontFamily: FontFamily.SERIF,
      progressBarHeight: 3,
      progressBarTransition: 500,
      paragraphSpacing: 1.5
    };
    if (saved) {
      try { 
        return { ...defaults, ...JSON.parse(saved) }; 
      } catch (e) {}
    }
    return defaults;
  });

  const activeBook = books.find(b => b.id === activeBookId) || null;

  useEffect(() => {
    localStorage.setItem('lumina_reader_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    if (books.length > 0) {
      try {
        const serialized = JSON.stringify(books);
        if (serialized.length > 4 * 1024 * 1024) {
          const optimized = books.map(b => b.id === activeBookId ? b : { ...b, htmlContent: undefined });
          localStorage.setItem('lumina_books_collection', JSON.stringify(optimized));
        } else {
          localStorage.setItem('lumina_books_collection', serialized);
        }
      } catch (e) {
        console.warn("Storage quota exceeded.");
      }
    } else {
      localStorage.removeItem('lumina_books_collection');
    }
  }, [books, activeBookId]);

  useEffect(() => {
    if (activeBookId) {
      localStorage.setItem('lumina_active_book_id', activeBookId);
    } else {
      localStorage.removeItem('lumina_active_book_id');
    }
  }, [activeBookId]);

  const handleBookLoaded = (newBook: BookData) => {
    setBooks(prev => {
        const exists = prev.find(b => b.title === newBook.title && b.content.length === newBook.content.length);
        if (exists) {
            setActiveBookId(exists.id);
            return prev;
        }
        return [...prev, newBook];
    });
    setActiveBookId(newBook.id);
    setViewMode('reader');
  };

  const handleUpdateBook = (data: Partial<BookData>) => {
    if (activeBookId) {
      setBooks(prev => prev.map(b => b.id === activeBookId ? { ...b, ...data } : b));
    }
  };

  const handleCloseBook = (id: string) => {
    setBooks(prev => {
        const newBooks = prev.filter(b => b.id !== id);
        if (id === activeBookId) {
            if (newBooks.length > 0) setActiveBookId(newBooks[newBooks.length - 1].id);
            else { setActiveBookId(null); setViewMode('library'); }
        }
        return newBooks;
    });
  };

  const handleProcessFile = async (file: File) => {
      setIsLoading(true);
      setLoadingMsg("Processing document...");
      try {
          const data = await processDocument(file, (msg) => setLoadingMsg(msg));
          const newBook: BookData = {
              id: `book-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
              title: data.title,
              content: data.content,
              isLoading: false,
              bookmarks: [],
              currentPage: 1
          };
          handleBookLoaded(newBook);
      } catch (e: any) {
          alert(`Error: ${e.message || "Failed to process file."}`);
      } finally {
          setIsLoading(false);
      }
  };

  const handleOpenFile = async () => {
      if ('showOpenFilePicker' in window) {
          try {
              const [handle] = await (window as any).showOpenFilePicker();
              const file = await handle.getFile();
              handleProcessFile(file);
          } catch (e) {}
      } else {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = ".pdf,.docx,.txt,.md,.png,.jpg,.jpeg";
          input.onchange = (e: any) => {
              const file = e.target.files?.[0];
              if (file) handleProcessFile(file);
          };
          input.click();
      }
  };

  const handleRefreshApp = () => {
    window.location.reload();
  };

  const isDark = settings.theme === Theme.DARK;

  return (
    <div className={`h-screen w-screen overflow-hidden flex flex-col ${isDark ? 'bg-[#0f0f12]' : 'bg-gray-50'}`}>
      {isLoading && (
          <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center animate-in fade-in ${isDark ? 'bg-black/80 backdrop-blur-md' : 'bg-white/80 backdrop-blur-sm'}`}>
              <Loader2 className="animate-spin text-indigo-500 mb-4" size={48} />
              <p className={`text-lg font-bold uppercase tracking-widest ${isDark ? 'text-indigo-400' : 'text-gray-800'}`}>{loadingMsg}</p>
          </div>
      )}

      {viewMode === 'reader' && (
          <div className={`h-11 flex items-center px-4 gap-1 border-b z-[60] overflow-x-auto no-scrollbar shadow-sm transition-colors duration-300
            ${settings.theme === Theme.DARK ? 'bg-[#1a1a1e] border-white/5' : 
              settings.theme === Theme.SEPIA ? 'bg-[#f4ecd8] border-[#eaddc5]' : 
              'bg-gray-100 border-gray-200'}`}>
              
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setViewMode('library')}
                  className={`flex items-center justify-center p-2 rounded-lg transition-all hover:scale-105 active:scale-95 ${settings.theme === Theme.DARK ? 'text-indigo-400 hover:bg-white/5' : 'text-indigo-600 hover:bg-white shadow-sm'}`}
                  title="Go to Library"
                >
                  <Home size={18} />
                </button>

                <button 
                  onClick={handleRefreshApp}
                  className={`flex items-center justify-center p-2 rounded-lg transition-all hover:scale-105 active:scale-95 ${settings.theme === Theme.DARK ? 'text-zinc-500 hover:bg-white/5' : 'text-gray-400 hover:bg-white shadow-sm'}`}
                  title="Refresh App"
                >
                  <RotateCw size={17} />
                </button>
              </div>

              <div className="h-6 w-px bg-gray-300 dark:bg-white/10 mx-1"></div>

              {books.map(book => (
                  <div 
                    key={book.id}
                    onClick={() => setActiveBookId(book.id)}
                    className={`
                        group flex items-center gap-2 px-3 py-2 rounded-t-lg text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all border-x border-t min-w-[120px] max-w-[200px] mt-1.5
                        ${activeBookId === book.id 
                            ? (settings.theme === Theme.DARK ? 'bg-[#0f0f12] border-white/5 text-white' : settings.theme === Theme.SEPIA ? 'bg-[#F4ECD8] border-[#eaddc5] text-[#5b4636]' : 'bg-white border-gray-200 text-gray-900')
                            : (settings.theme === Theme.DARK ? 'text-zinc-500 border-transparent hover:text-indigo-400' : 'text-gray-400 border-transparent hover:text-indigo-600')
                        }
                    `}
                  >
                      <span className="truncate flex-1">{book.title}</span>
                      <button onClick={(e) => { e.stopPropagation(); handleCloseBook(book.id); }} className={`opacity-0 group-hover:opacity-100 p-0.5 rounded transition-all ${isDark ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}><X size={10} /></button>
                  </div>
              ))}
              <button onClick={handleOpenFile} className={`p-1.5 ml-1 rounded-md transition-colors ${settings.theme === Theme.DARK ? 'text-zinc-500 hover:bg-white/10' : 'text-gray-400 hover:bg-gray-200'}`}><Plus size={16} /></button>
          </div>
      )}

      <main className="flex-1 relative overflow-hidden flex">
          {viewMode === 'library' ? (
            <Library 
                onBookLoaded={handleBookLoaded} 
                openBooks={books} 
                activeBookId={activeBookId}
                onSelectBook={(id) => { setActiveBookId(id); setViewMode('reader'); }}
                onCloseBook={handleCloseBook}
            />
          ) : (
            activeBook && (
                <>
                  <div className="flex-1 relative overflow-hidden">
                    <Controls 
                      settings={settings} 
                      onUpdateSettings={(s) => setSettings(prev => ({...prev, ...s}))} 
                      onGoToLibrary={() => setViewMode('library')}
                      book={activeBook}
                      onUpdateBook={handleUpdateBook}
                      isSearchOpen={isSearchOpen}
                      onToggleSearch={() => setIsSearchOpen(!isSearchOpen)}
                      isResearchOpen={isResearchOpen}
                      onToggleResearch={() => setIsResearchOpen(!isResearchOpen)}
                      isTOCOpen={isTOCOpen}
                      onToggleTOC={() => setIsTOCOpen(!isTOCOpen)}
                      onOpenFile={handleOpenFile}
                    />
                    <Reader 
                      book={activeBook}
                      settings={settings} 
                      onUpdateBook={handleUpdateBook}
                      isSearchOpen={isSearchOpen}
                      onCloseSearch={() => setIsSearchOpen(false)}
                    />
                  </div>
                  {isTOCOpen && (
                    <TOCPanel 
                      book={activeBook}
                      settings={settings}
                      onClose={() => setIsTOCOpen(false)}
                    />
                  )}
                  {isResearchOpen && (
                    <ResearchPanel 
                      book={activeBook}
                      settings={settings}
                      onClose={() => setIsResearchOpen(false)}
                    />
                  )}
                </>
            )
          )}
      </main>
    </div>
  );
}

export default App;
