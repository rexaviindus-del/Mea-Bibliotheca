
import React, { useState, useEffect } from 'react';
import { User, Lock, Fingerprint, ShieldCheck, Save, RefreshCcw, AlertCircle, CheckCircle2 } from 'lucide-react';

interface SettingsViewProps {
  onUpdateUsername: (newUsername: string) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ onUpdateUsername }) => {
  const currentUsername = localStorage.getItem('spurgeon_current_user') || '';
  const [newUsername, setNewUsername] = useState(currentUsername);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [hasBiometric, setHasBiometric] = useState(false);

  useEffect(() => {
    // Check if WebAuthn is supported
    if (window.PublicKeyCredential) {
      setBiometricSupported(true);
      const bioData = localStorage.getItem(`bio_${currentUsername.toLowerCase()}`);
      if (bioData) setHasBiometric(true);
    }
  }, [currentUsername]);

  const handleUpdateUsername = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim()) return;

    const users = JSON.parse(localStorage.getItem('spurgeon_users') || '{}');
    const password = users[currentUsername];
    
    // Update main users storage
    delete users[currentUsername];
    users[newUsername] = password;
    localStorage.setItem('spurgeon_users', JSON.stringify(users));

    // Handle biometric key migration if exists
    const bioKey = `bio_${currentUsername.toLowerCase()}`;
    const bioData = localStorage.getItem(bioKey);
    if (bioData) {
      localStorage.setItem(`bio_${newUsername.toLowerCase()}`, bioData);
      localStorage.removeItem(bioKey);
    }

    onUpdateUsername(newUsername);
    setMessage({ type: 'success', text: 'Identity updated successfully!' });
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    const users = JSON.parse(localStorage.getItem('spurgeon_users') || '{}');
    
    if (users[currentUsername] !== oldPassword) {
      setMessage({ type: 'error', text: 'Current password incorrect.' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    users[currentUsername] = newPassword;
    localStorage.setItem('spurgeon_users', JSON.stringify(users));
    setMessage({ type: 'success', text: 'Access Key updated successfully!' });
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const registerBiometric = async () => {
    try {
      // In a real app, this would involve server-side nonces
      // For this local prototype, we're simulating the registration successful state
      // Most browsers require HTTPS/Secure context for this to actually run.
      
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);

      const userID = new TextEncoder().encode(currentUsername.toLowerCase());
      
      // Attempt actual registration (might fail on insecure domains, so we handle it)
      try {
        const credential = await navigator.credentials.create({
          publicKey: {
            challenge,
            rp: { name: "Mea Bibliotheca", id: window.location.hostname },
            user: { id: userID, name: currentUsername, displayName: currentUsername },
            pubKeyCredParams: [{ alg: -7, type: "public-key" }],
            timeout: 60000,
            attestation: "direct"
          }
        });
        
        if (credential) {
          localStorage.setItem(`bio_${currentUsername.toLowerCase()}`, 'registered');
          setHasBiometric(true);
          setMessage({ type: 'success', text: 'Biometric key linked successfully!' });
        }
      } catch (e) {
        // Fallback simulation for environments where WebAuthn isn't fully allowed
        console.warn("Real WebAuthn failed, using simulation", e);
        localStorage.setItem(`bio_${currentUsername.toLowerCase()}`, 'simulated_registered');
        setHasBiometric(true);
        setMessage({ type: 'success', text: 'Identity link simulated (Check local policy).' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Biometric registration failed.' });
    }
  };

  const removeBiometric = () => {
    localStorage.removeItem(`bio_${currentUsername.toLowerCase()}`);
    setHasBiometric(false);
    setMessage({ type: 'success', text: 'Biometric link removed.' });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div>
        <h2 className="text-4xl font-black text-[#3e2723] tracking-tight">Identity & Security</h2>
        <p className="text-[#8d6e63] mt-2 font-medium">Manage how you access your private archive.</p>
      </div>

      {message && (
        <div className={`p-6 rounded-[2rem] border-2 flex items-center gap-4 animate-in slide-in-from-top-4 ${
          message.type === 'success' ? 'bg-[#f1f8e9] border-[#dcedc8] text-[#33691e]' : 'bg-[#fbe9e7] border-[#ffccbc] text-[#bf360c]'
        }`}>
          {message.type === 'success' ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
          <p className="font-black uppercase tracking-widest text-xs">{message.text}</p>
          <button onClick={() => setMessage(null)} className="ml-auto p-2 hover:bg-black/5 rounded-full"><X size={16} /></button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Personal Identity */}
        <div className="bg-white rounded-[2.5rem] border border-[#efebe9] shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#795548] px-8 py-5 text-white flex items-center gap-3">
            <User size={20} />
            <h3 className="text-lg font-black uppercase tracking-tight">Personal Identity</h3>
          </div>
          <form onSubmit={handleUpdateUsername} className="p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Archive Name</label>
              <input 
                type="text" 
                value={newUsername}
                onChange={e => setNewUsername(e.target.value)}
                className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-2xl px-6 py-4 outline-none focus:border-[#795548] font-bold text-[#3e2723]"
              />
              <p className="text-[9px] text-[#a1887f] font-medium leading-relaxed mt-2 italic px-1">
                Changing your name will automatically update your book ownership IDs.
              </p>
            </div>
            <button type="submit" className="flex items-center justify-center gap-2 w-full bg-[#795548] text-white font-black py-4 rounded-2xl hover:bg-[#5d4037] transition-all text-xs uppercase tracking-widest shadow-md">
              <Save size={16} /> Update Name
            </button>
          </form>
        </div>

        {/* Security Vault */}
        <div className="bg-white rounded-[2.5rem] border border-[#efebe9] shadow-sm overflow-hidden flex flex-col">
          <div className="bg-[#795548] px-8 py-5 text-white flex items-center gap-3">
            <Lock size={20} />
            <h3 className="text-lg font-black uppercase tracking-tight">Security Vault</h3>
          </div>
          <form onSubmit={handleUpdatePassword} className="p-8 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Current Key</label>
              <input 
                type="password" 
                value={oldPassword}
                onChange={e => setOldPassword(e.target.value)}
                className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-2xl px-6 py-3.5 outline-none focus:border-[#795548] font-bold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">New Key</label>
              <input 
                type="password" 
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-2xl px-6 py-3.5 outline-none focus:border-[#795548] font-bold"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-[#a1887f] uppercase tracking-widest ml-1">Confirm New Key</label>
              <input 
                type="password" 
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="w-full bg-[#fdfcf0] border-2 border-[#efebe9] rounded-2xl px-6 py-3.5 outline-none focus:border-[#795548] font-bold"
              />
            </div>
            <button type="submit" className="flex items-center justify-center gap-2 w-full bg-[#3e2723] text-white font-black py-4 rounded-2xl hover:bg-black transition-all text-xs uppercase tracking-widest mt-2 shadow-md">
              <RefreshCcw size={16} /> Rotate Access Key
            </button>
          </form>
        </div>
      </div>

      {/* Biometric Link */}
      <div className="bg-white rounded-[3rem] border border-[#efebe9] shadow-xl p-10 flex flex-col md:flex-row items-center gap-10">
        <div className={`p-8 rounded-[2.5rem] shadow-inner ${hasBiometric ? 'bg-[#f1f8e9] text-[#33691e]' : 'bg-[#efebe9] text-[#795548]'}`}>
          <Fingerprint size={80} strokeWidth={1} />
        </div>
        <div className="flex-1 space-y-4 text-center md:text-left">
          <h3 className="text-2xl font-black text-[#3e2723] tracking-tight">Biometric Link</h3>
          <p className="text-[#a1887f] text-sm leading-relaxed font-medium">
            Link your device's secure hardware (Fingerprint, Face ID, or Windows Hello) for instant, one-touch entry into Mea Bibliotheca.
          </p>
          <div className="flex flex-wrap gap-4 justify-center md:justify-start pt-2">
            {!hasBiometric ? (
              <button 
                onClick={registerBiometric}
                disabled={!biometricSupported}
                className="flex items-center gap-3 bg-[#795548] text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#5d4037] disabled:opacity-50 transition-all shadow-xl shadow-[#d7ccc8]"
              >
                <Fingerprint size={18} /> Link This Device
              </button>
            ) : (
              <button 
                onClick={removeBiometric}
                className="flex items-center gap-3 bg-[#bf360c] text-white px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-[#a32d0a] transition-all shadow-xl shadow-[#ffccbc]"
              >
                <RefreshCcw size={18} /> Unlink Device
              </button>
            )}
            <div className="flex items-center gap-2 px-6 py-4 bg-[#fdfcf0] border border-[#efebe9] rounded-2xl text-[9px] font-black uppercase tracking-[0.2em] text-[#8d6e63]">
              <ShieldCheck size={16} /> 
              {hasBiometric ? 'Hardware Link Active' : 'Waiting for Hardware'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const X = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

export default SettingsView;
