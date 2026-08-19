import { GameState, GameScreen } from './types';
import { CONSTANTS } from './physics';

const PALETTE = {
  background: '#0b0e14',
  p1Paddle: '#3ae7c4',
  p2Paddle: '#ff5c8a',
  ball: '#f2f5f7',
  obstacles: '#ffb454',
  net: '#243044',
  primary: '#e6edf3',
  secondary: '#8a94a6',
};

const GLOW_BLUR = 12;
const BALL_TRAIL_HISTORY = 18;

interface BallTrailPoint {
  x: number;
  y: number;
  age: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private containerWidth: number = 0;
  private containerHeight: number = 0;
  private scale: number = 1;
  private ballTrail: BallTrailPoint[] = [];
  private debugOverlay: boolean = false;
  private titleMenuSelection: number = 0;

  setTitleMenuSelection(selection: number) {
    this.titleMenuSelection = selection;
  }

  constructor(container: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = CONSTANTS.FIELD_WIDTH;
    this.canvas.height = CONSTANTS.FIELD_HEIGHT;
    container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2D context');
    this.ctx = ctx;

    this.setupCanvasStyles();
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
  }

  private setupCanvasStyles() {
    this.canvas.style.position = 'absolute';
    this.canvas.style.top = '50%';
    this.canvas.style.left = '50%';
    this.canvas.style.transform = 'translate(-50%, -50%)';
    this.canvas.style.imageRendering = 'crisp-edges';
    this.canvas.style.cursor = 'none';
  }

  private handleResize() {
    const container = this.canvas.parentElement;
    if (!container) return;

    const containerWidth = window.innerWidth;
    const containerHeight = window.innerHeight;
    const aspectRatio = CONSTANTS.FIELD_WIDTH / CONSTANTS.FIELD_HEIGHT;
    const containerAspect = containerWidth / containerHeight;

    if (containerAspect > aspectRatio) {
      this.scale = containerHeight / CONSTANTS.FIELD_HEIGHT;
    } else {
      this.scale = containerWidth / CONSTANTS.FIELD_WIDTH;
    }

    this.canvas.style.width = CONSTANTS.FIELD_WIDTH * this.scale + 'px';
    this.canvas.style.height = CONSTANTS.FIELD_HEIGHT * this.scale + 'px';
  }

  toggleDebugOverlay() {
    this.debugOverlay = !this.debugOverlay;
  }

  updateBallTrail(state: GameState) {
    const maxAge = 0.15;
    this.ballTrail.push({
      x: state.ball.x,
      y: state.ball.y,
      age: 0,
    });

    this.ballTrail = this.ballTrail
      .map(p => ({ ...p, age: p.age + CONSTANTS.TIMESTEP }))
      .filter(p => p.age < maxAge);
  }

  render(state: GameState) {
    this.ctx.fillStyle = PALETTE.background;
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    // Draw field furniture
    this.drawNet();
    this.drawObstacles();
    this.drawPaddles(state);
    this.drawBallTrail();
    this.drawBall(state);
    this.drawScores(state);

    if (state.screen === 'playing' || state.screen === 'countdown') {
      const label = state.mode === 'solo' ? 'SOLO' : 'VERSUS';
      this.drawModeLabel(label);
    }

    this.drawScreen(state);

    if (this.debugOverlay) {
      this.drawDebugOverlay(state);
    }
  }

  private drawNet() {
    this.ctx.strokeStyle = PALETTE.net;
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([5, 5]);

    this.ctx.beginPath();
    this.ctx.moveTo(CONSTANTS.FIELD_WIDTH / 2, 0);
    this.ctx.lineTo(CONSTANTS.FIELD_WIDTH / 2, CONSTANTS.FIELD_HEIGHT);
    this.ctx.stroke();

    this.ctx.setLineDash([]);
  }

  private drawObstacles() {
    this.drawObstacleBox(CONSTANTS.OBSTACLE_A_X, CONSTANTS.OBSTACLE_A_Y);
    this.drawObstacleBox(CONSTANTS.OBSTACLE_B_X, CONSTANTS.OBSTACLE_B_Y);
  }

  private drawObstacleBox(x: number, y: number) {
    const w = CONSTANTS.OBSTACLE_HALF_WIDTH * 2;
    const h = CONSTANTS.OBSTACLE_HALF_HEIGHT * 2;

    // Glow
    this.ctx.shadowColor = PALETTE.obstacles;
    this.ctx.shadowBlur = GLOW_BLUR;
    this.ctx.fillStyle = PALETTE.obstacles;
    this.ctx.fillRect(x - w / 2, y - h / 2, w, h);
    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
  }

  private drawPaddles(state: GameState) {
    this.drawPaddle(
      CONSTANTS.PADDLE_LEFT_X,
      state.paddles.left.cy,
      PALETTE.p1Paddle
    );
    this.drawPaddle(
      CONSTANTS.PADDLE_RIGHT_X,
      state.paddles.right.cy,
      PALETTE.p2Paddle
    );
  }

