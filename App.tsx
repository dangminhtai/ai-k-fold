import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Play, RotateCcw, Brain, CheckCircle, Database, ChevronRight, BarChart3, Info, Sword, Eye, EyeOff, Target } from 'lucide-react';
import { DataPoint, GameState, FoldResult, LinearModel } from './types';
import DataScatterPlot from './components/DataScatterPlot';
import FoldVisualizer from './components/FoldVisualizer';
import AccuracyChart from './components/AccuracyChart';
import { analyzeResults } from './services/geminiService';

// Constants
const TOTAL_POINTS = 150;

function App() {
  const [k, setK] = useState<number>(5);
  const [noiseLevel, setNoiseLevel] = useState<number>(20); // 0 to 50
  const [dataPoints, setDataPoints] = useState<DataPoint[]>([]);
  const [gameState, setGameState] = useState<GameState>(GameState.IDLE);
  const [chunks, setChunks] = useState<DataPoint[][]>([]);
  const [currentFold, setCurrentFold] = useState<number | null>(null);
  const [results, setResults] = useState<FoldResult[]>([]);
  const [aiAnalysis, setAiAnalysis] = useState<string>("");
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  
  // User Model State
  const [userModel, setUserModel] = useState<LinearModel>({ angle: 135, offset: 0 });

  // Generate Data with Noise
  const generateData = useCallback(() => {
    setGameState(GameState.GENERATING_DATA);
    const points: DataPoint[] = [];
    
    // Create two clusters slightly mixed based on noiseLevel
    const separation = 40 - (noiseLevel * 0.5); // Higher noise = closer centers
    
    // Cluster A (Label 0)
    for (let i = 0; i < TOTAL_POINTS / 2; i++) {
      points.push({
        id: i,
        x: Math.max(5, Math.min(95, (50 - separation/2) + (Math.random() - 0.5) * (30 + noiseLevel))),
        y: Math.max(5, Math.min(95, (50 - separation/2) + (Math.random() - 0.5) * (30 + noiseLevel))),
        label: 0,
        isNoise: false
      });
    }
    
    // Cluster B (Label 1)
    for (let i = 0; i < TOTAL_POINTS / 2; i++) {
      points.push({
        id: i + TOTAL_POINTS / 2,
        x: Math.max(5, Math.min(95, (50 + separation/2) + (Math.random() - 0.5) * (30 + noiseLevel))),
        y: Math.max(5, Math.min(95, (50 + separation/2) + (Math.random() - 0.5) * (30 + noiseLevel))),
        label: 1,
        isNoise: false
      });
    }

    // Shuffle data
    const shuffled = points.sort(() => Math.random() - 0.5);
    setDataPoints(shuffled);
    setResults([]);
    setCurrentFold(null);
    setAiAnalysis("");
    
    setTimeout(() => {
        startFold(0, shuffled, k);
    }, 600);
  }, [k, noiseLevel]);

  // Recalculate chunks helper
  const getChunks = (data: DataPoint[], kVal: number) => {
    const chunkSize = Math.ceil(data.length / kVal);
    const newChunks: DataPoint[][] = [];
    for (let i = 0; i < kVal; i++) {
      const start = i * chunkSize;
      const end = start + chunkSize;
      newChunks.push(data.slice(start, end));
    }
    return newChunks;
  };

  // Start a specific fold
  const startFold = (foldIndex: number, currentData: DataPoint[], currentK: number) => {
      const currentChunks = getChunks(currentData, currentK);
      setChunks(currentChunks);
      setCurrentFold(foldIndex);
      setGameState(GameState.PLAYER_TURN);
      // Reset model to a neutral position for the user to start
      setUserModel({ angle: 90, offset: 0 });
  };

  // User submits their model line
  const handleCommitModel = () => {
      if (currentFold === null) return;
      
      const testSet = chunks[currentFold];
      const trainSet = chunks.filter((_, idx) => idx !== currentFold).flat();
      
      // Calculate prediction logic
      // Transform line equation to Ax + By + C > 0
      // Normal vector (nx, ny) from angle
      const rad = (userModel.angle * Math.PI) / 180;
      const nx = Math.cos(rad);
      const ny = Math.sin(rad);
      
      // Center of coordinate system is (50, 50) roughly for rotation
      // Distance from center d = offset
      // Equation: (x - 50)*nx + (y - 50)*ny - offset > 0
      
      const predict = (p: DataPoint) => {
          const val = (p.x - 50) * nx + (p.y - 50) * ny - userModel.offset;
          return val > 0 ? 1 : 0;
      };

      // Calculate Test Accuracy
      let correctTest = 0;
      testSet.forEach(p => {
          if (predict(p) === p.label) correctTest++;
      });
      const testAccuracy = correctTest / testSet.length;

      // Calculate Train Accuracy (for feedback)
      let correctTrain = 0;
      trainSet.forEach(p => {
          if (predict(p) === p.label) correctTrain++;
      });
      const trainAccuracy = correctTrain / trainSet.length;

      const newResult: FoldResult = {
        foldIndex: currentFold,
        accuracy: testAccuracy,
        trainAccuracy: trainAccuracy,
        loss: 1 - testAccuracy,
        trainSize: trainSet.length,
        testSize: testSet.length
    };

    setResults(prev => [...prev, newResult]);
    setGameState(GameState.SHOWING_RESULT);
  };

  const handleNextFold = () => {
      if (currentFold === null) return;
      const nextFold = currentFold + 1;
      if (nextFold < k) {
          startFold(nextFold, dataPoints, k);
      } else {
          setGameState(GameState.FINISHED);
          setCurrentFold(null);
      }
  };

  const handleAIAnalysis = async () => {
      setIsAnalyzing(true);
      const text = await analyzeResults(results, k);
      setAiAnalysis(text);
      setIsAnalyzing(false);
  };

  // Calculate scores
  const score = useMemo(() => {
      if (results.length === 0) return 0;
      const avgAcc = results.reduce((acc, r) => acc + r.accuracy, 0) / results.length;
      return Math.round(avgAcc * 10000);
  }, [results]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center pb-12 font-inter">
      {/* Header */}
      <header className="w-full bg-slate-900/80 backdrop-blur border-b border-slate-800 py-4 px-6 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-lg shadow-indigo-500/20">
                    <Sword size={24} className="text-white" />
                </div>
                <div>
                    <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                        K-Fold: Kẻ Vạch Phân Chia
                    </h1>
                    <p className="text-xs text-slate-400">Game mô phỏng Machine Learning</p>
                </div>
            </div>
            
            <div className="flex items-center gap-6">
                <div className="flex flex-col items-end">
                    <span className="text-[10px] uppercase tracking-wider text-slate-500">Điểm số</span>
                    <span className="text-xl font-mono font-bold text-amber-400">{score.toLocaleString()}</span>
                </div>
            </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Game Controls (4 cols) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
            
            {/* Setup Panel */}
            <div className="bg-slate-900 rounded-xl p-5 border border-slate-800 shadow-xl">
                <div className="flex justify-between items-center mb-4">
                     <h2 className="text-sm font-bold text-slate-300 flex items-center gap-2">
                        <Target size={16} className="text-indigo-500" /> Cấu hình màn chơi
                    </h2>
                    {gameState !== GameState.IDLE && gameState !== GameState.FINISHED && (
                        <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold border border-indigo-500/30">
                            GAME ĐANG CHẠY
                        </span>
                    )}
                </div>
               
                <div className="space-y-5">
                    {/* Noise Control */}
                    <div className={results.length > 0 ? "opacity-50 pointer-events-none" : ""}>
                        <div className="flex justify-between mb-2">
                            <label className="text-xs text-slate-400">Độ khó (Nhiễu dữ liệu)</label>
                            <span className="text-xs font-mono font-bold text-red-400">{noiseLevel}%</span>
                        </div>
                        <input 
                            type="range" min="0" max="60" 
                            value={noiseLevel} 
                            onChange={(e) => setNoiseLevel(Number(e.target.value))}
                            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-red-500"
                        />
                    </div>

                    {/* K Control */}
                    <div className={results.length > 0 ? "opacity-50 pointer-events-none" : ""}>
                        <div className="flex justify-between mb-2">
                            <label className="text-xs text-slate-400">Số vòng chơi (K-Fold)</label>
                            <span className="text-xs font-mono font-bold text-blue-400">{k}</span>
                        </div>
                        <input 
                            type="range" min="3" max="10" 
                            value={k} 
                            onChange={(e) => setK(Number(e.target.value))}
                            className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                        />
                    </div>

                    <div className="grid grid-cols-1">
                        {(gameState === GameState.IDLE || gameState === GameState.FINISHED) ? (
                            <button 
                                onClick={generateData}
                                className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg transition-all text-sm font-bold shadow-lg shadow-indigo-900/30 active:scale-95"
                            >
                                <Play size={18} /> {gameState === GameState.FINISHED ? 'Chơi màn mới' : 'Bắt đầu Game'}
                            </button>
                        ) : (
                            <button 
                                onClick={() => { setResults([]); setGameState(GameState.IDLE); setCurrentFold(null); }}
                                className="flex items-center justify-center gap-2 border border-slate-700 hover:bg-slate-800 text-slate-400 py-2 rounded-lg transition-all text-xs font-medium"
                            >
                                <RotateCcw size={14} /> Hủy ván này
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* ACTION PANEL (The "Gamepad") */}
            <div className={`bg-slate-800 rounded-xl p-5 border-2 transition-all duration-300 ${gameState === GameState.PLAYER_TURN ? 'border-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.2)]' : 'border-slate-700 opacity-80'}`}>
                <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                    {gameState === GameState.PLAYER_TURN ? (
                        <>
                            <span className="animate-pulse w-2 h-2 bg-amber-500 rounded-full"></span>
                            Lượt của bạn: Kẻ vạch phân chia!
                        </>
                    ) : (
                        <span className="text-slate-400">Điều khiển (Chờ lượt...)</span>
                    )}
                </h3>

                <div className={`space-y-6 ${gameState !== GameState.PLAYER_TURN ? 'pointer-events-none grayscale opacity-50' : ''}`}>
                    {/* Angle Control */}
                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Góc quay</label>
                            <span className="text-xs font-mono text-amber-400">{userModel.angle}°</span>
                        </div>
                        <input 
                            type="range" min="0" max="180" 
                            value={userModel.angle}
                            onChange={(e) => setUserModel(prev => ({...prev, angle: Number(e.target.value)}))}
                            className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-amber-500"
                        />
                    </div>

                    {/* Offset Control */}
                    <div>
                        <div className="flex justify-between mb-1">
                            <label className="text-[10px] uppercase text-slate-400 font-bold tracking-wider">Vị trí</label>
                            <span className="text-xs font-mono text-amber-400">{userModel.offset}</span>
                        </div>
                        <input 
                            type="range" min="-60" max="60" 
                            value={userModel.offset}
                            onChange={(e) => setUserModel(prev => ({...prev, offset: Number(e.target.value)}))}
                            className="w-full h-3 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-amber-500"
                        />
                    </div>

                    <button
                        onClick={handleCommitModel}
                        className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-bold rounded-lg shadow-lg shadow-orange-900/40 active:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                    >
                        <Target size={18} /> CHỐT KẾT QUẢ
                    </button>
                </div>

                {gameState === GameState.SHOWING_RESULT && (
                    <div className="mt-4 pt-4 border-t border-slate-700 animate-in fade-in slide-in-from-top-2">
                        <div className="text-center mb-3">
                             <span className="text-xs text-slate-400">Kết quả vòng này</span>
                             <div className="text-2xl font-bold text-white">
                                 {(results[results.length-1].accuracy * 100).toFixed(1)}%
                             </div>
                             <div className="text-[10px] text-slate-500 mt-1">
                                 (Trên tập Train bạn đạt {(results[results.length-1].trainAccuracy * 100).toFixed(1)}%)
                             </div>
                             {Math.abs(results[results.length-1].accuracy - results[results.length-1].trainAccuracy) > 0.15 && (
                                 <div className="text-[10px] text-red-400 mt-1 font-bold">
                                     Cảnh báo: Overfitting nặng!
                                 </div>
                             )}
                        </div>
                        <button
                            onClick={handleNextFold}
                            className="w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2"
                        >
                            Vòng tiếp theo <ChevronRight size={16} />
                        </button>
                    </div>
                )}
            </div>
        </div>

        {/* Right Column: Visualization (8 cols) */}
        <div className="lg:col-span-8 flex flex-col gap-6">
            
            {/* Main Game Arena */}
            <div className="relative bg-slate-900 rounded-xl border border-slate-800 shadow-2xl overflow-hidden group">
                {/* Status Bar Overlay */}
                <div className="absolute top-4 left-4 z-10 flex gap-2">
                     <div className={`px-3 py-1 rounded-full backdrop-blur-md border text-xs font-bold flex items-center gap-2 shadow-lg
                        ${gameState === GameState.PLAYER_TURN ? 'bg-amber-500/10 border-amber-500/50 text-amber-400' : 'bg-slate-800/80 border-slate-700 text-slate-400'}
                     `}>
                        {gameState === GameState.PLAYER_TURN ? <EyeOff size={14} /> : <Eye size={14} />}
                        {gameState === GameState.PLAYER_TURN ? 'Tập Test đang ẩn (Fog of War)' : 'Đã hiện tập Test'}
                     </div>
                </div>

                <DataScatterPlot 
                    data={dataPoints} 
                    currentFoldIndex={currentFold} 
                    folds={chunks} 
                    userModel={userModel}
                    showTestSet={gameState === GameState.SHOWING_RESULT || gameState === GameState.FINISHED}
                />
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 shadow-lg">
                    <FoldVisualizer k={k} currentFold={currentFold} chunks={chunks} />
                </div>
                
                <AccuracyChart results={results} k={k} />
            </div>

             {/* AI Analysis Section */}
             {gameState === GameState.FINISHED && (
                 <div className="bg-gradient-to-br from-indigo-900/50 to-slate-900 rounded-xl p-6 border border-indigo-500/30 shadow-2xl relative overflow-hidden animate-in fade-in duration-700">
                    <div className="relative z-10">
                        <div className="flex justify-between items-start mb-4">
                            <h2 className="text-lg font-bold text-indigo-100 flex items-center gap-2">
                                <Brain className="text-indigo-400" /> Đánh giá năng lực người chơi
                            </h2>
                            {!aiAnalysis && !isAnalyzing && (
                                <button 
                                    onClick={handleAIAnalysis}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-indigo-900/50"
                                >
                                    AI chấm điểm chiến thuật
                                </button>
                            )}
                        </div>

                        {isAnalyzing && (
                            <div className="flex items-center gap-3 text-indigo-300 py-4 animate-pulse">
                                <Brain className="animate-bounce" size={20} />
                                <span className="text-sm">Gemini đang xem lại cách bạn kẻ vạch...</span>
                            </div>
                        )}

                        {aiAnalysis && (
                            <div className="bg-indigo-950/50 rounded-lg p-4 border border-indigo-500/20 text-sm text-indigo-100 leading-relaxed shadow-inner">
                                <div className="markdown-prose space-y-2 whitespace-pre-line">
                                    {aiAnalysis}
                                </div>
                            </div>
                        )}
                    </div>
                 </div>
            )}
        </div>

      </main>
    </div>
  );
}

export default App;