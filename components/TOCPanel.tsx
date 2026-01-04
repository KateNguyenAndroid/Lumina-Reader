
import React, { useMemo } from 'react';
import { List, X, ChevronRight, Hash, Bookmark, BookOpen } from 'lucide-react';
import { BookData, ReaderSettings, Theme } from '../types';

interface TOCPanelProps {
  book: BookData;
  settings: ReaderSettings;
  onClose: () => void;
}

interface TOCItem {
  level: number;
  text: string;
  id: string;
}

const slugify = (text: string) => text.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');

export const TOCPanel: React.FC<TOCPanelProps> = ({ book, settings, onClose }) => {
  const headings = useMemo(() => {
    const lines = book.content.split('\n');
    const items: TOCItem[] = [];
    lines.forEach(line => {
      const match = line.match(/^(#{1,3})\s+(.*)$/);
      if (match) {
        items.push({
          level: match[1].length,
          text: match[2].trim(),
          id: slugify(match[2].trim())
        });
      }
    });
    return items;
  }, [book.content]);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'start' });
    }
  };

  const getThemeClasses = () => {
    switch (settings.theme) {
      case Theme.DARK: return 'bg-gray-900 border-gray-800 text-gray-200';
      case Theme.SEPIA: return 'bg-[#f4ecd8] border-[#eaddc5] text-[#5b4636]';
      default: return 'bg-white border-gray-200 text-gray-800';
    }
  };

  return (
    <div className={`w-[300px] md:w-[350px] h-full flex flex-col border-l shadow-2xl z-[70] animate-in slide-in-from-right duration-300 ${getThemeClasses()}`}>
      <style>{`
        .active-toc-item {
          background-color: rgba(99, 102, 241, 0.1);
          border-left: 3px solid #6366f1;
        }
        .active-toc-item span {
          color: #6366f1 !important;
          font-weight: 800 !important;
        }
        .animate-active-pulse {
            animation: toc-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        @keyframes toc-pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.6; }
        }
      `}</style>
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen size={18} className="text-indigo-500" />
          <h2 className="text-sm font-bold uppercase tracking-widest opacity-70">Table of Contents</h2>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-black/5 rounded-full transition-colors">
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-3">
        {headings.length > 0 ? (
          <div className="flex flex-col gap-1">
            {headings.map((item, idx) => {
              const isActive = book.activeHeadingId === item.id;
              return (
                <button
                  key={`${item.id}-${idx}`}
                  onClick={() => {
                    scrollToHeading(item.id);
                    if (window.innerWidth < 768) onClose();
                  }}
                  className={`
                    group flex items-start gap-3 p-3 rounded-xl transition-all text-left hover:bg-indigo-500/10 active:scale-[0.98]
                    ${item.level === 1 ? 'mt-4' : ''}
                    ${isActive ? 'active-toc-item bg-indigo-500/10' : ''}
                  `}
                  style={{ paddingLeft: `${item.level === 1 ? 0.75 : item.level * 0.75}rem` }}
                >
                  <div className={`mt-1 opacity-20 group-hover:opacity-60 transition-opacity ${item.level === 1 || isActive ? 'text-indigo-500' : 'text-gray-400'}`}>
                    {item.level === 1 ? <Bookmark size={14} fill={isActive ? "currentColor" : "none"} className={isActive ? 'animate-active-pulse' : ''} /> : <ChevronRight size={14} className={isActive ? 'animate-active-pulse' : ''} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className={`
                      block truncate transition-colors group-hover:text-indigo-500
                      ${item.level === 1 ? 'text-sm font-black uppercase tracking-wider' : 
                        item.level === 2 ? 'text-sm font-bold opacity-90' : 'text-xs font-medium opacity-70'}
                      ${isActive ? 'text-indigo-600 dark:text-indigo-400' : ''}
                    `}>
                      {item.text}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 opacity-30 space-y-4">
            <Hash size={48} strokeWidth={1} />
            <p className="text-xs font-bold uppercase tracking-widest leading-loose">No structural headings found in this document.</p>
          </div>
        )}
      </div>

      <div className="p-4 border-t bg-black/5 dark:bg-white/5 opacity-60 text-[9px] font-black uppercase tracking-[0.2em] flex items-center justify-between">
        <span>Current Section: <span className="text-indigo-500 lowercase ml-1">{book.activeHeadingId || 'none'}</span></span>
        <span className="bg-indigo-500 text-white px-2 py-0.5 rounded-full">{headings.length}</span>
      </div>
    </div>
  );
};
