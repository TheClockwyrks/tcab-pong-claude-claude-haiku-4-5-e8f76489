# Carom

A neon top-down paddle duel that runs entirely in the browser.

## What is Carom?

Carom is a fast-paced arcade game inspired by classic paddle duels. Two players face off across a field with a ball that bounces between them, off the top and bottom walls, and around fixed obstacles in the middle. Score by getting the ball past your opponent's paddle.

The game features a unique spin mechanic: the motion of your paddle at the moment of impact curves the ball's flight, allowing skilled players to aim shots around obstacles and outmaneuver their opponent.

## Features

- **Solo Mode**: Challenge an AI opponent that adapts to your play
- **Versus Mode**: Local two-player matches on a shared keyboard
- **Neon Aesthetic**: Glowing graphics with a distinctive dark-on-bright color scheme
- **Physics-Based Gameplay**: Realistic ball physics with spin mechanics and obstacle bouncing
- **Synthesized Audio**: Web Audio API sound effects for every action

## Controls

### Main Menu
- **Up/Down** or **W/S**: Navigate menu
- **Enter** or **Space**: Select option

### During Play
- **W/S** or **Up/Down**: Move left paddle (P1 in Solo and Versus)
- **Up/Down**: Move right paddle (P2 in Versus only)
- **P** or **Esc**: Pause game
- **M**: Toggle mute

## Installation

Requires Node.js and npm.

```bash
npm install
```

## Development

Start the development server with live reload:

```bash
npm run dev
```

The game will be available at `http://localhost:8080`

## Build

Create a production build:

```bash
npm run build
```

The built game will be in the `dist/` directory. You can serve it with any static file server:

```bash
npx serve dist
```

## Gameplay Rules

- **Scoring**: First to 11 points wins (must win by 2)
- **Paddle**: 110 pixels tall, moves at 720 px/s (AI moves at 560 px/s)
- **Ball**: Radius 11 pixels, serves at 520 px/s
- **Spin**: Paddle velocity imparts spin on the ball, causing it to curve
- **Obstacles**: Fixed barriers in the middle that bounce the ball straight back

## Debug API

The game exposes a `window.__carom` API for testing and scripting:

```javascript
// Reset to title screen with optional seed
window.__carom.reset({ seed: 12345 });

// Start a match
window.__carom.startMatch('solo'); // or 'versus'

// Serve the ball
window.__carom.serve();

// Step physics by N ticks (1/120 second each)
window.__carom.step(120); // 1 second

// Get current game state
const snapshot = window.__carom.snapshot();

// Pose ball and paddles for testing
window.__carom.setBall(0, { x: 640, y: 360, vx: 100, vy: 0 });
window.__carom.setPaddle('left', { cy: 360, vy: 0 });

// Control keyboard input
window.__carom.keyDown('KeyW');
window.__carom.step(10);
window.__carom.keyUp('KeyW');
```

Toggle the debug overlay with the backtick key (`` ` ``) during gameplay to see live telemetry.

## Technology

- **TypeScript**: Type-safe game logic
- **Canvas 2D**: Real-time graphics rendering
- **Web Audio API**: Synthesized sound effects
- **Webpack**: Module bundling and build tooling

## License

Proprietary - Created for demonstration purposes.
