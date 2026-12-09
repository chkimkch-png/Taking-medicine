'use strict';
// 파일을 수정해 배포할 때 버전을 변경하면 오프라인 파일도 교체됩니다.
const CACHE_PREFIX='medicine-check-shell-';
const CACHE_NAME=CACHE_PREFIX+'2026-12-09-v1';
const APP_FILES=['./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/icon-180.png'];
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  // 이 앱의 이전 캐시만 정리합니다. 복약 기록(localStorage)은 건드리지 않습니다.
  event.waitUntil(caches.keys().then(names=>Promise.all(names.filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME).map(name=>caches.delete(name)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin) return;
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),4000);
      try{
        const response=await fetch(event.request,{signal:controller.signal});
        if(response.ok) return response;
        const cached=await caches.match(new URL('./index.html',self.registration.scope).href);
        return cached||response;
      }catch(error){
        const cached=await caches.match(new URL('./index.html',self.registration.scope).href);
        return cached||Response.error();
      }finally{clearTimeout(timer);}
    })());
    return;
  }
  // 설치에 필요한 고정 파일만 캐시하고 다른 요청은 기본 네트워크로 처리합니다.
  const files=APP_FILES.map(path=>new URL(path,self.registration.scope).href);
  if(files.includes(url.href)) event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));
});
