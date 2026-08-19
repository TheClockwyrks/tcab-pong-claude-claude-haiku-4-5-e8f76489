export type KeyCode = string;

export class InputManager {
  private keysPressed = new Set<KeyCode>();
  private keyListeners = new Map<KeyCode, () => void>();

  constructor() {
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));
  }

  private handleKeyDown(e: KeyboardEvent) {
    const code = e.code;
    if (!this.keysPressed.has(code)) {
      this.keysPressed.add(code);
      this.triggerListener(code);
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keysPressed.delete(e.code);
  }

  private triggerListener(code: KeyCode) {
    const listener = this.keyListeners.get(code);
    if (listener) {
      listener();
    }
  }

  isKeyPressed(code: KeyCode): boolean {
    return this.keysPressed.has(code);
  }

  onKeyPress(code: KeyCode, handler: () => void) {
    this.keyListeners.set(code, handler);
  }

  // Debug API methods
  keyDown(code: KeyCode) {
    this.keysPressed.add(code);
    this.triggerListener(code);
  }

  keyUp(code: KeyCode) {
    this.keysPressed.delete(code);
  }

  press(code: KeyCode) {
    this.keyDown(code);
    this.keyUp(code);
  }

  clear() {
    this.keysPressed.clear();
  }
}
