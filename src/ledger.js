import { AbacusRig } from "./abacus.js";

export class LedgerObjective {
  constructor(abacusRigs, timeLimit = 90) {
    this.abacusRigs = abacusRigs;
    this.timeLimit = timeLimit;
    this.timeRemaining = timeLimit;
    this.state = "active"; // "active" | "balanced" | "locked"
    this.level = 1;

    this.setupLevel(1, 960, 540);
  }

  setupLevel(level, width = 960, height = 540) {
    this.level = level;
    this.abacusRigs.length = 0;

    if (level === 1) {
      // Easy Tutorial: 1 abacus rig, 3 simple columns, 4 beads each, generous 90s timer
      this.timeLimit = 90;
      const rig = new AbacusRig({
        x: 130,
        y: height * 0.5,
        title: "TUTORIAL ABACUS",
        columns: 3,
        beadsPerColumn: 4,
        accentColor: "#38bdf8",
      });
      // Simple balancing challenge: only 1-2 beads away from target
      rig.targetSums = [2, 4, 4];
      this.abacusRigs.push(rig);
    } else {
      this.timeLimit = 60;
      this.abacusRigs.push(
        new AbacusRig({
          x: 110,
          y: height * 0.5,
          title: "CARBON-14 ABACUS",
          columns: 4,
          beadsPerColumn: 5,
          accentColor: "#38bdf8",
        }),
        new AbacusRig({
          x: width - 110,
          y: height * 0.5,
          title: "COBALT-60 ABACUS",
          columns: 4,
          beadsPerColumn: 5,
          accentColor: "#a855f7",
        })
      );
      this.generateTargets();
    }

    this.timeRemaining = this.timeLimit;
    this.state = "active";
  }

  generateTargets() {
    this.timeRemaining = this.timeLimit;
    this.state = "active";

    for (const rig of this.abacusRigs) {
      const targets = [];
      for (let c = 0; c < rig.columns; c++) {
        const targetBeads = Math.floor(Math.random() * (rig.beadsPerColumn + 1));
        targets.push(targetBeads * Math.pow(2, c));
      }
      rig.targetSums = targets;
    }
  }

  update(dt, input, width, height) {
    if (this.state !== "active") {
      if (input.wasKeyPressed("KeyN") || input.pointer.justPressed) {
        const nextLevel = this.state === "balanced" ? this.level + 1 : this.level;
        this.setupLevel(nextLevel, width, height);
        return true;
      }
      return false;
    }

    this.timeRemaining = Math.max(0, this.timeRemaining - dt);

    const allBalanced = this.abacusRigs.every((rig) =>
      rig.columnSums.every((sum, c) => sum === rig.targetSums?.[c])
    );

    if (allBalanced) {
      this.state = "balanced";
    } else if (this.timeRemaining <= 0) {
      this.state = "locked";
    }

    return false;
  }

  render(ctx, width, height) {
    ctx.save();

    // Top-right Ledger Timer & Level badge
    const badgeW = 210;
    const badgeH = 44;
    const bx = width - badgeW - 20;
    const by = 16;

    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle =
      this.state === "balanced"
        ? "#4ade80"
        : this.timeRemaining < 15
          ? "#f87171"
          : "#d97706";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, badgeW, badgeH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(
      this.level === 1 ? "LEDGER #1 (TUTORIAL)" : `LEDGER #${this.level}`,
      bx + 12,
      by + 17
    );

    const secs = Math.ceil(this.timeRemaining);
    ctx.fillStyle =
      this.state === "balanced"
        ? "#4ade80"
        : secs <= 15
          ? "#f87171"
          : "#e2e8f0";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "right";
    ctx.fillText(
      this.state === "balanced" ? "BALANCED" : `${secs}s`,
      bx + badgeW - 12,
      by + 18
    );

    // Progress bar
    const ratio = this.timeRemaining / this.timeLimit;
    ctx.fillStyle = "rgba(51, 65, 85, 0.7)";
    ctx.fillRect(bx + 12, by + 28, badgeW - 24, 6);
    ctx.fillStyle =
      this.state === "balanced"
        ? "#4ade80"
        : secs <= 15
          ? "#ef4444"
          : "#38bdf8";
    ctx.fillRect(bx + 12, by + 28, (badgeW - 24) * ratio, 6);

    // Win / Lose overlay banner
    if (this.state !== "active") {
      const isWin = this.state === "balanced";
      const bannerW = 360;
      const bannerH = 96;
      const cx = width / 2;
      const cy = height * 0.18;

      ctx.fillStyle = "rgba(6, 8, 15, 0.92)";
      ctx.strokeStyle = isWin ? "#4ade80" : "#ef4444";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(cx - bannerW / 2, cy - bannerH / 2, bannerW, bannerH, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isWin ? "#4ade80" : "#f87171";
      ctx.font = "bold 22px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(isWin ? "LEDGER BALANCED!" : "LEDGER LOCKED!", cx, cy - 8);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "13px system-ui, sans-serif";
      ctx.fillText(
        isWin
          ? "Press [N] or Click for Next Ledger"
          : "Press [N] or Click to Retry",
        cx,
        cy + 22
      );
    }

    ctx.restore();
  }
}
