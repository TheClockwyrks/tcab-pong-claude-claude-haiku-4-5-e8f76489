export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
  }

  next(): number {
    this.seed = (this.seed * 1103515245 + 12345) >>> 0;
    return (this.seed / 4294967296) % 1;
  }
}
