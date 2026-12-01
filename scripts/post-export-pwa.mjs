import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const INDEX_PATH = path.join(DIST_DIR, 'index.html');
const SW_PATH = path.join(DIST_DIR, 'sw.js');

if (!fs.existsSync(INDEX_PATH)) {
  console.error('dist/index.html not found. Run `expo export --platform web` first.');
  process.exit(1);
}

// 1. Collect every static file inside dist/ for offline precaching
function walkFiles(dir, base = dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, base));
    } else {
      const rel = './' + path.relative(base, full).replace(/\\/g, '/');
      if (rel !== './sw.js' && rel !== './metadata.json') {
        results.push(rel);
      }
    }
  }
  return results;
}

const precacheFiles = ['./', ...walkFiles(DIST_DIR)].filter(
  (v, idx, arr) => arr.indexOf(v) === idx
);

// Derive exact entry JS script(s) referenced by index.html so lazy async game chunks warm in background!
const indexRaw = fs.readFileSync(INDEX_PATH, 'utf8');
const entryScriptRelSet = new Set();
for (const m of indexRaw.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)) {
  const src = m[1].replace(/^\//, './');
  entryScriptRelSet.add(src.startsWith('./') ? src : `./${src}`);
}

const isRequiredBootAsset = (rel) =>
  rel === './' ||
  rel === './index.html' ||
  entryScriptRelSet.has(rel) ||
  (entryScriptRelSet.size === 0 && rel.startsWith('./_expo/static/js/'));

const isOptionalBootAsset = (rel) =>
  !isRequiredBootAsset(rel) &&
  (rel === './manifest.json' ||
    rel === './favicon.ico' ||
    rel.includes('/bg-home.') ||
    rel.includes('/whit-idle.') ||
    rel.includes('/whit-step.') ||
    rel.includes('/whit-trot.') ||
    rel.includes('/whit-cheer.') ||
    rel === './audio/voice-core.mp3' ||
    rel === './icons/apple-touch-icon.png' ||
    rel === './icons/icon-192.png');

const requiredBootUrls = precacheFiles.filter(isRequiredBootAsset);
const optionalBootUrls = precacheFiles.filter(isOptionalBootAsset);
const deferredUrls = precacheFiles.filter(
  (u) => !isRequiredBootAsset(u) && !isOptionalBootAsset(u)
);

// Derive a deterministic build version hash from index.html + file list
const versionHash = crypto
  .createHash('sha256')
  .update(indexRaw + precacheFiles.join('|'))
  .digest('hex')
  .slice(0, 10);
const CACHE_NAME = `whits-world-${versionHash}`;

// 2. Patch dist/index.html for full-screen Android/iPad PWA install, toddler touch lock, preloads & self-healing updates
let html = indexRaw;

// Lock pinch-zoom and cover notch/status bar cleanly on Lenovo & iPad tablets
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

// Prevent accidental pull-to-refresh, double-tap zoom, and long-press text selection for toddlers
const toddlerCss = `
      html, body {
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        overscroll-behavior: none;
        touch-action: manipulation;
        -webkit-user-select: none;
        user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
        background-color: #EBF8E5;
      }
      #root {
        width: 100%;
        height: 100%;
        flex-direction: column;
      }
      * {
        -webkit-tap-highlight-color: transparent;
      }
`;
if (!html.includes('overscroll-behavior: none')) {
  html = html.replace('</style>', `${toddlerCss}    </style>`);
}

// Preload critical first-paint hero artwork (Home backdrop + Whit mascot) on byte 0
const heroPreloads = precacheFiles
  .filter((u) => u.includes('/bg-home.') || u.includes('/whit-idle.'))
  .map((u) => `    <link rel="preload" as="image" href="${u}" />`)
  .join('\n');

// Inject build version marker, PWA manifest, Android/iPad full-screen meta tags, icons & hero preloads
const pwaHeadTags = `
    <meta name="ww-build" content="${versionHash}" />
    <link rel="manifest" href="./manifest.json" />
    <meta name="application-name" content="Whit's World" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Whit's World" />
    <link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png" />
${heroPreloads}
`;
if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `${pwaHeadTags}  </head>`);
}

