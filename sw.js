/* Application « Français » : fait fonctionner le site hors connexion.
   - index.html : toujours la version en ligne si le réseau répond, sinon la copie gardée.
     Modifier index.html sur GitHub suffit donc : il n'y a rien à changer ici.
   - vendor/ et icones/ : copie gardée. Si un de ces fichiers change, augmenter VERSION.
   - musiques : jamais gardées (trop lourdes), elles demandent une connexion. */
const VERSION='v1';
const CACHE='francais-'+VERSION;
const PAGE=new URL('./',self.registration.scope).href;
const FICHIERS=[
  'manifest.webmanifest',
  'vendor/react.production.min.js','vendor/react-dom.production.min.js','vendor/babel.min.js',
  'vendor/polices.css','vendor/bricolage.woff2','vendor/fraunces.woff2','vendor/fraunces-italic.woff2','vendor/inter.woff2',
  'icones/icone-192.png','icones/icone-512.png','icones/apple-touch-icon.png'
].map(f=>new URL(f,PAGE).href);

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll([PAGE,...FICHIERS].map(u=>new Request(u,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});

self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(cles=>Promise.all(cles.filter(k=>k.startsWith('francais-')&&k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

async function page(e){
  const cache=await caches.open(CACHE);
  const reseau=fetch(PAGE,{cache:'no-cache'}).then(async r=>{
    if(!r.ok)throw new Error('HTTP '+r.status);
    await cache.put(PAGE,r.clone());
    return r;
  });
  e.waitUntil(reseau.catch(()=>{}));
  const copie=await cache.match(PAGE);
  if(!copie)return reseau;
  // réseau trop lent (plus de 4 s) ou absent : on ouvre la copie gardée
  const attente=new Promise(ok=>setTimeout(()=>ok(copie),4000));
  return Promise.race([reseau.catch(()=>copie),attente]);
}

self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  const nu=u.origin+u.pathname;
  if(e.request.mode==='navigate'){
    if(nu===PAGE||nu===PAGE+'index.html')e.respondWith(page(e));
    return;
  }
  if(FICHIERS.includes(nu))
    e.respondWith(caches.match(nu,{cacheName:CACHE}).then(r=>r||fetch(e.request)));
});
