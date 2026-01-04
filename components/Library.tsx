
import React, { useState, useRef } from 'react';
import { Upload, Book, Loader2, Sparkles, HardDrive, FolderOpen, Clock, X, AlertCircle, FileType, Info, Sigma, LogOut, CheckCircle2, ShieldCheck, Cloud } from 'lucide-react';
import { processDocument } from '../services/geminiService';
import { openDrivePicker, loginToGoogle, logoutFromGoogle, GoogleUser } from '../services/driveService';
import { BookData } from '../types';

interface LibraryProps {
  onBookLoaded: (book: BookData) => void;
  openBooks?: BookData[];
  activeBookId?: string | null;
  onSelectBook?: (id: string) => void;
  onCloseBook?: (id: string) => void;
}

export const Library: React.FC<LibraryProps> = ({ 
    onBookLoaded, 
    openBooks = [], 
    activeBookId,
    onSelectBook,
    onCloseBook
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [googleUser, setGoogleUser] = useState<GoogleUser | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;
    
    // Basic validation
    const allowedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'text/markdown',
      'image/jpeg',
      'image/png'
    ];
    if (file.size > 20 * 1024 * 1024) {
        setError("File size exceeds 20MB limit.");
        return;
    }
    if (!allowedTypes.includes(file.type) && !file.name.endsWith('.md')) {
        setError("Unsupported file format.");
        return;
    }

    setProcessing(true);
    setError(null);
    setStatusMessage("Preparing document...");
    
    try {
      const data = await processDocument(file, (msg) => setStatusMessage(msg));
      onBookLoaded({
        id: `book-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        title: data.title,
        content: data.content,
        isLoading: false,
        bookmarks: [],
        currentPage: 1
      });
    } catch (err: any) {
      setError(err.message || "Something went wrong during processing.");
      setProcessing(false);
    } finally {
      setProcessing(false);
    }
  };

  const handleDriveLogin = async () => {
      setIsLoggingIn(true);
      setError(null);
      try {
          const user = await loginToGoogle();
          setGoogleUser(user);
      } catch (err: any) {
          setError(err.message || "Google Authentication failed. Please check your Client ID.");
      } finally {
          setIsLoggingIn(false);
      }
  };

  const handleDriveLogout = (e: React.MouseEvent) => {
      e.stopPropagation();
      logoutFromGoogle();
      setGoogleUser(null);
  };

  const handleDrivePick = async () => {
      if (!googleUser) {
          await handleDriveLogin();
          return;
      }

      setError(null);
      try {
          const file = await openDrivePicker();
          if (file) await handleFile(file);
      } catch (err: any) {
          setError(err.message || "Failed to open Google Drive picker.");
      }
  };

  const handleOpenComputer = () => {
      setError(null);
      fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen w-full bg-[#fdfdfd] flex flex-col items-center p-6 md:p-12 overflow-y-auto no-scrollbar">
      <div className="max-w-5xl w-full flex flex-col gap-12">
        
        {/* Header */}
        <header className="flex flex-col items-center text-center space-y-4 animate-in fade-in slide-in-from-top-4 duration-700">
            <div className="relative group">
                <div className="absolute inset-0 bg-indigo-500 blur-2xl opacity-20 group-hover:opacity-30 transition-opacity"></div>
                <div className="relative p-5 rounded-[2rem] bg-indigo-600 text-white shadow-2xl shadow-indigo-200 mb-2 transform group-hover:rotate-3 transition-transform">
                    <Book size={48} strokeWidth={1.5} />
                </div>
            </div>
            <h1 className="text-5xl font-serif font-black text-gray-900 tracking-tight">Lumina Reader</h1>
            <p className="text-gray-500 text-xl font-medium max-w-lg mx-auto leading-relaxed">
                Transform any document into a <span className="text-indigo-600 italic">distraction-free</span> reading experience.
            </p>
        </header>

        {/* Action Center */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Drop Zone */}
            <div className="lg:col-span-8 h-full">
                <div 
                    className={`
                        relative h-[440px] flex flex-col items-center justify-center rounded-[3rem] border-2 border-dashed transition-all duration-500 ease-out bg-white
                        ${isDragging ? 'border-indigo-500 bg-indigo-50/30 scale-[1.01] shadow-2xl' : 'border-gray-200 hover:border-indigo-300 hover:shadow-xl shadow-sm'}
                        ${processing ? 'pointer-events-none' : 'cursor-pointer'}
                    `}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => { e.preventDefault(); setIsDragging(false); if(e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]); }}
                    onClick={handleOpenComputer}
                >
                    {processing ? (
                        <div className="flex flex-col items-center space-y-6 text-center animate-in zoom-in-95 duration-300">
                            <div className="relative">
                                <Loader2 className="animate-spin text-indigo-600" size={64} strokeWidth={1.5} />
                                <Sparkles className="absolute -top-2 -right-2 text-yellow-400 animate-bounce" size={24} />
                            </div>
                            <p className="text-2xl font-bold text-gray-900">{statusMessage}</p>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center text-center p-8 space-y-6">
                            <div className="w-20 h-20 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                                <Upload size={32} />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-2xl font-bold text-gray-900">Drop your file here</h3>
                                <p className="text-gray-400 max-w-xs font-medium">Drag in PDFs, Word docs, or images to start reading beautifully.</p>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-full border border-gray-100">
                                <Info size={14} className="text-indigo-500" />
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Max 20MB per file</span>
                            </div>
                        </div>
                    )}

                    {error && (
                        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-2 px-6 py-4 bg-red-50 text-red-600 rounded-3xl text-sm font-bold shadow-xl border border-red-100 animate-in slide-in-from-bottom-4">
                            <AlertCircle size={18} />
                            {error}
                        </div>
                    )}
                </div>
            </div>

            {/* Sidebar Sources */}
            <div className="lg:col-span-4 space-y-8">
                <div className="flex flex-col gap-4">
                    <button 
                        onClick={handleOpenComputer}
                        className="group flex items-center gap-4 p-5 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-xl hover:border-indigo-100 transition-all text-left"
                    >
                        <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <FolderOpen size={24} />
                        </div>
                        <div>
                            <span className="block font-bold text-gray-900">My Computer</span>
                            <span className="text-xs text-gray-400 font-medium uppercase tracking-tight">Local Storage</span>
                        </div>
                    </button>

                    {/* Google Drive Integration UI - Now Enabled by Default */}
                    <div className="relative group">
                        {googleUser ? (
                            <div className="p-6 rounded-[2.5rem] bg-white border border-gray-100 shadow-sm hover:shadow-xl transition-all space-y-5 animate-in fade-in zoom-in-95">
                                <div className="flex items-center gap-4 pb-4 border-b border-gray-50">
                                    <div className="relative shrink-0">
                                        <img src={googleUser.picture} alt={googleUser.name} className="w-14 h-14 rounded-full border-2 border-green-100 shadow-inner" />
                                        <div className="absolute -bottom-1 -right-1 p-1 bg-white rounded-full shadow-sm border border-gray-50">
                                            <ShieldCheck size={14} className="text-green-500" />
                                        </div>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <span className="block font-bold text-gray-900 truncate leading-tight">{googleUser.name}</span>
                                        <span className="block text-[10px] text-gray-400 truncate uppercase tracking-tighter mt-1">{googleUser.email}</span>
                                    </div>
                                    <button 
                                        onClick={handleDriveLogout}
                                        className="p-2.5 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all"
                                        title="Sign Out"
                                    >
                                        <LogOut size={20} />
                                    </button>
                                </div>
                                <button 
                                    onClick={handleDrivePick}
                                    className="w-full py-4 rounded-3xl bg-green-600 text-white font-black text-[11px] uppercase tracking-[0.2em] hover:bg-green-700 transition-all shadow-xl shadow-green-100 flex items-center justify-center gap-3 active:scale-95"
                                >
                                    <Cloud size={18} /> Browse Drive
                                </button>
                            </div>
                        ) : (
                            <button 
                                onClick={handleDriveLogin}
                                disabled={isLoggingIn}
                                className="w-full group flex items-center gap-4 p-5 rounded-3xl bg-white border border-gray-100 shadow-sm hover:shadow-xl hover:border-green-100 transition-all text-left active:scale-[0.98]"
                            >
                                <div className={`p-3 rounded-2xl transition-colors ${isLoggingIn ? 'bg-indigo-50 text-indigo-600' : 'bg-green-50 text-green-600 group-hover:bg-green-600 group-hover:text-white'}`}>
                                    {isLoggingIn ? <Loader2 size={24} className="animate-spin" /> : <HardDrive size={24} />}
                                </div>
                                <div>
                                    <span className="block font-bold text-gray-900">Google Drive</span>
                                    <span className="text-xs text-gray-400 font-medium uppercase tracking-tight">
                                        Sign in to import
                                    </span>
                                </div>
                            </button>
                        )}
                    </div>
                </div>

                {/* Recents */}
                <div className="space-y-4">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-2 px-1">
                        <Clock size={12} /> Recent Workspace
                    </h2>
                    <div className="flex flex-col gap-3">
                        {openBooks.length > 0 ? (
                            openBooks.slice(0, 4).map(book => (
                                <div 
                                    key={book.id}
                                    className={`
                                        group relative flex items-center gap-4 p-4 rounded-3xl bg-white border transition-all cursor-pointer hover:shadow-lg
                                        ${activeBookId === book.id ? 'border-indigo-400 ring-4 ring-indigo-50 shadow-md' : 'border-gray-100 hover:border-indigo-200'}
                                    `}
                                    onClick={() => onSelectBook?.(book.id)}
                                >
                                    <div className="p-3 rounded-2xl bg-gray-50 text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                                        <FileType size={20} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-bold text-sm text-gray-900 truncate pr-6">{book.title}</h3>
                                        <div className="flex items-center gap-3 mt-1.5">
                                            <div className="h-1 flex-1 bg-gray-100 rounded-full overflow-hidden">
                                                <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(book.currentPage / 10) * 100}%` }}></div>
                                            </div>
                                            <span className="text-[9px] font-black text-gray-400 uppercase tracking-tighter">Pg {book.currentPage}</span>
                                        </div>
                                    </div>
                                    {/* Fix: changed handleCloseBook to onCloseBook?. to ensure it is called safely */}
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); onCloseBook?.(book.id); }}
                                        className="absolute top-1/2 -translate-y-1/2 right-3 p-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all hover:bg-red-50 rounded-xl"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ))
                        ) : (
                            <div className="p-10 rounded-[2.5rem] border-2 border-dotted border-gray-100 flex flex-col items-center text-center space-y-3 opacity-40">
                                <FileType size={32} strokeWidth={1} />
                                <p className="text-[10px] font-bold uppercase tracking-[0.3em]">No docs open</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Samples */}
                <div className="flex flex-col gap-2">
                    <button 
                        onClick={() => handleFile(new File([`# Lumina Quick Start\n\nWelcome to your new reading home.\n\n## Features\n1. Multi-doc support\n2. AI Research\n3. Export to Word/PDF\n4. Dark & Sepia themes\n\nEnjoy!`], "Guide.md", {type: "text/markdown"}))}
                        className="w-full py-4 rounded-3xl bg-indigo-50/50 text-indigo-600 text-[10px] font-black uppercase tracking-[0.25em] hover:bg-indigo-100 transition-colors flex items-center justify-center gap-3"
                    >
                        <Sparkles size={16}/> New User Guide
                    </button>
                    <button 
                        onClick={() => {
                            const math = `# Math Equations\n\n$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$\n\n$$E = mc^2$$`;
                            handleFile(new File([math], "Math.md", {type: "text/markdown"}));
                        }}
                        className="w-full py-4 rounded-3xl bg-white text-gray-500 text-[10px] font-black uppercase tracking-[0.25em] hover:bg-gray-50 transition-colors flex items-center justify-center gap-3 border border-gray-100"
                    >
                        <Sigma size={16}/> Math Sandbox
                    </button>
                </div>
            </div>
        </div>

        <footer className="mt-12 text-center border-t border-gray-100 pt-8 opacity-40">
            <p className="text-[10px] font-bold uppercase tracking-[0.4em]">Powered by Gemini Flash • Secure Cloud Sync • Local Reader</p>
        </footer>

      </div>
      
      <input 
          type="file" 
          ref={fileInputRef}
          className="hidden" 
          onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
          accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
      />
    </div>
  );
};
