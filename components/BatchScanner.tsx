
import React, { useState, useRef, useEffect } from 'react';
import { Book } from '../types';
import { ScanBarcode, Loader2, CheckCircle, XCircle, X, Save, MapPin, Database, Zap, Book as BookIcon, Trash2, LayoutList } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { fetchBookMetadata, generateBookCover } from '../services/geminiService';

interface BatchScannerProps {
  onSaveBatch: (books: Book[]) => void;
  onCancel: () => void;
  isOnline: boolean;
}

interface ScannedItem {
  isbn: string;
  status: 'scanning' | 'processing' | 'completed' | 'failed';
  bookData?: Partial<Book>;
  error?: string;
}

const BatchScanner: React.FC<BatchScannerProps> = ({ onSaveBatch, onCancel, isOnline }) => {
  const [items, setItems] = useState<ScannedItem[]>([]);
  const [shelf, setShelf] = useState('');
  const [subShelf, setSubShelf] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [lastScannedTime, setLastScannedTime] = useState(0);
  const qrScannerRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = "batch-scanner-viewport";
  
  // Audio feedback for success
  const playBeep = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, audioCtx.currentTime);
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      oscillator.start();
      oscillator.stop(audioCtx.currentTime + 0.1);
    } catch (e) {}
  };

  const startScanner = async () => {
    try {
      // Cleanup if already exists
      if (qrScannerRef.current) {
        await stopScanner();
      }

      const html5QrCode = new Html5Qrcode(scannerContainerId);
      qrScannerRef.current = html5QrCode;
      setIsCameraActive(true);
      
      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 15, qrbox: { width: 300, height: 180 }, aspectRatio: 1.0 },
        (decodedText) => {
          const now = Date.now();
          // 2 second cooldown for same ISBN to prevent double scans
          if (now - lastScannedTime > 2000) {
            handleNewScan(decodedText);
            setLastScannedTime(now);
          }
        },
        () => {}
      );
    } catch (err) {
      console.error("Scanner start error:", err);
      // Only alert if it's not a generic error from stopping or re-initializing
      if (err instanceof Error && !err.message.includes("is already scanning")) {
        alert("Camera access denied or failed.");
      }
    }
  };

  const stopScanner = async () => {
    if (qrScannerRef.current) {
      try {
        // Only call stop if the scanner is actually running or paused
        // getState() returns: 1: UNKNOWN, 2: NOT_STARTED, 3: SCANNING, 4: PAUSED
        const state = qrScannerRef.current.getState();
        if (state === 3 || state === 4) {
          await qrScannerRef.current.stop();
        }
      } catch (e) {
        console.warn("Scanner stop warning:", e);
      } finally {
        qrScannerRef.current = null;
      }
    }
    setIsCameraActive(false);
  };

  const handleNewScan = (isbn: string) => {
    // Check if already in current batch
    if (items.find(i => i.isbn === isbn)) return;

    playBeep();
    const newItem: ScannedItem = { isbn, status: 'processing' };
    setItems(prev => [newItem, ...prev]);
    processItem(isbn);
  };

  const processItem = async (isbn: string) => {
    if (!isOnline) {
      setItems(prev => prev.map(item => 
        item.isbn === isbn ? { ...item, status: 'completed', bookData: { isbn, title: `Manual Entry: ${isbn}`, author: 'Unknown' } } : item
      ));
      return;
    }

    try {
      const metadata = await fetchBookMetadata(isbn);
      if (metadata) {
        // Optionally generate cover if title exists
        let coverUrl = undefined;
        if (metadata.title) {
          coverUrl = await generateBookCover(metadata.title, metadata.author || '', metadata.genre || '');
        }

        setItems(prev => prev.map(item => 
          item.isbn === isbn ? { 
            ...item, 
            status: 'completed', 
            bookData: { 
              ...metadata, 
              coverUrl: coverUrl || `https://picsum.photos/seed/${isbn}/300/450` 
            } 
          } : item
        ));
      } else {
        setItems(prev => prev.map(item => 
          item.isbn === isbn ? { ...item, status: 'failed', error: 'Metadata not found' } : item
        ));
      }
    } catch (err) {
      setItems(prev => prev.map(item => 
        item.isbn === isbn ? { ...item, status: 'failed', error: 'Service error' } : item
      ));
    }
  };

  const removeItem = (isbn: string) => {
    setItems(prev => prev.filter(i => i.isbn !== isbn));
  };

  const handleCommit = () => {
    const validBooks: Book[] = items
      .filter(i => i.status === 'completed' && i.bookData)
      .map(i => ({
        id: crypto.randomUUID(),
        ownerId: localStorage.getItem('spurgeon_current_user')?.toLowerCase() || 'guest',
        title: i.bookData?.title || 'Unknown Title',
        author: i.bookData?.author || 'Unknown Author',
        genre: i.bookData?.genre || 'Literature',
        isbn: i.isbn,
        summary: i.bookData?.summary || '',
        publishedYear: i.bookData?.publishedYear || new Date().getFullYear(),
        coverUrl: i.bookData?.coverUrl,
        shelf: shelf,
        subShelf: subShelf,
        status: 'Unread',
        rating: 0,
        dateAdded: new Date().toISOString()
      }));

    if (validBooks.length > 0) {
      onSaveBatch(validBooks);
    }
  };

  useEffect(() => {
    startScanner();
    return () => { 
      // Use a local ref for cleanup to avoid closure issues
      const currentScanner = qrScannerRef.current;
      if (currentScanner) {
        const state = currentScanner.getState();
        if (state === 3 || state === 4) {
          currentScanner.stop().catch(console.warn);
        }
      }
    };
  }, []);

  const processingCount = items.filter(i => i.status === 'processing').length;
  const completedCount = items.filter(i => i.status === 'completed').length;

  return (
    <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 pb-32 lg:pb-12 animate-in slide-in-from-bottom-8 duration-700">
      {/* Left: Scanner Station */}
      <div className="flex-1 space-y-8">
        <div className="bg-[#3e2723] rounded-[3.5rem] p-10 border-4 border-[#5d4037] shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-10 opacity-[0.05]">
            <ScanBarcode size={400} />
          </div>

          <div className="flex items-center justify-between mb-8 relative z-10">
            <div>
              <h2 className="text-3xl font-black text-white tracking-tight flex items-center gap-4">
                <Zap size={32} className="text-[#bc6c25]" />
                Scanning Station
              </h2>
              <p className="text-[#a1887f] text-[10px] font-black uppercase tracking-[0.3em] mt-2">
                Continuous Hardware Handshake Active
              </p>
            </div>
            <div className={`px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 ${isCameraActive ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-400' : 'bg-red-950/20 border-red-500/30 text-red-400'}`}>
               {isCameraActive ? 'Camera Live' : 'Hardware Idle'}
            </div>
          </div>

          <div id={scannerContainerId} className="w-full aspect-video bg-black rounded-[2.5rem] overflow-hidden border-4 border-white/10 shadow-inner relative group">
             {!isCameraActive && (
               <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-4">
                  <Loader2 className="animate-spin" size={48} />
                  <p className="text-sm font-black uppercase tracking-widest">Waking Sensors...</p>
               </div>
             )}
          </div>

          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 relative z-10">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-4">Batch Destination</label>
              <div className="relative">
                 <MapPin size={18} className="absolute left-6 top-1/2 -translate-y-1/2 text-[#bc6c25]" />
                 <input 
                  type="text" 
                  placeholder="Shelf Name" 
                  value={shelf} 
                  onChange={e => setShelf(e.target.value)} 
                  className="w-full bg-[#5d4037] border-2 border-[#795548] text-[#f5f5dc] rounded-2xl pl-16 pr-6 py-4.5 font-bold outline-none focus:border-[#d7ccc8] transition-all"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-4">Coordinates</label>
              <input 
                type="text" 
                placeholder="Sub-Shelf / Row" 
                value={subShelf} 
                onChange={e => setSubShelf(e.target.value)} 
                className="w-full bg-[#5d4037] border-2 border-[#795548] text-[#f5f5dc] rounded-2xl px-6 py-4.5 font-bold outline-none focus:border-[#d7ccc8] transition-all"
              />
            </div>
          </div>
        </div>

        <div className="bg-[#fdfcf0] border-4 border-dashed border-[#efebe9] rounded-[3rem] p-10 flex items-center justify-center text-center">
           <div className="max-w-md">
              <Database className="mx-auto text-[#d7ccc8] mb-4" size={48} />
              <p className="text-[#8d6e63] font-bold">The batch scanner logs assets in real-time. Simply hold the barcode in the center. All scanned items are stored locally in your private archive upon commit.</p>
           </div>
        </div>
      </div>

      {/* Right: Batch Queue */}
      <div className="w-full lg:w-[450px] space-y-6">
        <div className="bg-white rounded-[3rem] border-2 border-[#efebe9] shadow-2xl flex flex-col h-[700px]">
          <div className="p-8 border-b-2 border-[#efebe9] flex items-center justify-between shrink-0">
             <div>
                <h3 className="text-xl font-black text-[#3e2723]">Batch Queue</h3>
                <div className="flex gap-4 mt-1">
                   <p className="text-[9px] font-black uppercase text-[#a1887f] tracking-widest">{items.length} Scanned</p>
                   {processingCount > 0 && <p className="text-[9px] font-black uppercase text-[#bc6c25] tracking-widest flex items-center gap-1"><Loader2 size={10} className="animate-spin" /> {processingCount} Pending AI</p>}
                </div>
             </div>
             <button onClick={onCancel} className="p-3 bg-[#fdfcf0] text-[#a1887f] rounded-2xl hover:bg-[#efebe9] transition-all">
                <X size={20} strokeWidth={3} />
             </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                 <LayoutList size={64} className="text-[#d7ccc8] mb-4" />
                 <p className="text-sm font-black text-[#a1887f] uppercase tracking-widest">Waiting for hardware input...</p>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.isbn} className="bg-[#fdfcf0] p-4 rounded-2xl border-2 border-[#efebe9] flex items-center gap-4 animate-in slide-in-from-right-4">
                  <div className="w-12 h-16 bg-[#efebe9] rounded-xl flex-shrink-0 overflow-hidden shadow-sm flex items-center justify-center">
                     {item.bookData?.coverUrl ? (
                       <img src={item.bookData.coverUrl} className="w-full h-full object-cover" alt="" />
                     ) : (
                       <BookIcon className="text-[#a1887f]" size={20} />
                     )}
                  </div>
                  <div className="min-w-0 flex-1">
                     <p className="text-xs font-black text-[#3e2723] truncate leading-tight">
                        {item.status === 'processing' ? 'Processing ISBN...' : item.bookData?.title || 'Unknown Asset'}
                     </p>
                     <p className="text-[9px] font-bold text-[#8d6e63] mt-1 font-mono">{item.isbn}</p>
                  </div>
                  <div className="flex items-center gap-2">
                     {item.status === 'processing' && <Loader2 size={16} className="text-[#bc6c25] animate-spin" />}
                     {item.status === 'completed' && <CheckCircle size={16} className="text-[#606c38]" />}
                     {item.status === 'failed' && <XCircle size={16} className="text-[#bf360c]" />}
                     <button onClick={() => removeItem(item.isbn)} className="p-2 text-[#a1887f] hover:text-[#bf360c] transition-colors"><Trash2 size={14} /></button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="p-8 border-t-2 border-[#efebe9] bg-[#fdfcf0]/50 shrink-0">
             <button 
                onClick={handleCommit}
                disabled={completedCount === 0}
                className="w-full bg-[#795548] text-white py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] shadow-2xl hover:bg-[#5d4037] disabled:opacity-40 disabled:scale-100 active:scale-95 transition-all flex items-center justify-center gap-3"
             >
                <Save size={18} /> Commit {completedCount} Assets
             </button>
             <p className="text-[8px] font-black text-[#a1887f] text-center mt-4 uppercase tracking-widest">
                Scanned items are reviewed then added to main index.
             </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BatchScanner;
