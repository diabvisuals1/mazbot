import React, { lazy, useState } from 'react';

// React.lazy always suspends once, even for a loaded module, which flashes the skeleton.
// A page that has already been fetched renders on the first pass instead.
export function lazyPage(load) {
  let Loaded = null, request;
  const preload = () => request ??= load().then(module => { Loaded = module.default; return module; })
    .catch(error => { request = undefined; throw error; });
  const Deferred = lazy(preload);
  function Page(props) {
    const [Component] = useState(() => Loaded || Deferred);
    return <Component {...props} />;
  }
  Page.preload = preload;
  return Page;
}

// Fetch the remaining screens one at a time while the app is idle.
export function preloadPages(pages) {
  let stopped = false;
  const idle = callback => window.requestIdleCallback ? window.requestIdleCallback(callback, { timeout: 1500 }) : setTimeout(callback, 200);
  (async () => {
    for (const page of pages) {
      await new Promise(idle);
      if (stopped) return;
      try { await page.preload(); } catch { /* It is requested again when the screen opens. */ }
    }
  })();
  return () => { stopped = true; };
}
