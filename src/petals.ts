// Jacaranda petals. The bus pulls them along as it speeds up.
type Petal = { x: number; y: number; size: number; fall: number; turn: number; spin: number; sway: number; tone: string };
const TONES = ["#8a66df", "#a684f0", "#c3aef8", "#7247c9"];

export class Petals {
  private petals: Petal[] = [];
  private ctx: CanvasRenderingContext2D | null;
  private w = 0;
  private h = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d");
  }

  resize(w: number, h: number) {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    this.w = w;
    this.h = h;
    this.canvas.width = w * ratio;
    this.canvas.height = h * ratio;
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = Math.round(Math.min(46, 16 + w / 45));
    this.petals = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      size: 4 + Math.random() * 6,
      fall: 18 + Math.random() * 34,
      turn: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 2.4,
      sway: Math.random() * 6.28,
      tone: TONES[i % TONES.length]!,
    }));
  }

  step(dt: number, speed: number) {
    const { ctx, w, h } = this;
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);
    for (const p of this.petals) {
      p.sway += dt * 1.6;
      p.turn += dt * p.spin * (1 + Math.min(Math.abs(speed) / 900, 3));
      p.x += dt * (Math.sin(p.sway) * 16 - 12 - speed * (0.35 + p.size / 20));
      p.y += dt * p.fall;
      if (p.y > h + 12) {
        p.y = -12;
        p.x = Math.random() * w;
      }
      if (p.x < -14) p.x = w + 12;
      if (p.x > w + 14) p.x = -12;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.turn);
      ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(p.sway)));
      ctx.fillStyle = p.tone;
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.quadraticCurveTo(p.size, -p.size * 0.3, 0, p.size);
      ctx.quadraticCurveTo(-p.size, -p.size * 0.3, 0, -p.size);
      ctx.fill();
      ctx.restore();
    }
  }
}
