import { Ball, Paddle, GameState } from './types';
import { SeededRandom } from './random';

const FIELD_WIDTH = 1280;
const FIELD_HEIGHT = 720;
const TIMESTEP = 1 / 120;

const PADDLE_LEFT_X = 48;
const PADDLE_RIGHT_X = 1216;
const PADDLE_WIDTH = 16;
const PADDLE_HEIGHT = 110;
const PADDLE_HALF_HEIGHT = PADDLE_HEIGHT / 2;
const PADDLE_MIN_Y = 55;
const PADDLE_MAX_Y = 665;
const PADDLE_SPEED = 720;
const AI_PADDLE_SPEED = 560;

const BALL_RADIUS = 11;
const SERVE_SPEED = 520;
const SPEED_MULTIPLIER = 1.04;
const SPEED_CAP = 980;

const OBSTACLE_A_X = 490;
const OBSTACLE_A_Y = 220;
const OBSTACLE_B_X = 790;
const OBSTACLE_B_Y = 500;
const OBSTACLE_HALF_WIDTH = 10;
const OBSTACLE_HALF_HEIGHT = 70;

const SPIN_ACCELERATION_FACTOR = 1;
const SPIN_DECAY_HALF_LIFE = 0.8;
const SPIN_MAX = 900;
const SPIN_PADDLE_MULT = 0.85;

export class PhysicsEngine {
  private random: SeededRandom;
  private countdownTimeRemaining: number = 0;
  private serveDirection: number = 0;

  constructor() {
    this.random = new SeededRandom(Date.now());
  }

  setSeed(seed: number) {
    this.random = new SeededRandom(seed);
  }

  reset() {
    this.countdownTimeRemaining = 0;
    this.serveDirection = 0;
  }

  startCountdown() {
    this.countdownTimeRemaining = 1.0;
  }

  getCountdownProgress(): number {
    return Math.max(0, this.countdownTimeRemaining);
  }

  getCountdownTicks(): number {
    return Math.ceil(this.countdownTimeRemaining * 120);
  }

  serve(state: GameState, towardPlayer: 'left' | 'right' = 'left') {
    const angle = (this.random.next() - 0.5) * (30 * Math.PI / 180);
    const speed = SERVE_SPEED;
    const dirMult = towardPlayer === 'left' ? -1 : 1;

    state.ball.x = FIELD_WIDTH / 2;
    state.ball.y = FIELD_HEIGHT / 2;
    state.ball.vx = dirMult * speed * Math.cos(angle);
    state.ball.vy = speed * Math.sin(angle);
    state.ball.spin = 0;
    state.ball.held = false;
    this.serveDirection = angle;
  }

  step(state: GameState) {
    // Update countdown
    if (this.countdownTimeRemaining > 0) {
      this.countdownTimeRemaining -= TIMESTEP;
      if (this.countdownTimeRemaining <= 0) {
        this.countdownTimeRemaining = 0;
        // Serve will be called by game logic
      }
      return;
    }

    if (state.ball.held) {
      return;
    }

    // Apply spin acceleration
    const speed = Math.hypot(state.ball.vx, state.ball.vy);
    if (speed > 0.1) {
      const spinAccel = Math.abs(state.ball.spin) * SPIN_ACCELERATION_FACTOR;
      const angle = Math.atan2(state.ball.vy, state.ball.vx);
      const perpAngle = angle + Math.sign(state.ball.spin) * Math.PI / 2;
      state.ball.vx += Math.cos(perpAngle) * spinAccel * TIMESTEP;
      state.ball.vy += Math.sin(perpAngle) * spinAccel * TIMESTEP;
    }

    // Decay spin
    state.ball.spin *= Math.pow(0.5, TIMESTEP / SPIN_DECAY_HALF_LIFE);

    // Move ball
    state.ball.x += state.ball.vx * TIMESTEP;
    state.ball.y += state.ball.vy * TIMESTEP;

    // Collision detection
    this.resolveCollisions(state);

    state.simTime += TIMESTEP;
  }

  private resolveCollisions(state: GameState) {
    // Wall collisions
    if (state.ball.y - BALL_RADIUS < 0) {
      state.ball.y = BALL_RADIUS;
      state.ball.vy = -state.ball.vy;
    } else if (state.ball.y + BALL_RADIUS > FIELD_HEIGHT) {
      state.ball.y = FIELD_HEIGHT - BALL_RADIUS;
      state.ball.vy = -state.ball.vy;
    }

    // Obstacle collisions
    this.resolveObstacleCollision(state, OBSTACLE_A_X, OBSTACLE_A_Y);
    this.resolveObstacleCollision(state, OBSTACLE_B_X, OBSTACLE_B_Y);

    // Paddle collisions
    if (!this.resolvePaddleCollision(state, 'left', state.paddles.left)) {
      this.resolvePaddleCollision(state, 'right', state.paddles.right);
    }
  }

