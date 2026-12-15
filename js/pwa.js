// Installable app: registers the service worker and offers updates when a new version has been published.
window.UWB = window.UWB || {};
UWB.pwa = (() => {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:' || /[?&]local=1\b/.test(location.search)) return {};
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (refreshing) return; refreshing = true; location.reload(); });
  function offer(reg) {
    if (!reg.waiting || !navigator.serviceWorker.controller) return;
    UWB.guard.banner('A new version of Until We Bloom is ready. Your progress is saved in the cloud.', [
      ['Update', () => { UWB.guard.hide(); reg.waiting.postMessage('update-now'); }],
      ['Later', null, true]
    ]);
  }
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('service-worker.js', { scope: './' });
      offer(reg);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing; if (!w) return;
        w.addEventListener('statechange', () => { if (w.state === 'installed') offer(reg); });
      });
      // look for a new version when the app comes back to the front, and every hour
      document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
      setInterval(() => reg.update().catch(() => {}), 3600e3);
    } catch (e) { /* the game works without it */ }
  });
  return {};
})();
