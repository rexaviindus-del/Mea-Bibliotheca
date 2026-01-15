
import React, { useState, useEffect } from 'react';
import { BookOpen, Lock, User, ArrowRight, ShieldCheck, Fingerprint, Loader2 } from 'lucide-react';

interface AuthProps {
  onLogin: (username: string) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);
  const [hasBiometricAvailable, setHasBiometricAvailable] = useState(false);

  useEffect(() => {
    // Check if the entered username has a linked biometric key
    const bioData = localStorage.getItem(`bio_${username.toLowerCase()}`);
    setHasBiometricAvailable(!!bioData);
  }, [username]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username && password) {
      const users = JSON.parse(localStorage.getItem('spurgeon_users') || '{}');
      
      if (isLogin) {
        if (users[username] === password) {
          onLogin(username);
        } else {
          alert("Invalid credentials. Please create a new account if you don't have one.");
        }
      } else {
        users[username] = password;
        localStorage.setItem('spurgeon_users', JSON.stringify(users));
        alert("Account created successfully!");
        setIsLogin(true);
      }
    }
  };

  const handleBiometricLogin = async () => {
    if (!username) {
      alert("Please enter your username first to use biometric unlock.");
      return;
    }

    setIsBiometricLoading(true);
    
    try {
      // Simulate biometric verification delay
      await new Promise(r => setTimeout(r, 1500));
      
      const bioData = localStorage.getItem(`bio_${username.toLowerCase()}`);
      if (bioData) {
        // In a real app, you'd use navigator.credentials.get() and verify the signature
        onLogin(username);
      } else {
        alert("No biometric key linked for this user.");
      }
    } catch (err) {
      alert("Biometric verification failed.");
    } finally {
      setIsBiometricLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fdfcf0] flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#d7ccc8]/30 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#efebe9]/50 rounded-full blur-[120px]"></div>

      <div className="w-full max-w-md z-10 animate-in fade-in zoom-in-95 duration-700">
        <div className="text-center mb-8">
          <div className="inline-flex p-4 bg-[#795548] rounded-2xl text-white shadow-2xl shadow-[#d7ccc8]/40 mb-4">
            <BookOpen size={40} />
          </div>
          <h1 className="text-3xl font-black text-[#3e2723] tracking-tight">Mea Bibliotheca</h1>
          <p className="text-[#8d6e63] mt-2 font-bold uppercase tracking-widest text-[10px]">Private Personal Archive</p>
        </div>

        <div className="bg-white border border-[#efebe9] rounded-[2.5rem] p-8 shadow-2xl">
          <div className="flex bg-[#f5f5dc] p-1 rounded-2xl mb-8">
            <button 
              onClick={() => setIsLogin(true)}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${isLogin ? 'bg-white text-[#3e2723] shadow-lg' : 'text-[#a1887f] hover:text-[#795548]'}`}
            >
              Login
            </button>
            <button 
              onClick={() => setIsLogin(false)}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${!isLogin ? 'bg-white text-[#3e2723] shadow-lg' : 'text-[#a1887f] hover:text-[#795548]'}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#a1887f] uppercase tracking-widest ml-1">Archive Username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a1887f]" size={18} />
                <input 
                  type="text" 
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-[#fdfcf0] border border-[#d7ccc8] rounded-2xl pl-12 pr-4 py-4 text-[#3e2723] focus:ring-2 focus:ring-[#795548] outline-none transition-all placeholder:text-[#d7ccc8]"
                  placeholder="Enter your name"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-[#a1887f] uppercase tracking-widest ml-1">Access Key</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a1887f]" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#fdfcf0] border border-[#d7ccc8] rounded-2xl pl-12 pr-4 py-4 text-[#3e2723] focus:ring-2 focus:ring-[#795548] outline-none transition-all placeholder:text-[#d7ccc8]"
                  placeholder="••••••••"
                  required={!isBiometricLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button 
                type="submit"
                className="w-full bg-[#795548] hover:bg-[#5d4037] text-white font-black py-5 rounded-2xl shadow-xl shadow-[#d7ccc8]/40 flex items-center justify-center gap-2 group transition-all active:scale-95 uppercase tracking-widest text-xs"
              >
                {isLogin ? 'Unlock Library' : 'Create Account'}
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </button>

              {isLogin && hasBiometricAvailable && (
                <button 
                  type="button"
                  onClick={handleBiometricLogin}
                  disabled={isBiometricLoading}
                  className="w-full bg-[#efebe9] text-[#795548] font-black py-4 rounded-2xl shadow-md border border-[#d7ccc8] flex items-center justify-center gap-3 hover:bg-[#f5f5dc] transition-all active:scale-95 uppercase tracking-widest text-[10px]"
                >
                  {isBiometricLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Fingerprint size={18} />
                  )}
                  {isBiometricLoading ? 'Scanning hardware...' : 'Touch ID / Face ID'}
                </button>
              )}
            </div>
          </form>

          <div className="mt-8 pt-6 border-t border-[#efebe9] flex items-center justify-center gap-2 text-[#a1887f] text-[10px] uppercase font-bold tracking-widest">
            <ShieldCheck size={14} className="text-[#8d6e63]" />
            <span>Secure Local Environment</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
