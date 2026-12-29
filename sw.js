// Network first, saved copy when offline
const CACHE = 'invoicekit-v1';
const PAGES = ['index', 'dashboard', 'invoices', 'customers', 'products', 'expenses', 'reports', 'settings', 'login', 'register'];
const FILES = [
  ...PAGES.map(p => p + '.html'),
  ...['base', 'layout', 'components', 'forms', 'public'].map(f => `assets/css/${f}.css`),
  ...['storage', 'app', 'dashboard', 'invoices', 'customers', 'list', 'reports', 'settings', 'config', 'auth', 'db', 'receipt'].map(f => `assets/js/${f}.js`)
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
