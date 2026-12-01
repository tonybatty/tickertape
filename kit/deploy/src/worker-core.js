// @ts-check
// The service worker logic of one app. It is one classic script with no modules and no build step,
// so that it can be read as text, followed by one call line, and written as the app's sw.js.
// It repeats the ownership rule of names.ts (a name belongs to an app if it starts with the app and a dash),
// because it cannot load that file. A test keeps the two rules in step.

/**
 * @param {{ app: string, base: string, commit: string, files: string[] }} config
 * @param {any} scope The worker's global scope: self in a browser, a fake in tests.
 */
function createTickertapeWorker(config, scope) {
  var app = config.app;
  var base = config.base;
  var current = app + "-shell-" + config.commit;

  /** @param {string} name */
  function ownsCache(name) {
    return name.indexOf(app + "-") === 0;
  }

  /** @param {any} response */
  function isGood(response) {
    return !!response && response.status >= 200 && response.status <= 299 && response.type === "basic";
  }

  function unavailable() {
    return new scope.Response("", { status: 504 });
  }

  scope.addEventListener("install", function (/** @type {any} */ event) {
    event.waitUntil(
      scope.caches
        .open(current)
        .then(function (/** @type {any} */ cache) {
          return cache.addAll(config.files);
        })
        .then(function () {
          return scope.skipWaiting();
        }),
    );
  });

  scope.addEventListener("activate", function (/** @type {any} */ event) {
    event.waitUntil(
      scope.caches
        .keys()
        .then(function (/** @type {string[]} */ names) {
          return Promise.all(
            names.map(function (name) {
              if (ownsCache(name) && name !== current) return scope.caches.delete(name);
              return false;
            }),
          );
        })
        .then(function () {
          return scope.clients.claim();
        }),
    );
  });

  // A page: ask the network first, so the first visit after a publish shows the new build.
  /** @param {any} request */
  async function answerNavigation(request) {
    try {
      var fresh = await scope.fetch(request);
      if (isGood(fresh)) {
        var cache = await scope.caches.open(current);
        await cache.put(request, fresh.clone());
      }
      return fresh;
    } catch (_) {
      var stored = await scope.caches.open(current);
      var hit = (await stored.match(request)) || (await stored.match(base + "index.html"));
      return hit || unavailable();
    }
  }

  // Any other file: the cache first. Built files have names that change with their content.
  /** @param {any} request */
  async function answerFile(request) {
    var cache = await scope.caches.open(current);
    var hit = await cache.match(request);
    if (hit) return hit;
    try {
      var fresh = await scope.fetch(request);
      if (isGood(fresh)) await cache.put(request, fresh.clone());
      return fresh;
    } catch (_) {
      return unavailable();
    }
  }

  scope.addEventListener("fetch", function (/** @type {any} */ event) {
    var request = event.request;
    if (request.method !== "GET") return;
    var url;
    try {
      url = new scope.URL(request.url);
    } catch (_) {
      return;
    }
    if (url.origin !== scope.location.origin) return;
    // The URL parser has already resolved dot segments, so a path that climbs out of the base is refused here.
    if (url.pathname.indexOf(base) !== 0) return;
    event.respondWith(request.mode === "navigate" ? answerNavigation(request) : answerFile(request));
  });
}

globalThis.createTickertapeWorker = createTickertapeWorker;
