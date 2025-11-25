export interface DataPoint {
  id: number;
  x: number;
  y: number;
  label: 0 | 1; // Binary classification
  isNoise: boolean; 
}

export interface FoldResult {
  foldIndex: number;
  accuracy: number;
  trainAccuracy: number; // Add train accuracy to compare with test
  loss: number;
  trainSize: number;
  testSize: number;
}

export enum GameState {
  IDLE = 'IDLE',
  GENERATING_DATA = 'GENERATING_DATA',
  PLAYER_TURN = 'PLAYER_TURN', // User is adjusting the line
  SHOWING_RESULT = 'SHOWING_RESULT', // Result of the fold is shown
  FINISHED = 'FINISHED'
}

export interface SimulationConfig {
  k: number;
  totalPoints: number;
  noiseLevel: number;
}

export interface LinearModel {
  angle: number; // in degrees
  offset: number; // shift from center
}