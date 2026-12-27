/* sw.js — 部署到 https（如 GitHub Pages）后的离线缓存：二次访问 / 弱网下秒开。file:// 下不会注册。 */
const CACHE = 'uxr-rhythm-lab-v6-library';
const ASSETS = [
  'js/audio/scores.js',
  'css/recital.css', 'js/audio/repertoire.js', 'js/render/instruments.js', 'js/ui/recital.js',
  './', 'index.html', 'css/base.css', 'css/stage.css', 'css/panels.css',
  'js/config.js', 'js/core/util.js', 'js/core/perf.js', 'js/audio/engine.js', 'js/audio/concert.js', 'js/audio/sequencer.js',
  'js/game/notes.js', 'js/game/dualtask.js', 'js/game/autoplay.js', 'js/research/metrics.js', 'js/research/insights.js',
  'js/render/character3d.js', 'js/render/stage2d.js', 'js/render/viz.js', 'js/ui/hud.js', 'js/ui/panels.js', 'js/ui/report.js', 'js/ui/input.js', 'js/main.js',
  'assets/poster.png', 'assets/yangguagua_rig.glb', 'vendor/three.min.js', 'vendor/GLTFLoader.js'
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('uxr-rhythm-lab-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return res; })));
});
