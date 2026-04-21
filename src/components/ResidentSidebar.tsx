'use client';

import { logoutAction } from '@/actions';
import { LogOut, LayoutDashboard, Receipt, Zap } from 'lucide-react';
import { useTransition } from 'react';
import { BORDER, HOVER_SHADOW, SHADOW, NeoButton } from './NeoComponents';

export default function ResidentSidebar({ active }: { active?: string }) {
  const [isPending, startTransition] = useTransition();

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, href: '#dashboard' },
    { name: 'History', icon: Receipt, href: '#history' },
  ];

  return (
    <aside className={`w-72 hidden md:flex flex-col ${BORDER} bg-white z-20 m-4 mr-0 rounded-xl overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] shrink-0`}>
      {/* Sidebar Header */}
      <div className="bg-[#FFD600] p-6 border-b-[3px] border-black relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="font-black text-4xl uppercase tracking-tighter leading-[0.9] flex items-start gap-2">
            <Zap size={32} className="fill-black shrink-0 mt-1" />
            <div>SOCIETY<br/>PORTAL</div>
          </h1>
          <div className="mt-4 inline-block bg-black text-white font-mono text-xs px-2 py-1 font-bold rounded">
            RESIDENT // NODE
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-3 overflow-y-auto bg-white">
        {navItems.map((item) => {
          const isActive = active === item.name;
          return (
            <a
              key={item.name}
              href={item.href}
              className={`w-full flex items-center gap-3 px-4 py-3 font-bold text-base rounded-lg transition-all ${BORDER} decoration-transparent
                ${isActive 
                  ? `bg-black text-white ${SHADOW} translate-x-1 translate-y-1` 
                  : `bg-white text-black hover:bg-gray-100 ${HOVER_SHADOW}`}`}
            >
              <item.icon size={20} className={isActive ? "text-white" : "text-black"} strokeWidth={isActive ? 3 : 2.5} />
              {item.name}
            </a>
          );
        })}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t-[3px] border-black bg-gray-50">
        <button 
          onClick={() => startTransition(() => logoutAction())}
          disabled={isPending}
          className={`${BORDER} bg-white text-red-600 font-black uppercase text-sm px-4 py-2.5 rounded-lg w-full flex items-center justify-center gap-2 hover:bg-red-50 disabled:opacity-50`}
        >
          <LogOut size={18} strokeWidth={3} />
          SIGN OUT
        </button>
      </div>
    </aside>
  );
}
