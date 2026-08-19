export type GameScreen = 'title' | 'howto' | 'countdown' | 'playing' | 'paused' | 'matchover';
export type GameMode = 'solo' | 'versus';
export type PaddleSide = 'left' | 'right';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Paddle {
  cy: number;
  vy: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  held: boolean;
}

export interface GameState {
  screen: GameScreen;
  mode: GameMode;
  score: { p1: number; p2: number };
  winner: PaddleSide | null;
  muted: boolean;
  paddles: { left: Paddle; right: Paddle };
  ball: Ball;
  simTime: number;
}

export interface Snapshot {
  version: number;
  screen: GameScreen;
  mode: GameMode;
  score: { p1: number; p2: number };
  winner: PaddleSide | null;
  muted: boolean;
  paddles: { left: Paddle; right: Paddle };
  ball: Ball & { speed: number };
  simTime: number;
}

export interface PaddleState {
  cy?: number;
  vy?: number;
}

export interface BallState {
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  spin?: number;
}

export type ControlledPaddle = 'left' | 'right' | null;
