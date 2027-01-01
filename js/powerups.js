window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var TYPES = [
    { id: 'multi', label: 'MULTIORBE', color: '#9ad1f5', rim: '#eef6ff', weight: 38 },
    { id: 'wide', label: 'LÂMINA', color: '#c9e0b5', rim: '#f4ffeb', weight: 34 },
    { id: 'fury', label: 'FÚRIA x2', color: '#f2b86d', rim: '#fff1d6', weight: 28 }
  ];

  function pickType() {
    var total = 0;
    for (var i = 0; i < TYPES.length; i++) total += TYPES[i].weight;
    var roll = Math.random() * total;
    for (var j = 0; j < TYPES.length; j++) {
      roll -= TYPES[j].weight;
      if (roll <= 0) return TYPES[j];
    }
    return TYPES[0];
  }

  function addFloatText(x, y, text, color, scale) {
    Brix.floatTexts.push({
      x: x,
      y: y,
      text: text,
      color: color || '#eef6ff',
      life: 0.75,
      maxLife: 0.75,
      scale: scale || 1
    });
  }

  function chargeSoul(amount) {
    var s = Brix.state;
    if (s.soulTimer > 0) return;
    var prevFull = s.soul >= s.soulMax;
    s.soul = Math.min(s.soulMax, s.soul + amount);
    if (!prevFull && s.soul >= s.soulMax) {
      addFloatText(Brix.WORLD_W / 2, Brix.paddle.y - 34, 'ALMA PRONTA (E)', '#bfe7ff', 1.15);
    }
  }

  function healWithSoul() {
    var s = Brix.state;
    if (s.mode !== 'playing' || s.soul < s.soulMax || s.soulTimer > 0) return false;
    if (s.lives >= s.maxLives) {
      addFloatText(Brix.paddle.x + Brix.paddle.w / 2, Brix.paddle.y - 28, 'VIDA CHEIA', '#c9e0b5', 0.95);
      return false;
    }
    s.soul = 0;
    s.lives = Math.min(s.maxLives, s.lives + 1);
    if (Brix.audio && Brix.audio.playHeal) Brix.audio.playHeal();
    if (Brix.physics) Brix.physics.addShake(2.8, 0.14);
    addFloatText(Brix.paddle.x + Brix.paddle.w / 2, Brix.paddle.y - 30, '+1 VIDA', '#d8f5d0', 1.25);
    if (Brix.renderer) {
      Brix.renderer.spawnBurst(Brix.paddle.x + Brix.paddle.w / 2, Brix.paddle.y, { rim: '#d8f5d0' }, 14);
    }
    Brix.shockwaves.push({
      x: Brix.paddle.x + Brix.paddle.w / 2,
      y: Brix.paddle.y,
      r: 10,
      maxR: 150,
      life: 0.42,
      maxLife: 0.42,
      color: 'rgba(201, 224, 181, 0.8)'
    });
    return true;
  }

  function activateSoul() {
    var s = Brix.state;
    if (s.mode !== 'playing' || s.soul < s.soulMax || s.soulTimer > 0) return false;
    s.soul = 0;
    s.soulTimer = 4.6;
    if (Brix.audio && Brix.audio.playSoulActivate) Brix.audio.playSoulActivate();
    if (Brix.physics) Brix.physics.addShake(4.2, 0.16);
    addFloatText(Brix.paddle.x + Brix.paddle.w / 2, Brix.paddle.y - 30, 'FOCO DE ALMA!', '#eef6ff', 1.25);
    Brix.shockwaves.push({
      x: Brix.paddle.x + Brix.paddle.w / 2,
      y: Brix.paddle.y,
      r: 12,
      maxR: 220,
      life: 0.38,
      maxLife: 0.38,
      color: 'rgba(154, 209, 245, 0.75)'
    });
    return true;
  }

  function maybeDropCapsule(x, y, isSpecial) {
    var chance = isSpecial ? 0.55 : 0.22;
    if (Math.random() > chance) return;
    var type = pickType();
    Brix.capsules.push({
      x: x,
      y: y,
      vy: 145 + Math.random() * 25,
      r: 11,
      type: type.id,
      label: type.label,
      color: type.color,
      rim: type.rim,
      phase: Math.random() * Math.PI * 2
    });
  }

  function applyCapsule(cap) {
    var s = Brix.state;
    var p = Brix.paddle;
    if (Brix.audio && Brix.audio.playPowerup) Brix.audio.playPowerup();

    if (cap.type === 'multi') {
      var source = Brix.balls[0];
      if (source && s.ballAttached) {
        source.x = p.x + p.w / 2;
        Brix.physics.launchBall();
      }
      if (source) {
        var speed = Brix.getTargetSpeed();
        var angles = [-0.45, 0.45];
        for (var i = 0; i < angles.length; i++) {
          if (Brix.balls.length >= 6) break;
          var baseAngle = Math.atan2(source.vy || -speed, source.vx || 0);
          var a = baseAngle + angles[i];
          var ny = Math.sin(a) * speed;
          if (Math.abs(ny) < speed * 0.28) ny = (ny >= 0 ? 1 : -1) * speed * 0.38;
          var nx = Math.cos(a) * speed;
          Brix.balls.push(Brix.createBall(source.x, source.y, nx, ny));
        }
      }
      addFloatText(p.x + p.w / 2, p.y - 24, 'MULTIORBE!', cap.color, 1.15);
    } else if (cap.type === 'wide') {
      var center = p.x + p.w / 2;
      s.wideTimer = 10;
      p.w = 144;
      p.x = Math.max(Brix.WALL_LEFT + 2, Math.min(Brix.WALL_RIGHT - 2 - p.w, center - p.w / 2));
      addFloatText(center, p.y - 24, 'LÂMINA LARGA!', cap.color, 1.12);
    } else if (cap.type === 'fury') {
      s.furyTimer = 8;
      if (Brix.physics && Brix.physics.normalizeAllBallSpeeds) {
        Brix.physics.normalizeAllBallSpeeds();
      }
      addFloatText(p.x + p.w / 2, p.y - 24, 'FÚRIA x2!', cap.color, 1.2);
    }

    if (Brix.renderer) {
      Brix.renderer.spawnBurst(cap.x, cap.y, { rim: cap.rim }, 10);
    }
  }

  function triggerExplosion(originBrick, hooks) {
    var cx = originBrick.x + originBrick.w / 2;
    var cy = originBrick.y + originBrick.h / 2;
    var radius = 78;

    Brix.shockwaves.push({
      x: cx,
      y: cy,
      r: 8,
      maxR: radius + 12,
      life: 0.34,
      maxLife: 0.34,
      color: 'rgba(255, 168, 92, 0.85)'
    });

    if (Brix.audio && Brix.audio.playExplode) Brix.audio.playExplode();
    if (Brix.physics) Brix.physics.addShake(5.5, 0.16);
    Brix.state.hitstop = Math.max(Brix.state.hitstop, 0.025);
    addFloatText(cx, cy - 6, 'RUPTURA!', '#ffd1a3', 1.15);

    var chain = [];
    for (var i = 0; i < Brix.bricks.length; i++) {
      var other = Brix.bricks[i];
      if (!other.alive || other.indestructible || other === originBrick) continue;
      var ox = other.x + other.w / 2;
      var oy = other.y + other.h / 2;
      if (Math.hypot(ox - cx, oy - cy) <= radius) {
        other.hp -= 1;
        if (other.hp <= 0) {
          other.alive = false;
          Brix.state.bricksBrokenInStage += 1;
          var mult = Brix.state.furyTimer > 0 ? 2 : 1;
          Brix.state.score += other.points * mult;
          chargeSoul(2);
          if (Brix.renderer) Brix.renderer.spawnBurst(ox, oy, other.color, 9);
          if (other.explosive) chain.push(other);
        } else {
          if (Brix.renderer) Brix.renderer.spawnBurst(ox, oy, other.color, 4);
        }
      }
    }

    if (Brix.state.gameMode === 'endless') {
      if (Brix.state.score > Brix.state.endlessHighScore) {
        Brix.state.endlessHighScore = Brix.state.score;
        if (Brix.storage && Brix.storage.setEndlessHighScore) Brix.storage.setEndlessHighScore(Brix.state.endlessHighScore);
      }
    } else if (Brix.state.score > Brix.state.highScore) {
      Brix.state.highScore = Brix.state.score;
      if (Brix.storage) Brix.storage.setHighScore(Brix.state.highScore);
    }
    if (hooks && hooks.onScore) hooks.onScore();

    for (var c = 0; c < chain.length; c++) {
      triggerExplosion(chain[c], hooks);
    }
  }

  function update(dt) {
    var s = Brix.state;
    var p = Brix.paddle;

    if (s.soulTimer > 0) {
      s.soulTimer = Math.max(0, s.soulTimer - dt);
    }

    if (s.wideTimer > 0) {
      s.wideTimer = Math.max(0, s.wideTimer - dt);
      if (s.wideTimer === 0) {
        var center = p.x + p.w / 2;
        p.w = p.baseW;
        p.x = Math.max(Brix.WALL_LEFT + 2, Math.min(Brix.WALL_RIGHT - 2 - p.w, center - p.w / 2));
      }
    }

    if (s.furyTimer > 0) {
      s.furyTimer = Math.max(0, s.furyTimer - dt);
      if (s.furyTimer === 0 && Brix.physics && Brix.physics.normalizeAllBallSpeeds) {
        Brix.physics.normalizeAllBallSpeeds();
      }
    }

    // Cápsulas caindo
    for (var i = Brix.capsules.length - 1; i >= 0; i--) {
      var cap = Brix.capsules[i];
      cap.phase += dt * 5;
      cap.y += cap.vy * dt;

      var hitPaddle =
        cap.y + cap.r >= p.y &&
        cap.y - cap.r <= p.y + p.h &&
        cap.x + cap.r >= p.x &&
        cap.x - cap.r <= p.x + p.w;

      if (hitPaddle) {
        applyCapsule(cap);
        Brix.capsules.splice(i, 1);
        continue;
      }

      if (cap.y - cap.r > Brix.WORLD_H + 16) {
        Brix.capsules.splice(i, 1);
      }
    }

    // Ondas de choque
    for (var k = Brix.shockwaves.length - 1; k >= 0; k--) {
      var sw = Brix.shockwaves[k];
      sw.life -= dt;
      if (sw.life <= 0) {
        Brix.shockwaves.splice(k, 1);
        continue;
      }
      var prog = 1 - sw.life / sw.maxLife;
      sw.r = 8 + (sw.maxR - 8) * prog;
    }

    // Textos flutuantes
    for (var t = Brix.floatTexts.length - 1; t >= 0; t--) {
      var ft = Brix.floatTexts[t];
      ft.life -= dt;
      ft.y -= 34 * dt;
      if (ft.life <= 0) {
        Brix.floatTexts.splice(t, 1);
      }
    }
  }

  Brix.powerups = {
    chargeSoul: chargeSoul,
    activateSoul: activateSoul,
    healWithSoul: healWithSoul,
    maybeDropCapsule: maybeDropCapsule,
    triggerExplosion: triggerExplosion,
    addFloatText: addFloatText,
    update: update
  };
})(window.Brix);
