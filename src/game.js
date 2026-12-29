import { InputHandler } from "./input.js";
import { CyclotronLab } from "./cyclotron.js";
import { Player } from "./player.js";
import { AbacusRig } from "./abacus.js";
import { LedgerObjective } from "./ledger.js";
import { GameHUD } from "./hud.js";

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.input = new InputHandler(canvas);
    this.cyclotron = new CyclotronLab();
    this.player = new Player(this.width * 0.2, this.height * 0.5);
    this.abacusRigs = [
      new AbacusRig({
        x: 110,
        y: this.height * 0.5,
        title: "CARBON-14 ABACUS",
        columns: 4,
        beadsPerColumn: 5,
        accentColor: "#38bdf8",
      }),
      new AbacusRig({
        x: this.width - 110,
        y: this.height * 0.5,
        title: "COBALT-60 ABACUS",
        columns: 4,
        beadsPerColumn: 5,
        accentColor: "#a855f7",
      }),
    ];
    this.ledger = new LedgerObjective(this.abacusRigs, 60);
    this.hud = new GameHUD();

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
    let clickConsumed = this.ledger.update(dt, this.input);
    let isHovering = false;

    if (this.ledger.state === "active") {
      for (const rig of this.abacusRigs) {
        if (rig.update(dt, this.input, this.player)) {
          clickConsumed = true;
        }
        if (rig.hoveredBead || rig.draggedBead) {
          isHovering = true;
        }
      }
    }

    if (!clickConsumed) {
      clickConsumed = this.cyclotron.update(dt, this.input, this.width, this.height, this.player);
    } else {
      this.cyclotron.update(dt, this.input, this.width, this.height, this.player);
    }

    if (this.cyclotron.decayTriggered && this.ledger.state === "active") {
      for (const rig of this.abacusRigs) {
        rig.applyNaturalDecay();
      }
    }

    if (this.cyclotron.hoveredTarget) {
      isHovering = true;
    }

    this.player.update(dt, this.input, this.width, this.height, clickConsumed, this.cyclotron.obstacles);
    this.canvas.style.cursor = isHovering ? "pointer" : "default";
    this.input.endFrame();
  }

  render() {
    const { ctx, width, height } = this;
    ctx.clearRect(0, 0, width, height);
    this.cyclotron.render(ctx, width, height);
    for (const rig of this.abacusRigs) {
      rig.render(ctx);
    }
    this.player.render(ctx);
    this.ledger.render(ctx, width, height);
    this.hud.render(ctx, width, height, {
      cyclotron: this.cyclotron,
      abacusRigs: this.abacusRigs,
      ledger: this.ledger,
    });
  }
}