  private drawPaddle(x: number, cy: number, color: string) {
    const w = CONSTANTS.PADDLE_WIDTH;
    const h = CONSTANTS.PADDLE_HEIGHT;

    this.ctx.shadowColor = color;
    this.ctx.shadowBlur = GLOW_BLUR;
    this.ctx.fillStyle = color;

    const cornerRadius = 4;
    const left = x;
    const top = cy - h / 2;
    const right = x + w;
    const bottom = cy + h / 2;

    this.ctx.beginPath();
    this.ctx.moveTo(left + cornerRadius, top);
    this.ctx.lineTo(right - cornerRadius, top);
    this.ctx.quadraticCurveTo(right, top, right, top + cornerRadius);
    this.ctx.lineTo(right, bottom - cornerRadius);
    this.ctx.quadraticCurveTo(right, bottom, right - cornerRadius, bottom);
    this.ctx.lineTo(left + cornerRadius, bottom);
    this.ctx.quadraticCurveTo(left, bottom, left, bottom - cornerRadius);
    this.ctx.lineTo(left, top + cornerRadius);
    this.ctx.quadraticCurveTo(left, top, left + cornerRadius, top);
    this.ctx.fill();

    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
  }

  private drawBallTrail() {
    if (this.ballTrail.length < 2) return;

    const gradient = this.ctx.createLinearGradient(
      this.ballTrail[0].x,
      this.ballTrail[0].y,
      this.ballTrail[this.ballTrail.length - 1].x,
      this.ballTrail[this.ballTrail.length - 1].y
    );

    const maxAge = 0.15;
    for (let i = 0; i < this.ballTrail.length; i++) {
      const alpha = 1 - this.ballTrail[i].age / maxAge;
      const color = PALETTE.ball.replace('f2f5f7', 'f2f5f7').split('#')[1];
      gradient.addColorStop(i / this.ballTrail.length, `rgba(242, 245, 247, ${alpha * 0.6})`);
    }

    this.ctx.strokeStyle = gradient;
    this.ctx.lineWidth = 8;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.beginPath();
    this.ctx.moveTo(this.ballTrail[0].x, this.ballTrail[0].y);
    for (let i = 1; i < this.ballTrail.length; i++) {
      this.ctx.lineTo(this.ballTrail[i].x, this.ballTrail[i].y);
    }
    this.ctx.stroke();
  }

  private drawBall(state: GameState) {
    this.ctx.shadowColor = PALETTE.ball;
    this.ctx.shadowBlur = GLOW_BLUR;
    this.ctx.fillStyle = PALETTE.ball;
    this.ctx.beginPath();
    this.ctx.arc(state.ball.x, state.ball.y, CONSTANTS.BALL_RADIUS, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.shadowColor = 'transparent';
    this.ctx.shadowBlur = 0;
  }

  private drawScores(state: GameState) {
    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.font = 'bold 76px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';

    const y = 40;
    this.ctx.fillText(state.score.p1.toString(), 520, y);
    this.ctx.fillText(state.score.p2.toString(), 760, y);
  }

  private drawModeLabel(label: string) {
    this.ctx.fillStyle = PALETTE.secondary;
    this.ctx.font = '12px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText(label, 20, 20);
  }

  private drawScreen(state: GameState) {
    const alpha = 0.95;

    switch (state.screen) {
      case 'title':
        this.drawTitleScreen();
        break;
      case 'howto':
        this.drawHowToScreen();
        break;
      case 'countdown':
        this.drawCountdownScreen(state);
        break;
      case 'paused':
        this.drawPausedScreen();
        break;
      case 'matchover':
        this.drawMatchOverScreen(state);
        break;
    }
  }

  private drawTitleScreen() {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.9)';
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    this.ctx.font = 'bold 120px monospace';
    this.ctx.fillText('CAROM', CONSTANTS.FIELD_WIDTH / 2, 200);

    this.ctx.font = '20px monospace';
    this.ctx.fillStyle = PALETTE.secondary;
    this.ctx.fillText('NEON PADDLE DUEL', CONSTANTS.FIELD_WIDTH / 2, 300);

    this.ctx.font = '24px monospace';

    const menuItems = ['SOLO', 'VERSUS', 'HOW TO PLAY'];
    const startY = 400;
    const spacing = 50;

    menuItems.forEach((item, idx) => {
      const y = startY + idx * spacing;
      this.ctx.fillStyle = this.titleMenuSelection === idx ? PALETTE.primary : PALETTE.secondary;
      this.ctx.fillText(item, CONSTANTS.FIELD_WIDTH / 2, y);
    });
  }

  private drawHowToScreen() {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.95)';
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';

    this.ctx.font = 'bold 40px monospace';
    this.ctx.fillText('HOW TO PLAY', 100, 50);

