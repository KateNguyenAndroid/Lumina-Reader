
import React, { useState } from 'react';
import { Search, Loader2, X, Globe, ExternalLink, Sparkles, BookOpen } from 'lucide-react';
import { researchTopic, ResearchResult } from '../services/geminiService';
import { BookData, ReaderSettings, Theme } from '../types';

interface ResearchPanelProps {
  book: BookData;
  settings: ReaderSettings;
  onClose: () => void;
}

export const ResearchPanel: React.FC<ResearchPanelProps> = ({ book, settings, onClose }) => {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleResearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setError(null);
    try {
      const data = await researchTopic(query, book.content);
      setResult(data);
    } catch (err: any) {
      setError("Research failed. Please try again.");
    } finally {
      setLoading(false);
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
    <div className={`w-[350px] md:w-[450px] h-full flex flex-col border-l shadow-2xl z-[70] animate-in slide-in-from-right duration-300 ${getThemeClasses()}`}>
      <div className="p-4 border-b flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Globe size={18} className="text-indigo-500" />
          <h2 className="text-sm font-bold uppercase tracking-widest opacity-70">Research Assistant</h2>
        </div>
        <button onClick={onClose} className="p-1 hover:bg-black/5 rounded-full transition-colors">
          <X size={18} />
        </button>
      </div>

      <div className="p-6 flex flex-col h-full overflow-y-auto no-scrollbar">
        <form onSubmit={handleResearch} className="relative mb-8">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about this topic..."
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-transparent focus:border-indigo-400 focus:bg-transparent outline-none transition-all text-sm"
          />
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <button 
            type="submit" 
            disabled={loading || !query.trim()}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 disabled:bg-gray-400 transition-all"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          </button>
        </form>

        {loading && (
          <div className="flex-1 flex flex-col items-center justify-center space-y-4 animate-pulse">
            <div className="p-4 rounded-full bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500">
              <Loader2 size={32} className="animate-spin" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest opacity-40">Connecting to Google Search...</p>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-500 text-sm font-medium border border-red-100 dark:border-red-900/30">
            {error}
          </div>
        )}

        {!loading && result && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <div className="text-sm leading-relaxed opacity-90 whitespace-pre-wrap">
                {result.text}
              </div>
            </div>

            {result.sources.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b pb-2">
                  <BookOpen size={14} className="text-indigo-400" />
                  <h3 className="text-[10px] font-bold uppercase tracking-widest opacity-60">Verified Sources</h3>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {result.sources.map((source, i) => (
                    <a 
                      key={i} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group p-3 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800 transition-all flex items-start gap-3"
                    >
                      <div className="p-2 rounded-lg bg-white dark:bg-gray-800 text-gray-400 group-hover:text-indigo-500 transition-colors shrink-0">
                        <ExternalLink size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate group-hover:text-indigo-600 transition-colors">{source.title}</div>
                        <div className="text-[9px] opacity-40 truncate">{new URL(source.uri).hostname}</div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!loading && !result && !error && (
          <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 opacity-30">
            <Sparkles size={48} strokeWidth={1} />
            <p className="text-xs font-bold uppercase tracking-widest max-w-[200px]">Enter a topic to expand your understanding.</p>
          </div>
        )}
      </div>
    </div>
  );
};
