/* Service worker for the main site at azzubair.ly.
   Versioned static assets are cached long-term; HTML stays network-first so
   content updates show immediately and only falls back to cache offline. */
'use strict';

const VERSION = '20261216-16';
const CACHE_PREFIX = 'azzubair-shell-';
const CACHE_NAME = CACHE_PREFIX + VERSION;

/* Already loaded on every page, so precaching them costs no extra transfer. */
const SHELL = [
  '/css/style.css?v=20261216-16',
  '/js/theme.js?v=20261216-16'
];

const MAIN_PAGE = /^\/(?:en\/)?(?:(?:index|about|contact|portfolio|services|tools)\.html)?$/;
const MAIN_ASSET = /^\/(?:css|js|fonts|images)\//;
const ASSET_DESTINATIONS = new Set(['style', 'script', 'font', 'image']);

function isMainSite(pathname) {
  return MAIN_PAGE.test(pathname) || MAIN_ASSET.test(pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') { return; }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }
  if (!isMainSite(url.pathname)) { return; }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-cache' });
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request, { ignoreSearch: true }) ||
          await caches.match('/');
        if (cached) { return cached; }
        return new Response(
          '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>غير متصل</title><p>لا يوجد اتصال بالإنترنت. أعد الاتصال لتحميل الصفحة.</p></html>',
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  if (ASSET_DESTINATIONS.has(request.destination)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) { return cached; }
      const response = await fetch(request);
      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }
      return response;
    })());
  }
});
