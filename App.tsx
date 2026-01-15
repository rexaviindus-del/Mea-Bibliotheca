
import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import BookList from './components/BookList';
import BookForm from './components/BookForm';
import Auth from './components/Auth';
import ShelvesView from './components/ShelvesView';
import AIAssistant from './components/AIAssistant';
import SettingsView from './components/SettingsView';
import BatchScanner from './components/BatchScanner';
import { Book, View, LibraryStats } from './types';
import { loadBooksFromDB, saveBooksToDB } from './services/db';
import { Download, Info, BarChart3, X, LogOut, LayoutDashboard, Library, PlusCircle, Layers, Sparkles, Loader2, Monitor, Wifi, WifiOff, Settings } from 'lucide-react';

const App: React.FC = () => {
  const [view, setView] = useState<View>('Dashboard');
  const [books, setBooks] = useState<Book[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [editingBook, setEditingBook] = useState<Book | undefined>(undefined);
  const [showGuide, setShowGuide] = useState(false);
  const [user, setUser] = useState<string | null>(localStorage.getItem('spurgeon_current_user'));

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const init = async () => {
      if (user) {
        setIsLoading(true);
        try {
          const userId = user.toLowerCase();
          const storedBooks = await loadBooksFromDB(userId);
          setBooks(storedBooks);
        } catch (error) {
          console.error("Failed to load library:", error);
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };
    init();
  }, [user]);

  useEffect(() => {
    if (user && !isLoading) {
      const userId = user.toLowerCase();
      saveBooksToDB(books, userId).catch(console.error);
    }
  }, [books, user, isLoading]);

  const stats: LibraryStats = useMemo(() => {
    const genres: Record<string, number> = {};
    const shelves: Record<string, number> = {};
    books.forEach(b => {
      genres[b.genre] = (genres[b.genre] || 0) + 1;
      const shelfKey = b.shelf || 'Unassigned';
      shelves[shelfKey] = (shelves[shelfKey] || 0) + 1;
    });
    return {
      totalBooks: books.length,
      finishedCount: books.filter(b => b.status === 'Finished').length,
      readingCount: books.filter(b => b.status === 'Reading').length,
      wishlistCount: books.filter(b => b.status === 'Wishlist').length,
      unreadCount: books.filter(b => b.status === 'Unread').length,
      lentCount: books.filter(b => b.isLent).length,
      genreDistribution: Object.entries(genres)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5),
      shelfDistribution: Object.entries(shelves)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
    };
  }, [books]);

  const handleLogin = (username: string) => {
    setUser(username);
    localStorage.setItem('spurgeon_current_user', username);
    setBooks([]);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('spurgeon_current_user');
    setBooks([]);
    setView('Dashboard');
  };

  const handleUpdateCredentials = async (newUsername: string) => {
    if (!user) return;
    const oldUserId = user.toLowerCase();
    const newUserId = newUsername.toLowerCase();

    if (oldUserId !== newUserId) {
      const updatedBooks = books.map(b => ({ ...b, ownerId: newUserId }));
      setBooks(updatedBooks);
      setUser(newUsername);
      localStorage.setItem('spurgeon_current_user', newUsername);
      await saveBooksToDB(updatedBooks, newUserId);
    }
  };

  if (!user) {
    return <Auth onLogin={handleLogin} />;
  }

  const handleAddBook = (book: Book) => {
    const userId = user.toLowerCase();
    if (editingBook) {
      setBooks(prev => prev.map(b => b.id === book.id ? { ...book, ownerId: userId } : b));
      setEditingBook(undefined);
    } else {
      setBooks(prev => [...prev, { ...book, ownerId: userId }]);
    }
    setView('Library');
  };

  const handleAddMultipleBooks = (newBooks: Book[]) => {
    const userId = user.toLowerCase();
    setBooks(prev => [...prev, ...newBooks.map(b => ({ ...b, ownerId: userId }))]);
  };

  const handleDeleteBook = (id: string) => {
    if (window.confirm(`Remove this book from ${user}'s private collection?`)) {
      setBooks(prev => prev.filter(b => b.id !== id));
    }
  };

  const handleEditBook = (book: Book) => {
    setEditingBook(book);
    setView('AddBook');
  };

  const handleLendBook = (id: string, borrower: string, dueDate?: string, phone?: string) => {
    setBooks(prev => prev.map(b => b.id === id ? {
      ...b,
      isLent: true,
      borrowerName: borrower,
      borrowerPhone: phone,
      lentDate: new Date().toISOString(),
      dueDate: dueDate
    } : b));
  };

  const handleReturnBook = (id: string) => {
    setBooks(prev => prev.map(b => b.id === id ? {
      ...b,
      isLent: false,
      borrowerName: undefined,
      borrowerPhone: undefined,
      lentDate: undefined,
      dueDate: undefined
    } : b));
  };

  const exportData = () => {
    const dataStr = JSON.stringify(books, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', `${user}_mea_bibliotheca_backup.json`);
    linkElement.click();
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#fdfcf0]">
      <div className="hidden lg:block shrink-0">
        <Sidebar currentView={view} setView={setView} onLogout={handleLogout} />
      </div>

      <main className="flex-1 pb-32 lg:pb-12 lg:p-12 overflow-y-auto">
        <header className="sticky top-0 z-40 bg-[#fdfcf0]/90 backdrop-blur-xl px-6 py-6 lg:px-0 lg:pt-0 lg:pb-10 flex justify-between items-center border-b border-[#efebe9] lg:border-none">
          <div className="flex items-center gap-4">
             <div className="lg:hidden bg-[#795548] p-2.5 rounded-2xl text-white shadow-lg shadow-[#d7ccc8]">
                <Library size={22} />
             </div>
             <div>
                <h1 className="text-base font-black text-[#3e2723] uppercase tracking-[0.25em] hidden lg:block">
                  {user}'s Private Archive
                </h1>
                <div className="flex items-center gap-3">
                   <p className="text-[#8d6e63] text-[10px] lg:text-xs font-bold uppercase tracking-[0.15em]">
                     Authorized: <span className="text-[#795548]">{user}</span>
                   </p>
                   <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tight transition-all border ${isOnline ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                      {isOnline ? <Wifi size={10} /> : <WifiOff size={10} />}
                      {isOnline ? 'Online' : 'Local Only'}
                   </div>
                </div>
             </div>
          </div>
          <div className="flex gap-1.5 lg:gap-4">
            <button 
              onClick={() => setView('Settings')}
              className={`p-3 rounded-2xl transition-all ${view === 'Settings' ? 'bg-[#795548] text-white shadow-lg' : 'text-[#a1887f] hover:text-[#795548] hover:bg-white border border-transparent hover:border-[#efebe9]'}`}
              title="Settings"
            >
              <Settings size={22} />
            </button>
            <button 
              onClick={() => setShowGuide(!showGuide)}
              className="p-3 text-[#a1887f] hover:text-[#795548] hover:bg-white rounded-2xl transition-all border border-transparent hover:border-[#efebe9]"
              title="Help Guide"
            >
              <Monitor size={22} />
            </button>
            <button 
              onClick={exportData}
              className="p-3 text-[#a1887f] hover:text-[#bc6c25] hover:bg-white rounded-2xl transition-all border border-transparent hover:border-[#efebe9]"
              title="Export Library"
            >
              <Download size={22} />
            </button>
          </div>
        </header>

        <div className="px-6 lg:px-0">
          {showGuide && (
            <div className="bg-[#3e2723] text-white p-10 rounded-[3rem] mb-12 border-4 border-[#5d4037] shadow-2xl relative animate-in slide-in-from-top-6 duration-700 overflow-hidden">
              <div className="absolute -top-10 -right-10 p-10 opacity-[0.03]">
                 <Monitor size={300} />
              </div>
              <h3 className="text-2xl font-black mb-6 flex items-center gap-3">🛡️ Security Protocol</h3>
              <p className="text-base text-[#d7ccc8] mb-8 leading-relaxed max-w-2xl font-medium">
                Your data is stored within your browser's IndexedDB. No books are uploaded to any cloud server unless you manually export them. 
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-colors">
                  <p className="font-black text-[#d7ccc8] text-[10px] uppercase tracking-[0.2em] mb-2">Vaulted Data</p>
                  <p className="text-xs text-white/70 leading-relaxed">IndexedDB logic ensures your archive is sandboxed.</p>
                </div>
                <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-colors">
                  <p className="font-black text-[#8d6e63] text-[10px] uppercase tracking-[0.2em] mb-2">PWA Enabled</p>
                  <p className="text-xs text-white/70 leading-relaxed">Runs offline on Linux, Windows, or Mobile.</p>
                </div>
                <div className="bg-white/5 p-6 rounded-[2rem] border border-white/10 hover:bg-white/10 transition-colors">
                  <p className="font-black text-[#bc6c25] text-[10px] uppercase tracking-[0.2em] mb-2">AI Tools</p>
                  <p className="text-xs text-white/70 leading-relaxed">Gemini handles metadata and voice queries.</p>
                </div>
              </div>
              <button onClick={() => setShowGuide(false)} className="absolute top-8 right-8 text-[#d7ccc8] hover:text-white transition-all bg-white/5 hover:bg-white/20 p-2 rounded-xl">
                <X size={24} strokeWidth={3} />
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="h-[50vh] flex flex-col items-center justify-center text-center">
              <div className="relative">
                <div className="absolute inset-0 bg-[#795548] blur-3xl opacity-20 animate-pulse"></div>
                <Loader2 size={80} className="animate-spin text-[#795548] relative z-10" strokeWidth={1} />
              </div>
              <p className="text-[#a1887f] font-black uppercase tracking-[0.4em] text-[10px] mt-8 animate-pulse">Accessing Encrypted Vault...</p>
            </div>
          ) : (
            <div className="animate-in fade-in duration-1000">
              {view === 'Dashboard' && <Dashboard books={books} stats={stats} />}
              {view === 'Library' && (
                <BookList 
                  books={books} 
                  onEdit={handleEditBook} 
                  onDelete={handleDeleteBook} 
                  onLend={handleLendBook} 
                  onReturn={handleReturnBook}
                />
              )}
              {view === 'Shelves' && <ShelvesView books={books} onEdit={handleEditBook} />}
              {view === 'AILibrarian' && <AIAssistant books={books} isOnline={isOnline} />}
              {view === 'BatchScan' && <BatchScanner onSaveBatch={handleAddMultipleBooks} isOnline={isOnline} onCancel={() => setView('Library')} />}
              {view === 'AddBook' && <BookForm onSave={handleAddBook} onCancel={() => {setEditingBook(undefined); setView('Library');}} initialBook={editingBook} books={books} isOnline={isOnline} />}
              {view === 'Settings' && <SettingsView onUpdateUsername={handleUpdateCredentials} />}
              {view === 'Statistics' && (
                <div className="bg-white p-12 lg:p-24 rounded-[4rem] text-center border-2 border-[#efebe9] shadow-2xl flex flex-col items-center">
                  <BarChart3 size={100} strokeWidth={0.5} className="text-[#d7ccc8] mb-10" />
                  <h2 className="text-4xl font-black text-[#3e2723] tracking-tight">Bibliotheca Intelligence</h2>
                  <p className="text-[#8d6e63] mt-6 max-w-md mx-auto leading-relaxed text-lg">Detailed visualization of your reading velocity and genre clusters.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      <nav className="lg:hidden fixed bottom-6 left-6 right-6 h-20 bg-white/80 backdrop-blur-2xl border border-white/50 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] rounded-[2.5rem] flex items-center justify-around px-6 z-50">
        {[
          { id: 'Dashboard', icon: LayoutDashboard },
          { id: 'Library', icon: Library },
          { id: 'AILibrarian', icon: Sparkles },
          { id: 'AddBook', icon: PlusCircle },
          { id: 'Shelves', icon: Layers },
          { id: 'Settings', icon: Settings },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as View)}
            className={`p-4 rounded-[1.25rem] transition-all duration-500 relative ${
              view === item.id ? 'bg-[#795548] text-white shadow-xl -translate-y-6 scale-125' : 'text-[#a1887f] hover:text-[#795548]'
            }`}
          >
            <item.icon size={24} strokeWidth={view === item.id ? 2.5 : 2} />
            {view === item.id && (
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#795548] rounded-full"></span>
            )}
          </button>
        ))}
      </nav>
    </div>
  );
};

export default App;
