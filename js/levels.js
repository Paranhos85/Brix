window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var WORLD_W = 480;
  var WALL_LEFT = 12;
  var WALL_RIGHT = 468;
  var PLAY_W = WALL_RIGHT - WALL_LEFT;

  var PALETTE = {
    bone: { fill: '#d8d2c5', rim: '#f4f0e6', dark: '#5b564d', glow: 'rgba(244, 240, 230, 0.24)' },
    tears: { fill: '#4a6b8c', rim: '#8eb8db', dark: '#1d2d3d', glow: 'rgba(118, 173, 219, 0.22)' },
    crossroads: { fill: '#5c616e', rim: '#959cb0', dark: '#252830', glow: 'rgba(155, 165, 190, 0.16)' },
    greenpath: { fill: '#4c7a57', rim: '#93c497', dark: '#1d3624', glow: 'rgba(130, 196, 134, 0.22)' },
    deepnest: { fill: '#4c3f5e', rim: '#8f78ad', dark: '#1e1729', glow: 'rgba(143, 120, 173, 0.22)' },
    amber: { fill: '#c9823a', rim: '#f2b86d', dark: '#593314', glow: 'rgba(242, 184, 109, 0.28)' },
    ruin: { fill: '#d96b38', rim: '#ffd1a3', dark: '#59200e', glow: 'rgba(255, 138, 76, 0.36)' },
    pillar: { fill: '#2c3645', rim: '#5f7087', dark: '#10151e', glow: 'rgba(95, 112, 135, 0.12)' },
    palace: { fill: '#e5ebf2', rim: '#ffffff', dark: '#6d7a8a', glow: 'rgba(225, 240, 255, 0.30)' }
  };

  var BRICK_MAP = {
    '.': null,
    'b': { key: 'bone', hp: 1, points: 15 },
    'e': { key: 'crossroads', hp: 1, points: 15 },
    'v': { key: 'greenpath', hp: 1, points: 15 },
    't': { key: 'tears', hp: 1, points: 15 },
    'n': { key: 'deepnest', hp: 1, points: 15 },
    'p': { key: 'palace', hp: 1, points: 25 },
    'a': { key: 'amber', hp: 1, points: 25 },
    'B': { key: 'bone', hp: 2, points: 35 },
    'V': { key: 'greenpath', hp: 2, points: 35 },
    'T': { key: 'tears', hp: 2, points: 35 },
    'N': { key: 'deepnest', hp: 2, points: 35 },
    'P': { key: 'palace', hp: 2, points: 45 },
    'H': { key: 'amber', hp: 3, points: 65 },
    'S': { key: 'deepnest', hp: 3, points: 60 },
    'X': { key: 'ruin', hp: 1, points: 40, explosive: true },
    'Q': { key: 'ruin', hp: 2, points: 55, explosive: true },
    '#': { key: 'pillar', hp: 999, points: 0, indestructible: true }
  };

  var LEVELS = [
    {
      name: 'Encruzilhada',
      subtitle: 'Corredor aberto — suba ao teto para acelerar',
      theme: 'crossroads',
      startY: 72,
      rows: [
        'ee..b..ee',
        'e..bXb..e',
        'e...b...e',
        'e.e...e.e',
        '.e..a..e.'
      ]
    },
    {
      name: 'Caminho Verde',
      subtitle: 'Ilhas flutuantes e Selos de Ruptura em cadeia',
      theme: 'greenpath',
      startY: 64,
      rows: [
        '.vXv.vXv.',
        'vv...v.vv',
        '....X....',
        'vV.....Vv',
        'vXv...vXv',
        '.v.....v.'
      ]
    },
    {
      name: 'Cidade das Lágrimas',
      subtitle: 'Pilares eternos exigem ângulos precisos',
      theme: 'tears',
      startY: 60,
      rows: [
        't.t.T.t.t',
        '#.t.X.t.#',
        't.T...T.t',
        '..#.t.#..',
        'T.t.Q.t.T',
        '.t..t..t.'
      ]
    },
    {
      name: 'Ninho Profundo',
      subtitle: 'Cofre fechado guardando o núcleo de 3 HP',
      theme: 'deepnest',
      startY: 56,
      rows: [
        'NNNNNNNNN',
        'N..SHS..N',
        'N.S.X.S.N',
        'N..SHS..N',
        'N.n...n.N',
        '###.b.###'
      ]
    },
    {
      name: 'Salão Pálido',
      subtitle: 'Selos deslizantes no coração do reino',
      theme: 'palace',
      startY: 60,
      movingRows: [2, 4],
      rows: [
        '.pP.H.Pp.',
        'p..pXp..p',
        '.P.p.p.P.',
        '..Q...Q..',
        'p.p.P.p.p',
        '.p..b..p.'
      ]
    }
  ];

  function buildBricks(def, cycle) {
    var cols = 9;
    var w = 42;
    var h = 20;
    var gapX = 5;
    var gapY = 7;
    var totalW = cols * w + (cols - 1) * gapX;
    var startX = WALL_LEFT + Math.round((PLAY_W - totalW) / 2);
    var bonusMult = 1 + cycle * 0.25;
    var movingSet = def.movingRows || [];
    var bricks = [];

    for (var r = 0; r < def.rows.length; r++) {
      var line = def.rows[r];
      var isMoving = movingSet.indexOf(r) !== -1;
      for (var c = 0; c < line.length; c++) {
        var spec = BRICK_MAP[line.charAt(c)];
        if (!spec) continue;
        var baseX = startX + c * (w + gapX);
        var hp = spec.indestructible ? spec.hp : Math.min(3, spec.hp + (cycle > 0 && spec.hp === 1 && (r + c) % 4 === 0 ? 1 : 0));
        bricks.push({
          x: baseX,
          y: def.startY + r * (h + gapY),
          w: w,
          h: h,
          alive: true,
          hp: hp,
          maxHp: hp,
          color: PALETTE[spec.key],
          notch: spec.explosive ? 2 : (hp >= 2 && !spec.indestructible ? hp - 1 : (r + c) % 2),
          points: Math.round(spec.points * bonusMult),
          explosive: Boolean(spec.explosive),
          indestructible: Boolean(spec.indestructible),
          moving: isMoving,
          row: r,
          col: c
        });
      }
    }

    return bricks;
  }

  Brix.WORLD_W = Brix.WORLD_W || WORLD_W;
  Brix.PALETTE = PALETTE;

  Brix.levels = {
    count: function () {
      return LEVELS.length;
    },
    get: function (levelNumber) {
      var n = Math.max(1, Math.floor(Number(levelNumber) || 1));
      var total = LEVELS.length;
      var index = (n - 1) % total;
      var cycle = Math.floor((n - 1) / total);
      var def = LEVELS[index];
      var subtitle = def.subtitle;

      if (cycle > 0) {
        subtitle += ' · Ciclo ' + (cycle + 1) + ' (+' + cycle * 25 + '% pts)';
      }

      return {
        name: def.name,
        subtitle: subtitle,
        theme: def.theme,
        bricks: buildBricks(def, cycle),
        hasMovingRows: Boolean(def.movingRows && def.movingRows.length)
      };
    }
  };
})(window.Brix);
