window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var canvas = null;
  var ctx = null;
  var stage = null;
  var particles = [];
  var motes = [];

  function init(canvasEl, stageEl) {
    canvas = canvasEl;
    stage = stageEl;
    ctx = canvas.getContext('2d');
    initMotes();
    resize();
  }

  function initMotes() {
    motes = [];
    for (var i = 0; i < 42; i++) {
      motes.push({
        x: Math.random() * Brix.WORLD_W,
        y: Math.random() * Brix.WORLD_H,
        r: 0.7 + Math.random() * 1.8,
        vy: 8 + Math.random() * 17,
        vx: (Math.random() - 0.5) * 10,
        alpha: 0.14 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function clearParticles() {
    particles = [];
  }

  function resize() {
    if (!canvas || !stage) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = stage.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    ctx.setTransform(canvas.width / Brix.WORLD_W, 0, 0, canvas.height / Brix.WORLD_H, 0, 0);
  }

  function spawnBurst(x, y, color, count) {
    var rim = (color && color.rim) ? color.rim : '#eef6ff';
    for (var i = 0; i < count; i++) {
      var angle = Math.random() * Math.PI * 2;
      var speed = 35 + Math.random() * 145;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        size: 2 + Math.random() * 3.6,
        life: 0.35 + Math.random() * 0.42,
        maxLife: 0.77,
        color: i % 3 === 0 ? '#eef6ff' : rim,
        gravity: 220,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8
      });
    }
  }

  function updateEffects(dt) {
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.phase += dt * 1.4;
      m.y -= m.vy * dt;
      m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
      if (m.y < -10) {
        m.y = Brix.WORLD_H + 10;
        m.x = Math.random() * Brix.WORLD_W;
      }
      if (m.x < -10) m.x = Brix.WORLD_W + 10;
      if (m.x > Brix.WORLD_W + 10) m.x = -10;
    }

    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(j, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    if (Brix.state.shakeTime > 0) {
      Brix.state.shakeTime = Math.max(0, Brix.state.shakeTime - dt);
      if (Brix.state.shakeTime === 0) Brix.state.shakeAmp = 0;
    }
  }

  function drawBackground() {
    var W = Brix.WORLD_W;
    var H = Brix.WORLD_H;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#121d2d');
    bg.addColorStop(0.55, '#0d1623');
    bg.addColorStop(1, '#070b12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var beam = ctx.createRadialGradient(W / 2, -20, 12, W / 2, 120, 320);
    beam.addColorStop(0, 'rgba(154, 209, 245, 0.14)');
    beam.addColorStop(0.55, 'rgba(95, 136, 175, 0.05)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, W, H);

    // Pilares laterais
    ctx.fillStyle = 'rgba(5, 8, 14, 0.65)';
    ctx.fillRect(0, 0, Brix.WALL_LEFT, H);
    ctx.fillRect(Brix.WALL_RIGHT, 0, W - Brix.WALL_RIGHT, H);
    ctx.strokeStyle = 'rgba(180, 205, 230, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Brix.WALL_LEFT + 0.5, 0);
    ctx.lineTo(Brix.WALL_LEFT + 0.5, H);
    ctx.moveTo(Brix.WALL_RIGHT - 0.5, 0);
    ctx.lineTo(Brix.WALL_RIGHT - 0.5, H);
    ctx.stroke();

    // Arco gótico sutil ao fundo
    ctx.strokeStyle = 'rgba(170, 195, 220, 0.05)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(W / 2, 230, 175, Math.PI, 0);
    ctx.stroke();

    // Esporos luminosos
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var pulse = 0.7 + 0.3 * Math.sin(m.phase);
      ctx.fillStyle = 'rgba(215, 235, 250, ' + (m.alpha * pulse).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCracks(b) {
    var damage = b.maxHp - b.hp;
    if (damage <= 0) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.85)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    // Primeira rachadura
    ctx.moveTo(b.x + b.w * 0.28, b.y);
    ctx.lineTo(b.x + b.w * 0.42, b.y + b.h * 0.48);
    ctx.lineTo(b.x + b.w * 0.34, b.y + b.h);
    if (damage >= 2) {
      // Segunda rachadura para selos de 3 HP
      ctx.moveTo(b.x + b.w * 0.72, b.y);
      ctx.lineTo(b.x + b.w * 0.58, b.y + b.h * 0.56);
      ctx.lineTo(b.x + b.w * 0.68, b.y + b.h);
      ctx.moveTo(b.x + b.w * 0.42, b.y + b.h * 0.48);
      ctx.lineTo(b.x + b.w * 0.58, b.y + b.h * 0.56);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawBricks() {
    var bricks = Brix.bricks;
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;

      ctx.fillStyle = b.color.glow;
      ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);

      var grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      grad.addColorStop(0, b.color.fill);
      grad.addColorStop(1, b.color.dark);
      ctx.fillStyle = grad;
      ctx.fillRect(b.x, b.y, b.w, b.h);

      ctx.strokeStyle = b.color.rim;
      ctx.lineWidth = b.maxHp >= 2 ? 1.3 : 1;
      ctx.beginPath();
      ctx.moveTo(b.x + 1, b.y + 0.5);
      ctx.lineTo(b.x + b.w - 1, b.y + 0.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(8, 12, 20, 0.58)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

      if (b.notch) {
        var cx = b.x + b.w / 2;
        var cy = b.y + b.h / 2;
        ctx.strokeStyle = b.maxHp >= 2 ? 'rgba(244, 248, 255, 0.48)' : 'rgba(235, 244, 255, 0.25)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx + 4, cy);
        ctx.lineTo(cx, cy + 4);
        ctx.lineTo(cx - 4, cy);
        ctx.closePath();
        ctx.stroke();
      }

      drawCracks(b);
    }
  }

  function drawPaddle() {
    var p = Brix.paddle;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(p.x + 2, p.y + 4, p.w - 4, p.h);

    var pg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    pg.addColorStop(0, '#eef3f8');
    pg.addColorStop(0.55, '#8ea1b5');
    pg.addColorStop(1, '#334155');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(p.x + 8, p.y);
    ctx.lineTo(p.x + p.w - 8, p.y);
    ctx.lineTo(p.x + p.w, p.y + p.h / 2);
    ctx.lineTo(p.x + p.w - 10, p.y + p.h);
    ctx.lineTo(p.x + 10, p.y + p.h);
    ctx.lineTo(p.x, p.y + p.h / 2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x + 10, p.y + 1);
    ctx.lineTo(p.x + p.w - 10, p.y + 1);
    ctx.stroke();

    var cx = p.x + p.w / 2;
    var cy = p.y + p.h / 2;
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 3.5);
    ctx.lineTo(cx + 4, cy);
    ctx.lineTo(cx, cy + 3.5);
    ctx.lineTo(cx - 4, cy);
    ctx.closePath();
    ctx.fill();
  }

  function drawBall() {
    var ball = Brix.ball;
    for (var i = 0; i < ball.trail.length; i++) {
      var t = ball.trail[i];
      var frac = (i + 1) / ball.trail.length;
      ctx.fillStyle = 'rgba(175, 220, 250, ' + (frac * 0.28).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(t.x, t.y, ball.r * frac * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }

    var halo = ctx.createRadialGradient(ball.x, ball.y, 1, ball.x, ball.y, ball.r * 2.8);
    halo.addColorStop(0, 'rgba(235, 248, 255, 0.95)');
    halo.addColorStop(0.35, 'rgba(154, 209, 245, 0.42)');
    halo.addColorStop(1, 'rgba(154, 209, 245, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r * 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fbff';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawParticles() {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
  }

  function drawVignette() {
    var W = Brix.WORLD_W;
    var H = Brix.WORLD_H;
    var vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, H * 0.68);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 4, 8, 0.58)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  function render() {
    if (!ctx) return;
    ctx.save();
    if (Brix.state.shakeTime > 0) {
      var dx = (Math.random() - 0.5) * 2 * Brix.state.shakeAmp;
      var dy = (Math.random() - 0.5) * 2 * Brix.state.shakeAmp;
      ctx.translate(dx, dy);
    }
    drawBackground();
    drawBricks();
    drawPaddle();
    drawBall();
    drawParticles();
    drawVignette();
    ctx.restore();
  }

  Brix.renderer = {
    init: init,
    resize: resize,
    initMotes: initMotes,
    clearParticles: clearParticles,
    spawnBurst: spawnBurst,
    updateEffects: updateEffects,
    render: render
  };
})(window.Brix);
