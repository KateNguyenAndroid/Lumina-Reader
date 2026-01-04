
import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { ChevronUp, ChevronDown, X, Search, ZoomIn, ZoomOut, StickyNote, PenTool, CheckCircle2, Loader2, ChevronLeft, ChevronRight, Play, Pause, Gauge, Zap, Hash, Coffee, AlertTriangle, CirclePause, CirclePlay, Wind, Copy, Check, Maximize2, Minimize2, Code2 } from 'lucide-react';
import { Theme, ReaderSettings, BookData, Bookmark } from '../types';
import hljs from 'highlight.js';
import katex from 'katex';

interface ReaderProps {
  book: BookData;
  settings: ReaderSettings;
  onUpdateBook: (data: Partial<BookData>) => void;
  isSearchOpen: boolean;
  onCloseSearch: () => void;
}

const slugify = (text: string) => text.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');

export const Reader: React.FC<ReaderProps> = ({ 
    book, 
    settings, 
    onUpdateBook,
    isSearchOpen,
    onCloseSearch
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const autoSaveTimerRef = useRef<number | null>(null);
  const lastSavedNoteRef = useRef<string>("");
  const autoScrollRafRef = useRef<number | null>(null);
  const pauseTimerRef = useRef<number | null>(null);
  const manualPauseTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);
  const headingDetectionTimerRef = useRef<number | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const speedIndicatorTimerRef = useRef<number | null>(null);
  
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(book.currentPage || 1);
  const [formattedHtml, setFormattedHtml] = useState<string>(book.htmlContent || "");
  
  const [searchQuery, setSearchQuery] = useState("");
  const [matchCount, setMatchCount] = useState(0);
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [pagesWithMatches, setPagesWithMatches] = useState<number[]>([]);
  const [isScrolling, setIsScrolling] = useState(false);

  // Auto-scroll states
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const [isAutoScrollPaused, setIsAutoScrollPaused] = useState(false);
  const [autoScrollSpeed, setAutoScrollSpeed] = useState(1.5);
  const [isPausedAtBoundary, setIsPausedAtBoundary] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [resumeCountdown, setResumeCountdown] = useState(0);
  const [showSpeedIndicator, setShowSpeedIndicator] = useState(false);

  const currentBookmark = book.bookmarks?.find(b => b.page === currentPage);
  const [localNote, setLocalNote] = useState(currentBookmark?.note || "");
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const resumeScrolling = useCallback(() => {
    if (isManuallyPaused) {
        setIsManuallyPaused(false);
        setResumeCountdown(0);
        if (manualPauseTimerRef.current) window.clearTimeout(manualPauseTimerRef.current);
        if (countdownTimerRef.current) window.clearInterval(countdownTimerRef.current);
    }
    if (isAutoScrollPaused) {
      setIsAutoScrollPaused(false);
    }
  }, [isManuallyPaused, isAutoScrollPaused]);

  const scrollToMatch = useCallback((index: number) => {
    if (matchCount === 0) return;
    
    // Wrap around logic
    let targetIdx = index;
    if (targetIdx >= matchCount) targetIdx = 0; 
    if (targetIdx < 0) targetIdx = matchCount - 1;
    
    setCurrentMatchIndex(targetIdx);
    
    // Defer DOM interaction to next tick to ensure elements are rendered
    setTimeout(() => {
        const el = document.getElementById(`search-match-${targetIdx}`);
        if (el && containerRef.current) {
            // Remove previous active states
            document.querySelectorAll('.lumina-search-result').forEach(e => {
                e.classList.remove('active-match', 'ring-4', 'ring-indigo-500', 'z-20', 'animate-match-ping');
            });
            
            // Apply active states
            el.classList.add('active-match', 'ring-4', 'ring-indigo-500', 'z-20', 'animate-match-ping');
            
            resumeScrolling();
            
            // Scroll match into view centered both vertically and horizontally
            el.scrollIntoView({ 
                behavior: 'smooth', 
                block: 'center', 
                inline: 'center' 
            });
        }
    }, 10);
  }, [matchCount, resumeScrolling]);

  // Handle pagination updates
  const updatePagination = useCallback(() => {
    if (!containerRef.current) return;
    const calc = () => {
      if (!containerRef.current) return;
      const scrollWidth = containerRef.current.scrollWidth;
      const clientWidth = containerRef.current.clientWidth;
      const pages = Math.ceil(scrollWidth / clientWidth);
      if (pages !== totalPages && pages > 0) setTotalPages(pages);
      // Keep user on the same page conceptually after layout change
      containerRef.current.scrollLeft = (currentPage - 1) * clientWidth;
    };
    requestAnimationFrame(calc);
  }, [totalPages, currentPage]);

  const parseMarkdown = useCallback((md: string) => {
    if (!md) return "";
    try {
        let processed = md;
        
        // Block Math
        processed = processed.replace(/\$\$\s*([\s\S]+?)\s*\$\$/g, (_, formula) => {
            try {
                const rendered = katex.renderToString(formula, { displayMode: true, throwOnError: false });
                return `<div class="math-block my-10 flex justify-center text-xl overflow-x-auto no-scrollbar py-4">${rendered}</div>`;
            } catch (e) { return `<div class="bg-red-500/10 p-4 rounded-xl my-6 text-xs">${formula}</div>`; }
        });

        // Inline Math
        processed = processed.replace(/(?<!\\)\$([^\$\n]+?)(?<!\\)\$/g, (_, formula) => {
            try {
                const rendered = katex.renderToString(formula, { displayMode: false, throwOnError: false });
                return `<span class="inline-math px-1">${rendered}</span>`;
            } catch (e) { return `<code>${formula}</code>`; }
        });

        // Code blocks with refined Copy interaction
        processed = processed.replace(/```(\w*)?\n?([\s\S]*?)```/g, (_, lang, code) => {
            const rawCode = code.trim();
            let highlighted = "";
            let languageLabel = lang || 'code';
            try {
                if (lang && hljs.getLanguage(lang)) {
                    highlighted = hljs.highlight(rawCode, { language: lang }).value;
                } else {
                    const autoResult = hljs.highlightAuto(rawCode);
                    highlighted = autoResult.value;
                    languageLabel = autoResult.language || 'code';
                }
            } catch(e) { highlighted = rawCode; }

            const isLong = rawCode.split('\n').length > 12;
            const b64 = btoa(unescape(encodeURIComponent(rawCode)));

            return `
            <div class="code-block group/code my-8 rounded-2xl overflow-hidden border border-gray-700/40 bg-[#1e1e1e] shadow-2xl transition-all duration-300">
                <div class="px-5 py-3 bg-[#252526] flex items-center justify-between border-b border-[#1e1e1e]">
                    <div class="flex items-center gap-3">
                        <div class="p-1.5 bg-indigo-500/10 rounded-lg text-indigo-400">
                             <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></svg>
                        </div>
                        <span class="text-[10px] font-mono font-black text-gray-500 uppercase tracking-widest">${languageLabel}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <button class="copy-code-btn p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all flex items-center gap-2 text-[10px] font-black uppercase tracking-widest" data-code="${b64}">
                            <span class="copy-label">Copy</span>
                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="copy-icon"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
                        </button>
                        ${isLong ? `
                        <button class="expand-code-btn p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-all">
                             <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
                        </button>
                        ` : ''}
                    </div>
                </div>
                <div class="code-content relative ${isLong ? 'max-h-[300px] overflow-hidden' : ''}">
                    <pre class="p-6 overflow-x-auto m-0 no-scrollbar"><code class="hljs font-mono text-sm leading-relaxed">${highlighted}</code></pre>
                    ${isLong ? '<div class="code-fade absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-[#1e1e1e] to-transparent pointer-events-none"></div>' : ''}
                </div>
            </div>`;
        });

        // Headers
        processed = processed
          .replace(/^# (.*$)/gim, (_, text) => `<h1 id="${slugify(text)}" class="text-4xl font-black mb-10 mt-6 text-center leading-tight toc-target tracking-tight">${text}</h1>`)
          .replace(/^## (.*$)/gim, (_, text) => `<h2 id="${slugify(text)}" class="text-2xl font-black mb-6 mt-12 break-after-avoid toc-target tracking-tight">${text}</h2>`)
          .replace(/^### (.*$)/gim, (_, text) => `<h3 id="${slugify(text)}" class="text-xl font-bold mb-4 mt-8 toc-target tracking-tight">${text}</h3>`);

        // Other basic markdown elements
        processed = processed
          .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
          .replace(/\*(.*?)\*/gim, '<em>$1</em>')
          .replace(/^> (.*$)/gim, '<blockquote class="border-l-4 pl-4 italic my-6 opacity-80">$1</blockquote>')
          .split(/\n\n+/).map(block => {
              const trimmed = block.trim();
              if (!trimmed || trimmed.startsWith('<h') || trimmed.startsWith('<div') || trimmed.startsWith('<blockquote')) return trimmed;
              return `<p class="mb-6 leading-relaxed text-justify indent-8 opacity-90">${trimmed}</p>`;
          }).join('\n');

        return processed;
    } catch (e) { return md; }
  }, []);

  // Event delegation for code interactions
  useEffect(() => {
    if (!contentRef.current) return;
    const handleClick = async (e: MouseEvent) => {
        const target = e.target as HTMLElement;
        const copyBtn = target.closest('.copy-code-btn') as HTMLButtonElement;
        const expandBtn = target.closest('.expand-code-btn') as HTMLButtonElement;

        if (copyBtn) {
            const b64 = copyBtn.getAttribute('data-code');
            if (b64) {
                const code = decodeURIComponent(escape(atob(b64)));
                await navigator.clipboard.writeText(code);
                const label = copyBtn.querySelector('.copy-label')!;
                const icon = copyBtn.querySelector('.copy-icon')!;
                const originalLabel = label.textContent;
                const originalIcon = icon.innerHTML;

                label.textContent = "Copied!";
                copyBtn.classList.add('text-green-400');
                icon.innerHTML = `<path d="M20 6L9 17l-5-5"/>`;
                
                setTimeout(() => {
                    label.textContent = originalLabel;
                    copyBtn.classList.remove('text-green-400');
                    icon.innerHTML = originalIcon;
                }, 2000);
            }
        }
        if (expandBtn) {
            const content = expandBtn.closest('.code-block')!.querySelector('.code-content')!;
            const fade = expandBtn.closest('.code-block')!.querySelector('.code-fade');
            const isExpanded = content.classList.contains('max-h-none');
            
            if (isExpanded) {
                content.classList.remove('max-h-none');
                content.classList.add('max-h-[300px]');
                fade?.classList.remove('hidden');
            } else {
                content.classList.add('max-h-none');
                content.classList.remove('max-h-[300px]');
                fade?.classList.add('hidden');
            }
            updatePagination();
        }
    };
    contentRef.current.addEventListener('click', handleClick);
    return () => contentRef.current?.removeEventListener('click', handleClick);
  }, [updatePagination]);

  useEffect(() => {
    setFormattedHtml(book.htmlContent || parseMarkdown(book.content));
  }, [book.content, book.htmlContent, parseMarkdown]);

  // Search Logic with auto-focus on first match
  useEffect(() => {
    if (!contentRef.current || !containerRef.current) return;
    
    const cleanSearch = () => {
        const results = contentRef.current?.querySelectorAll('mark.lumina-search-result');
        results?.forEach(res => {
            const parent = res.parentNode;
            if (parent) { parent.replaceChild(document.createTextNode(res.textContent || ""), res); parent.normalize(); }
        });
        setMatchCount(0);
        setCurrentMatchIndex(0);
        setPagesWithMatches([]);
    };

    if (!searchQuery.trim() || searchQuery.length < 2) { 
        cleanSearch(); 
        return; 
    }

    const timer = setTimeout(() => {
        cleanSearch();
        const query = searchQuery.toLowerCase();
        const walker = document.createTreeWalker(contentRef.current!, NodeFilter.SHOW_TEXT, null);
        const nodesToProcess: { node: Text; indices: number[] }[] = [];
        
        while (walker.nextNode()) {
            const node = walker.currentNode as Text;
            const text = node.textContent?.toLowerCase() || "";
            if (text.includes(query)) {
                const indices = []; 
                let idx = text.indexOf(query);
                while (idx !== -1) { 
                    indices.push(idx); 
                    idx = text.indexOf(query, idx + query.length); 
                }
                nodesToProcess.push({ node, indices });
            }
        }

        let globalIdx = 0;
        nodesToProcess.forEach(({ node, indices }) => {
            const parent = node.parentNode; if (!parent) return;
            const text = node.textContent || ""; const fragment = document.createDocumentFragment();
            let lastIdx = 0;
            indices.forEach(start => {
                fragment.appendChild(document.createTextNode(text.slice(lastIdx, start)));
                const mark = document.createElement('mark');
                mark.className = "lumina-search-result bg-orange-400/60 text-white rounded-sm transition-all duration-300";
                mark.id = `search-match-${globalIdx++}`;
                mark.textContent = text.slice(start, start + query.length);
                fragment.appendChild(mark); lastIdx = start + query.length;
            });
            fragment.appendChild(document.createTextNode(text.slice(lastIdx)));
            parent.replaceChild(fragment, node);
        });

        setMatchCount(globalIdx);
        
        if (globalIdx > 0) {
            // Auto-jump to first match
            scrollToMatch(0);
            
            // Map matches to pages for jump list
            const clientWidth = containerRef.current!.clientWidth;
            const pagesSet = new Set<number>();
            for(let i = 0; i < globalIdx; i++) {
                const el = document.getElementById(`search-match-${i}`);
                if (el) {
                    const page = Math.floor(el.offsetLeft / clientWidth) + 1;
                    pagesSet.add(page);
                }
            }
            setPagesWithMatches(Array.from(pagesSet).sort((a,b) => a - b));
        }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, formattedHtml, scrollToMatch]);

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        scrollToMatch(e.shiftKey ? currentMatchIndex - 1 : currentMatchIndex + 1);
    } else if (e.key === 'Escape') {
        onCloseSearch();
    }
  };

  const handleScroll = () => {
    if (containerRef.current) {
        setIsScrolling(true);
        if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = window.setTimeout(() => setIsScrolling(false), 500);

        const page = Math.round(containerRef.current.scrollLeft / containerRef.current.clientWidth) + 1;
        if (page !== currentPage && page > 0 && page <= totalPages) {
            setCurrentPage(page);
            onUpdateBook({ currentPage: page });
        }
    }
  };

  const progressPercent = totalPages > 1 ? (currentPage / totalPages) * 100 : 0;
  const isDarkMode = settings.theme === Theme.DARK;

  return (
    <div className={`relative w-full h-full overflow-hidden transition-colors duration-500 ${isDarkMode ? 'bg-[#0f0f12] text-[#efefef]' : settings.theme === Theme.SEPIA ? 'bg-[#F4ECD8] text-[#5B4636]' : 'bg-white text-gray-900'} ${settings.fontFamily}`}>
      <style>{`
          .active-match {
            background-color: #fbbf24 !important;
            color: black !important;
            font-weight: 800 !important;
            box-shadow: 0 0 20px rgba(251, 191, 36, 0.4);
          }
          .animate-match-ping { animation: match-ping 1.2s cubic-bezier(0, 0, 0.2, 1) infinite; }
          @keyframes match-ping {
            0% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(99, 102, 241, 0); }
            100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0); }
          }
          .prose :where(p) { margin-bottom: ${settings.paragraphSpacing || 1.5}rem; line-height: 1.9; text-indent: 1.5rem; }
          .smooth-columns { transition: column-width 0.3s ease; }
          .nav-btn { opacity: 0; transition: all 0.3s ease; }
          .reader-container:hover .nav-btn { opacity: 1; }
      `}</style>
      
      {/* Top Progress Bar */}
      <div className="absolute top-0 left-0 right-0 z-[55] bg-black/5 dark:bg-white/5" style={{ height: `${settings.progressBarHeight || 3}px` }}>
        <div className="h-full bg-indigo-500 transition-all duration-300" style={{ width: `${progressPercent}%` }} />
      </div>

      {/* Search Overlay */}
      {isSearchOpen && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-[60] flex flex-col items-center gap-3 p-4 bg-white dark:bg-[#1a1a1e] rounded-[2rem] shadow-2xl border border-gray-200 dark:border-white/5 animate-in slide-in-from-top-6 w-[92%] max-w-2xl backdrop-blur-xl">
              <div className="flex items-center gap-2 w-full">
                <Search size={20} className="text-indigo-500 ml-2" />
                <input 
                  ref={searchInputRef} 
                  type="text" 
                  value={searchQuery} 
                  onChange={(e) => setSearchQuery(e.target.value)} 
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Find in document..." 
                  className="bg-transparent border-none outline-none text-sm flex-1 font-bold text-gray-800 dark:text-gray-100 placeholder:opacity-30" 
                  autoFocus
                />
                <div className="flex items-center gap-1 border-l pl-3 border-gray-200 dark:border-white/10">
                    <span className="text-[10px] text-indigo-500 min-w-[5.5rem] text-center font-black tracking-widest uppercase tabular-nums">
                        {matchCount > 0 ? `${currentMatchIndex + 1} / ${matchCount}` : 'NO RESULTS'}
                    </span>
                    <button onClick={() => scrollToMatch(currentMatchIndex - 1)} disabled={matchCount === 0} className="p-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-white/5 transition-all disabled:opacity-20"><ChevronUp size={20} /></button>
                    <button onClick={() => scrollToMatch(currentMatchIndex + 1)} disabled={matchCount === 0} className="p-2 rounded-xl hover:bg-indigo-50 dark:hover:bg-white/5 transition-all disabled:opacity-20"><ChevronDown size={20} /></button>
                    <button onClick={onCloseSearch} className="p-2 hover:bg-red-500/10 text-gray-400 hover:text-red-500 rounded-xl transition-all"><X size={20} /></button>
                </div>
              </div>

              {pagesWithMatches.length > 0 && (
                  <div className="flex items-center gap-3 w-full border-t border-gray-100 dark:border-white/5 pt-3 overflow-x-auto no-scrollbar">
                      <span className="text-[9px] font-black text-zinc-400 uppercase tracking-widest shrink-0">Jump:</span>
                      {pagesWithMatches.map(page => (
                          <button
                              key={page}
                              onClick={() => {
                                  const clientWidth = containerRef.current!.clientWidth;
                                  for (let i = 0; i < matchCount; i++) {
                                      const el = document.getElementById(`search-match-${i}`);
                                      if (el && Math.floor(el.offsetLeft / clientWidth) + 1 === page) {
                                          scrollToMatch(i);
                                          break;
                                      }
                                  }
                              }}
                              className={`px-3 py-1 rounded-lg text-[10px] font-black transition-all shrink-0 ${currentPage === page ? 'bg-indigo-600 text-white' : 'bg-indigo-500/5 text-zinc-500 hover:bg-indigo-500/10'}`}
                          >
                              {page}
                          </button>
                      ))}
                  </div>
              )}
          </div>
      )}

      {/* Reader Viewport */}
      <div className="reader-container h-full w-full relative">
        <button onClick={() => containerRef.current?.scrollBy({ left: -containerRef.current.clientWidth, behavior: 'smooth' })} className="nav-btn absolute left-6 top-1/2 -translate-y-1/2 z-40 p-5 rounded-full bg-white/10 backdrop-blur-md border border-white/5 shadow-2xl hover:bg-indigo-600 hover:text-white"><ChevronLeft size={36} /></button>
        <button onClick={() => containerRef.current?.scrollBy({ left: containerRef.current.clientWidth, behavior: 'smooth' })} className="nav-btn absolute right-6 top-1/2 -translate-y-1/2 z-40 p-5 rounded-full bg-white/10 backdrop-blur-md border border-white/5 shadow-2xl hover:bg-indigo-600 hover:text-white"><ChevronRight size={36} /></button>

        <div 
          ref={containerRef} 
          onScroll={handleScroll} 
          className="h-full w-full overflow-x-auto overflow-y-hidden no-scrollbar px-6 md:px-[calc((100vw-min(840px,92vw))/2)] py-10 md:py-24 smooth-columns snap-x snap-mandatory" 
          style={{ columnWidth: '100vw', columnGap: 'calc((100vw - min(840px, 92vw)))', columnFill: 'auto' }}
        >
          <div 
              ref={contentRef} 
              className={`h-full prose prose-lg max-w-none snap-start ${isDarkMode ? 'prose-invert' : ''}`} 
              style={{ maxWidth: 'min(840px, 92vw)', fontSize: `${zoomLevel}%` }} 
              dangerouslySetInnerHTML={{ __html: formattedHtml }} 
          />
        </div>
      </div>

      {/* Floating UI */}
      <div className="fixed bottom-16 right-8 z-40 flex flex-col gap-4 animate-in slide-in-from-right-10">
          <div className="flex flex-col p-2 bg-white dark:bg-[#1a1a1e] rounded-2xl shadow-2xl border border-gray-200 dark:border-white/5 backdrop-blur-xl">
              <button onClick={() => setZoomLevel(prev => Math.min(prev + 10, 200))} className="p-2.5 hover:bg-indigo-50 dark:hover:bg-white/5 rounded-xl transition-all"><ZoomIn size={20} /></button>
              <div className="text-[10px] text-center font-black py-2 border-y border-black/5 dark:border-white/5 my-1">{zoomLevel}%</div>
              <button onClick={() => setZoomLevel(prev => Math.max(prev - 10, 50))} className="p-2.5 hover:bg-indigo-50 dark:hover:bg-white/5 rounded-xl transition-all"><ZoomOut size={20} /></button>
          </div>
      </div>

      {/* Status Bar */}
      <div className={`fixed bottom-0 left-0 right-0 h-12 z-30 flex items-center justify-between px-10 border-t backdrop-blur-2xl ${isDarkMode ? 'bg-[#1a1a1e]/90 border-white/5 text-zinc-400' : 'bg-white/90 border-gray-200 text-gray-600'}`}>
          <div className="flex items-center gap-6 text-[10px] font-black uppercase tracking-widest">
              <span className="text-indigo-500">{progressPercent.toFixed(0)}% COMPLETE</span>
              <span>PAGE {currentPage} / {totalPages}</span>
          </div>
          <div className="flex items-center gap-4">
              {saveStatus === 'saving' && <span className="text-[10px] font-black text-indigo-400 animate-pulse uppercase tracking-widest">Saving changes...</span>}
              {saveStatus === 'saved' && <CheckCircle2 size={16} className="text-green-500" />}
          </div>
      </div>
    </div>
  );
};
