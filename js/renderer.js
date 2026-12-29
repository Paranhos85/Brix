window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var canvas = null;
  var ctx = null;
  var stage = null;
  var particles = [];
  var motes = [];
  var rain = [];

  var THEMES = {
    crossroads: { top: '#121d2d', mid: '#0d1623', bot: '#070b12', beam: 'rgba(154, 209, 245, 0.14)', vig: 0.56 },
    greenpath:  { top: '#11261e', mid: '#0c1b16', bot: '#060d0b', beam: 'rgba(130, 214, 155, 0.16)', vig: 0.56 },
    tears:      { top: '#102236', mid: '#0b1829', bot: '#060c16', beam: 'rgba(135, 192, 238, 0.18)', vig: 0.6 },
    deepnest:   { top: '#1c1326', mid: '#120c1a', bot: '#07040b', beam: 'rgba(158, 122, 204, 0.15)', vig: 0.72 },
    palace:     { top: '#242c38', mid: '#171d27', bot: '#0c1018', beam: 'rgba(235, 245, 255, 0.2)', vig: 0.44 }
  };

  function init(canvasEl, stageEl) {
    canvas = canvasEl;
    stage = stageEl;
    ctx = canvas.getContext('2d');
    initMotes();
    initRain();
    resize();
  }

  function initMotes() {
    motes = [];
    for (var i = 0; i < 40; i++) {
      motes.push({
        x: Math.random() * Brix.WORLD_W,
        y: Math.random() * Brix.WORLD_H,
        r: 0.7 + Math.random() * 1.8,
        vy: 10 + Math.random() * 20,
        vx: (Math.random() - 0.5) * 12,
        alpha: 0.15 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function initRain() {
    rain = [];
    for (var i = 0; i < 34; i++) {
      rain.push({
        x: Math.random() * Brix.WORLD_W,
        y: Math.random() * Brix.WORLD_H,
        len: 14 + Math.random() * 18,
        vy: 260 + Math.random() * 140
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
      var speed = 45 + Math.random() * 165;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 24,
        size: 2 + Math.random() * 3.8,
        life: 0.32 + Math.random() * 0.42,
        maxLife: 0.74,
        color: i % 3 === 0 ? '#eef6ff' : rim,
        gravity: 240,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 9
      });
    }
  }

  function updateEffects(dt) {
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.phase += dt * 1.5;
      m.y -= m.vy * dt;
      m.x += (m.vx + Math.sin(m.phase) * 8) * dt;
      if (m.y < -10) { m.y = Brix.WORLD_H + 10; m.x = Math.random() * Brix.WORLD_W; }
      if (m.x < -10) m.x = Brix.WORLD_W + 10;
      if (m.x > Brix.WORLD_W + 10) m.x = -10;
    }

    if (Brix.state.theme === 'tears') {
      for (var r = 0; r < rain.length; r++) {
        var d = rain[r];
        d.y += d.vy * dt;
        d.x -= 28 * dt;
        if (d.y > Brix.WORLD_H + 20) {
          d.y = -20;
          d.x = Math.random() * (Brix.WORLD_W + 40);
        }
      }
    }

    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(j, 1); continue; }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }

    var after = Brix.paddle.afterimages;
    for (var a = after.length - 1; a >= 0; a--) {
      after[a].life -= dt;
      if (after[a].life <= 0) after.splice(a, 1);
    }

    if (Brix.state.shakeTime > 0) {
      Brix.state.shakeTime = Math.max(0, Brix.state.shakeTime - dt);
      if (Brix.state.shakeTime === 0) Brix.state.shakeAmp = 0;
    }
  }

  function drawBackground() {
    var W = Brix.WORLD_W;
    var H = Brix.WORLD_H;
    var t = THEMES[Brix.state.theme] || THEMES.crossroads;

    var bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, t.top);
    bg.addColorStop(0.55, t.mid);
    bg.addColorStop(1, t.bot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    var beam = ctx.createRadialGradient(W / 2, -20, 12, W / 2, 120, 340);
    beam.addColorStop(0, t.beam);
    beam.addColorStop(0.6, 'rgba(95, 136, 175, 0.04)');
    beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, W, H);

    // Chuva sutil na Cidade das Lágrimas
    if (Brix.state.theme === 'tears' && (!Brix.settings || Brix.settings.rain !== false)) {
      ctx.strokeStyle = 'rgba(155, 205, 240, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var r = 0; r < rain.length; r++) {
        var d = rain[r];
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - 3, d.y + d.len);
      }
      ctx.stroke();
    }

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
    ctx.strokeStyle = 'rgba(200, 220, 240, 0.05)';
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
    if (b.indestructible) return;
    var damage = b.maxHp - b.hp;
    if (damage <= 0) return;

    ctx.save();
    ctx.strokeStyle = 'rgba(235, 248, 255, 0.88)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(b.x + b.w * 0.28, b.y);
    ctx.lineTo(b.x + b.w * 0.42, b.y + b.h * 0.48);
    ctx.lineTo(b.x + b.w * 0.34, b.y + b.h);
    if (damage >= 2) {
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
    var nowPulse = 0.65 + 0.35 * Math.sin(performance.now() * 0.008);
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

      ctx.strokeStyle = b.indestructible ? '#5c6c82' : b.color.rim;
      ctx.lineWidth = b.maxHp >= 2 || b.explosive ? 1.35 : 1;
      ctx.beginPath();
      ctx.moveTo(b.x + 1, b.y + 0.5);
      ctx.lineTo(b.x + b.w - 1, b.y + 0.5);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(8, 12, 20, 0.6)';
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1);

      var cx = b.x + b.w / 2;
      var cy = b.y + b.h / 2;

      if (b.indestructible) {
        // Cruz metálica para pilares indestrutíveis
        ctx.strokeStyle = 'rgba(130, 150, 175, 0.38)';
        ctx.beginPath();
        ctx.moveTo(b.x + 6, b.y + 5);
        ctx.lineTo(b.x + b.w - 6, b.y + b.h - 5);
        ctx.moveTo(b.x + b.w - 6, b.y + 5);
        ctx.lineTo(b.x + 6, b.y + b.h - 5);
        ctx.stroke();
      } else if (b.explosive) {
        // Núcleo pulsante âmbar/laranja do Selo de Ruptura
        ctx.fillStyle = 'rgba(255, 224, 175, ' + (0.65 * nowPulse).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 200, 130, 0.75)';
        ctx.beginPath();
        ctx.arc(cx, cy, 6.2, 0, Math.PI * 2);
        ctx.stroke();
      } else if (b.notch) {
        ctx.strokeStyle = b.maxHp >= 2 ? 'rgba(244, 248, 255, 0.5)' : 'rgba(235, 244, 255, 0.25)';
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

  function drawCapsules() {
    for (var i = 0; i < Brix.capsules.length; i++) {
      var cap = Brix.capsules[i];
      var glowR = cap.r * (1.9 + 0.2 * Math.sin(cap.phase));
      var g = ctx.createRadialGradient(cap.x, cap.y, 1, cap.x, cap.y, glowR);
      g.addColorStop(0, cap.rim);
      g.addColorStop(0.5, cap.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cap.x, cap.y, glowR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cap.color;
      ctx.strokeStyle = cap.rim;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cap.x, cap.y - cap.r);
      ctx.lineTo(cap.x + cap.r, cap.y);
      ctx.lineTo(cap.x, cap.y + cap.r);
      ctx.lineTo(cap.x - cap.r, cap.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#070b12';
      ctx.font = 'bold 9px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var sym = cap.type === 'multi' ? '3' : (cap.type === 'wide' ? '↔' : '2x');
      ctx.fillText(sym, cap.x, cap.y + 0.5);
    }
  }

  function drawShockwaves() {
    for (var i = 0; i < Brix.shockwaves.length; i++) {
      var sw = Brix.shockwaves[i];
      var alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPaddle() {
    var p = Brix.paddle;
    var s = Brix.state;

    // Rastros de dash
    for (var a = 0; a < p.afterimages.length; a++) {
      var img = p.afterimages[a];
      var alpha = (img.life / 0.22) * 0.35;
      ctx.fillStyle = 'rgba(180, 226, 255, ' + alpha.toFixed(3) + ')';
      ctx.fillRect(img.x + 6, p.y + 1, img.w - 12, p.h - 2);
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.fillRect(p.x + 2, p.y + 4, p.w - 4, p.h);

    var pg = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    if (s.furyTimer > 0) {
      pg.addColorStop(0, '#fff2d6');
      pg.addColorStop(0.55, '#d99a56');
      pg.addColorStop(1, '#5e3412');
    } else if (s.wideTimer > 0) {
      pg.addColorStop(0, '#f2ffe8');
      pg.addColorStop(0.55, '#8ab084');
      pg.addColorStop(1, '#2b4029');
    } else {
      pg.addColorStop(0, '#eef3f8');
      pg.addColorStop(0.55, '#8ea1b5');
      pg.addColorStop(1, '#334155');
    }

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

    ctx.strokeStyle = s.soulTimer > 0 ? '#9ad1f5' : 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = s.soulTimer > 0 ? 1.8 : 1.2;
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

  function drawBalls() {
    var piercing = Brix.state.soulTimer > 0;
    var fury = Brix.state.furyTimer > 0;
    var speedRatio = Math.max(0, Math.min(1,
      (Brix.getTargetSpeed() - Brix.ballConfig.baseSpeed) /
      (Brix.ballConfig.maxSpeed - Brix.ballConfig.baseSpeed)
    ));

    for (var bIdx = 0; bIdx < Brix.balls.length; bIdx++) {
      var ball = Brix.balls[bIdx];
      var trailColor = piercing
        ? '130, 224, 255'
        : (fury ? '255, 192, 110' : (speedRatio > 0.45 ? '145, 210, 255' : '175, 220, 250'));

      for (var i = 0; i < ball.trail.length; i++) {
        var t = ball.trail[i];
        var frac = (i + 1) / ball.trail.length;
        ctx.fillStyle = 'rgba(' + trailColor + ', ' + (frac * (0.28 + speedRatio * 0.2)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(t.x, t.y, ball.r * frac * (piercing ? 1.08 : 0.94), 0, Math.PI * 2);
        ctx.fill();
      }

      var haloR = ball.r * (piercing ? 3.4 : (2.7 + speedRatio * 0.6));
      var halo = ctx.createRadialGradient(ball.x, ball.y, 1, ball.x, ball.y, haloR);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.35, 'rgba(' + trailColor + ', 0.55)');
      halo.addColorStop(1, 'rgba(' + trailColor + ', 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, haloR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = piercing ? '#e6fbff' : (fury ? '#fff4d6' : '#f8fbff');
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();
    }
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

  function drawFloatTexts() {
    for (var i = 0; i < Brix.floatTexts.length; i++) {
      var ft = Brix.floatTexts[i];
      var alpha = Math.max(0, ft.life / ft.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold ' + Math.round(13 * ft.scale) + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  function drawVignette() {
    var W = Brix.WORLD_W;
    var H = Brix.WORLD_H;
    var t = THEMES[Brix.state.theme] || THEMES.crossroads;
    var vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.32, W / 2, H / 2, H * 0.68);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(2, 4, 8, ' + t.vig + ')');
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
    drawShockwaves();
    drawBricks();
    drawCapsules();
    drawPaddle();
    drawBalls();
    drawParticles();
    drawFloatTexts();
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
