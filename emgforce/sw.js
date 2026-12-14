/* 注销旧版加密发布留在访客浏览器里的 Service Worker（2026-12-14 起主页公开，不再解密）。
   浏览器检查到本文件更新后安装它：立即注销自身，并重新载入它控制的页面，之后页面直接走网络。 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  await self.registration.unregister();
  const pages = await self.clients.matchAll({ type: 'window' });
  for (const page of pages) page.navigate(page.url);
})()));
