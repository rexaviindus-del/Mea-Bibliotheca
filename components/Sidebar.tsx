
import React from 'react';
import { LayoutDashboard, Library, PlusCircle, BarChart3, LogOut, BookOpen, Layers, Sparkles, User, Settings, ScanLine } from 'lucide-react';
import { View } from '../types';

interface SidebarProps {
  currentView: View;
  setView: (view: View) => void;
  onLogout: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, setView, onLogout }) => {
  const user = localStorage.getItem('spurgeon_current_user') || 'User';
  
  const navItems = [
    { id: 'Dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'Library', icon: Library, label: 'My Library' },
    { id: 'Shelves', icon: Layers, label: 'Physical Shelves' },
    { id: 'BatchScan', icon: ScanLine, label: 'Rapid Batch Scan' },
    { id: 'AddBook', icon: PlusCircle, label: 'Add New Asset' },
    { id: 'AILibrarian', icon: Sparkles, label: 'Bibliotheca AI' },
    { id: 'Statistics', icon: BarChart3, label: 'Library Stats' },
    { id: 'Settings', icon: Settings, label: 'Settings & Security' },
  ];

  return (
    <aside className="w-72 bg-[#fcfaf2] border-r border-[#efebe9] h-screen sticky top-0 flex flex-col shadow-sm">
      <div className="p-8 flex items-center gap-3">
        <div className="bg-[#795548] p-2.5 rounded-xl text-white shadow-lg shadow-[#d7ccc8]">
          <BookOpen size={24} />
        </div>
        <div>
          <h1 className="text-xl font-black text-[#3e2723] tracking-tight leading-none">Mea Bibliotheca</h1>
          <p className="text-[9px] font-bold text-[#8d6e63] uppercase tracking-widest mt-1">Private Archive</p>
        </div>
      </div>

      <div className="px-6 mb-4">
        <div className="bg-[#efebe9] border border-[#d7ccc8] p-4 rounded-2xl flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl shadow-sm flex items-center justify-center text-[#795548]">
            <User size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest leading-none">Owner</p>
            <p className="text-sm font-black text-[#3e2723] truncate mt-1">{user}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setView(item.id as View)}
            className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
              currentView === item.id
                ? 'bg-[#795548] text-white font-bold shadow-xl shadow-[#d7ccc8] scale-[1.02]'
                : 'text-[#8d6e63] hover:bg-[#efebe9] hover:text-[#3e2723] font-medium'
            }`}
          >
            <item.icon size={20} strokeWidth={currentView === item.id ? 2.5 : 2} />
            <span className="text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-6 mt-auto">
        <button 
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 text-white bg-[#bf360c] hover:bg-[#a32d0a] rounded-2xl transition-all font-black text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-[#ffccbc]"
        >
          <LogOut size={18} />
          <span>Exit Archive</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
