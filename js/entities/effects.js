// Particles, explosion shockwaves, scorch marks, pickups, and floating text

export function spawnParticles(state, x, y, count, color, maxSpeed = 160, life = 0.4, size = 3.5) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = Math.random() * maxSpeed;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      color,
      life: life * (0.6 + Math.random() * 0.6),
      maxLife: life,
      size: size * (0.6 + Math.random() * 0.7),
    });
  }
}

export function spawnShockwave(state, x, y, maxRadius, color = "#ff9f43") {
  state.shockwaves.push({ x, y, r: 8, maxRadius, color, life: 0.34, maxLife: 0.34 });
}

export function spawnScorch(state, x, y, r) {
  state.scorchMarks.push({ x, y, r });
  if (state.scorchMarks.length > 40) state.scorchMarks.shift();
}

export function spawnFloatingText(state, x, y, text, color = "#fff") {
  state.floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
}

export function updateEffects(state, dt) {
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.92;
    pt.vy *= 0.92;
    pt.life -= dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.life -= dt;
    const t = 1 - sw.life / sw.maxLife;
    sw.r = 8 + (sw.maxRadius - 8) * t;
    if (sw.life <= 0) state.shockwaves.splice(i, 1);
  }

  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.y -= 28 * dt;
    ft.life -= dt;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }
}

export function renderGroundEffects(ctx, state) {
  for (const s of state.scorchMarks) {
    ctx.fillStyle = "rgba(8, 6, 12, 0.55)";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pickups
  for (const pk of state.pickups) {
    const bob = Math.sin(state.time * 5 + pk.x) * 3;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = pk.type === "cash" ? "#2ecc71" : pk.type === "hp" ? "#ff4d6d" : "#00d9ff";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff";
    ctx.stroke();

    ctx.fillStyle = "#090714";
    ctx.font = "900 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(pk.type === "cash" ? "$" : pk.type === "hp" ? "+" : "A", 0, 3.5);
    ctx.restore();
  }
}

export function renderTopEffects(ctx, state) {
  for (const sw of state.shockwaves) {
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 5 * alpha;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = "800 13px sans-serif";
  ctx.textAlign = "center";
  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}