    const lines = [
      'CONTROLS',
      'W/S or ↑/↓ - Move paddle (Solo/Player 1)',
      'Up/Down - Player 2 paddle (Versus)',
      'P or Esc - Pause',
      'M - Mute',
      '',
      'GAMEPLAY',
      'First to 11 (win by 2)',
      'Score by passing ball past opponent',
      'Paddle spin curves the ball',
      'Obstacles bounce ball back',
      '',
      'Press any key to return',
    ];

    this.ctx.font = '16px monospace';
    this.ctx.fillStyle = PALETTE.secondary;
    let y = 130;
    for (const line of lines) {
      if (line === '') {
        y += 20;
      } else if (line === 'CONTROLS' || line === 'GAMEPLAY') {
        this.ctx.fillStyle = PALETTE.primary;
        this.ctx.font = 'bold 16px monospace';
        this.ctx.fillText(line, 100, y);
        this.ctx.font = '16px monospace';
        this.ctx.fillStyle = PALETTE.secondary;
      } else {
        this.ctx.fillText(line, 120, y);
      }
      y += 24;
    }
  }

  private drawCountdownScreen(state: GameState) {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.7)';
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.font = 'bold 80px monospace';
    this.ctx.fillText('GET READY', CONSTANTS.FIELD_WIDTH / 2, CONSTANTS.FIELD_HEIGHT / 2 - 50);
  }

  private drawPausedScreen() {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.8)';
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    this.ctx.font = 'bold 60px monospace';
    this.ctx.fillText('PAUSED', CONSTANTS.FIELD_WIDTH / 2, 250);

    this.ctx.font = '20px monospace';
    this.ctx.fillStyle = PALETTE.secondary;
    this.ctx.fillText('P - Resume', CONSTANTS.FIELD_WIDTH / 2, 350);
    this.ctx.fillText('R - Restart', CONSTANTS.FIELD_WIDTH / 2, 390);
    this.ctx.fillText('Q - Menu', CONSTANTS.FIELD_WIDTH / 2, 430);
  }

  private matchOverSelection: number = 0;

  setMatchOverSelection(selection: number) {
    this.matchOverSelection = selection;
  }

  private drawMatchOverScreen(state: GameState) {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.95)';
    this.ctx.fillRect(0, 0, CONSTANTS.FIELD_WIDTH, CONSTANTS.FIELD_HEIGHT);

    this.ctx.fillStyle = PALETTE.primary;
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';

    this.ctx.font = 'bold 80px monospace';
    const winner = state.winner === 'left' ? 'PLAYER 1' : 'PLAYER 2';
    this.ctx.fillText(winner + ' WINS', CONSTANTS.FIELD_WIDTH / 2, 250);

    this.ctx.font = '40px monospace';
    this.ctx.fillStyle = PALETTE.secondary;
    const scoreText = `${state.score.p1} - ${state.score.p2}`;
    this.ctx.fillText(scoreText, CONSTANTS.FIELD_WIDTH / 2, 350);

    this.ctx.font = '20px monospace';
    this.ctx.fillStyle = this.matchOverSelection === 0 ? PALETTE.primary : PALETTE.secondary;
    this.ctx.fillText('PLAY AGAIN', CONSTANTS.FIELD_WIDTH / 2, 450);

    this.ctx.fillStyle = this.matchOverSelection === 1 ? PALETTE.primary : PALETTE.secondary;
    this.ctx.fillText('MENU', CONSTANTS.FIELD_WIDTH / 2, 490);
  }

  private drawDebugOverlay(state: GameState) {
    this.ctx.fillStyle = 'rgba(11, 14, 20, 0.8)';
    this.ctx.fillRect(10, 10, 400, 300);

    this.ctx.strokeStyle = PALETTE.secondary;
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(10, 10, 400, 300);

    this.ctx.fillStyle = PALETTE.secondary;
    this.ctx.font = '12px monospace';
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'top';

    let y = 20;
    const lines = [
      `Screen: ${state.screen}`,
      `Mode: ${state.mode}`,
      `Score: ${state.score.p1} - ${state.score.p2}`,
      `Ball: (${Math.round(state.ball.x)}, ${Math.round(state.ball.y)})`,
      `BallV: (${Math.round(state.ball.vx)}, ${Math.round(state.ball.vy)})`,
      `Speed: ${Math.round(Math.hypot(state.ball.vx, state.ball.vy))}`,
      `Spin: ${Math.round(state.ball.spin)}`,
      `P1 Paddle: ${Math.round(state.paddles.left.cy)}`,
      `P2 Paddle: ${Math.round(state.paddles.right.cy)}`,
      `SimTime: ${state.simTime.toFixed(2)}s`,
    ];

    for (const line of lines) {
      this.ctx.fillText(line, 20, y);
      y += 14;
    }
  }
}
