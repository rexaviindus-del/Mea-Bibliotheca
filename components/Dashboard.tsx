
import React from 'react';
import { Book, LibraryStats } from '../types';
// Added User to the imported icons from lucide-react
import { BookCopy, CheckCircle2, Bookmark, Clock, Star, Handshake, MapPin, Layout, AlertTriangle, Copy, Layers, Sparkles, Database, Phone, ExternalLink, User } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface DashboardProps {
  books: Book[];
  stats: LibraryStats;
}

const Dashboard: React.FC<DashboardProps> = ({ books, stats }) => {
  const COLORS = ['#795548', '#8d6e63', '#a1887f', '#d7ccc8', '#bcaaa4'];
  const userName = localStorage.getItem('spurgeon_current_user') || 'User';

  const statCards = [
    { label: 'Total Books', value: stats.totalBooks, icon: BookCopy, color: 'text-[#5d4037]', bg: 'bg-[#efebe9]', border: 'border-[#d7ccc8]' },
    { label: 'Finished', value: stats.finishedCount, icon: CheckCircle2, color: 'text-[#33691e]', bg: 'bg-[#f1f8e9]', border: 'border-[#dcedc8]' },
    { label: 'Reading', value: stats.readingCount, icon: Clock, color: 'text-[#e65100]', bg: 'bg-[#fff3e0]', border: 'border-[#ffe0b2]' },
    { label: 'Lent Out', value: stats.lentCount, icon: Handshake, color: 'text-[#bf360c]', bg: 'bg-[#fbe9e7]', border: 'border-[#ffccbc]' },
  ];

  const lentBooks = books.filter(b => b.isLent);

  const duplicateGroups = books.reduce((acc: Record<string, Book[]>, book) => {
    const key = `${book.title.toLowerCase()}|${book.author.toLowerCase()}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(book);
    return acc;
  }, {} as Record<string, Book[]>);

  const duplicateTitles = Object.values(duplicateGroups)
    .filter((group: Book[]) => group.length > 1)
    .map((group: Book[]) => ({
      title: group[0].title,
      author: group[0].author,
      count: group.length,
      versions: group.map(b => ({ 
        year: b.publishedYear, 
        isbn: b.isbn,
        id: b.id 
      })).sort((a, b) => (b.year || 0) - (a.year || 0))
    }));

  const recentBooks = [...books].sort((a, b) => new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()).slice(0, 5);

  return (
    <div className="space-y-12 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <h2 className="text-5xl font-black text-[#3e2723] tracking-tighter">Library Hub</h2>
          <div className="flex flex-wrap items-center gap-4 mt-2">
             <p className="text-[#5d4037] font-bold text-lg">Monitoring {stats.totalBooks} physical assets for {userName}.</p>
             <div className="flex items-center gap-2 bg-[#795548] text-white px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow-lg">
                <Database size={12} strokeWidth={3} /> Live Vault Active
             </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {statCards.map((card, idx) => (
          <div key={idx} className={`bg-white p-8 rounded-[3rem] border-2 ${card.border} shadow-xl flex items-center gap-6 hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 group`}>
            <div className={`${card.bg} ${card.color} p-5 rounded-[2rem] shadow-inner group-hover:scale-110 transition-transform`}>
              <card.icon size={36} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-[10px] font-black text-[#a1887f] uppercase tracking-[0.25em] mb-1.5 opacity-70">{card.label}</p>
              <p className="text-5xl font-black text-[#3e2723] tracking-tight leading-none">{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          {/* Lending Reminders Widget */}
          {lentBooks.length > 0 && (
            <div className="bg-[#fbe9e7] p-10 rounded-[4rem] border-2 border-[#ffccbc] shadow-2xl animate-in slide-in-from-left-8 duration-1000">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black text-[#bf360c] flex items-center gap-4">
                  <Handshake size={32} />
                  Active Loans Audit
                </h3>
                <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#bf360c] bg-white px-5 py-2 rounded-full border-2 border-[#ffccbc] shadow-sm">
                  {lentBooks.length} Out
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {lentBooks.map((book) => (
                  <div key={book.id} className="bg-white p-6 rounded-[2.5rem] border-2 border-transparent hover:border-[#bf360c] shadow-lg transition-all group flex items-start gap-5">
                    <div className="w-16 h-24 bg-[#f5f5dc] rounded-2xl overflow-hidden flex-shrink-0 border-2 border-[#efebe9] shadow-md group-hover:rotate-2 transition-transform">
                      <img src={book.coverUrl} className="w-full h-full object-cover" alt="" />
                    </div>
                    <div className="min-w-0 flex-1 pt-1">
                      <p className="font-black text-[#3e2723] text-base truncate leading-tight mb-2">{book.title}</p>
                      <div className="flex items-center gap-2 text-[10px] font-black text-[#bf360c] uppercase tracking-[0.15em] mb-3">
                        <User size={12} /> {book.borrowerName}
                      </div>
                      <div className="flex flex-col gap-2">
                        {book.borrowerPhone && (
                          <div className="flex items-center gap-2 text-[10px] text-[#795548] font-black uppercase tracking-tight">
                            <Phone size={12} /> {book.borrowerPhone}
                          </div>
                        )}
                        {book.dueDate && (
                          <div className="text-[9px] font-black text-white bg-[#bf360c] px-3 py-1 rounded-xl inline-block uppercase tracking-widest self-start shadow-md">
                            Return by {new Date(book.dueDate).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {duplicateTitles.length > 0 && (
            <div className="bg-[#fff8e1] p-10 rounded-[4rem] border-2 border-[#ffe082] shadow-2xl">
              <div className="flex items-center justify-between mb-8">
                <h3 className="text-2xl font-black text-[#5d4037] flex items-center gap-4">
                  <AlertTriangle size={32} className="text-[#bc6c25]" />
                  Asset Version Audit
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {duplicateTitles.slice(0, 4).map((dup, i) => (
                  <div key={i} className="bg-white p-8 rounded-[2.5rem] border-2 border-transparent hover:border-[#ffe082] shadow-xl space-y-4">
                    <div>
                      <p className="font-black text-[#3e2723] text-xl truncate tracking-tight">{dup.title}</p>
                      <p className="text-[10px] text-[#bc6c25] font-black uppercase tracking-[0.2em] mt-1">{dup.author}</p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                       {dup.versions.map((v, idx) => (
                         <span key={idx} className={`text-[9px] font-black px-4 py-2 rounded-2xl border-2 ${idx === 0 ? 'bg-[#795548] border-[#795548] text-white' : 'bg-[#f5f5dc] border-[#d7ccc8] text-[#8d6e63]'}`}>
                            {v.year || 'N/A'} {idx === 0 ? '(Latest)' : ''}
                         </span>
                       ))}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t-2 border-[#fff8e1]">
                      <div className="flex items-center gap-2 text-xs font-black text-[#bc6c25] uppercase tracking-widest">
                        <Copy size={16} />
                        {dup.count} Copies Logged
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white p-10 lg:p-12 rounded-[4rem] border-2 border-[#efebe9] shadow-2xl">
            <h3 className="text-2xl font-black text-[#3e2723] mb-10 flex items-center gap-4">
              <Layout size={32} className="text-[#795548]" />
              Collection Distribution
            </h3>
            <div className="h-80 lg:h-96">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.genreDistribution} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#efebe9" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#8d6e63', fontSize: 10, fontWeight: 900}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#8d6e63', fontSize: 10, fontWeight: 900}} />
                  <Tooltip 
                    cursor={{fill: '#fdfcf0'}} 
                    contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)', fontWeight: 900, backgroundColor: '#3e2723', color: '#fff', padding: '15px'}} 
                    itemStyle={{color: '#fff'}}
                  />
                  <Bar dataKey="value" radius={[15, 15, 0, 0]} barSize={50}>
                    {stats.genreDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-10">
          <div className="bg-white p-10 rounded-[4rem] border-2 border-[#efebe9] shadow-2xl">
            <h3 className="text-2xl font-black text-[#3e2723] mb-10 flex items-center gap-4">
              <Clock size={32} className="text-[#795548]" />
              Recent Logs
            </h3>
            <div className="space-y-8">
              {recentBooks.length > 0 ? (
                recentBooks.map(book => (
                  <div key={book.id} className="flex gap-6 group cursor-pointer">
                    <div className="w-20 h-28 bg-[#f5f5dc] rounded-2xl overflow-hidden flex-shrink-0 shadow-lg border-2 border-[#efebe9] group-hover:rotate-6 group-hover:scale-105 transition-all duration-500">
                      {book.coverUrl ? (
                        <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover group-hover:scale-110 transition-all duration-700" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#d7ccc8]">
                          <BookCopy size={32} />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex flex-col justify-center">
                      <p className="text-lg font-black text-[#3e2723] truncate group-hover:text-[#795548] transition-colors leading-tight mb-2">{book.title}</p>
                      <p className="text-[11px] text-[#8d6e63] font-black uppercase tracking-[0.2em]">{book.author}</p>
                      <p className="text-[9px] text-[#a1887f] font-black uppercase tracking-widest mt-2 bg-[#f5f5dc] px-2 py-1 rounded-lg self-start">
                        {new Date(book.dateAdded).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 text-center bg-[#fdfcf0]/50 rounded-[3rem] border-4 border-dashed border-[#efebe9] shadow-inner">
                  <Bookmark size={80} className="mx-auto text-[#d7ccc8] mb-6" strokeWidth={1} />
                  <p className="text-[#a1887f] text-xs font-black uppercase tracking-[0.3em]">Vault Empty</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
