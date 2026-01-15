
import React, { useState } from 'react';
import { Book } from '../types';
import { Layers, MapPin, ChevronRight, Edit2, Bookmark, LayoutGrid, List } from 'lucide-react';

interface ShelvesViewProps {
  books: Book[];
  onEdit: (book: Book) => void;
}

const ShelvesView: React.FC<ShelvesViewProps> = ({ books, onEdit }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  const groupedShelves = books.reduce((acc, book) => {
    const shelfName = book.shelf || 'Uncategorized Location';
    if (!acc[shelfName]) acc[shelfName] = {};
    const subShelfName = book.subShelf || 'General Area';
    if (!acc[shelfName][subShelfName]) acc[shelfName][subShelfName] = [];
    acc[shelfName][subShelfName].push(book);
    return acc;
  }, {} as Record<string, Record<string, Book[]>>);

  const shelfList = Object.entries(groupedShelves).sort(([a], [b]) => a.localeCompare(b));

  if (books.length === 0) {
    return (
      <div className="bg-white p-20 rounded-[3rem] text-center border border-[#efebe9] shadow-sm">
        <Layers size={64} className="mx-auto text-[#d7ccc8] mb-6" />
        <h2 className="text-2xl font-black text-[#3e2723]">No Location Data</h2>
        <p className="text-[#a1887f] mt-2 max-w-sm mx-auto">Add books with Shelf names to see them organized physically here.</p>
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-4xl font-black text-[#3e2723] tracking-tight">Physical Archive</h2>
          <p className="text-[#8d6e63] mt-1 font-medium italic">Navigating the physical layout of your collection.</p>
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
            onClick={() => setViewMode('list')}
            className={`p-2.5 rounded-xl transition-all ${viewMode === 'list' ? 'bg-[#795548] text-white shadow-lg' : 'text-[#a1887f] hover:bg-[#efebe9]'}`}
            title="Stacked List"
          >
            <List size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      <div className={`
        grid gap-8
        ${viewMode === 'grid' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}
      `}>
        {shelfList.map(([shelfName, subShelves]) => (
          <div key={shelfName} className="bg-white rounded-[3rem] border-2 border-[#efebe9] shadow-lg overflow-hidden flex flex-col transition-all hover:shadow-2xl">
            <div className="bg-[#3e2723] px-10 py-6 text-white flex items-center justify-between shadow-xl">
              <div className="flex items-center gap-4">
                <div className="bg-[#795548] p-3 rounded-2xl shadow-lg">
                  <MapPin size={24} />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight">{shelfName}</h3>
              </div>
              <span className="bg-[#795548] px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border-2 border-white/10">
                {Object.values(subShelves).flat().length} Registered Assets
              </span>
            </div>

            <div className="p-8 lg:p-12 space-y-10 flex-1 bg-[#fdfcf0]/30">
              {Object.entries(subShelves).map(([subShelfName, shelfBooks]) => (
                <div key={subShelfName} className="space-y-6">
                  <div className="flex items-center gap-3 text-[#a1887f] border-b-2 border-[#efebe9] pb-3">
                    <ChevronRight size={18} className="text-[#bc6c25]" />
                    <h4 className="text-sm font-black uppercase tracking-[0.2em] text-[#8d6e63]">
                      {subShelfName}
                    </h4>
                  </div>
                  <div className={`
                    grid gap-4
                    ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}
                  `}>
                    {shelfBooks.map(book => (
                      <div 
                        key={book.id} 
                        className="flex items-center gap-4 p-4 rounded-2xl bg-white border-2 border-transparent hover:border-[#795548] hover:shadow-xl transition-all cursor-pointer group"
                        onClick={() => onEdit(book)}
                      >
                        <div className="w-12 h-16 bg-[#f5f5dc] rounded-xl overflow-hidden flex-shrink-0 shadow-md border-2 border-[#efebe9] group-hover:rotate-2 transition-transform">
                          {book.coverUrl ? (
                            <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#d7ccc8]">
                              <Bookmark size={20} />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-black text-[#3e2723] truncate leading-tight group-hover:text-[#795548] transition-colors mb-1">
                            {book.title}
                          </p>
                          <p className="text-[10px] text-[#a1887f] font-black uppercase tracking-widest truncate">
                            {book.author}
                          </p>
                        </div>
                        <div className="p-2 bg-[#efebe9] rounded-xl opacity-0 group-hover:opacity-100 transition-opacity">
                          <Edit2 size={12} className="text-[#795548]" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ShelvesView;
