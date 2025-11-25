import React from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, Tooltip, Cell, ReferenceLine, ReferenceArea } from 'recharts';
import { DataPoint, LinearModel } from '../types';

interface Props {
  data: DataPoint[];
  currentFoldIndex: number | null;
  folds: DataPoint[][];
  userModel: LinearModel;
  showTestSet: boolean;
}

const DataScatterPlot: React.FC<Props> = ({ data, currentFoldIndex, folds, userModel, showTestSet }) => {
  
  // Logic to determine point visibility and color
  const getPointStyle = (entry: any) => {
    // Determine fold ownership
    let pointFoldIndex = -1;
    for(let i=0; i<folds.length; i++) {
        if(folds[i].some(p => p.id === entry.id)) {
            pointFoldIndex = i;
            break;
        }
    }

    const isTestSet = pointFoldIndex === currentFoldIndex;
    
    // Default Training Colors
    let fill = entry.label === 0 ? '#ef4444' : '#3b82f6'; // Red vs Blue
    let opacity = 0.8;
    let r = 4;

    // Logic for Test Set (The "Fog of War")
    if (isTestSet && currentFoldIndex !== null) {
        if (!showTestSet) {
            // HIDDEN!
            return { fill: 'transparent', opacity: 0, r: 0 };
        } else {
            // REVEALED!
            fill = entry.label === 0 ? '#b91c1c' : '#1d4ed8'; // Darker/Intense version
            opacity = 1;
            r = 6; // Bigger
        }
    } else {
        // Training Data - Dim slightly if result is showing to highlight test data
        if (showTestSet && currentFoldIndex !== null) {
            opacity = 0.3;
        }
    }

    return { fill, opacity, r };
  };

  // Calculate Line Coordinates for Drawing
  // Equation: (x - 50)*nx + (y - 50)*ny - offset = 0
  // y = [offset - (x-50)*nx]/ny + 50
  // Fix: Explicitly define return type as a tuple of two points to satisfy Recharts ReferenceLine segment prop type
  const getLinePoints = (): [{x: number, y: number}, {x: number, y: number}] => {
      const rad = (userModel.angle * Math.PI) / 180;
      const nx = Math.cos(rad);
      const ny = Math.sin(rad);
      
      // Avoid division by zero
      if (Math.abs(ny) < 0.001) {
          // Vertical line
          const x = 50 + userModel.offset / nx;
          return [{ x, y: 0 }, { x, y: 100 }];
      }

      const calcY = (x: number) => (userModel.offset - (x - 50) * nx) / ny + 50;

      return [
          { x: 0, y: calcY(0) },
          { x: 100, y: calcY(100) }
      ];
  };

  const linePoints = getLinePoints();

  return (
    <div className="h-[400px] w-full bg-slate-900 rounded-lg p-2 relative cursor-crosshair">
      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-30 pointer-events-none"></div>
      
      <ResponsiveContainer width="100%" height="100%">
        <ScatterChart margin={{ top: 10, right: 10, bottom: 10, left: 10 }}>
          <XAxis type="number" dataKey="x" name="x" hide domain={[0, 100]} />
          <YAxis type="number" dataKey="y" name="y" hide domain={[0, 100]} />
          
          {/* Grid for reference */}
          <ReferenceLine x={50} stroke="#1e293b" strokeDasharray="3 3" />
          <ReferenceLine y={50} stroke="#1e293b" strokeDasharray="3 3" />

          {/* User Decision Boundary */}
          <ReferenceLine 
            segment={linePoints} 
            stroke="#f59e0b" 
            strokeWidth={3} 
            strokeDasharray="10 5"
            isFront={true}
          />
          
          <Scatter name="Data Points" data={data} animationDuration={300}>
            {data.map((entry, index) => {
              const style = getPointStyle(entry);
              return <Cell key={`cell-${index}`} fill={style.fill} opacity={style.opacity} />;
            })}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
      
      {/* Legend Overlay */}
      <div className="absolute bottom-2 right-2 flex flex-col items-end gap-1 pointer-events-none">
          <div className="text-[10px] text-slate-500 font-mono">X: Feature 1 | Y: Feature 2</div>
      </div>
    </div>
  );
};

export default DataScatterPlot;