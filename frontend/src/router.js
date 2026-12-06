export function resolveRoute(pathname) {
  const path = pathname.replace(/\/+$/, '') || '/';
  const routes = { '/': 'catalog', '/login': 'login', '/register': 'register', '/campaigns/new': 'create', '/my/campaigns': 'mine', '/my/donations': 'donations', '/admin/campaigns': 'moderation' };
  if (routes[path]) return { name: routes[path] };
  const match = path.match(/^\/campaigns\/([^/]+)(\/edit)?$/);
  if (match) {
    try { return { name: match[2] ? 'edit' : 'detail', id: decodeURIComponent(match[1]) }; }
    catch { return { name: 'missing' }; }
  }
  return { name: 'missing' };
}
export function createRouter(onRoute) {
  function refresh() { onRoute(resolveRoute(location.pathname)); }
  function navigate(path, replace = false) {
    const url = new URL(path, location.origin);
    if (url.origin !== location.origin) throw new Error('Expected a local route');
    history[replace ? 'replaceState' : 'pushState']({}, '', url);
    refresh();
    if (url.hash) document.getElementById(url.hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }
  window.addEventListener('popstate', refresh);
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest('a[href]');
    if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
    const url = new URL(anchor.href);
    if (url.origin !== location.origin || (url.hash && url.pathname === location.pathname)) return;
    event.preventDefault(); navigate(url.pathname + url.search + url.hash);
  });
  return { navigate, refresh };
}
