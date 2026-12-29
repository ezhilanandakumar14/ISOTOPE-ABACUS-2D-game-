export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.speed = 220;
    this.facing = 1; // 1 = right, -1 = left
    this.animTime = 0;
    this.moveBlend = 0;
    this.isChanneling = false;
    this.moveTarget = null;
  }

  update(dt, input, width, height, clickConsumed = false, obstacles = []) {
    this.animTime += dt;

    let moveX = 0;
    let moveY = 0;
    if (input.isKeyDown("KeyA") || input.isKeyDown("ArrowLeft")) moveX -= 1;
    if (input.isKeyDown("KeyD") || input.isKeyDown("ArrowRight")) moveX += 1;
    if (input.isKeyDown("KeyW") || input.isKeyDown("ArrowUp")) moveY -= 1;
    if (input.isKeyDown("KeyS") || input.isKeyDown("ArrowDown")) moveY += 1;

    if (moveX !== 0 || moveY !== 0) {
      this.moveTarget = null;
      const inv = 1 / Math.SQRT2;
      if (moveX !== 0 && moveY !== 0) {
        moveX *= inv;
        moveY *= inv;
      }
    } else if (input.pointer.justPressed && !clickConsumed) {
      const margin = 36;
      this.moveTarget = {
        x: Math.max(margin, Math.min(width - margin, input.pointer.x)),
        y: Math.max(margin, Math.min(height - margin, input.pointer.y)),
      };
    }

    if (this.moveTarget) {
      const dx = this.moveTarget.x - this.x;
      const dy = this.moveTarget.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        this.moveTarget = null;
      } else {
        moveX = dx / dist;
        moveY = dy / dist;
      }
    }

    if (moveX !== 0) {
      this.facing = moveX > 0 ? 1 : -1;
    }

    const targetVx = moveX * this.speed;
    const targetVy = moveY * this.speed;
    const accel = Math.min(1, dt * 12);

    this.vx += (targetVx - this.vx) * accel;
    this.vy += (targetVy - this.vy) * accel;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Keep player inside the laboratory chamber
    const margin = 36;
    this.x = Math.max(margin, Math.min(width - margin, this.x));
    this.y = Math.max(margin, Math.min(height - margin, this.y));

    // Smooth repulsion from containment ring obstacles
    for (const obs of obstacles) {
      if (obs.growth < 0.5) continue;
      const dx = this.x - obs.x;
      const dy = this.y - obs.y;
      const dist = Math.hypot(dx, dy);
      const minDist = obs.radius + 16;
      if (dist > 0 && dist < minDist) {
        const push = (minDist - dist) / minDist;
        this.x += (dx / dist) * (minDist - dist);
        this.y += (dy / dist) * (minDist - dist);
        this.vx += (dx / dist) * push * 260;
        this.vy += (dy / dist) * push * 260;
      }
    }

    const speedRatio = Math.min(1, Math.hypot(this.vx, this.vy) / this.speed);
    this.moveBlend += (speedRatio - this.moveBlend) * Math.min(1, dt * 10);

    this.isChanneling = input.isKeyDown("Space") || input.pointer.isDown;
  }

  render(ctx) {
    if (this.moveTarget) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.moveTarget.x, this.moveTarget.y, 8 + Math.sin(this.animTime * 8) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    const bob =
      Math.sin(this.animTime * 3.2) * 2.2 * (1 - this.moveBlend) +
      Math.sin(this.animTime * 11) * 3.0 * this.moveBlend;
    const lean = (this.vx / this.speed) * 0.14;
    const cloakSway = Math.sin(this.animTime * 8) * 4 * this.moveBlend;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Ground shadow
    ctx.beginPath();
    ctx.ellipse(0, 22, 16, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fill();

    ctx.translate(0, bob);
    ctx.rotate(lean);
    ctx.scale(this.facing, 1);

    // Flowing arcane cloak
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.quadraticCurveTo(-16 - cloakSway, 12, -13 - cloakSway, 20);
    ctx.lineTo(12, 20);
    ctx.quadraticCurveTo(14, 10, 9, -4);
    ctx.closePath();
    const robeGrad = ctx.createLinearGradient(0, -6, 0, 20);
    robeGrad.addColorStop(0, "#1e3a8a");
    robeGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = robeGrad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#f59e0b";
    ctx.stroke();

    // Inner tunic / scarf
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(6, -2);
    ctx.lineTo(4, 10);
    ctx.lineTo(-4, 10);
    ctx.closePath();
    ctx.fillStyle = "#0d9488";
    ctx.fill();

    // Head
    ctx.beginPath();
    ctx.arc(0, -10, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = "#fde68a";
    ctx.fill();

    // Glowing eyes
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(3.5, -10.5, 1.6, 0, Math.PI * 2);
    ctx.fill();

    // Pointed alchemist hat
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.quadraticCurveTo(0, -18, 14, -14);
    ctx.lineTo(2, -32);
    ctx.quadraticCurveTo(-4, -22, -14, -14);
    ctx.closePath();
    ctx.fillStyle = "#1e1b4b";
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#d97706";
    ctx.stroke();

    // Hat rune gem
    ctx.beginPath();
    ctx.arc(2, -20, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = "#38bdf8";
    ctx.fill();

    // Floating arcane staff
    const staffBob = Math.sin(this.animTime * 4.5) * 3;
    const orbGlow = this.isChanneling ? 18 : 10;
    const orbColor = this.isChanneling ? "#f472b6" : "#38bdf8";

    ctx.save();
    ctx.translate(15, staffBob);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 18);
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.shadowColor = orbColor;
    ctx.shadowBlur = orbGlow;
    ctx.beginPath();
    ctx.arc(0, -16, this.isChanneling ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = orbColor;
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}
