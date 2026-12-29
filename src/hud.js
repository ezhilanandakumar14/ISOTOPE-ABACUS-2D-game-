export class GameHUD {
  render(ctx, width, height, { cyclotron, abacusRigs, ledger }) {
    ctx.save();

    // Top-left: Title, Ledger Progress, and Pressure Level
    const leftW = 248;
    const leftH = 68;
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(14, 14, leftW, leftH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("ARCANE CYCLOTRON LAB", 24, 33);

    // Balanced columns progress
    let balancedCols = 0;
    let totalCols = 0;
    for (const rig of abacusRigs) {
      totalCols += rig.columns;
      for (let c = 0; c < rig.columns; c++) {
        if (rig.columnSums[c] === rig.targetSums?.[c]) {
          balancedCols++;
        }
      }
    }

    ctx.fillStyle = balancedCols === totalCols ? "#4ade80" : "#cbd5e1";
    ctx.font = "bold 11px monospace";
    ctx.fillText(`PROGRESS: ${balancedCols}/${totalCols} COLS`, 24, 52);

    // Pressure level & zone
    const pct = Math.round(cyclotron.pressure * 100);
    const isCrit = cyclotron.pressure >= 0.8;
    const isWarn = cyclotron.pressure >= 0.55 && cyclotron.pressure < 0.8;
    const pColor = isCrit ? "#f87171" : isWarn ? "#facc15" : "#2dd4bf";
    const pZone = isCrit ? "CRIT" : isWarn ? "WARN" : "SAFE";

    ctx.fillStyle = pColor;
    ctx.fillText(`PRESSURE: ${pct}% (${pZone})`, 24, 70);

    // Level 1 Tutorial Instructions
    if (ledger.level === 1 && ledger.state === "active") {
      const tutW = 280;
      const tutH = 82;
      const tx = width - tutW - 20;
      const ty = 70;

      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(tx, ty, tutW, tutH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 11px Georgia, serif";
      ctx.fillText("TUTORIAL GUIDE", tx + 12, ty + 18);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "11px system-ui, sans-serif";
      ctx.fillText("• Beads: Click/drag or [Q] + [R/F] nearby", tx + 12, ty + 36);
      ctx.fillText("• Balance: Match each column's sum/target", tx + 12, ty + 53);
      ctx.fillText("• Gauge: Click center or [E] to vent pressure", tx + 12, ty + 70);
    }

    // Bottom-center: Compact Column Sums vs Target Values for both rigs
    const summaryW = 420;
    const summaryH = 44;
    const sx = (width - summaryW) / 2;
    const sy = height - summaryH - 12;

    ctx.fillStyle = "rgba(15, 23, 42, 0.86)";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(sx, sy, summaryW, summaryH, 8);
    ctx.fill();
    ctx.stroke();

    const halfW = summaryW / 2;
    abacusRigs.forEach((rig, idx) => {
      const rx = sx + idx * halfW + 12;
      ctx.fillStyle = rig.accentColor;
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText(rig.title.replace(" ABACUS", ""), rx, sy + 15);

      let colX = rx;
      for (let c = 0; c < rig.columns; c++) {
        const cur = rig.columnSums[c] ?? 0;
        const tgt = rig.targetSums?.[c] ?? 0;
        const ok = cur === tgt;
        ctx.fillStyle = ok ? "#4ade80" : "#e2e8f0";
        ctx.font = "bold 11px monospace";
        ctx.fillText(`${cur}/${tgt}`, colX, sy + 33);
        colX += 46;
      }
    });

    ctx.restore();
  }
}
