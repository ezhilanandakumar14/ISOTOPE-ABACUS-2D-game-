import { InputHandler } from "./input.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new InputHandler(canvas);

    this.width = 960;
    this.height = 540;
    this.isRunning = false;
    this.lastTimestamp = 0;
    this.elapsedTime = 0;
    this._rafId = null;

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const maxWidth = window.innerWidth - 32;
    const maxHeight = window.innerHeight - 32;
    const aspect = 16 / 9;

    let displayWidth = Math.min(960, maxWidth);
    let displayHeight = displayWidth / aspect;

    if (displayHeight > maxHeight) {
      displayHeight = maxHeight;
      displayWidth = displayHeight * aspect;
    }

    this.width = Math.max(320, Math.floor(displayWidth));
    this.height = Math.max(180, Math.floor(displayHeight));

    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.isRunning) return;
    this.isRunning = true;
    this.lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  stop() {
    this.isRunning = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  loop(timestamp) {
    if (!this.isRunning) return;

    const dt = Math.min((timestamp - this.lastTimestamp) / 1000, 0.1);
    this.lastTimestamp = timestamp;

    this.update(dt);
    this.render();

    this._rafId = requestAnimationFrame((ts) => this.loop(ts));
  }

  update(dt) {
    this.elapsedTime += dt;
  }

  render() {
    const { ctx, width, height, elapsedTime } = this;

    ctx.clearRect(0, 0, width, height);

    // Subtle background grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x <= width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Center title & animated nucleus indicator
    const cx = width / 2;
    const cy = height / 2;
    const pulse = 1 + Math.sin(elapsedTime * 3) * 0.08;

    ctx.save();
    ctx.translate(cx, cy - 30);
    ctx.scale(pulse, pulse);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ISOTOPE ABACUS", cx, cy + 36);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "14px system-ui, sans-serif";
    ctx.fillText("Canvas & Game Loop Initialized", cx, cy + 64);
  }
}
