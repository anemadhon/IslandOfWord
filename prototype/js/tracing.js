// Interactive Rainbow Canvas Letter Tracing (Mouse & Touch Friendly)

const RAINBOW = ['#FF6B6B', '#FF9F43', '#FFD166', '#52B788', '#4EA8DE', '#9B5DE5'];

export class LetterTracer {
  constructor(canvas, letter, onProgress, onComplete) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.letter = letter;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.drawing = false;
    this.completed = false;
    this.colorIdx = 0;
    this.lastPoint = null;
    this.hitMask = new Set();
    this.targetCells = new Set();
    this.gridStep = 14;
    this.animFrame = null;
    this.ghostPhase = 0;

    this.boundDown = this.handleDown.bind(this);
    this.boundMove = this.handleMove.bind(this);
    this.boundUp = this.handleUp.bind(this);

    this.setupTargetMask();
    this.renderBase();
    this.bindEvents();
  }

  setupTargetMask() {
    // Render letter to offscreen canvas to know which grid cells belong to the letter
    const off = document.createElement('canvas');
    off.width = this.canvas.width;
    off.height = this.canvas.height;
    const octx = off.getContext('2d');
    octx.clearRect(0, 0, off.width, off.height);
    octx.font = `800 ${Math.floor(off.height * 0.72)}px "Nunito", "Fredoka", sans-serif`;
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#000';
    octx.fillText(this.letter, off.width / 2, off.height / 2 + 8);

    const img = octx.getImageData(0, 0, off.width, off.height).data;
    this.targetCells.clear();
    for (let y = 0; y < off.height; y += this.gridStep) {
      for (let x = 0; x < off.width; x += this.gridStep) {
        const idx = (y * off.width + x) * 4 + 3;
        if (img[idx] > 100) {
          this.targetCells.add(`${Math.floor(x / this.gridStep)},${Math.floor(y / this.gridStep)}`);
        }
      }
    }
  }

  renderBase() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle ruled guidelines
    ctx.save();
    ctx.strokeStyle = 'rgba(130, 150, 170, 0.22)';
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    [h * 0.22, h * 0.5, h * 0.78].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.lineTo(w - 20, y);
      ctx.stroke();
    });
    ctx.restore();

    // Soft filled guide letter + dashed border
    ctx.save();
    ctx.font = `800 ${Math.floor(h * 0.72)}px "Nunito", "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255, 196, 112, 0.26)';
    ctx.fillText(this.letter, w / 2, h / 2 + 8);

    ctx.strokeStyle = '#E09F3E';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([9, 8]);
    ctx.strokeText(this.letter, w / 2, h / 2 + 8);
    ctx.restore();
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', this.boundDown);
    window.addEventListener('pointermove', this.boundMove);
    window.addEventListener('pointerup', this.boundUp);
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.boundDown);
    window.removeEventListener('pointermove', this.boundMove);
    window.removeEventListener('pointerup', this.boundUp);
    if (this.animFrame) cancelAnimationFrame(this.animFrame);
  }

  getPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  handleDown(e) {
    if (this.completed) return;
    e.preventDefault();
    this.drawing = true;
    const p = this.getPos(e);
    this.lastPoint = p;
    this.markStroke(p, p);
  }

  handleMove(e) {
    if (!this.drawing || this.completed) return;
    const p = this.getPos(e);
    this.markStroke(this.lastPoint, p);
    this.lastPoint = p;
  }

  handleUp() {
    this.drawing = false;
    this.lastPoint = null;
  }

  markStroke(p1, p2) {
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 26;
    ctx.strokeStyle = RAINBOW[Math.floor(this.colorIdx / 4) % RAINBOW.length];
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.restore();
    this.colorIdx++;

    // Sample points along segment to check overlap with letter cells
    const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
    const steps = Math.max(1, Math.ceil(dist / 6));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const cx = p1.x + (p2.x - p1.x) * t;
      const cy = p1.y + (p2.y - p1.y) * t;
      const gx = Math.floor(cx / this.gridStep);
      const gy = Math.floor(cy / this.gridStep);
      // Generous brush radius for 3-5 year olds
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const key = `${gx + dx},${gy + dy}`;
          if (this.targetCells.has(key)) {
            this.hitMask.add(key);
          }
        }
      }
    }

    const total = Math.max(1, this.targetCells.size);
    const pct = Math.min(100, Math.round((this.hitMask.size / (total * 0.72)) * 100));
    if (this.onProgress) this.onProgress(pct);

    if (pct >= 100 && !this.completed) {
      this.completed = true;
      this.drawing = false;
      if (this.onComplete) this.onComplete();
    }
  }

  reset() {
    this.completed = false;
    this.hitMask.clear();
    this.colorIdx = 0;
    this.renderBase();
    if (this.onProgress) this.onProgress(0);
  }
}
