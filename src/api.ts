import { Game } from './game';
import { GameMode, PaddleSide, PaddleState, BallState, Snapshot } from './types';

export interface CaromAPI {
  version: number;
  reset(options?: { seed?: number }): void;
  step(ticks: number): void;
  setAutoStep(enabled: boolean): void;
  snapshot(): Snapshot;
  startMatch(mode: GameMode): void;
  serve(): void;
  setScore(p1: number, p2: number): void;
  setPaddle(side: PaddleSide, state: PaddleState): void;
  setBall(index: number, state: BallState): void;
  setAiControl(enabled: boolean): void;
  keyDown(code: string): void;
  keyUp(code: string): void;
  press(code: string): void;
}

export function createAPI(game: Game): CaromAPI {
  return {
    version: 1,
    reset: (options) => game.reset(options),
    step: (ticks) => game.step(ticks),
    setAutoStep: (enabled) => game.setAutoStep(enabled),
    snapshot: () => game.snapshot(),
    startMatch: (mode) => game.startMatchAPI(mode),
    serve: () => game.serve(),
    setScore: (p1, p2) => game.setScore(p1, p2),
    setPaddle: (side, state) => game.setPaddle(side, state),
    setBall: (index, state) => game.setBall(index, state),
    setAiControl: (enabled) => game.setAiControl(enabled),
    keyDown: (code) => game.keyDown(code),
    keyUp: (code) => game.keyUp(code),
    press: (code) => game.press(code),
  };
}

declare global {
  interface Window {
    __carom?: CaromAPI;
  }
}

export function installAPI(game: Game) {
  window.__carom = createAPI(game);
}
