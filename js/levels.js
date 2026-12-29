window.Brix = window.Brix || {};

(function (Brix) {
  'use strict';

  var WORLD_W = 480;
  var WALL_LEFT = 12;
  var WALL_RIGHT = 468;
  var PLAY_W = WALL_RIGHT - WALL_LEFT;

  var PALETTE = {
    bone: {
      fill: '#d8d2c5',
      rim: '#f4f0e6',
      dark: '#5b564d',
      glow: 'rgba(244, 240, 230, 0.22)'
    },
    tears: {
      fill: '#4a6b8c',
      rim: '#8eb8db',
      dark: '#1d2d3d',
      glow: 'rgba(118, 173, 219, 0.20)'
    },
    crossroads: {
      fill: '#5c616e',
      rim: '#959cb0',
      dark: '#252830',
      glow: 'rgba(155, 165, 190, 0.16)'
    },
    greenpath: {
      fill: '#4c7a57',
      rim: '#93c497',
      dark: '#1d3624',
      glow: 'rgba(130, 196, 134, 0.18)'
    },
    deepnest: {
      fill: '#4c3f5e',
      rim: '#8f78ad',
      dark: '#1e1729',
      glow: 'rgba(143, 120, 173, 0.18)'
    },
    amber: {
      fill: '#c9823a',
      rim: '#f2b86d',
      dark: '#593314',
      glow: 'rgba(242, 184, 109, 0.22)'
    }
  };

  var BRICK_MAP = {
    '.': null,
    'b': { key: 'bone', hp: 1, points: 10 },
    'e': { key: 'crossroads', hp: 1, points: 10 },
    'v': { key: 'greenpath', hp: 1, points: 10 },
    't': { key: 'tears', hp: 1, points: 10 },
    'n': { key: 'deepnest', hp: 1, points: 10 },
    'a': { key: 'amber', hp: 1, points: 15 },
    'B': { key: 'bone', hp: 2, points: 25 },
    'V': { key: 'greenpath', hp: 2, points: 25 },
    'T': { key: 'tears', hp: 2, points: 25 },
    'N': { key: 'deepnest', hp: 2, points: 25 },
    'A': { key: 'amber', hp: 2, points: 30 },
    'H': { key: 'amber', hp: 3, points: 50 },
    'S': { key: 'deepnest', hp: 3, points: 45 }
  };

  var LEVELS = [
    {
      name: 'Encruzilhada',
      subtitle: 'Os túneis adormecidos despertam',
      startY: 68,
      rows: [
        '..ebabe..',
        '.e.ebe.e.',
        'ee.bbb.ee',
        'e.e.a.e.e',
        'ee.bbb.ee',
        '.e.ebe.e.',
        '..e...e..'
      ]
    },
    {
      name: 'Caminho Verde',
      subtitle: 'Arcos de musgo e os primeiros selos',
      startY: 62,
      rows: [
        '..vVVVv..',
        '.vv...vv.',
        'vv.bAb.vv',
        'v.v...v.v',
        'v.v.V.v.v',
        'vv.b.b.vv',
        '.v.vVv.v.'
      ]
    },
    {
      name: 'Cidade das Lágrimas',
      subtitle: 'Chuva eterna sobre torres antigas',
      startY: 58,
      rows: [
        'TT.tAt.TT',
        'Tt.T.T.tT',
        'TT.tTt.TT',
        'Tt..b..tT',
        'TT.tTt.TT',
        'Tt.T.T.tT',
        'TB.ttt.BT'
      ]
    },
    {
      name: 'Ninho Profundo',
      subtitle: 'Sombras guardam o coração de seda',
      startY: 56,
      rows: [
        'n.nn.nn.n',
        '.NN.N.NN.',
        'nN.SHS.Nn',
        'nN.HAH.Nn',
        'nN.SHS.Nn',
        '.NN.N.NN.',
        '.n.bBb.n.'
      ]
    }
  ];

  function buildBricks(rows, startY, cycle) {
    var cols = 9;
    var w = 42;
    var h = 20;
    var gapX = 5;
    var gapY = 6;
    var totalW = cols * w + (cols - 1) * gapX;
    var startX = WALL_LEFT + Math.round((PLAY_W - totalW) / 2);
    var bonusMult = 1 + cycle * 0.25;
    var bricks = [];

    for (var r = 0; r < rows.length; r++) {
      var line = rows[r];
      for (var c = 0; c < line.length; c++) {
        var spec = BRICK_MAP[line.charAt(c)];
        if (!spec) continue;
        bricks.push({
          x: startX + c * (w + gapX),
          y: startY + r * (h + gapY),
          w: w,
          h: h,
          alive: true,
          hp: spec.hp,
          maxHp: spec.hp,
          color: PALETTE[spec.key],
          notch: spec.hp >= 2 ? spec.hp - 1 : (r + c) % 2,
          points: Math.round(spec.points * bonusMult)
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
        bricks: buildBricks(def.rows, def.startY, cycle)
      };
    }
  };
})(window.Brix);
