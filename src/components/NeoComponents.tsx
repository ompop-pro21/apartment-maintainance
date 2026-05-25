import React from 'react';

// --- Polished Neo-Brutalist Design Tokens ---
export const BORDER = "border-[3px] border-black";
export const SHADOW = "shadow-[4px_4px_0px_0px_#000000]";
export const HOVER_SHADOW = "hover:shadow-[6px_6px_0px_0px_#000000] hover:-translate-y-0.5 hover:-translate-x-0.5 transition-all duration-200";
export const ACTIVE_SHADOW = "active:shadow-[0px_0px_0px_0px_#000000] active:translate-y-1 active:translate-x-1";

// --- Reusable Components ---
export const NeoCard = ({ children, className = "", headerTitle = null, headerIcon: HeaderIcon = null, headerColor = "bg-white", headerAction = null, noPadding = false }: any) => (
  <div className={`bg-white ${BORDER} ${SHADOW} rounded-xl overflow-hidden flex flex-col h-full ${className}`}>
    {headerTitle && (
      <div className={`${headerColor} border-b-[3px] border-black px-5 py-3 flex items-center justify-between`}>
        <h2 className="font-black text-lg uppercase tracking-tight flex items-center gap-2">
          {HeaderIcon && <HeaderIcon size={20} strokeWidth={2.5} />}
          {headerTitle}
        </h2>
        {headerAction && <div>{headerAction}</div>}
      </div>
    )}
    <div className={`flex-1 flex flex-col ${noPadding ? '' : 'p-5'}`}>
      {children}
    </div>
  </div>
);

export const NeoButton = ({ children, className = "", bgColor = "bg-white", textColor = "text-black", onClick, type = "button", disabled }: any) => (
  <button 
    type={type}
    onClick={onClick}
    disabled={disabled}
    className={`${BORDER} ${bgColor} ${textColor} font-black uppercase text-sm px-4 py-2.5 rounded-lg ${SHADOW} ${!disabled ? HOVER_SHADOW : ''} ${!disabled ? ACTIVE_SHADOW : ''} disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${className}`}
  >
    {children}
  </button>
);

export const NeoInput = ({ type = "text", placeholder, className = "", ...props }: any) => (
  <input 
    type={type} 
    placeholder={placeholder}
    className={`${BORDER} bg-white px-3 py-2.5 font-mono text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-black focus:bg-yellow-50 rounded-lg w-full ${className}`}
    {...props}
  />
);

export const NeoSelect = ({ children, className = "", ...props }: any) => (
  <select 
    className={`${BORDER} bg-white px-3 py-2.5 font-mono text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-black rounded-lg w-full appearance-none cursor-pointer ${className}`}
    {...props}
  >
    {children}
  </select>
);
