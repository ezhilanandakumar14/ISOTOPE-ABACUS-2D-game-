export class AbacusRig {
  constructor({ x, y, title, columns = 4, beadsPerColumn = 5, accentColor = "#38bdf8" }) {
    this.x = x;
    this.y = y;
    this.title = title;
    this.columns = columns;
    this.beadsPerColumn = beadsPerColumn;
    this.accentColor = accentColor;

    this.width = columns * 34 + 28;
    this.height = 148;
    this.hoveredBead = null; // { col, idx }
    this.draggedBead = null; // { col, idx, startY, moved }
    this.selectedCol = 0;
    this.isPlayerNearby = false;

    this.rods = [];
    this.columnSums = [];
    this.totalValue = 0;
    this._initRods();
  }

  _initRods() {
    this.rods = [];
    for (let c = 0; c < this.columns; c++) {
      // Initial half-life distribution: e.g. 5, 3, 1, 1...
      const activeCount = Math.max(1, Math.round(this.beadsPerColumn / Math.pow(2, c)));
      const beads = [];
      for (let b = 0; b < this.beadsPerColumn; b++) {
        const isUp = b < activeCount;
        const targetY = this._getSlotY(b, isUp);
        beads.push({
          isUp,
          yOffset: targetY,
          targetY,
          glow: 0,
        });
      }
      this.rods.push(beads);
    }
    this.recalculateSums();
  }

  recalculateSums() {
    this.totalValue = 0;
    this.columnSums = this.rods.map((rod, c) => {
      const activeCount = rod.filter((b) => b.isUp).length;
      const weight = Math.pow(2, c);
      const colSum = activeCount * weight;
      this.totalValue += colSum;
      return colSum;
    });
  }

  _getColumnX(col) {
    const startX = this.x - ((this.columns - 1) * 34) / 2;
    return startX + col * 34;
  }

  _getSlotY(idx, isUp) {
    const topBase = this.y - 44;
    const bottomBase = this.y + 44;
    if (isUp) {
      return topBase + idx * 13;
    }
    return bottomBase - (this.beadsPerColumn - 1 - idx) * 13;
  }

  update(dt, input, player) {
    let consumedClick = false;

    // Check player proximity for keyboard bead-sliding & half-life step
    this.isPlayerNearby = false;
    if (player) {
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist < Math.max(this.width, this.height) * 0.72) {
        this.isPlayerNearby = true;
        if (input.wasKeyPressed("KeyQ") || input.wasKeyPressed("BracketRight")) {
          this.selectedCol = (this.selectedCol + 1) % this.columns;
        }
        if (input.wasKeyPressed("BracketLeft")) {
          this.selectedCol = (this.selectedCol - 1 + this.columns) % this.columns;
        }
        if (input.wasKeyPressed("KeyR") || input.wasKeyPressed("PageUp")) {
          this.slideColumnBead(this.selectedCol, true);
        }
        if (input.wasKeyPressed("KeyF") || input.wasKeyPressed("PageDown")) {
          this.slideColumnBead(this.selectedCol, false);
        }
        if (input.wasKeyPressed("KeyE") || input.wasKeyPressed("Enter")) {
          this.stepHalfLife();
        }
      }
    }

    // Handle active drag
    if (this.draggedBead) {
      const { col, idx } = this.draggedBead;
      const bead = this.rods[col][idx];
      const minY = this.y - 44;
      const maxY = this.y + 44;
      if (Math.abs(input.pointer.y - this.draggedBead.startY) > 4) {
        this.draggedBead.moved = true;
      }
      bead.targetY = Math.max(minY, Math.min(maxY, input.pointer.y));
      bead.yOffset += (bead.targetY - bead.yOffset) * Math.min(1, dt * 24);

      if (input.pointer.justReleased || !input.pointer.isDown) {
        if (this.draggedBead.moved) {
          bead.isUp = bead.yOffset < this.y;
        } else {
          bead.isUp = !bead.isUp;
        }
        bead.targetY = this._getSlotY(idx, bead.isUp);
        bead.glow = 1;
        this.draggedBead = null;
        this.recalculateSums();
      }
      consumedClick = true;
    } else {
      // Hover detection
      this.hoveredBead = null;
      for (let c = 0; c < this.columns; c++) {
        const rx = this._getColumnX(c);
        for (let b = 0; b < this.beadsPerColumn; b++) {
          const bead = this.rods[c][b];
          if (Math.hypot(input.pointer.x - rx, input.pointer.y - bead.yOffset) <= 11) {
            this.hoveredBead = { col: c, idx: b };
            break;
          }
        }
        if (this.hoveredBead) break;
      }

      if (input.pointer.justPressed && this.hoveredBead) {
        const { col, idx } = this.hoveredBead;
        this.selectedCol = col;
        this.draggedBead = { col, idx, startY: input.pointer.y, moved: false };
        consumedClick = true;
      }
    }

    // Smoothly animate all beads
    for (let c = 0; c < this.columns; c++) {
      for (let b = 0; b < this.beadsPerColumn; b++) {
        const bead = this.rods[c][b];
        if (!this.draggedBead || this.draggedBead.col !== c || this.draggedBead.idx !== b) {
          bead.yOffset += (bead.targetY - bead.yOffset) * Math.min(1, dt * 14);
        }
        bead.glow = Math.max(0, bead.glow - dt * 2.5);
      }
    }

    return consumedClick;
  }

  slideColumnBead(col, moveUp) {
    const rod = this.rods[col];
    if (!rod) return;

    if (moveUp) {
      for (let b = 0; b < this.beadsPerColumn; b++) {
        if (!rod[b].isUp) {
          rod[b].isUp = true;
          rod[b].targetY = this._getSlotY(b, true);
          rod[b].glow = 1;
          this.recalculateSums();
          break;
        }
      }
    } else {
      for (let b = this.beadsPerColumn - 1; b >= 0; b--) {
        if (rod[b].isUp) {
          rod[b].isUp = false;
          rod[b].targetY = this._getSlotY(b, false);
          rod[b].glow = 1;
          this.recalculateSums();
          break;
        }
      }
    }
  }

  applyNaturalDecay() {
    const activeCols = [];
    for (let c = 0; c < this.columns; c++) {
      if (this.rods[c].some((b) => b.isUp)) {
        activeCols.push(c);
      }
    }
    if (activeCols.length === 0) return;

    const col = activeCols[Math.floor(Math.random() * activeCols.length)];
    this.slideColumnBead(col, false);
  }

  stepHalfLife() {
    // Shift each column's active count to half of the previous, or reset if depleted
    let totalUp = 0;
    for (let c = 0; c < this.columns; c++) {
      totalUp += this.rods[c].filter((b) => b.isUp).length;
    }

    if (totalUp <= 1) {
      this._initRods();
      return;
    }

    for (let c = 0; c < this.columns; c++) {
      const currentUp = this.rods[c].filter((b) => b.isUp).length;
      const nextUp = Math.floor(currentUp / 2);
      for (let b = 0; b < this.beadsPerColumn; b++) {
        const bead = this.rods[c][b];
        bead.isUp = b < nextUp;
        bead.targetY = this._getSlotY(b, bead.isUp);
        bead.glow = 1;
      }
    }
    this.recalculateSums();
  }

  render(ctx) {
    const left = this.x - this.width / 2;
    const top = this.y - this.height / 2;

    ctx.save();

    // Arcane wood & brass frame
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(left, top, this.width, this.height, 10);
    ctx.fill();
    ctx.stroke();

    // Top title plaque with live total
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 11px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`${this.title}  [Σ ${this.totalValue}]`, this.x, top - 8);

    // Center divider bar
    ctx.strokeStyle = "rgba(217, 119, 6, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(left + 10, this.y);
    ctx.lineTo(left + this.width - 10, this.y);
    ctx.stroke();

    // Rods and beads
    for (let c = 0; c < this.columns; c++) {
      const rx = this._getColumnX(c);

      // Vertical brass rod
      const isSelectedCol = this.isPlayerNearby && this.selectedCol === c;
      ctx.strokeStyle = isSelectedCol ? "#facc15" : "#64748b";
      ctx.lineWidth = isSelectedCol ? 3 : 2.5;
      ctx.beginPath();
      ctx.moveTo(rx, top + 14);
      ctx.lineTo(rx, top + this.height - 22);
      ctx.stroke();

      let activeCount = 0;
      for (let b = 0; b < this.beadsPerColumn; b++) {
        const bead = this.rods[c][b];
        if (bead.isUp) activeCount++;

        const isHovered =
          (this.hoveredBead?.col === c && this.hoveredBead.idx === b) ||
          (this.draggedBead?.col === c && this.draggedBead.idx === b);

        ctx.save();
        ctx.translate(rx, bead.yOffset);

        if (isHovered || bead.glow > 0) {
          ctx.shadowColor = isHovered ? "#facc15" : this.accentColor;
          ctx.shadowBlur = 12;
        } else if (bead.isUp) {
          ctx.shadowColor = this.accentColor;
          ctx.shadowBlur = 6;
        }

        // Bead body
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = bead.isUp ? this.accentColor : "#334155";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = isHovered ? "#fef08a" : "#f59e0b";
        ctx.stroke();

        ctx.restore();
      }

      // Column sum & target readout
      const colSum = this.columnSums[c] ?? activeCount;
      const target = this.targetSums?.[c];
      const isBalanced = target !== undefined && colSum === target;
      ctx.fillStyle = isBalanced ? "#4ade80" : "#94a3b8";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText(target !== undefined ? `${colSum}/${target}` : `${colSum}`, rx, top + this.height - 8);
    }

    // Proximity [E] prompt
    if (this.isPlayerNearby) {
      const label = "[Q] Col  [R/F] Slide  [E] Half-Life";
      ctx.font = "bold 11px system-ui, sans-serif";
      const w = ctx.measureText(label).width + 14;
      const py = top + this.height + 16;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(this.x - w / 2, py - 10, w, 20, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, this.x, py);
    }

    ctx.restore();
  }
}
