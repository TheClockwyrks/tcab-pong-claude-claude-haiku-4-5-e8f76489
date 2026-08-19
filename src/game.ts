import { GameState, GameScreen, GameMode, PaddleSide, PaddleState, BallState, Snapshot, ControlledPaddle } from './types';
import { PhysicsEngine, CONSTANTS, movePaddle, stopPaddle, getBallSpeed } from './physics';
import { Renderer } from './renderer';
import { AudioManager } from './audio';
import { InputManager } from './input';
import { AIOpponent } from './ai';
import { SeededRandom } from './random';

export class Game {
  private state: GameState;
  private physics: PhysicsEngine;
  private renderer: Renderer;
  private audio: AudioManager;
  private input: InputManager;
  private ai: AIOpponent;
  private menuSelection: number = 0;
  private matchOverSelection: number = 0;
  private autoStep: boolean = true;
  private controlledPaddles: { left: boolean; right: boolean } = { left: false, right: false };
  private ballTrailTracking: boolean = false;
  private lastPressedKeys = new Set<string>();
  private pausePressed: boolean = false;
  private lastMenuAction: number = 0;
  private accumulatedTime: number = 0;
  private lastFrameTime: number = 0;

  constructor(container: HTMLElement) {
    this.state = this.createInitialState();
    this.physics = new PhysicsEngine();
    this.renderer = new Renderer(container);
    this.audio = new AudioManager();
    this.input = new InputManager();
    this.ai = new AIOpponent();

    this.setupInputHandlers();
  }

  private createInitialState(): GameState {
    return {
      screen: 'title',
      mode: 'solo',
      score: { p1: 0, p2: 0 },
      winner: null,
      muted: false,
      paddles: {
        left: { cy: 360, vy: 0 },
        right: { cy: 360, vy: 0 },
      },
      ball: {
        x: CONSTANTS.FIELD_WIDTH / 2,
        y: CONSTANTS.FIELD_HEIGHT / 2,
        vx: 0,
        vy: 0,
        spin: 0,
        held: true,
      },
      simTime: 0,
    };
  }

  private setupInputHandlers() {
    // These are handled in the update loop
  }

  async init() {
    await this.audio.init();
  }

  private handleMenuUp() {
    this.menuSelection = (this.menuSelection - 1 + 3) % 3;
  }

  private handleMenuDown() {
    this.menuSelection = (this.menuSelection + 1) % 3;
  }

  private handleConfirm() {
    if (this.menuSelection === 0) {
      this.startMatch('solo');
    } else if (this.menuSelection === 1) {
      this.startMatch('versus');
    } else {
      this.state.screen = 'howto';
    }
  }

  private handleBack() {
    this.state.screen = 'title';
  }

  private handleMute() {
    this.audio.toggleMute();
    this.state.muted = this.audio.getMuted();
  }

  private pauseGame() {
    if (this.state.screen === 'playing' || this.state.screen === 'countdown') {
      this.state.screen = 'paused';
    }
  }

  private resumeGame() {
    this.state.screen = 'playing';
  }

  private goToMenu() {
    this.state.screen = 'title';
    this.menuSelection = 0;
  }

  private handleMatchOverUp() {
    this.matchOverSelection = (this.matchOverSelection - 1 + 2) % 2;
  }

  private handleMatchOverDown() {
    this.matchOverSelection = (this.matchOverSelection + 1) % 2;
  }

  private handleMatchOverConfirm() {
    if (this.matchOverSelection === 0) {
      this.startMatch(this.state.mode);
    } else {
      this.state.screen = 'title';
      this.menuSelection = 0;
    }
  }

  startMatch(mode: GameMode) {
    this.state.mode = mode;
    this.state.screen = 'countdown';
    this.state.score = { p1: 0, p2: 0 };
    this.state.winner = null;
    this.state.paddles.left.cy = CONSTANTS.FIELD_HEIGHT / 2;
    this.state.paddles.right.cy = CONSTANTS.FIELD_HEIGHT / 2;
    this.state.paddles.left.vy = 0;
    this.state.paddles.right.vy = 0;
    this.ai.reset();
    this.controlledPaddles = { left: false, right: false };
    this.menuSelection = 0;
    this.physics.startCountdown();
    this.physics.serve(this.state, 'left');
  }

