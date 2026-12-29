export class CyclotronLab {
  constructor() {
    this.time = 0;
    this.pressure = 0.42; // 0.0 to 1.0
    this.targetPressure = 0.42;
    this.particles = [];
    this.runes = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ"];

    this._initParticles(48);
  }

  _initParticles(count) {
    const colors = ["#38bdf8", "#a855f7", "#2dd4bf", "#f472b6", "#facc15"];
    for (let i = 0; i < count; i++) {
      const ringIndex = i % 3;
      this.particles.push({
        angle: (Math.PI * 2 * i) / count + Math.random() * 0.4,
        ringIndex,
        radiusOffset: (Math.random() - 0.5) * 14,
        speed: (0.8 + Math.random() * 1.1) * (ringIndex % 2 === 0 ? 1 : -1),
        size: 2 + Math.random() * 3,
        color: colors[i % colors.length],
        pulseOffset: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, input) {
    this.time += dt;

    // Interactive boost: hold Space or pointer down to charge the cyclotron
    const isCharging =
      input.isKeyDown("Space") || input.pointer.isDown;
    this.targetPressure = isCharging
      ? 0.86 + Math.sin(this.time * 5) * 0.06
      : 0.42 + Math.sin(this.time * 1.3) * 0.08;

    this.pressure += (this.targetPressure - this.pressure) * Math.min(1, dt * 3.5);

    const speedMultiplier = 0.7 + this.pressure * 2.2;
    for (const p of this.particles) {
      p.angle += p.speed * speedMultiplier * dt;
    }
  }

  render(ctx, width, height) {
    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.36;

    this._renderChamberBackdrop(ctx, width, height, cx, cy, baseRadius);
    this._renderContainmentRings(ctx, cx, cy, baseRadius);
    this._renderParticles(ctx, cx, cy, baseRadius);
    this._renderCentralPressureGauge(ctx, cx, cy, baseRadius * 0.34);
    this._renderHud(ctx, width, height);
  }

  _renderChamberBackdrop(ctx, width, height, cx, cy, baseRadius) {
    // Deep arcane obsidian radial gradient
    const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(width, height) * 0.7);
    bgGrad.addColorStop(0, "#171c2e");
    bgGrad.addColorStop(0.55, "#0d111c");
    bgGrad.addColorStop(1, "#06080f");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle alchemical floor grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.05)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = (cx % step); x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = (cy % step); y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // 4 Arcane containment pillars / coils around the chamber
    const pillarDist = baseRadius * 1.32;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 4) + (i * Math.PI) / 2;
      const px = cx + Math.cos(a) * pillarDist;
      const py = cy + Math.sin(a) * pillarDist;

      // Energy tether to outer ring
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.18 + this.pressure * 0.25})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx + Math.cos(a) * baseRadius * 1.02, cy + Math.sin(a) * baseRadius * 1.02);
      ctx.stroke();
      ctx.restore();

      // Pillar housing
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#b45309";
      ctx.stroke();

      // Glowing coil core
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fillStyle = "#38bdf8";
      ctx.fill();
    }
  }

  _renderContainmentRings(ctx, cx, cy, baseRadius) {
    const rings = [
      { radius: baseRadius * 1.02, width: 10, color: "#92400e", glow: "rgba(217, 119, 6, 0.35)", speed: 0.15, dashed: false },
      { radius: baseRadius * 0.84, width: 4, color: "#38bdf8", glow: "rgba(56, 189, 248, 0.55)", speed: -0.35, dashed: true },
      { radius: baseRadius * 0.64, width: 5, color: "#a855f7", glow: "rgba(168, 85, 247, 0.55)", speed: 0.55, dashed: true },
    ];

    for (const ring of rings) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(this.time * ring.speed);
      ctx.shadowColor = ring.glow;
      ctx.shadowBlur = 14 + this.pressure * 12;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = ring.width;
      if (ring.dashed) {
        ctx.setLineDash([18, 12]);
      }
      ctx.beginPath();
      ctx.arc(0, 0, ring.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Arcane runes rotating slowly on the outer brass ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * 0.08);
    ctx.fillStyle = "rgba(251, 191, 36, 0.75)";
    ctx.font = "13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < this.runes.length; i++) {
      const a = (i * Math.PI * 2) / this.runes.length;
      const rx = Math.cos(a) * baseRadius * 1.02;
      const ry = Math.sin(a) * baseRadius * 1.02;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(a + Math.PI / 2);
      ctx.fillText(this.runes[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  _renderParticles(ctx, cx, cy, baseRadius) {
    const ringRadii = [baseRadius * 0.93, baseRadius * 0.74, baseRadius * 0.52];

    for (const p of this.particles) {
      const r = ringRadii[p.ringIndex] + p.radiusOffset;
      const px = cx + Math.cos(p.angle) * r;
      const py = cy + Math.sin(p.angle) * r;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 5 + p.pulseOffset);

      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 12 + this.pressure * 10;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  _renderCentralPressureGauge(ctx, cx, cy, radius) {
    // Brass bezel
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
    const bezelGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
    bezelGrad.addColorStop(0, "#d97706");
    bezelGrad.addColorStop(0.5, "#78350f");
    bezelGrad.addColorStop(1, "#f59e0b");
    ctx.fillStyle = bezelGrad;
    ctx.fill();

    // Gauge face
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#0b1120";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    // Color-coded pressure arc (from 135 deg to 405 deg)
    const startAngle = Math.PI * 0.75;
    const endAngle = Math.PI * 2.25;
    const arcRadius = radius * 0.78;

    const zones = [
      { from: 0, to: 0.55, color: "#2dd4bf" },
      { from: 0.55, to: 0.8, color: "#facc15" },
      { from: 0.8, to: 1.0, color: "#ef4444" },
    ];
    for (const z of zones) {
      ctx.beginPath();
      ctx.arc(
        cx,
        cy,
        arcRadius,
        startAngle + z.from * (endAngle - startAngle),
        startAngle + z.to * (endAngle - startAngle)
      );
      ctx.strokeStyle = z.color;
      ctx.lineWidth = 5;
      ctx.stroke();
    }

    // Tick marks
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const a = startAngle + t * (endAngle - startAngle);
      const inner = radius * 0.62;
      const outer = radius * 0.72;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = i % 5 === 0 ? 2 : 1;
      ctx.stroke();
    }

    // Needle
    const needleAngle = startAngle + this.pressure * (endAngle - startAngle);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(needleAngle);
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(radius * 0.7, 0);
    ctx.strokeStyle = this.pressure > 0.8 ? "#f87171" : "#38bdf8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#f59e0b";
    ctx.fill();

    // Readout
    const psi = Math.round(this.pressure * 120);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${psi} AETHER`, cx, cy + radius * 0.45);
    ctx.restore();
  }

  _renderHud(ctx, width, height) {
    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("ARCANE CYCLOTRON LABORATORY", 20, 32);

    ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText("Hold SPACE or CLICK to charge containment rings", 20, height - 18);
  }
}