// Self-healing boot watchdog + early Service Worker controllerchange & calm deferred warmup
const swRegisterScript = `
    <script>
      (function () {
        var BUILD_VERSION = ${JSON.stringify(versionHash)};
        var RECOVER_KEY = 'ww_boot_recover_at';
        var RECOVER_COOLDOWN_MS = 30000;
        var swReg = null;
        var pendingReload = false;
        var reloading = false;
        var scriptLoadFailed = false;

        function isRootMounted() {
          var root = document.getElementById('root');
          return Boolean(root && root.childElementCount > 0 && !root.getAttribute('data-ww-fallback'));
        }

        function clearWhitsCaches() {
          if (!('caches' in window) || !window.caches) return Promise.resolve();
          return window.caches
            .keys()
            .then(function (keys) {
              return Promise.all(
                keys
                  .filter(function (k) {
                    return k.indexOf('whits-world-') === 0;
                  })
                  .map(function (k) {
                    return window.caches.delete(k);
                  })
              );
            })
            .catch(function () {});
        }

        function triggerSafeReload(bustCache) {
          if (reloading) return;
          reloading = true;
          if (bustCache) {
            try {
              var u = new URL(window.location.href);
              u.searchParams.set('_wwr', String(Date.now()));
              window.location.replace(u.toString());
              return;
            } catch (e) {}
          }
          window.location.reload();
        }

        function showManualRecoveryUi() {
          if (isRootMounted()) return;
          var root = document.getElementById('root');
          if (!root || root.getAttribute('data-ww-fallback')) return;
          root.setAttribute('data-ww-fallback', '1');
          root.innerHTML =
            '<div style="flex:1;width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:#EBF8E5;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif">' +
            '<div style="max-width:380px;width:100%;background:#FFF9EC;border:4px solid #4A3525;border-bottom-width:8px;border-radius:28px;padding:26px 22px;text-align:center;box-shadow:0 8px 20px rgba(43,27,14,0.18)">' +
            '<div style="font-size:22px;font-weight:900;color:#4A3525;margin-bottom:8px">Whit&#39;s World</div>' +
            '<div style="font-size:15px;font-weight:700;color:#6E5540;margin-bottom:20px;line-height:1.4">Taking a moment to wake up the zoo. Tap below to reload cleanly!</div>' +
            '<button id="ww-recover-btn" type="button" style="font-size:16px;font-weight:900;color:#4A3525;background:#FFE066;border:3px solid #4A3525;border-bottom-width:6px;border-radius:999px;padding:12px 26px;cursor:pointer">Reload Whit&#39;s World</button>' +
            '</div></div>';
          var btn = document.getElementById('ww-recover-btn');
          if (btn) {
            btn.addEventListener('click', function () {
              try {
                window.sessionStorage.removeItem(RECOVER_KEY);
              } catch (e) {}
              clearWhitsCaches().finally(function () {
                triggerSafeReload(true);
              });
            });
          }
        }

        function attemptAutoBootRecovery() {
          if (isRootMounted() || reloading) return;
          if (typeof navigator !== 'undefined' && navigator.onLine === false) {
            showManualRecoveryUi();
            return;
          }
          var canAutoReload = false;
          try {
            var last = parseInt(window.sessionStorage.getItem(RECOVER_KEY) || '0', 10);
            if (!last || Date.now() - last > RECOVER_COOLDOWN_MS) {
              window.sessionStorage.setItem(RECOVER_KEY, String(Date.now()));
              canAutoReload = true;
            }
          } catch (e) {
            canAutoReload = false;
          }
          if (!canAutoReload) {
            showManualRecoveryUi();
            return;
          }
          var tasks = [clearWhitsCaches()];
          if (swReg) {
            tasks.push(swReg.update().catch(function () {}));
          }
          Promise.all(tasks).finally(function () {
            triggerSafeReload(true);
          });
        }

        // Catch entry bundle 404s immediately (e.g. stale HTML after a fresh Vercel deployment)
        window.addEventListener(
          'error',
          function (evt) {
            var target = evt && evt.target;
            if (target && target.tagName === 'SCRIPT' && target.src && target.src.indexOf('/_expo/static/js/') !== -1) {
              scriptLoadFailed = true;
              setTimeout(attemptAutoBootRecovery, 150);
            }
          },
          true
        );

        // Watchdog: if React has still not mounted after load/boot, self-heal or show a friendly Reload button
        window.addEventListener('load', function () {
          setTimeout(function () {
            if (!isRootMounted()) {
              attemptAutoBootRecovery();
            }
          }, 1800);
        });
        setTimeout(function () {
          if (!isRootMounted() && (scriptLoadFailed || document.readyState === 'complete')) {
            attemptAutoBootRecovery();
          }
        }, 4500);
        setTimeout(function () {
          if (!isRootMounted()) {
            attemptAutoBootRecovery();
          }
        }, 9000);

        if ('serviceWorker' in navigator && navigator.serviceWorker) {
          // Attach controllerchange IMMEDIATELY (not inside window.load) so early SW upgrades are never missed!
          var hadController = Boolean(navigator.serviceWorker.controller);

          function checkDeferredReload() {
            if (!pendingReload) return;
            var hash = window.location.hash || '';
            if (hash.indexOf('#game=') !== 0) {
              triggerSafeReload(false);
            }
          }

          window.addEventListener('hashchange', checkDeferredReload);
          window.addEventListener('popstate', checkDeferredReload);
          window.addEventListener('whits-home-ready', checkDeferredReload);

          navigator.serviceWorker.addEventListener('controllerchange', function () {
            if (!hadController) {
              hadController = true;
              return;
            }
            var hash = window.location.hash || '';
            if (hash.indexOf('#game=') === 0) {
              pendingReload = true;
            } else {
              triggerSafeReload(false);
            }
          });

          window.addEventListener('pageshow', function (evt) {
            if (evt && evt.persisted) {
              if (!isRootMounted()) {
                attemptAutoBootRecovery();
                return;
              }
              if (swReg) {
                swReg.update().catch(function () {});
              }
              checkDeferredReload();
            }
          });

          window.addEventListener('load', function () {
            navigator.serviceWorker
              .register('./sw.js', { updateViaCache: 'none' })
              .then(function (reg) {
                swReg = reg;
                setTimeout(function () {
                  var worker = reg.active || reg.waiting || reg.installing;
                  if (worker) {
                    worker.postMessage({
                      type: 'WARMUP_ZOO_ASSETS',
                      version: BUILD_VERSION,
                    });
                  }
                }, 1200);

                // Check for latest Whit's World update whenever tablet returns to the app
                document.addEventListener('visibilitychange', function () {
                  if (document.visibilityState === 'visible') {
                    reg.update().catch(function () {});
                    checkDeferredReload();
                  }
                });
              })
              .catch(function () {});
          });
        }
      })();
    </script>
`;
if (!html.includes('serviceWorker')) {
  html = html.replace('</body>', `${swRegisterScript}  </body>`);
}

