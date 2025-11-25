import React from 'react';
import { DataPoint } from '../types';

interface Props {
  k: number;
  currentFold: number | null;
  chunks: DataPoint[][];
}

const FoldVisualizer: React.FC<Props> = ({ k, currentFold, chunks }) => {
  return (
    <div className="flex flex-col gap-2 w-full h-full justify-center">
      <div className="flex justify-between text-xs font-bold text-slate-400 px-1 mb-2">
        <span className="uppercase tracking-widest">Tiến độ K-Fold</span>
      </div>
      
      <div className="flex w-full h-10 gap-2">
        {Array.from({ length: k }).map((_, idx) => {
          const isTest = currentFold === idx;
          const isDone = currentFold !== null && idx < currentFold;
          
          let bgColor = "bg-slate-800 border-slate-700";
          let label = `${idx + 1}`;
          let borderClass = "";

          if (isTest) {
            bgColor = "bg-amber-500/20 text-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]";
            borderClass = "border-amber-500 border-2";
          } else if (isDone) {
            bgColor = "bg-emerald-500/20 text-emerald-500";
             borderClass = "border-emerald-500/50";
          }

          return (
            <div
              key={idx}
              className={`relative flex-1 rounded transition-all duration-300 flex items-center justify-center border ${bgColor} ${borderClass}`}
            >
              <span className="font-mono font-bold text-sm">{label}</span>
              {isTest && (
                  <div className="absolute -top-2 w-2 h-2 bg-amber-500 rounded-full animate-ping"></div>
              )}
            </div>
          );
        })}
      </div>
      
      <div className="mt-3 text-[10px] text-slate-500 flex justify-between">
          <span>Mỗi ô vuông là một lần thử nghiệm độc lập</span>
          <span>Fold hiện tại dùng làm tập Test (Ẩn)</span>
      </div>
    </div>
  );
};

export default FoldVisualizer;