import { GameState } from './types';
import { movePaddleAI, stopPaddle, CONSTANTS } from './physics';

const REACTION_DELAY = 0.12;
const REACTION_DELAY_TICKS = Math.ceil(REACTION_DELAY * 120);

export class AIOpponent {
  private reactionCounter: number = 0;
  private lastTargetY: number = CONSTANTS.FIELD_HEIGHT / 2;

  reset() {
    this.reactionCounter = 0;
    this.lastTargetY = CONSTANTS.FIELD_HEIGHT / 2;
  }

  update(state: GameState) {
    const paddle = state.paddles.right;
    const ball = state.ball;

    // Only act if ball is moving toward AI (right side)
    if (ball.vx > 0) {
      // Apply reaction delay
      if (this.reactionCounter < REACTION_DELAY_TICKS) {
        this.reactionCounter++;
      } else {
        // Calculate where ball might be when it reaches paddle
        const paddleX = CONSTANTS.PADDLE_RIGHT_X + CONSTANTS.PADDLE_WIDTH / 2;
        if (ball.vx > 0) {
          const timeToReach = (paddleX - ball.x) / ball.vx;
          this.lastTargetY = Math.max(
            CONSTANTS.PADDLE_MIN_Y,
            Math.min(
              CONSTANTS.PADDLE_MAX_Y,
              ball.y + ball.vy * timeToReach
            )
          );
        }
      }

      movePaddleAI(paddle, this.lastTargetY);
    } else {
      // Ball moving away, ease back to center
      this.reactionCounter = 0;
      const centerY = CONSTANTS.FIELD_HEIGHT / 2;
      const diff = centerY - paddle.cy;
      if (Math.abs(diff) < 5) {
        stopPaddle(paddle);
      } else {
        movePaddleAI(paddle, centerY);
      }
    }
  }
}
