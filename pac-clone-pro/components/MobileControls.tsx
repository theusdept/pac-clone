import React from 'react';
import { Direction } from '../types';

interface MobileControlsProps {
  onDirectionChange: (dir: Direction) => void;
}

const MobileControls: React.FC<MobileControlsProps> = ({ onDirectionChange }) => {
  const btnClass = "w-20 h-20 bg-zinc-900/80 border border-blue-900/50 rounded-2xl flex items-center justify-center active:bg-blue-600/20 active:border-blue-400 active:shadow-[0_0_15px_rgba(33,33,255,0.4)] transition-all text-blue-500/50 active:text-blue-400 hover:text-blue-400/80 group";
  
  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <button 
        className={btnClass} 
        onPointerDown={(e) => { e.preventDefault(); onDirectionChange(Direction.UP); }}
      >
        <svg className="w-10 h-10 group-active:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
        </svg>
      </button>
      <div className="flex gap-6">
        <button 
          className={btnClass} 
          onPointerDown={(e) => { e.preventDefault(); onDirectionChange(Direction.LEFT); }}
        >
          <svg className="w-10 h-10 group-active:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="w-20 h-20 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-blue-500/20 animate-pulse"></div>
        </div>
        <button 
          className={btnClass} 
          onPointerDown={(e) => { e.preventDefault(); onDirectionChange(Direction.RIGHT); }}
        >
          <svg className="w-10 h-10 group-active:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
      <button 
        className={btnClass} 
        onPointerDown={(e) => { e.preventDefault(); onDirectionChange(Direction.DOWN); }}
      >
        <svg className="w-10 h-10 group-active:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
    </div>
  );
};

export default MobileControls;