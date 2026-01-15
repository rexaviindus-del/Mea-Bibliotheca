
import React, { useState, useMemo } from 'react';
import { Book } from '../types';
import { Search, Edit2, Trash2, Calendar, User, Tag, Star, Handshake, RotateCcw, UserPlus, CalendarDays, X, MapPin, Bookmark, Filter, Clock, Phone, LayoutGrid, List, LayoutList, GripVertical } from 'lucide-react';
import VoiceInputButton from './VoiceInputButton';

interface BookListProps {
  books: Book[];
  onEdit: (book: Book) => void;
  onDelete: (id: string) => void;
  onLend: (id: string, borrower: string, dueDate?: string, phone?: string) => void;
  onReturn: (id: string) => void;
}

type ViewMode = 'grid' | 'compact' | 'list';

const BookList: React.FC<BookListProps> = ({ books, onEdit, onDelete, onLend, onReturn }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [genreFilter, setGenreFilter] = useState('All Genres');
  const [shelfFilter, setShelfFilter] = useState('All Shelves');
  const [yearFilter, setYearFilter] = useState('All Years');
  const [lendModalId, setLendModalId] = useState<string | null>(null);
  const [borrowerName, setBorrowerName] = useState('');
  const [borrowerPhone, setBorrowerPhone] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const genres = useMemo(() => {
    const unique = new Set(books.map(b => b.genre).filter(Boolean));
    return ['All Genres', ...Array.from(unique).sort()];
  }, [books]);

  const shelves = useMemo(() => {
    const unique = new Set(books.map(b => b.shelf).filter(Boolean));
    return ['All Shelves', ...Array.from(unique).sort()];
  }, [books]);

  const years = useMemo(() => {
    const validYears = books
      .map(b => b.publishedYear)
      .filter((y): y is number => typeof y === 'number');
    const unique = new Set(validYears);
    return ['All Years', ...Array.from(unique).sort((a: number, b: number) => b - a)];
  }, [books]);

  const filteredBooks = books.filter(book => {
    const searchLower = search.toLowerCase();
    const matchesSearch = 
      book.title.toLowerCase().includes(searchLower) || 
      (book.subtitle && book.subtitle.toLowerCase().includes(searchLower)) ||
      book.author.toLowerCase().includes(searchLower) ||
      (book.isbn && book.isbn.toLowerCase().includes(searchLower)) ||
      (book.shelf && book.shelf.toLowerCase().includes(searchLower)) ||
      (book.borrowerName && book.borrowerName.toLowerCase().includes(searchLower));
    
    const matchesStatus = statusFilter === 'All Status' 
      ? true 
      : (statusFilter === 'Lent Out' ? book.isLent : book.status === statusFilter);
    const matchesGenre = genreFilter === 'All Genres' || book.genre === genreFilter;
    const matchesShelf = shelfFilter === 'All Shelves' || book.shelf === shelfFilter;
    const matchesYear = yearFilter === 'All Years' || book.publishedYear?.toString() === yearFilter.toString();

    return matchesSearch && matchesStatus && matchesGenre && matchesShelf && matchesYear;
  });

  const getStatusColor = (status: string, isLent?: boolean) => {
    if (isLent) return 'bg-[#bf360c] text-white';
    switch(status) {
      case 'Finished': return 'bg-[#606c38] text-white';
      case 'Reading': return 'bg-[#bc6c25] text-white';
      case 'Wishlist': return 'bg-[#795548] text-white';
      default: return 'bg-[#3e2723] text-white';
    }
  };

  const submitLend = (e: React.FormEvent) => {
    e.preventDefault();
    if (lendModalId && borrowerName) {
      onLend(lendModalId, borrowerName, dueDate, borrowerPhone);
      setLendModalId(null);
      setBorrowerName('');
      setBorrowerPhone('');
      setDueDate('');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20 lg:pb-10">
      <div className="flex flex-col gap-8">
        <div className="flex flex-col md:flex-row gap-6 items-center justify-between">
          <h2 className="text-4xl font-black text-[#3e2723] tracking-tight hidden lg:block">Personal Archive</h2>
          
          <div className="flex items-center gap-4 w-full lg:w-auto">
            <div className="relative flex-1 lg:w-[450px]">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-[#a1887f] z-10" size={20} strokeWidth={2.5} />
              <input 
                type="text" 
                placeholder="Search archive..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-white border-2 border-[#efebe9] rounded-[2rem] pl-16 pr-20 py-5 focus:ring-4 focus:ring-[#efebe9] focus:border-[#d7ccc8] outline-none shadow-xl transition-all text-lg font-bold placeholder:text-[#d7ccc8] text-[#3e2723]"
              />
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 z-20">
                <VoiceInputButton onResult={(text) => setSearch(text)} />
              </div>
            </div>

            <div className="bg-white border-2 border-[#efebe9] p-1.5 rounded-2xl flex shadow-md shrink-0">
              <button 
                onClick={() => setViewMode('grid')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-[#795548] text-white shadow-lg' : 'text-[#a1887f] hover:bg-[#efebe9]'}`}
                title="Comfortable Grid"
              >
                <LayoutGrid size={20} strokeWidth={2.5} />
              </button>
              <button 
                onClick={() => setViewMode('compact')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'compact' ? 'bg-[#795548] text-white shadow-lg' : 'text-[#a1887f] hover:bg-[#efebe9]'}`}
                title="Compact Grid"
              >
                <LayoutList size={20} strokeWidth={2.5} />
              </button>
              <button 
                onClick={() => setViewMode('list')}
                className={`p-2.5 rounded-xl transition-all ${viewMode === 'list' ? 'bg-[#795548] text-white shadow-lg' : 'text-[#a1887f] hover:bg-[#efebe9]'}`}
                title="Detailed List"
              >
                <List size={20} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </div>

        <div className="bg-[#3e2723] p-4 lg:p-6 rounded-[3rem] shadow-2xl flex flex-wrap gap-3 lg:gap-6 items-center overflow-x-auto no-scrollbar border-4 border-[#5d4037]">
          <div className="flex items-center gap-3 text-[#d7ccc8] px-2">
            <Filter size={20} strokeWidth={3} />
            <span className="text-xs font-black uppercase tracking-[0.2em]">Filters</span>
          </div>
          
          {[
            { value: statusFilter, onChange: setStatusFilter, options: ['All Status', 'Reading', 'Finished', 'Unread', 'Wishlist', 'Lent Out'] },
            { value: shelfFilter, onChange: setShelfFilter, options: shelves },
            { value: genreFilter, onChange: setGenreFilter, options: genres },
            { value: yearFilter, onChange: setYearFilter, options: years },
          ].map((filter, idx) => (
            <select
              key={idx}
              value={filter.value}
              onChange={e => filter.onChange(e.target.value)}
              className="bg-[#5d4037] border-2 border-[#795548] text-[#f5f5dc] rounded-2xl px-6 py-3.5 text-xs font-black uppercase tracking-widest focus:ring-4 focus:ring-[#a1887f] focus:border-[#d7ccc8] outline-none cursor-pointer min-w-[160px] hover:bg-[#795548] transition-colors appearance-none text-center shadow-lg"
            >
              {filter.options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          ))}
        </div>
      </div>

      {filteredBooks.length > 0 ? (
        <div className={`
          ${viewMode === 'grid' ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10' : ''}
          ${viewMode === 'compact' ? 'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6' : ''}
          ${viewMode === 'list' ? 'space-y-4' : ''}
        `}>
          {filteredBooks.map(book => (
            <div key={book.id} className={`
              group bg-white rounded-[2.5rem] border-2 border-[#efebe9] shadow-lg transition-all duration-300 relative overflow-hidden flex
              ${viewMode === 'list' ? 'flex-row items-center p-4 gap-6 hover:border-[#795548] hover:shadow-xl' : 'flex-col hover:-translate-y-2'}
              ${viewMode === 'compact' ? 'rounded-[1.5rem] shadow-sm' : ''}
            `}>
              
              {/* Cover Image */}
              <div className={`
                relative overflow-hidden bg-[#f5f5dc] shrink-0
                ${viewMode === 'list' ? 'w-16 h-24 rounded-xl shadow-md' : 'aspect-[3/4] w-full'}
              `}>
                <img 
                  src={book.coverUrl} 
                  alt={book.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" 
                />
                
                {viewMode !== 'list' && (
                  <div className="absolute top-4 left-4 z-20">
                    <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-[0.1em] shadow-lg ${getStatusColor(book.status, book.isLent)}`}>
                      {book.isLent ? 'Lent' : book.status}
                    </span>
                  </div>
                )}
              </div>

              {/* Content */}
              <div className={`
                flex flex-col flex-1
                ${viewMode === 'list' ? 'px-2' : 'p-6 gap-4'}
                ${viewMode === 'compact' ? 'p-4 gap-2' : ''}
              `}>
                <div className="min-w-0">
                  <h4 className={`
                    font-black text-[#3e2723] leading-tight truncate
                    ${viewMode === 'list' ? 'text-xl' : 'text-lg'}
                    ${viewMode === 'compact' ? 'text-sm' : ''}
                  `}>
                    {book.title}
                  </h4>
                  <p className={`
                    text-[#8d6e63] font-bold truncate
                    ${viewMode === 'list' ? 'text-sm' : 'text-xs uppercase tracking-widest mt-1'}
                    ${viewMode === 'compact' ? 'text-[10px] uppercase tracking-tighter' : ''}
                  `}>
                    {book.author}
                  </p>
                </div>

                {viewMode !== 'compact' && (
                  <div className={`
                    flex flex-wrap gap-2 items-center
                    ${viewMode === 'list' ? 'mt-1' : ''}
                  `}>
                    <span className="flex items-center gap-2 text-[9px] font-black text-white bg-[#795548] px-3 py-1 rounded-xl uppercase tracking-widest">
                      <Tag size={10} /> {book.genre}
                    </span>
                    {book.shelf && (
                      <span className="flex items-center gap-2 text-[9px] font-black text-[#795548] bg-[#f5f5dc] px-3 py-1 rounded-xl uppercase tracking-widest border border-[#d7ccc8]">
                        <MapPin size={10} /> {book.shelf}
                      </span>
                    )}
                    {viewMode === 'list' && (
                      <div className="flex gap-0.5 ml-4">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={12} fill={i < book.rating ? '#bc6c25' : 'none'} className={i < book.rating ? 'text-[#bc6c25]' : 'text-[#d7ccc8]'} />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Actions Layer */}
                <div className={`
                  flex items-center justify-between
                  ${viewMode === 'list' ? 'ml-auto' : 'mt-auto pt-4 border-t border-[#efebe9]'}
                  ${viewMode === 'compact' ? 'hidden group-hover:flex absolute inset-0 bg-white/95 items-center justify-center gap-2 px-2' : ''}
                `}>
                  <div className="flex gap-2">
                    <button onClick={() => onEdit(book)} className="p-2.5 bg-[#efebe9] text-[#795548] rounded-xl hover:bg-[#795548] hover:text-white transition-all"><Edit2 size={16} /></button>
                    <button onClick={() => onDelete(book.id)} className="p-2.5 bg-[#fbe9e7] text-[#bf360c] rounded-xl hover:bg-[#bf360c] hover:text-white transition-all"><Trash2 size={16} /></button>
                  </div>
                  
                  {viewMode !== 'compact' && (
                    <button 
                      onClick={() => book.isLent ? onReturn(book.id) : setLendModalId(book.id)}
                      className={`flex items-center gap-2 text-[9px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl transition-all ${
                        book.isLent ? 'bg-[#606c38] text-white' : 'bg-[#3e2723] text-white hover:bg-[#795548]'
                      }`}
                    >
                      {book.isLent ? <RotateCcw size={12} /> : <Handshake size={12} />}
                      {book.isLent ? 'Return' : 'Lend'}
                    </button>
                  )}
                </div>
              </div>

              {/* Status Badge for List View */}
              {viewMode === 'list' && (
                <div className="px-6 flex shrink-0">
                  <span className={`px-4 py-2 rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm ${getStatusColor(book.status, book.isLent)}`}>
                    {book.isLent ? 'Lent Out' : book.status}
                  </span>
                </div>
              )}

              {/* Lend Modal Overlay */}
              {lendModalId === book.id && (
                <div className="absolute inset-0 bg-white/98 z-50 p-6 flex flex-col animate-in fade-in zoom-in-95 duration-200">
                  <div className="flex justify-between items-center mb-4">
                    <p className="font-black text-[#3e2723] uppercase text-[10px] tracking-widest">Handing Out Asset</p>
                    <button onClick={() => setLendModalId(null)} className="text-[#a1887f] hover:text-[#bf360c]"><X size={20} /></button>
                  </div>
                  <form onSubmit={submitLend} className="space-y-4 flex-1 flex flex-col justify-center">
                    <input autoFocus required type="text" value={borrowerName} onChange={e => setBorrowerName(e.target.value)} placeholder="Recipient Name" className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-xl px-4 py-3 font-bold outline-none focus:border-[#795548]" />
                    <button type="submit" className="w-full bg-[#795548] text-white font-black py-4 rounded-xl text-[10px] uppercase tracking-widest shadow-lg">Confirm Loan</button>
                  </form>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border-4 border-dashed border-[#efebe9] rounded-[4rem] p-24 flex flex-col items-center justify-center text-center shadow-inner">
          <Bookmark size={80} className="text-[#d7ccc8] mb-8" strokeWidth={1} />
          <h3 className="text-3xl font-black text-[#3e2723] mb-4">Empty Scan</h3>
          <p className="text-[#a1887f] text-sm uppercase tracking-widest font-bold">No assets found in current perimeter.</p>
          <button onClick={() => {setSearch(''); setStatusFilter('All Status');}} className="mt-8 bg-[#795548] text-white font-black uppercase tracking-[0.2em] text-[10px] px-8 py-4 rounded-2xl shadow-xl">Reset Scanner</button>
        </div>
      )}
    </div>
  );
};

export default BookList;
