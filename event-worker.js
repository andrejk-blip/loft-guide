"use strict";
// Keep only public invitation assets here. API requests, replies and board data never enter the cache.
const prefix="prospect-invite-241226-";
const version=prefix+"r3";
const scope=new URL(self.registration.scope);
const files=["media/walk.svg","media/csii-graffiti.webp","media/prospect-1.webp","media/rubik-cyrillic.woff2","media/rubik-latin.woff2","media/mono-latin.woff2","media/mono-cyrillic.woff2","prospect.ics"];
const url=path=>new URL(path,scope).href;
const main=url("index.html");
const isHome=p=>["","index.html","vote.html"].includes(p);
const save=async(response,cache)=>{
 if(!response.ok||!response.headers.get("content-type")?.includes("text/html"))return;
 const copy=response.clone(),t=await copy.text();
 if(t.includes('id="polls"')&&t.includes('id="address"')&&t.includes('id="suggestions"'))await cache.put(main,response);
};
self.addEventListener("install",e=>e.waitUntil((async()=>{
 const cache=await caches.open(version);
 const home=await fetch(main,{cache:"reload"});
 await save(home,cache);
 await Promise.allSettled(files.map(async file=>{
   const res=await fetch(url(file));if(res.ok)await cache.put(url(file),res);
 }));
 await self.skipWaiting();
})()));
self.addEventListener("activate",e=>e.waitUntil((async()=>{
 for(const old of await caches.keys())if(old.startsWith(prefix)&&old!==version)await caches.delete(old);
 await self.clients.claim();
})()));
self.addEventListener("fetch",e=>{
 const req=e.request,target=new URL(req.url);
 if(req.method!=="GET"||target.origin!==scope.origin||!target.pathname.startsWith(scope.pathname)||req.headers.has("range"))return;
 const path=target.pathname.slice(scope.pathname.length);
 if(isHome(path)&&req.mode==="navigate"){
   const cache=caches.open(version);
   const live=fetch(req,{cache:"no-store"});
   e.waitUntil(live.then(async r=>{if(r.ok)await save(r.clone(),await cache)}).catch(()=>{}));
   e.respondWith((async()=>{
    const known=await (await cache).match(main);
    if(!known)return live;
    return Promise.race([live.then(r=>r.ok?r:known).catch(()=>known),new Promise(resolve=>setTimeout(()=>resolve(known),3500))]);
   })());
 }else if(files.includes(path)){
   e.respondWith((async()=>{
    const cache=await caches.open(version),saved=await cache.match(url(path));
    if(saved)return saved;
    const r=await fetch(req);
    if(r.ok)await cache.put(url(path),r.clone());
    return r;
   })());
 }
});