  private handleInputOnce(key: string, handler: () => void) {
    if (this.input.isKeyPressed(key) && !this.lastPressedKeys.has(key)) {
      this.lastPressedKeys.add(key);
      handler();
    } else if (!this.input.isKeyPressed(key)) {
      this.lastPressedKeys.delete(key);
    }
  }

  private async updateGame() {
    const wasCountdown = this.state.ball.held;

    // Debug overlay toggle
    this.handleInputOnce('Backquote', () => this.renderer.toggleDebugOverlay());

    // Mute toggle
    this.handleInputOnce('KeyM', () => this.handleMute());

    // Menu input (on title screen)
    if (this.state.screen === 'title') {
      this.handleInputOnce('ArrowUp', () => this.handleMenuUp());
      this.handleInputOnce('KeyW', () => this.handleMenuUp());
      this.handleInputOnce('ArrowDown', () => this.handleMenuDown());
      this.handleInputOnce('KeyS', () => this.handleMenuDown());
      this.handleInputOnce('Enter', () => this.handleConfirm());
      this.handleInputOnce('Space', () => this.handleConfirm());
    } else if (this.state.screen === 'howto') {
      // Any key press returns to menu on how to play screen
      this.handleInputOnce('Enter', () => this.handleBack());
      this.handleInputOnce('Space', () => this.handleBack());
      this.handleInputOnce('Escape', () => this.handleBack());
    } else if (this.state.screen === 'matchover') {
      this.handleInputOnce('ArrowUp', () => this.handleMatchOverUp());
      this.handleInputOnce('KeyW', () => this.handleMatchOverUp());
      this.handleInputOnce('ArrowDown', () => this.handleMatchOverDown());
      this.handleInputOnce('KeyS', () => this.handleMatchOverDown());
      this.handleInputOnce('Enter', () => this.handleMatchOverConfirm());
      this.handleInputOnce('Space', () => this.handleMatchOverConfirm());
    }

    // Handle paddle movement from input
    if (this.state.screen === 'playing') {
      if (!this.controlledPaddles.left) {
        if (this.input.isKeyPressed('KeyW') || this.input.isKeyPressed('ArrowUp')) {
          movePaddle(this.state.paddles.left, -1);
        } else if (this.input.isKeyPressed('KeyS') || this.input.isKeyPressed('ArrowDown')) {
          movePaddle(this.state.paddles.left, 1);
        } else {
          stopPaddle(this.state.paddles.left);
        }
      }

      if (this.state.mode === 'versus' && !this.controlledPaddles.right) {
        if (this.input.isKeyPressed('ArrowUp')) {
          movePaddle(this.state.paddles.right, -1);
        } else if (this.input.isKeyPressed('ArrowDown')) {
          movePaddle(this.state.paddles.right, 1);
        } else {
          stopPaddle(this.state.paddles.right);
        }
      } else if (this.state.mode === 'solo' && !this.controlledPaddles.right) {
        this.ai.update(this.state);
      }

      // Handle pause
      this.handleInputOnce('KeyP', () => this.pauseGame());
      this.handleInputOnce('Escape', () => this.pauseGame());
    }

    // Handle pause menu actions
    if (this.state.screen === 'paused') {
      this.handleInputOnce('KeyP', () => this.resumeGame());
      this.handleInputOnce('Escape', () => this.resumeGame());
      this.handleInputOnce('KeyR', () => this.startMatch(this.state.mode));
      this.handleInputOnce('KeyQ', () => this.goToMenu());
    }

    // Physics step for countdown
    if (this.state.screen === 'countdown') {
      this.physics.updateCountdown(CONSTANTS.TIMESTEP);
      if (!this.physics.isCountingDown()) {
        this.state.screen = 'playing';
        this.state.ball.held = false;
      }
    }

    // Physics step
    if (this.state.screen === 'playing' || this.state.screen === 'countdown') {
      this.physics.step(this.state);
      this.renderer.updateBallTrail(this.state);

      // Check for scoring
      if (this.state.ball.x < 0) {
        this.state.score.p2++;
        await this.audio.playScore();
        this.checkMatchOver();
        if (!this.state.winner) {
          this.physics.startCountdown();
          this.physics.serve(this.state, 'left');
          this.state.screen = 'countdown';
        }
      } else if (this.state.ball.x > CONSTANTS.FIELD_WIDTH) {
        this.state.score.p1++;
        await this.audio.playScore();
        this.checkMatchOver();
        if (!this.state.winner) {
          this.physics.startCountdown();
          this.physics.serve(this.state, 'right');
          this.state.screen = 'countdown';
        }
      }
    }
  }

