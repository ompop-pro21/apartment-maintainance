'use client';

import { useState, useTransition } from 'react';
import { loginAction } from '@/actions';
import { ShieldAlert, Zap, Eye, EyeOff, Loader2, Key } from 'lucide-react';
import { NeoCard, NeoButton, NeoInput, BORDER, SHADOW } from '@/components/NeoComponents';

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await loginAction(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="min-h-screen bg-[#f4f4f5] font-sans flex items-center justify-center p-4 overflow-hidden relative">
      {/* Background Dots */}
      <div className="absolute inset-0 pointer-events-none z-0" 
           style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '20px 20px', opacity: 0.05 }} />

      <div className="w-full max-w-md relative z-10 pop-in">
        
        {/* Header Unit */}
        <div className={`bg-[#FFD600] ${BORDER} rounded-t-xl p-8 text-center relative overflow-hidden ${SHADOW}`}>
          {/* Striped back-element */}
          <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(45deg, #000, #000 10px, transparent 10px, transparent 20px)' }}></div>
          
          <div className="relative z-10 flex flex-col items-center">
            <div className={`bg-white ${BORDER} p-3 rounded-xl mb-4 shadow-[4px_4px_0_0_#000] rotate-[-2deg]`}>
              <Zap size={40} className="fill-black" />
            </div>
            <h1 className="font-black text-4xl uppercase tracking-tighter leading-none mb-2">Society<br/>Portal</h1>
            <p className="font-mono text-xs font-bold uppercase bg-black text-white px-2 py-1 flex items-center gap-2">
              <ShieldAlert size={12} /> SECURE AUTH NODE
            </p>
          </div>
        </div>

        {/* Form Body */}
        <div className={`bg-white ${BORDER} border-t-0 rounded-b-xl p-8 ${SHADOW}`}>
          <form onSubmit={handleSubmit} className="flex flex-col gap-6">
            
            <div className="space-y-2">
              <label className="block font-black text-xs uppercase tracking-wider text-gray-500">
                Registered Identity (Email)
              </label>
              <NeoInput
                id="email"
                name="email"
                type="email"
                required
                placeholder="resident@mysociety.com"
              />
            </div>

            <div className="space-y-2">
              <label className="block font-black text-xs uppercase tracking-wider text-gray-500">
                Security Passphrase
              </label>
              <div className="relative">
                <NeoInput
                  id="password"
                  name="password"
                  type={showPass ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  className="pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black opacity-40 hover:opacity-100 transition-opacity"
                >
                  {showPass ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
            </div>

            {error && (
              <div className={`bg-[#f87171] text-black ${BORDER} shadow-[2px_2px_0px_0px_#000000] p-3 font-mono font-bold text-xs uppercase flex items-center gap-2 animate-pulse`}>
                <ShieldAlert size={16} strokeWidth={3} className="shrink-0" />
                {error}
              </div>
            )}

            <NeoButton type="submit" disabled={isPending} bgColor="bg-[#4ade80]" className="w-full h-14 mt-2">
              {isPending ? <><Loader2 size={24} className="animate-spin" /> EXECUTING HANDSHAKE</> : <><Key size={20} strokeWidth={3} /> INITIALIZE SESSION</>}
            </NeoButton>
          </form>

          <p className="text-center font-mono text-[10px] font-bold text-gray-400 mt-6 uppercase tracking-widest">
            ZERO-TRUST ARCHITECTURE
          </p>
        </div>
      </div>
    </div>
  );
}
