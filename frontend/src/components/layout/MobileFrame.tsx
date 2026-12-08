import React from 'react';

interface MobileFrameProps {
  children: React.ReactNode;
}

export const MobileFrame: React.FC<MobileFrameProps> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#070709] flex flex-col items-center justify-start md:py-6 md:px-4">
      {/* Glow effect at top */}
      <div className="ambient-glow" />

      {/* Frame Container */}
      <div className="relative w-full md:max-w-[430px] min-h-screen md:min-h-[890px] md:max-h-[920px] bg-[#0B0B0D] md:rounded-[50px] md:border-[10px] md:border-[#232328] shadow-[0_0_60px_rgba(0,0,0,0.9),0_20px_50px_rgba(255,106,43,0.1)] flex flex-col overflow-hidden">
        {/* Dynamic Island on Desktop Bezel */}
        <div className="hidden md:flex justify-center pt-3 pb-1 z-50 pointer-events-none select-none">
          <div className="w-28 h-6 bg-black rounded-full flex items-center justify-between px-3 border border-white/5">
            <div className="w-2.5 h-2.5 rounded-full bg-[#111115] border border-white/10" />
            <div className="w-2 h-2 rounded-full bg-emerald-500/80 animate-pulse" />
          </div>
        </div>

        {/* Content Viewport */}
        <div className="flex-1 flex flex-col overflow-y-auto overflow-x-hidden relative pb-24">
          {children}
        </div>

        {/* Home indicator bar (iPhone style) on desktop */}
        <div className="hidden md:flex justify-center pb-2 pt-1 pointer-events-none select-none bg-[#0B0B0D]">
          <div className="w-32 h-1 bg-white/20 rounded-full" />
        </div>
      </div>
    </div>
  );
};
