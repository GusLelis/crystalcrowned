/* Crystal Crowned offline copy. Everything is served from the phone; a new version replaces the whole set at once.
   Only this app's own caches are ever cleared, so other apps on the same address are left alone. */
var PREFIX='crystal-crowned-',CACHE=PREFIX+'v1.1.0',READER=PREFIX+'reader-7';
var CORE=['./','index.html','styles.css','rules.js','vault.js','screen.js','books.js','app.js','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png',
 'fonts/cormorant-garamond-latin-600-normal.woff2','fonts/cormorant-garamond-latin-ext-600-normal.woff2',
 'fonts/inter-latin-400-normal.woff2','fonts/inter-latin-600-normal.woff2','fonts/inter-latin-700-normal.woff2',
 'fonts/inter-latin-ext-400-normal.woff2','fonts/inter-latin-ext-600-normal.woff2','fonts/inter-latin-ext-700-normal.woff2'];
/* The screenshot reader (about 7 MB) has its own cache, so app updates don't download it again. */
var OCR=['ocr/tesseract.min.js','ocr/worker.min.js','ocr/tesseract-core-simd-lstm.wasm.js','ocr/eng.traineddata.gz'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE.map(function(u){return new Request(u,{cache:'reload'});}));}).then(function(){return self.skipWaiting();}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf(PREFIX)===0&&k!==CACHE&&k!==READER;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));
});
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin||/\.ics$/.test(u.pathname))return;
  var rd=OCR.some(function(x){return u.pathname.slice(-x.length)===x;});
  e.respondWith(caches.open(rd?READER:CACHE).then(function(c){return c.match(r,{ignoreSearch:true}).then(function(hit){return hit||fetch(r).then(function(res){if(rd&&res.ok)c.put(r,res.clone());return res;});});}));
});
