export class AudioManager {
  private audioContext: AudioContext | null = null;
  private isMuted: boolean = false;
  private hasStarted: boolean = false;

  async init() {
    if (this.hasStarted) return;
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.hasStarted = true;
    } catch (e) {
      console.warn('Audio context not available');
    }
  }

  async ensureStarted() {
    if (!this.hasStarted && this.audioContext?.state === 'suspended') {
      try {
        await this.audioContext.resume();
      } catch (e) {
        console.warn('Could not resume audio context');
      }
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
  }

  getMuted(): boolean {
    return this.isMuted;
  }

  async playPaddleHit() {
    await this.ensureStarted();
    if (!this.audioContext || this.isMuted) return;

    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.05);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);

    osc.start(now);
    osc.stop(now + 0.05);
  }

  async playBounce() {
    await this.ensureStarted();
    if (!this.audioContext || this.isMuted) return;

    const now = this.audioContext.currentTime;
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();

    osc.connect(gain);
    gain.connect(this.audioContext.destination);

    osc.frequency.setValueAtTime(400, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.04);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  async playScore() {
    await this.ensureStarted();
    if (!this.audioContext || this.isMuted) return;

    const now = this.audioContext.currentTime;
    const frequencies = [600, 800];

    for (let i = 0; i < frequencies.length; i++) {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();

      osc.connect(gain);
      gain.connect(this.audioContext.destination);

      const startTime = now + i * 0.08;
      osc.frequency.setValueAtTime(frequencies[i], startTime);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.08);

      osc.start(startTime);
      osc.stop(startTime + 0.08);
    }
  }
}
