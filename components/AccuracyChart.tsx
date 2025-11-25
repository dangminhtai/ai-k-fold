import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, ReferenceLine } from 'recharts';
import { FoldResult } from '../types';

interface Props {
  results: FoldResult[];
  k: number;
}

const AccuracyChart: React.FC<Props> = ({ results, k }) => {
  const data = results.map(r => ({
    name: `Fold ${r.foldIndex + 1}`,
    accuracy: Math.round(r.accuracy * 100),
  }));

  const average = data.length > 0 
    ? Math.round(data.reduce((acc, curr) => acc + curr.accuracy, 0) / data.length)
    : 0;

  return (
    <div className="h-64 w-full bg-slate-800 rounded-lg p-4 border border-slate-700">
      <h3 className="text-center text-sm font-semibold text-slate-300 mb-4">Hiệu suất từng Fold (%)</h3>
      <ResponsiveContainer width="100%" height="85%">
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
          <YAxis stroke="#94a3b8" domain={[0, 100]} fontSize={12} />
          <Tooltip 
            contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f1f5f9' }}
            cursor={{fill: '#334155', opacity: 0.4}}
          />
          <Bar dataKey="accuracy" fill="#3b82f6" radius={[4, 4, 0, 0]} animationDuration={500} />
          {data.length > 0 && (
             <ReferenceLine y={average} label={{ position: 'right', value: `TB: ${average}%`, fill: '#10b981', fontSize: 10 }} stroke="#10b981" strokeDasharray="3 3" />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AccuracyChart;