  private checkMatchOver() {
    const p1Wins = this.state.score.p1 >= 11;
    const p2Wins = this.state.score.p2 >= 11;
    const diff = Math.abs(this.state.score.p1 - this.state.score.p2);

    if ((p1Wins || p2Wins) && diff >= 2) {
      this.state.winner = this.state.score.p1 > this.state.score.p2 ? 'left' : 'right';
      this.state.screen = 'matchover';
    }
  }

  // Debug API methods
  reset(options?: { seed?: number }) {
    if (options?.seed !== undefined) {
      this.physics.setSeed(options.seed);
    }
    this.state = this.createInitialState();
    this.physics.reset();
    this.ai.reset();
    this.controlledPaddles = { left: false, right: false };
    this.autoStep = false;
  }

  step(ticks: number) {
    if (ticks < 0 || !Number.isInteger(ticks)) {
      throw new Error('step() requires non-negative integer ticks');
    }
    for (let i = 0; i < ticks; i++) {
      this.physics.step(this.state);
      this.renderer.updateBallTrail(this.state);
    }
    this.autoStep = false;
  }

  setAutoStep(enabled: boolean) {
    this.autoStep = enabled;
  }

  snapshot(): Snapshot {
    return {
      version: 1,
      screen: this.state.screen,
      mode: this.state.mode,
      score: this.state.score,
      winner: this.state.winner,
      muted: this.state.muted,
      paddles: this.state.paddles,
      ball: {
        ...this.state.ball,
        speed: getBallSpeed(this.state.ball),
      },
      simTime: this.state.simTime,
    };
  }

  startMatchAPI(mode: GameMode) {
    this.startMatch(mode);
    this.autoStep = false;
  }

  serve() {
    const towardPlayer = this.state.score.p1 > this.state.score.p2 ? 'left' : 'right';
    this.physics.serve(this.state, towardPlayer);
    this.state.ball.held = false;
    this.state.screen = 'playing';
  }

  setScore(p1: number, p2: number) {
    this.state.score.p1 = p1;
    this.state.score.p2 = p2;
  }

  setPaddle(side: PaddleSide, state: PaddleState) {
    const paddle = this.state.paddles[side];
    if (state.cy !== undefined) {
      paddle.cy = Math.max(CONSTANTS.PADDLE_MIN_Y, Math.min(CONSTANTS.PADDLE_MAX_Y, state.cy));
    }
    if (state.vy !== undefined) {
      paddle.vy = state.vy;
    }
    this.controlledPaddles[side] = true;
  }

  setBall(index: number, state: BallState) {
    if (index !== 0) throw new Error('Only ball 0 exists');
    if (state.x !== undefined) this.state.ball.x = state.x;
    if (state.y !== undefined) this.state.ball.y = state.y;
    if (state.vx !== undefined) this.state.ball.vx = state.vx;
    if (state.vy !== undefined) this.state.ball.vy = state.vy;
    if (state.spin !== undefined) this.state.ball.spin = state.spin;
    this.state.ball.held = false;
  }

  setAiControl(enabled: boolean) {
    this.controlledPaddles.right = !enabled;
  }

  keyDown(code: string) {
    this.input.keyDown(code);
  }

  keyUp(code: string) {
    this.input.keyUp(code);
  }

  press(code: string) {
    this.input.press(code);
  }

  start() {
    const FIXED_TIMESTEP = 1 / 120;
    let lastTime = performance.now() / 1000;

    const gameLoop = async () => {
      const now = performance.now() / 1000;
      const deltaTime = Math.min(now - lastTime, 0.033); // Cap at ~30fps to prevent spiral
      lastTime = now;

      if (this.autoStep) {
        this.accumulatedTime += deltaTime;
        while (this.accumulatedTime >= FIXED_TIMESTEP) {
          await this.updateGame();
          this.accumulatedTime -= FIXED_TIMESTEP;
        }
      }

      // Update renderer UI state
      this.renderer.setTitleMenuSelection(this.menuSelection);
      this.renderer.setMatchOverSelection(this.matchOverSelection);

      // Always render
      this.renderer.render(this.state);
      requestAnimationFrame(gameLoop);
    };
    gameLoop();
  }
}