fs.writeFileSync(INDEX_PATH, html, 'utf8');

// 3. Write self-updating 2-stage offline-first Service Worker (dist/sw.js)
const swSource = `/* Auto-generated by scripts/post-export-pwa.mjs — Version ${versionHash} */
const VERSION_HASH = ${JSON.stringify(versionHash)};
const CACHE_NAME = ${JSON.stringify(CACHE_NAME)};
const REQUIRED_BOOT_URLS = ${JSON.stringify(requiredBootUrls, null, 2)};
const OPTIONAL_BOOT_URLS = ${JSON.stringify(optionalBootUrls, null, 2)};
const DEFERRED_WARMUP_URLS = ${JSON.stringify(deferredUrls, null, 2)};

let warmupInFlight = null;
let lastUpdateCheckAt = 0;

function isImmutableHashedAsset(url) {
  return url.indexOf('/_expo/static/') !== -1 || url.indexOf('/assets/') !== -1;
}

function isHtmlPath(pathname) {
  return (
    pathname === './' ||
    pathname === '/' ||
    pathname.endsWith('/') ||
    pathname.endsWith('/index.html') ||
    pathname === './index.html'
  );
}

function isValidAssetResponse(urlPath, res) {
  if (!res || res.status !== 200) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (isHtmlPath(urlPath)) {
    return ct === '' || ct.indexOf('text/html') !== -1;
  }
  // Never cache HTML error pages under JS, image, audio, or JSON URLs!
  if (ct.indexOf('text/html') !== -1) {
    return false;
  }
  return true;
}

async function cacheUrlWithReuse(targetCache, url, required) {
  const already = await targetCache.match(url);
  if (already && isValidAssetResponse(url, already)) return true;

  // Content-hashed Metro JS chunks & images are immutable: reuse from prior cache without network!
  if (isImmutableHashedAsset(url)) {
    const reused = await caches.match(url);
    if (reused && isValidAssetResponse(url, reused)) {
      await targetCache.put(url, reused.clone());
      return true;
    }
    try {
      const res = await fetch(new Request(url, { cache: 'default' }));
      if (isValidAssetResponse(url, res)) {
        await targetCache.put(url, res.clone());
        return true;
      }
    } catch {}
    if (required) {
      throw new Error('Failed to precache required asset: ' + url);
    }
    return false;
  }

  try {
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (isValidAssetResponse(url, res)) {
      await targetCache.put(url, res.clone());
      return true;
    }
  } catch {}
  if (required) {
    throw new Error('Failed to precache required boot file: ' + url);
  }
  return false;
}

async function warmDeferredAssets() {
  if (warmupInFlight) return warmupInFlight;
  warmupInFlight = (async () => {
    const cache = await caches.open(CACHE_NAME);
    const batchSize = 3;
    for (let i = 0; i < DEFERRED_WARMUP_URLS.length; i += batchSize) {
      const slice = DEFERRED_WARMUP_URLS.slice(i, i + batchSize);
      await Promise.allSettled(
        slice.map((url) => cacheUrlWithReuse(cache, url, false))
      );
    }
  })().finally(() => {
    warmupInFlight = null;
  });
  return warmupInFlight;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Entry HTML + entry JS bundles MUST all cache validly before activating this SW
      await Promise.all(
        REQUIRED_BOOT_URLS.map((url) => cacheUrlWithReuse(cache, url, true))
      );
      // Warm hero images & core audio best-effort without blocking install
      await Promise.allSettled(
        OPTIONAL_BOOT_URLS.map((url) => cacheUrlWithReuse(cache, url, false))
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const openClients = await self.clients.matchAll({ type: 'window' });
      const oldKeys = (await caches.keys()).filter(
        (k) => k.startsWith('whits-world-') && k !== CACHE_NAME
      );
      if (openClients.length === 0) {
        await Promise.all(oldKeys.map((k) => caches.delete(k)));
      } else if (oldKeys.length > 1) {
        // Keep the single previous deploy cache alive briefly while open tabs transition,
        // preventing mid-deploy lazy-chunk 404s until the updated build reports ready.
        await Promise.all(oldKeys.slice(0, -1).map((k) => caches.delete(k)));
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'WARMUP_ZOO_ASSETS') {
    event.waitUntil(
      (async () => {
        if (event.data.version === VERSION_HASH) {
          const oldKeys = (await caches.keys()).filter(
            (k) => k.startsWith('whits-world-') && k !== CACHE_NAME
          );
          await Promise.all(oldKeys.map((k) => caches.delete(k)));
        }
        await warmDeferredAssets();
      })()
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests (index.html): Network-first (bypassing browser HTTP cache) with
  // version-safe caching so a fresh Vercel deploy never mixes HTML from V2 with JS from V1!
  if (req.mode === 'navigate' || url.pathname === '/' || url.pathname.endsWith('/index.html')) {
    event.respondWith(
      (async () => {
        const ownCache = await caches.open(CACHE_NAME);
        try {
          const freshReq = new Request(url.pathname + url.search, {
            cache: 'no-cache',
            credentials: 'same-origin',
            headers: { Accept: 'text/html,application/xhtml+xml' },
          });
          const res = await fetch(freshReq);
          if (isValidAssetResponse('./index.html', res)) {
            const htmlText = await res.clone().text();
            if (htmlText.indexOf('content="' + VERSION_HASH + '"') !== -1) {
              ownCache.put('./index.html', res.clone()).catch(() => {});
              ownCache.put('./', res.clone()).catch(() => {});
            } else if (Date.now() - lastUpdateCheckAt > 5000) {
              lastUpdateCheckAt = Date.now();
              self.registration.update().catch(() => {});
            }
            return res;
          }
        } catch {}

        // Offline or transient network drop -> prefer THIS SW's self-consistent cached HTML
        const cached =
          (await ownCache.match('./index.html')) ||
          (await ownCache.match('./')) ||
          (await caches.match('./index.html')) ||
          (await caches.match('./'));
        if (cached) return cached;

        return new Response(
          '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;height:100vh;display:flex;align-items:center;justify-content:center;background:#EBF8E5;font-family:system-ui,sans-serif"><button onclick="location.reload()" style="font-size:18px;font-weight:800;padding:16px 28px;border-radius:999px;border:3px solid #4A3525;border-bottom-width:6px;background:#FFE066;color:#4A3525">Tap to Reload Whit&#39;s World</button></body>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      })()
    );
    return;
  }

  // Static bundled assets (content-hashed JS, optimized images & voice MP3s): Cache-first, network fallback
  event.respondWith(
    (async () => {
      const ownCache = await caches.open(CACHE_NAME);
      const ownHit = await ownCache.match(req);
      if (ownHit && isValidAssetResponse(url.pathname, ownHit)) {
        return ownHit;
      }
      const anyHit = await caches.match(req);
      if (anyHit && isValidAssetResponse(url.pathname, anyHit)) {
        return anyHit;
      }
      try {
        const res = await fetch(req);
        if (isValidAssetResponse(url.pathname, res)) {
          ownCache.put(req, res.clone()).catch(() => {});
        }
        return res;
      } catch {
        return new Response('', { status: 503, statusText: 'Offline' });
      }
    })()
  );
});
`;

fs.writeFileSync(SW_PATH, swSource, 'utf8');
console.log(
  `[PWA] Built ${CACHE_NAME}: ${requiredBootUrls.length} required + ${optionalBootUrls.length} optional boot files + ${deferredUrls.length} staged warmup files!`
);

