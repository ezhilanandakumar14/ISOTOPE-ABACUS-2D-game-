export class CyclotronLab {
  constructor() {
    this.time = 0;
    this.pressure = 0.42; // 0.0 to 1.0
    this.targetPressure = 0.42;
    this.particles = [];
    this.runes = ["ᚠ", "ᚢ", "ᚦ", "ᚨ", "ᚱ", "ᚲ", "ᚷ", "ᚹ", "ᚺ", "ᚾ", "ᛁ", "ᛃ"];
    this.pillars = [
      { id: 0, overcharged: false, pulse: 0 },
      { id: 1, overcharged: false, pulse: 0 },
      { id: 2, overcharged: false, pulse: 0 },
      { id: 3, overcharged: false, pulse: 0 },
    ];
    this.hoveredTarget = null; // { type: 'pillar' | 'gauge', id?: number }
    this.nearbyTarget = null;  // { type: 'pillar' | 'gauge', id?: number, x: number, y: number }
    this.decayTimer = 0;
    this.decayInterval = 12; // seconds per half-life decay pulse
    this.decayWave = 0;
    this.decayTriggered = false;
    this.obstacles = [];
    this.obstacleSpawnTimer = 0;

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
        energy: 1.0,
        trail: [],
      });
    }
  }

  update(dt, input, width, height, player) {
    this.time += dt;

    const cx = width / 2;
    const cy = height / 2;
    const baseRadius = Math.min(width, height) * 0.36;
    const pillarDist = baseRadius * 1.32;
    const gaugeRadius = baseRadius * 0.34;

    // Detect mouse hover over gauge or pillars
    this.hoveredTarget = null;
    if (Math.hypot(input.pointer.x - cx, input.pointer.y - cy) <= gaugeRadius + 8) {
      this.hoveredTarget = { type: "gauge" };
    } else {
      for (let i = 0; i < this.pillars.length; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const px = cx + Math.cos(a) * pillarDist;
        const py = cy + Math.sin(a) * pillarDist;
        if (Math.hypot(input.pointer.x - px, input.pointer.y - py) <= 22) {
          this.hoveredTarget = { type: "pillar", id: i };
          break;
        }
      }
    }

    // Detect nearest interactive object to player for keyboard [E] / [Enter]
    this.nearbyTarget = null;
    if (player) {
      let bestDist = 72;
      const distGauge = Math.hypot(player.x - cx, player.y - cy);
      if (distGauge < gaugeRadius + 46 && distGauge < bestDist + gaugeRadius) {
        this.nearbyTarget = { type: "gauge", x: cx, y: cy - gaugeRadius - 18 };
        bestDist = distGauge;
      }
      for (let i = 0; i < this.pillars.length; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        const px = cx + Math.cos(a) * pillarDist;
        const py = cy + Math.sin(a) * pillarDist;
        const d = Math.hypot(player.x - px, player.y - py);
        if (d < 64 && d < bestDist) {
          bestDist = d;
          this.nearbyTarget = { type: "pillar", id: i, x: px, y: py - 26 };
        }
      }
    }

    // Handle click interaction on hovered object
    let consumedClick = false;
    if (input.pointer.justPressed && this.hoveredTarget) {
      this._triggerInteraction(this.hoveredTarget);
      consumedClick = true;
    }

    // Handle keyboard [E] or [Enter] interaction on nearby object
    if ((input.wasKeyPressed("KeyE") || input.wasKeyPressed("Enter")) && this.nearbyTarget) {
      this._triggerInteraction(this.nearbyTarget);
    }

    // Update pillar pulse animations
    let overchargedCount = 0;
    for (const p of this.pillars) {
      if (p.overcharged) overchargedCount++;
      p.pulse = Math.max(0, p.pulse - dt * 2.5);
    }

    // Passive pressure buildup during gameplay + pillar/channeling boosts
    const isCharging = input.isKeyDown("Space");
    const pillarBonus = overchargedCount * 0.015;
    const buildupRate = (isCharging ? 0.16 : 0.025) + pillarBonus;
    this.pressure = Math.min(1, this.pressure + buildupRate * dt);

    const speedMultiplier = 0.7 + this.pressure * 2.2;
    const ringRadii = [baseRadius * 0.93, baseRadius * 0.74, baseRadius * 0.52];
    for (const p of this.particles) {
      p.angle += p.speed * speedMultiplier * dt;
      p.energy = Math.max(0.35, Math.min(1.0, p.energy + (isCharging ? 0.35 : -0.04) * dt));

      const r = ringRadii[p.ringIndex] + p.radiusOffset;
      const px = cx + Math.cos(p.angle) * r;
      const py = cy + Math.sin(p.angle) * r;
      p.trail.push({ x: px, y: py, alpha: p.energy });
      if (p.trail.length > 7) {
        p.trail.shift();
      }
      for (const t of p.trail) {
        t.alpha *= 0.84;
      }
    }

    // Gradually spawn decaying-particle obstacles around the containment rings
    this.obstacleSpawnTimer += dt * (0.6 + this.pressure);
    if (this.obstacleSpawnTimer >= 5.5 && this.obstacles.length < 8) {
      this.obstacleSpawnTimer = 0;
      const ringIndex = Math.floor(Math.random() * 3);
      const angle = Math.random() * Math.PI * 2;
      this.obstacles.push({
        ringIndex,
        angle,
        x: cx + Math.cos(angle) * ringRadii[ringIndex],
        y: cy + Math.sin(angle) * ringRadii[ringIndex],
        radius: 13,
        life: 14,
        maxLife: 14,
        growth: 0,
      });
    }

    // Update obstacles
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.growth = Math.min(1, obs.growth + dt * 1.5);
      obs.life -= dt;
      obs.x = cx + Math.cos(obs.angle) * ringRadii[obs.ringIndex];
      obs.y = cy + Math.sin(obs.angle) * ringRadii[obs.ringIndex];
      if (obs.life <= 0) {
        this.obstacles.splice(i, 1);
      }
    }

    // Half-life decay cycle (faster at higher pressure)
    this.decayTriggered = false;
    this.decayTimer += dt * (0.75 + this.pressure * 0.75);
    if (this.decayTimer >= this.decayInterval) {
      this.decayTimer -= this.decayInterval;
      this.decayWave = 1;
      this.decayTriggered = true;
      for (const p of this.particles) {
        p.energy = Math.max(0.35, p.energy * 0.65);
      }
    }
    this.decayWave = Math.max(0, this.decayWave - dt * 1.4);

    return consumedClick;
  }

  _triggerInteraction(target) {
    if (target.type === "pillar") {
      const pillar = this.pillars[target.id];
      pillar.overcharged = !pillar.overcharged;
      pillar.pulse = 1;
    } else if (target.type === "gauge") {
      // Vent / surge pressure
      this.pressure = this.pressure > 0.65 ? 0.25 : 0.92;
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

      const pillar = this.pillars[i];
      const isHovered = this.hoveredTarget?.type === "pillar" && this.hoveredTarget.id === i;
      const coilColor = pillar.overcharged ? "#f472b6" : "#38bdf8";

      // Energy tether to outer ring
      ctx.save();
      ctx.strokeStyle = pillar.overcharged
        ? `rgba(244, 114, 182, ${0.35 + this.pressure * 0.35})`
        : `rgba(56, 189, 248, ${0.18 + this.pressure * 0.25})`;
      ctx.lineWidth = pillar.overcharged ? 2.5 : 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(cx + Math.cos(a) * baseRadius * 1.02, cy + Math.sin(a) * baseRadius * 1.02);
      ctx.stroke();
      ctx.restore();

      // Pulse wave on interaction
      if (pillar.pulse > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, 16 + (1 - pillar.pulse) * 22, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 114, 182, ${pillar.pulse * 0.8})`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Hover reticle
      if (isHovered) {
        ctx.beginPath();
        ctx.arc(px, py, 20, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Pillar housing
      ctx.beginPath();
      ctx.arc(px, py, 14, 0, Math.PI * 2);
      ctx.fillStyle = "#1e293b";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = pillar.overcharged ? "#f472b6" : "#b45309";
      ctx.stroke();

      // Glowing coil core
      ctx.save();
      ctx.shadowColor = coilColor;
      ctx.shadowBlur = pillar.overcharged ? 14 : 6;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = coilColor;
      ctx.fill();
      ctx.restore();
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

      // Decaying particle trail
      for (let i = 0; i < p.trail.length; i++) {
        const t = p.trail[i];
        const frac = (i + 1) / p.trail.length;
        ctx.save();
        ctx.globalAlpha = t.alpha * 0.45 * frac;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(t.x, t.y, p.size * frac * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.shadowColor = p.color;
      ctx.shadowBlur = (12 + this.pressure * 10) * p.energy;
      ctx.globalAlpha = 0.45 + 0.55 * p.energy;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(px, py, p.size * pulse * (0.65 + 0.35 * p.energy), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Render crystallized residue obstacles on containment rings
    for (const obs of this.obstacles) {
      const fade = Math.min(1, obs.life / 2) * obs.growth;
      const r = obs.radius * fade;
      ctx.save();
      ctx.globalAlpha = 0.85 * fade;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "rgba(127, 29, 29, 0.85)";
      ctx.strokeStyle = "#f87171";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(obs.x, obs.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(obs.x, obs.y, r * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = "#fca5a5";
      ctx.fill();
      ctx.restore();
    }

    if (this.decayWave > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, baseRadius * (1.25 - this.decayWave * 0.9), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(250, 204, 21, ${this.decayWave * 0.55})`;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }
  }

  _renderCentralPressureGauge(ctx, cx, cy, radius) {
    // Determine current zone: SAFE, WARNING, or CRITICAL
    const isCritical = this.pressure >= 0.8;
    const isWarning = this.pressure >= 0.55 && this.pressure < 0.8;
    const zoneLabel = isCritical ? "CRITICAL" : isWarning ? "WARNING" : "SAFE";
    const zoneColor = isCritical ? "#ef4444" : isWarning ? "#facc15" : "#2dd4bf";

    // Brass bezel (pulses red in critical redline)
    ctx.save();
    if (isCritical) {
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 14 + Math.sin(this.time * 10) * 8;
    }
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

    // Readout & Zone Status
    const psi = Math.round(this.pressure * 120);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${psi} AETHER`, cx, cy + radius * 0.38);

    ctx.fillStyle = zoneColor;
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.fillText(zoneLabel, cx, cy + radius * 0.62);
    ctx.restore();
  }

  _renderHud(ctx, width, height) {
    if (this.nearbyTarget) {
      const label = this.nearbyTarget.type === "pillar" ? "[E] Toggle Coil" : "[E] Vent / Surge";
      ctx.save();
      ctx.font = "bold 12px system-ui, sans-serif";
      const textWidth = ctx.measureText(label).width;
      const boxW = textWidth + 16;
      const boxH = 22;
      const bx = this.nearbyTarget.x - boxW / 2;
      const by = this.nearbyTarget.y - boxH / 2;

      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, boxW, boxH, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, this.nearbyTarget.x, this.nearbyTarget.y + 0.5);
      ctx.restore();
    }

    ctx.fillStyle = "rgba(226, 232, 240, 0.85)";
    ctx.font = "bold 16px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("ARCANE CYCLOTRON LABORATORY", 20, 32);

    ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
    ctx.font = "12px system-ui, sans-serif";
    ctx.fillText("WASD / Click: Move  |  Click / E: Interact  |  Space: Charge", 20, height - 18);
  }
}
