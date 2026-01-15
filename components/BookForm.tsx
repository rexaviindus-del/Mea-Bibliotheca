
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Book } from '../types';
import { Sparkles, Save, X, Loader2, Camera, Info, Star, RefreshCw, Check, Video, MapPin, ScanBarcode, Zap, WifiOff, Handshake, Calendar, Image as ImageIcon, Phone } from 'lucide-react';
import { fetchBookMetadata, generateBookCover } from '../services/geminiService';
import { Html5Qrcode } from 'html5-qrcode';

interface BookFormProps {
  onSave: (book: Book) => void;
  onCancel: () => void;
  initialBook?: Book;
  books?: Book[];
  isOnline?: boolean;
}

const BookForm: React.FC<BookFormProps> = ({ onSave, onCancel, initialBook, books = [], isOnline = true }) => {
  const [formData, setFormData] = useState<Partial<Book>>(initialBook || {
    title: '',
    subtitle: '',
    author: '',
    genre: '',
    shelf: '',
    subShelf: '',
    publishedYear: new Date().getFullYear(),
    status: 'Unread',
    rating: 0,
    summary: '',
    isbn: '',
    coverUrl: `https://picsum.photos/seed/${Math.random()}/300/450`,
    isLent: false,
    borrowerName: '',
    borrowerPhone: '',
    lentDate: '',
    dueDate: ''
  });

  const [isMagicLoading, setIsMagicLoading] = useState(false);
  const [isImageGenerating, setIsImageGenerating] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isScanningISBN, setIsScanningISBN] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const qrScannerRef = useRef<Html5Qrcode | null>(null);

  const handleMagicFill = async (overrideQuery?: string) => {
    if (!isOnline) return;
    const query = overrideQuery || formData.isbn || formData.title;
    if (!query) {
      alert("Title or ISBN required for AI lookup.");
      return;
    }
    setIsMagicLoading(true);
    const details = await fetchBookMetadata(query);
    if (details) {
      setFormData(prev => ({ ...prev, ...details }));
    } else {
      if (!overrideQuery) alert("AI couldn't find details. Manual entry recommended.");
    }
    setIsMagicLoading(false);
  };

  const handleGenerateCover = async () => {
    if (!isOnline) return;
    if (!formData.title) {
      alert("Title is required to generate a custom cover.");
      return;
    }
    setIsImageGenerating(true);
    const coverUrl = await generateBookCover(
      formData.title || '', 
      formData.author || 'Unknown Author', 
      formData.genre || 'Literature'
    );
    if (coverUrl) {
      setFormData(prev => ({ ...prev, coverUrl }));
    } else {
      alert("Cover generation failed. Please try again.");
    }
    setIsImageGenerating(false);
  };

  const startISBNScanner = async () => {
    setIsScanningISBN(true);
    setTimeout(async () => {
      try {
        const html5QrCode = new Html5Qrcode("isbn-scanner-region");
        qrScannerRef.current = html5QrCode;
        const config = { fps: 10, qrbox: { width: 250, height: 150 }, aspectRatio: 1.0 };
        await html5QrCode.start(
          { facingMode: "environment" }, 
          config,
          (decodedText) => {
            if (decodedText.length >= 10) {
              setFormData(prev => ({ ...prev, isbn: decodedText }));
              stopISBNScanner();
              if (isOnline) handleMagicFill(decodedText);
            }
          },
          () => {}
        );
      } catch (err) {
        setIsScanningISBN(false);
        console.error("ISBN scanner error:", err);
      }
    }, 100);
  };

  const stopISBNScanner = async () => {
    if (qrScannerRef.current) {
      try {
        const state = qrScannerRef.current.getState();
        if (state === 3 || state === 4) {
          await qrScannerRef.current.stop();
        }
      } catch (e) { 
        console.warn("ISBN scanner stop warning:", e); 
      } finally {
        qrScannerRef.current = null;
      }
    }
    setIsScanningISBN(false);
  };

  const startCoverCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setIsCameraActive(true);
    } catch (err) { alert("Please enable camera access for captures."); }
  };

  const stopCoverCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setFormData({ ...formData, coverUrl: dataUrl });
        stopCoverCamera();
      }
    }
  };

  useEffect(() => { 
    return () => { 
      stopCoverCamera(); 
      // Safe cleanup for ISBN scanner
      if (qrScannerRef.current) {
        const state = qrScannerRef.current.getState();
        if (state === 3 || state === 4) {
          qrScannerRef.current.stop().catch(console.warn);
        }
      }
    }; 
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.author) return;
    const currentUser = localStorage.getItem('spurgeon_current_user')?.toLowerCase() || 'guest';
    const newBook: Book = {
      id: initialBook?.id || crypto.randomUUID(),
      ownerId: initialBook?.ownerId || currentUser,
      title: formData.title || '',
      subtitle: formData.subtitle || '',
      author: formData.author || '',
      genre: formData.genre || 'General',
      shelf: formData.shelf || '',
      subShelf: formData.subShelf || '',
      publishedYear: formData.publishedYear || 2024,
      status: formData.status as any || 'Unread',
      rating: formData.rating || 0,
      summary: formData.summary || '',
      coverUrl: formData.coverUrl || `https://picsum.photos/seed/${formData.title}/300/450`,
      dateAdded: initialBook?.dateAdded || new Date().toISOString(),
      isLent: formData.isLent,
      borrowerName: formData.borrowerName,
      borrowerPhone: formData.borrowerPhone,
      lentDate: formData.lentDate,
      dueDate: formData.dueDate,
      isbn: formData.isbn
    };
    onSave(newBook);
  };

  return (
    <div className="max-w-5xl mx-auto bg-white rounded-[2.5rem] border border-[#efebe9] shadow-2xl overflow-hidden animate-in slide-in-from-bottom-8 duration-500 mb-10">
      {isScanningISBN && (
        <div className="fixed inset-0 z-[100] bg-[#3e2723] flex flex-col items-center justify-center p-6">
          <button onClick={stopISBNScanner} className="absolute top-8 right-8 p-4 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all">
            <X size={32} />
          </button>
          <div id="isbn-scanner-region" className="w-full max-w-lg aspect-square bg-black rounded-[3rem] overflow-hidden border-4 border-white/20 relative shadow-2xl"></div>
        </div>
      )}

      <div className="bg-[#795548] px-8 py-6 text-white flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-4">
           <div className="bg-white/20 p-2 rounded-xl">
             <ImageIcon className="text-white" size={24} />
           </div>
           <div>
             <h2 className="text-2xl font-black tracking-tight">{initialBook ? 'Edit Archive Entry' : 'New Archive Entry'}</h2>
             <p className="text-[#d7ccc8] text-[10px] font-bold uppercase tracking-widest opacity-80 mt-1">
               Full Creative Override Enabled
             </p>
           </div>
        </div>
        <div className="flex gap-2">
          {isOnline && (
            <button 
              type="button" 
              onClick={() => handleMagicFill()}
              disabled={isMagicLoading}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-5 py-2.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all"
            >
              {isMagicLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              AI Fetch
            </button>
          )}
          <button onClick={onCancel} className="p-3 hover:bg-white/10 rounded-2xl transition-all">
            <X size={28} strokeWidth={3} />
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 bg-[#fdfcf0]">
        <div className="lg:col-span-4 space-y-8">
          <div className="relative aspect-[2/3] bg-[#f5f5dc] rounded-[2.5rem] overflow-hidden border-4 border-dashed border-[#d7ccc8] group shadow-inner">
            {isCameraActive ? (
              <div className="absolute inset-0 z-10 bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                <div className="absolute bottom-10 left-0 right-0 flex justify-center gap-6">
                  <button type="button" onClick={capturePhoto} className="p-5 bg-white text-[#33691e] rounded-full shadow-2xl"><Check size={32} strokeWidth={4} /></button>
                  <button type="button" onClick={stopCoverCamera} className="p-5 bg-[#bf360c] text-white rounded-full shadow-2xl"><X size={32} strokeWidth={4} /></button>
                </div>
              </div>
            ) : formData.coverUrl ? (
              <img src={formData.coverUrl} alt="Preview" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-[#d7ccc8] text-center px-4">
                <ImageIcon size={64} className="mb-4" />
                <p className="text-sm font-black uppercase tracking-widest">No Cover</p>
              </div>
            )}
            
            {isImageGenerating && (
              <div className="absolute inset-0 z-20 bg-[#3e2723]/80 backdrop-blur-md flex flex-col items-center justify-center text-white text-center p-8">
                 <Loader2 size={48} className="animate-spin mb-4" />
                 <p className="text-sm font-black uppercase tracking-[0.2em] animate-pulse">Painting AI Cover...</p>
              </div>
            )}

            {!isCameraActive && !isImageGenerating && (
              <div className="absolute inset-0 bg-[#3e2723]/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 p-6">
                <button type="button" onClick={handleGenerateCover} className="w-full bg-[#bc6c25] text-white py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-105 transition-transform shadow-xl">
                  <Sparkles size={14} /> Magic AI Cover
                </button>
                <button type="button" onClick={startCoverCamera} className="w-full bg-white text-[#3e2723] py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2">
                  <Camera size={14} /> Take Photo
                </button>
                <button type="button" onClick={() => setFormData({...formData, coverUrl: `https://picsum.photos/seed/${Math.random()}/300/450`})} className="w-full bg-[#795548] text-white py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest">Random Stock</button>
              </div>
            )}
          </div>

          <div className="bg-[#efebe9] p-6 rounded-[2rem] border border-[#d7ccc8] space-y-6">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-[#8d6e63] uppercase tracking-widest ml-1">Archive Status</label>
              <div className="grid grid-cols-2 gap-2">
                {['Unread', 'Reading', 'Finished', 'Wishlist'].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setFormData({...formData, status: s as any})}
                    className={`px-4 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase border-2 transition-all ${
                      formData.status === s ? 'bg-[#795548] text-white border-[#795548]' : 'bg-white text-[#a1887f] border-[#d7ccc8]'
                    }`}
                  > {s} </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black text-[#8d6e63] uppercase tracking-widest ml-1">Rating</label>
              <div className="flex justify-between px-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button key={star} type="button" onClick={() => setFormData({...formData, rating: star})} className={`p-1 ${formData.rating! >= star ? 'text-[#bc6c25] scale-110' : 'text-[#d7ccc8]'}`}>
                    <Star size={28} fill={formData.rating! >= star ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
          </div>
          
          <div className="bg-[#fbe9e7] p-6 rounded-[2rem] border border-[#ffccbc] space-y-6">
            <div className="flex items-center justify-between">
               <label className="text-[10px] font-black text-[#bf360c] uppercase tracking-widest ml-1">Asset Lending</label>
               <input 
                  type="checkbox" 
                  checked={formData.isLent} 
                  onChange={e => setFormData({...formData, isLent: e.target.checked})}
                  className="w-5 h-5 rounded accent-[#bf360c]"
               />
            </div>
            {formData.isLent && (
              <div className="space-y-4 animate-in slide-in-from-top-2">
                <div className="space-y-1">
                   <p className="text-[8px] font-black uppercase tracking-widest text-[#bf360c] ml-1">Borrower Info</p>
                   <input type="text" placeholder="Full Name" value={formData.borrowerName || ''} onChange={e => setFormData({...formData, borrowerName: e.target.value})} className="w-full bg-white border border-[#ffccbc] rounded-xl px-4 py-3 outline-none text-sm font-bold text-[#3e2723]" />
                </div>
                <div className="space-y-1">
                   <p className="text-[8px] font-black uppercase tracking-widest text-[#a1887f] ml-1">Contact (Optional)</p>
                   <input type="text" placeholder="Phone Number" value={formData.borrowerPhone || ''} onChange={e => setFormData({...formData, borrowerPhone: e.target.value})} className="w-full bg-white border border-[#ffccbc] rounded-xl px-4 py-3 outline-none text-sm font-bold text-[#3e2723]" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black uppercase tracking-widest text-[#bf360c]">Lent Date</p>
                    <input type="date" value={formData.lentDate?.split('T')[0] || ''} onChange={e => setFormData({...formData, lentDate: e.target.value})} className="w-full bg-white border border-[#ffccbc] rounded-xl px-4 py-3 outline-none text-xs font-bold" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black uppercase tracking-widest text-[#bf360c]">Due Date</p>
                    <input type="date" value={formData.dueDate || ''} onChange={e => setFormData({...formData, dueDate: e.target.value})} className="w-full bg-white border border-[#ffccbc] rounded-xl px-4 py-3 outline-none text-xs font-bold" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-8">
          <div className="grid grid-cols-1 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Archive Title</label>
              <input required type="text" value={formData.title} onChange={e => setFormData({...formData, title: e.target.value})} className="w-full bg-white border-2 border-[#efebe9] rounded-2xl px-6 py-4.5 focus:border-[#795548] outline-none transition-all text-xl font-black text-[#3e2723]" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Author</label>
                <input required type="text" value={formData.author} onChange={e => setFormData({...formData, author: e.target.value})} className="w-full bg-white border-2 border-[#efebe9] rounded-2xl px-6 py-4 outline-none font-bold text-[#3e2723]" />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Genre</label>
                <input type="text" value={formData.genre} onChange={e => setFormData({...formData, genre: e.target.value})} className="w-full bg-white border-2 border-[#efebe9] rounded-2xl px-6 py-4 outline-none font-bold text-[#3e2723]" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-2">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">ISBN</label>
                  <button type="button" onClick={startISBNScanner} className="text-[#795548] text-[9px] font-black uppercase tracking-widest flex items-center gap-1">
                    <ScanBarcode size={12} /> Scan
                  </button>
                </div>
                <input type="text" value={formData.isbn || ''} onChange={e => setFormData({...formData, isbn: e.target.value})} className="w-full bg-white border-2 border-[#efebe9] rounded-2xl px-6 py-4 outline-none font-bold text-[#3e2723] font-mono" />
             </div>
             <div className="space-y-2">
                <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Pub. Year</label>
                <input type="number" value={formData.publishedYear || ''} onChange={e => setFormData({...formData, publishedYear: parseInt(e.target.value) || undefined})} className="w-full bg-white border-2 border-[#efebe9] rounded-2xl px-6 py-4 outline-none font-bold text-[#3e2723]" />
             </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Storage Coordinates</label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#f5f5dc] p-4 rounded-3xl border border-[#d7ccc8]">
              <input type="text" list="shelves-list" value={formData.shelf || ''} onChange={e => setFormData({...formData, shelf: e.target.value})} placeholder="Shelf / Room" className="w-full bg-white border border-[#d7ccc8] rounded-xl px-4 py-3 outline-none font-bold text-sm" />
              <input type="text" list="subshelves-list" value={formData.subShelf || ''} onChange={e => setFormData({...formData, subShelf: e.target.value})} placeholder="Sub-Shelf / Row" className="w-full bg-white border border-[#d7ccc8] rounded-xl px-4 py-3 outline-none font-bold text-sm" />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Description / Notes</label>
            <textarea rows={6} value={formData.summary} onChange={e => setFormData({...formData, summary: e.target.value})} className="w-full bg-white border-2 border-[#efebe9] rounded-[2rem] px-6 py-5 outline-none text-[#3e2723]" />
          </div>

          <div className="flex justify-end gap-4 pt-8 border-t border-[#efebe9]">
            <button type="button" onClick={onCancel} className="px-8 py-5 border-2 border-[#d7ccc8] rounded-2xl font-black text-[10px] uppercase tracking-widest text-[#a1887f]">Discard Changes</button>
            <button type="submit" className="px-12 py-5 bg-[#795548] text-white rounded-2xl font-black text-[10px] uppercase tracking-widest flex items-center gap-3 hover:bg-[#5d4037] shadow-xl">
              <Save size={18} /> Update Archive
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default BookForm;
