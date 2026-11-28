/* TimlulAI service worker */
const VERSION = 'timlulai-v44';
const SHARE = 'timlulai-share';   // files shared into the app — kept across updates (part מ״ב §6)
const CORE = ['./', './index.html', './manifest.json', './privacy_policy.html', './terms_of_use.html',
              './icon-192.png', './icon-512.png', './appnest-assistant.js', './appnest-brain.js', './minisearch.min.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== VERSION && k !== SHARE).map(k => caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Web Share Target: Android "Share → TimlulAI" posts the file here
  if(e.request.method==='POST'&&url.origin===location.origin&&url.pathname.endsWith('/share-target')){
    e.respondWith((async()=>{
      try{
        const fd=await e.request.formData(); const f=fd.get('media');
        if(f&&typeof f!=='string'){
          const c=await caches.open(SHARE);
          await c.put(new URL('__shared_media',self.registration.scope).href,new Response(f,{headers:{'Content-Type':f.type||'application/octet-stream','X-File-Name':encodeURIComponent(f.name||'shared-audio')}}));
        }
      }catch(err){}
      return Response.redirect(new URL('index.html?shared=1',self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=='GET'||url.origin!==location.origin)return;
  if(e.request.mode==='navigate'){
    e.respondWith(fetch(e.request).then(res=>{if(res.ok)caches.open(VERSION).then(c=>c.put('./index.html',res.clone()));return res;})
      .catch(()=>caches.match('./index.html')));return;
  }
  e.respondWith(caches.match(e.request).then(hit=>{
    const fresh=fetch(e.request).then(res=>{if(res.ok)caches.open(VERSION).then(c=>c.put(e.request,res.clone()));return res;});
    return hit||fresh;
  }));
});
