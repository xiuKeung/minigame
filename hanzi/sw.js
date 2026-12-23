const CACHE='hanzi-strokes-v34';
const ASSETS=['./','./index.html','./style.css','./grid.css','./steps.css','./topbar.css','./offline.css','./input.css','./dictionary.css?v=2','./lookup.css','./app.js?v=2','./steps.js','./install.js','./offline.js?v=10','./dictionary.js?v=2','./lookup-loader.js','./lookup.js','./data-index.js','./data-library-version.js','./lookup-index.js','./vendor/hanzi-writer.min.js','./manifest.webmanifest','../assets/hanzi-mark-180.png','../assets/hanzi-mark-192.png','../assets/hanzi-mark-512.png','../assets/hanzi-mark-maskable-192.png','../assets/hanzi-mark-maskable-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hanzi-strokes-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
const isLibraryRequest=url=>url.origin===self.location.origin&&(url.pathname.startsWith(new URL('./data/chunks/',self.location.href).pathname)||url.pathname.startsWith(new URL('./data/dictionary-chunks/',self.location.href).pathname));

async function loadLibrary(request){
  // Retry timestamps may change, but the data version must match exactly.
  const cacheUrl=new URL(request.url);
  cacheUrl.searchParams.delete('retry');
  const cached=await caches.match(cacheUrl.href).catch(()=>undefined);
  return cached||fetch(request);
}

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  if(isLibraryRequest(new URL(event.request.url))){
    event.respondWith(loadLibrary(event.request));
    return;
  }
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const cached=await cache.match(event.request);
    if(cached)return cached;
    const response=await fetch(event.request);
    if(response.ok)event.waitUntil(cache.put(event.request,response.clone()));
    return response;
  }));
});