  private resolveObstacleCollision(state: GameState, obsX: number, obsY: number) {
    const closestX = Math.max(obsX - OBSTACLE_HALF_WIDTH, Math.min(state.ball.x, obsX + OBSTACLE_HALF_WIDTH));
    const closestY = Math.max(obsY - OBSTACLE_HALF_HEIGHT, Math.min(state.ball.y, obsY + OBSTACLE_HALF_HEIGHT));
    const distX = state.ball.x - closestX;
    const distY = state.ball.y - closestY;
    const dist = Math.hypot(distX, distY);

    if (dist < BALL_RADIUS) {
      const overlap = BALL_RADIUS - dist;
      if (Math.abs(distX) > Math.abs(distY)) {
        state.ball.vx = -state.ball.vx;
        state.ball.x += Math.sign(distX) * overlap;
      } else {
        state.ball.vy = -state.ball.vy;
        state.ball.y += Math.sign(distY) * overlap;
      }
    }
  }

  private resolvePaddleCollision(state: GameState, side: 'left' | 'right', paddle: Paddle): boolean {
    const paddleX = side === 'left' ? PADDLE_LEFT_X : PADDLE_RIGHT_X;
    const closestY = Math.max(paddle.cy - PADDLE_HALF_HEIGHT, Math.min(state.ball.y, paddle.cy + PADDLE_HALF_HEIGHT));
    const distY = state.ball.y - closestY;

    let hit = false;
    if (side === 'left' && state.ball.x - BALL_RADIUS < paddleX + PADDLE_WIDTH / 2 && state.ball.vx < 0) {
      if (Math.abs(distY) < BALL_RADIUS) {
        hit = true;
        state.ball.x = paddleX + PADDLE_WIDTH / 2 + BALL_RADIUS;
      }
    } else if (side === 'right' && state.ball.x + BALL_RADIUS > paddleX + PADDLE_WIDTH / 2 && state.ball.vx > 0) {
      if (Math.abs(distY) < BALL_RADIUS) {
        hit = true;
        state.ball.x = paddleX + PADDLE_WIDTH / 2 - BALL_RADIUS;
      }
    }

    if (hit) {
      const offset = distY / PADDLE_HALF_HEIGHT;
      const clamped = Math.max(-1, Math.min(1, offset));
      const theta = clamped * (55 * Math.PI / 180);
      let speed = Math.min(state.ball.vx !== 0 ? Math.hypot(state.ball.vx, state.ball.vy) : SERVE_SPEED, SPEED_CAP);
      speed = Math.min(speed * SPEED_MULTIPLIER, SPEED_CAP);

      const dirSign = side === 'left' ? 1 : -1;
      state.ball.vx = dirSign * speed * Math.cos(theta);
      state.ball.vy = speed * Math.sin(theta);

      const spinAdd = paddle.vy * SPIN_PADDLE_MULT;
      state.ball.spin = Math.max(-SPIN_MAX, Math.min(SPIN_MAX, state.ball.spin + spinAdd));

      return true;
    }

    return false;
  }

  isCountingDown(): boolean {
    return this.countdownTimeRemaining > 0;
  }

  updateCountdown(dt: number) {
    if (this.countdownTimeRemaining > 0) {
      this.countdownTimeRemaining -= dt;
    }
  }
}

export function movePaddle(paddle: Paddle, direction: number) {
  paddle.vy = direction * PADDLE_SPEED;
  const newY = paddle.cy + paddle.vy * TIMESTEP;
  paddle.cy = Math.max(PADDLE_MIN_Y, Math.min(PADDLE_MAX_Y, newY));
}

export function movePaddleAI(paddle: Paddle, targetY: number) {
  const diff = targetY - paddle.cy;
  const deadzone = 10;

  if (Math.abs(diff) < deadzone) {
    paddle.vy = 0;
  } else {
    paddle.vy = Math.sign(diff) * AI_PADDLE_SPEED;
    const newY = paddle.cy + paddle.vy * TIMESTEP;
    paddle.cy = Math.max(PADDLE_MIN_Y, Math.min(PADDLE_MAX_Y, newY));
  }
}

export function stopPaddle(paddle: Paddle) {
  paddle.vy = 0;
}

export function getBallSpeed(ball: Ball): number {
  return Math.hypot(ball.vx, ball.vy);
}

export const CONSTANTS = {
  FIELD_WIDTH,
  FIELD_HEIGHT,
  TIMESTEP,
  PADDLE_LEFT_X,
  PADDLE_RIGHT_X,
  PADDLE_WIDTH,
  PADDLE_HEIGHT,
  PADDLE_HALF_HEIGHT,
  PADDLE_MIN_Y,
  PADDLE_MAX_Y,
  PADDLE_SPEED,
  AI_PADDLE_SPEED,
  BALL_RADIUS,
  SERVE_SPEED,
  SPEED_CAP,
  OBSTACLE_A_X,
  OBSTACLE_A_Y,
  OBSTACLE_B_X,
  OBSTACLE_B_Y,
  OBSTACLE_HALF_WIDTH,
  OBSTACLE_HALF_HEIGHT,
};
