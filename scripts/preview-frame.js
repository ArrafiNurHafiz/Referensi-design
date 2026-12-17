// An opaque sandbox has no browser storage. Keep each archived page's state in its own frame.
(() => {
  if (window.parent !== window) {
    // A closed shadow root can paint a WebGL scene without any queryable canvas.
    function ready() {
      paint?.disconnect();
      observer.disconnect();
      window.parent.postMessage('reference:ready', '*');
    }
    function checkContent() {
      const body = document.body;
      if (body && (body.innerText.trim() || body.querySelector('canvas, img, video'))) ready();
    }
    const observer = new MutationObserver(checkContent);
    const paint = window.PerformanceObserver?.supportedEntryTypes?.includes('paint')
      ? new PerformanceObserver((list) => {
          if (list.getEntriesByName('first-contentful-paint').length) ready();
        })
      : null;
    // Keep the cover available if the GPU stops rendering a mounted scene.
    document.addEventListener(
      'webglcontextlost',
      () => {
        window.parent.postMessage('reference:unavailable', '*');
      },
      true,
    );
    document.addEventListener('webglcontextrestored', ready, true);
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        paint?.observe({ type: 'paint', buffered: true });
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        checkContent();
      },
      { once: true },
    );
  }
  for (const key of ['localStorage', 'sessionStorage']) {
    const data = new Map();
    Object.defineProperty(window, key, {
      value: {
        get length() {
          return data.size;
        },
        getItem(name) {
          return data.get(String(name)) ?? null;
        },
        setItem(name, value) {
          data.set(String(name), String(value));
        },
        removeItem(name) {
          data.delete(String(name));
        },
        key(index) {
          return [...data.keys()][index] ?? null;
        },
        clear() {
          data.clear();
        },
      },
    });
  }
  // Packed HTML translates original site URLs into blob URLs at fetch time.
  const webgl = location.hostname.endsWith('.localhost') || new URLSearchParams(location.search).has('__webgl');
  const originalBase = document.baseURI;
  const NativeRequest = window.Request;
  window.Request = class extends NativeRequest {
    constructor(input, options) {
      if (typeof input === 'string' || input instanceof URL) {
        const url = new URL(input, document.baseURI);
        if (!webgl && url.origin === location.origin && originalBase.startsWith('https:')) {
          input = new URL(url.pathname + url.search, originalBase);
        }
      }
      super(input, options);
    }
  };

  // Workers need a same-origin entry point, even when their modules allow CORS.
  if (webgl) {
    // Only local archive reads can use CORS in place of the opaque frame's same-origin mode.
    const fetchAsset = window.fetch.bind(window);
    window.fetch = (input, options) => {
      const mode = options?.mode ?? input?.mode;
      if (mode === 'same-origin') {
        const url = new URL(input.url ?? input, document.baseURI);
        if (url.origin === location.origin) {
          return fetchAsset(input, { ...options, mode: 'cors', credentials: 'omit', redirect: 'error' });
        }
      }
      return fetchAsset(input, options);
    };
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      constructor(input, options) {
        const url = new URL(input, document.baseURI);
        if (url.origin !== location.origin) {
          super(input, options);
          return;
        }
        const specifier = JSON.stringify(url.href);
        const source =
          options?.type === 'module' ? `import ${specifier}` : `importScripts(${specifier})`;
        const blob = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }));
        super(blob, options);
        URL.revokeObjectURL(blob);
      }
    };
  }
  const cookies = new Map();
  Object.defineProperty(document, 'cookie', {
    get() {
      return [...cookies.values()].join('; ');
    },
    set(value) {
      const pair = value.split(';', 1)[0];
      cookies.set(pair.split('=', 1)[0], pair);
    },
  });
  for (const method of ['pushState', 'replaceState']) {
    const update = history[method].bind(history);
    history[method] = (state, title) => update(state, title);
  }
})();
