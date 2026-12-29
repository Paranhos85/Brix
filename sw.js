'use strict';

var CACHE_NAME = 'brix-v13';
var MUSIC_CACHE = 'brix-music-v1';

var STATIC_ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.json',
  './icon.svg',
  './js/storage.js',
  './js/audio.js',
  './js/music.js',
  './js/levels.js',
  './js/state.js',
  './js/powerups.js',
  './js/physics.js',
  './js/renderer.js',
  './js/ui.js',
  './js/input.js',
  './js/engine.js'
];

var SOUNDTRACK_ASSETS = [
  './soundtrack/01. Enter Hallownest.mp3',
  './soundtrack/02. Dirtmouth.mp3',
  './soundtrack/03. Crossroads.mp3',
  './soundtrack/04. False Knight.mp3',
  './soundtrack/05. Greenpath.mp3',
  './soundtrack/06. Hornet.mp3',
  './soundtrack/07. Reflection.mp3',
  './soundtrack/08. Mantis Lords.mp3',
  './soundtrack/09. City of Tears.mp3',
  './soundtrack/14. Soul Sanctum.mp3',
  './soundtrack/15. Resting Grounds.mp3',
  './soundtrack/21. Dream.mp3'
];

function precacheSoundtrack() {
  return caches.open(MUSIC_CACHE).then(function (cache) {
    return SOUNDTRACK_ASSETS.reduce(function (chain, path) {
      return chain.then(function () {
        var encoded = encodeURI(path);
        return cache.match(encoded).then(function (hit) {
          if (hit) return;
          return fetch(encoded).then(function (res) {
            if (res && res.status === 200 && res.type === 'basic') {
              return cache.put(encoded, res.clone());
            }
          }).catch(function () {});
        });
      });
    }, Promise.resolve());
  }).catch(function () {});
}

function buildRangeResponse(fullResponse, rangeHeader) {
  return fullResponse.arrayBuffer().then(function (buffer) {
    var total = buffer.byteLength;
    var match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
    if (!match) {
      return new Response(buffer, {
        status: 200,
        headers: {
          'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
          'Content-Length': String(total),
          'Accept-Ranges': 'bytes'
        }
      });
    }
    var start = parseInt(match[1], 10);
    var end = match[2] ? parseInt(match[2], 10) : total - 1;
    if (isNaN(start) || start < 0) start = 0;
    if (isNaN(end) || end >= total) end = total - 1;
    if (start > end) {
      return new Response(null, {
        status: 416,
        headers: { 'Content-Range': 'bytes */' + total }
      });
    }
    var chunk = buffer.slice(start, end + 1);
    return new Response(chunk, {
      status: 206,
      statusText: 'Partial Content',
      headers: {
        'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + total,
        'Content-Length': String(chunk.byteLength),
        'Accept-Ranges': 'bytes'
      }
    });
  });
}

function handleAudioRequest(request) {
  var rangeHeader = request.headers.get('Range');
  var cacheKey = request.url;

  return caches.open(MUSIC_CACHE).then(function (cache) {
    return cache.match(cacheKey).then(function (cached) {
      if (cached) {
        return rangeHeader ? buildRangeResponse(cached, rangeHeader) : cached;
      }
      return fetch(request).then(function (networkRes) {
        if (networkRes && networkRes.status === 200 && networkRes.type === 'basic') {
          cache.put(cacheKey, networkRes.clone());
        } else if (networkRes && networkRes.status === 206) {
          // Busca o arquivo completo em paralelo para garantir uso 100% offline depois
          fetch(cacheKey).then(function (fullRes) {
            if (fullRes && fullRes.status === 200 && fullRes.type === 'basic') {
              cache.put(cacheKey, fullRes);
            }
          }).catch(function () {});
        }
        return networkRes;
      });
    });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(STATIC_ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (key) {
          return key !== CACHE_NAME && key !== MUSIC_CACHE;
        }).map(function (key) {
          return caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      // Pré-carrega a trilha sonora em segundo plano sem travar a abertura do app
      precacheSoundtrack();
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'CACHE_MUSIC') {
    precacheSoundtrack();
  }
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.indexOf('/soundtrack/') !== -1 && url.pathname.slice(-4).toLowerCase() === '.mp3') {
    event.respondWith(handleAudioRequest(request));
    return;
  }

  event.respondWith(
    caches.match(request).then(function (cachedResponse) {
      if (cachedResponse) return cachedResponse;

      return fetch(request).then(function (networkResponse) {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        var responseClone = networkResponse.clone();
        caches.open(CACHE_NAME).then(function (cache) {
          cache.put(request, responseClone);
        });
        return networkResponse;
      }).catch(function () {
        if (request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
