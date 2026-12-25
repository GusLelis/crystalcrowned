/* Crystal Crowned vault. A random key encrypts the data (AES-GCM). The PIN and the recovery code each lock a copy of that key.
   Everything lives in this phone's IndexedDB. Nothing is sent anywhere. */
(function(root){
'use strict';
var DB='crystal-crowned',ITER=600000,TE=new TextEncoder(),TD=new TextDecoder(),AB='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var raw=null,key=null,queue=Promise.resolve();
function rnd(n){return crypto.getRandomValues(new Uint8Array(n));}
function b64(b){b=new Uint8Array(b);var s='';for(var i=0;i<b.length;i+=8192)s+=String.fromCharCode.apply(null,b.subarray(i,i+8192));return btoa(s);}
function unb64(s){var x=atob(s),b=new Uint8Array(x.length);for(var i=0;i<x.length;i++)b[i]=x.charCodeAt(i);return b;}
function open(){return new Promise(function(ok,no){var r=indexedDB.open(DB,1);r.onupgradeneeded=function(){r.result.createObjectStore('kv');};r.onsuccess=function(){ok(r.result);};r.onerror=function(){no(r.error);};});}
function tx(mode,fn){return open().then(function(db){return new Promise(function(ok,no){var t=db.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=function(){db.close();ok(q&&q.result);};t.onerror=t.onabort=function(){db.close();no(t.error);};});});}
function get(k){return tx('readonly',function(s){return s.get(k);});}
function kdf(secret,salt,iter){return crypto.subtle.importKey('raw',TE.encode(secret),'PBKDF2',false,['deriveKey']).then(function(b){return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:iter,hash:'SHA-256'},b,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);});}
function enc(k,bytes){var iv=rnd(12);return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,bytes).then(function(ct){return {iv:iv,ct:ct};});}
function dec(k,box){return crypto.subtle.decrypt({name:'AES-GCM',iv:box.iv},k,box.ct).then(function(b){return new Uint8Array(b);});}
function seal(secret,bytes){var salt=rnd(16);return kdf(secret,salt,ITER).then(function(k){return enc(k,bytes);}).then(function(b){b.salt=salt;b.iter=ITER;return b;});}
function unseal(secret,b){return kdf(secret,b.salt,b.iter).then(function(k){return dec(k,b);});}
function imp(r){return crypto.subtle.importKey('raw',r,{name:'AES-GCM'},false,['encrypt','decrypt']);}
function code(){var c='';while(c.length<20){var x=rnd(1)[0];if(x<248)c+=AB[x%31];}return c.replace(/(.{4})(?=.)/g,'$1-');}
function norm(c){return String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');}
function pack(o){return TE.encode(JSON.stringify(o));}
root.Vault={
  exists:function(){return get('pin').then(function(x){return !!x;});},
  create:function(pin,data){
    var r=rnd(32),c=code(),k;
    return imp(r).then(function(x){k=x;return Promise.all([seal(pin,r),seal(norm(c),r),enc(k,pack(data))]);}).then(function(b){
      return tx('readwrite',function(s){s.put(b[0],'pin');s.put(b[1],'rec');s.put(b[2],'data');});
    }).then(function(){raw=r;key=k;return c;});
  },
  unlock:function(secret,rec){
    return get(rec?'rec':'pin').then(function(b){return unseal(rec?norm(secret):secret,b);}).then(function(r){return imp(r).then(function(k){return get('data').then(function(d){return dec(k,d);}).then(function(p){raw=r;key=k;return JSON.parse(TD.decode(p));});});});
  },
  save:function(data){
    var k=key,bytes=pack(data);if(!k)return Promise.reject(new Error('locked'));
    var job=queue.then(function(){return enc(k,bytes);}).then(function(b){return tx('readwrite',function(s){s.put(b,'data');});});
    queue=job.catch(function(){});return job;
  },
  lock:function(){raw=key=null;},
  open:function(){return !!key;},
  setPin:function(pin){return seal(pin,raw).then(function(b){return tx('readwrite',function(s){s.put(b,'pin');});});},
  newCode:function(){var c=code();return seal(norm(c),raw).then(function(b){return tx('readwrite',function(s){s.put(b,'rec');});}).then(function(){return c;});},
  wipe:function(){raw=key=null;return queue.then(function(){return tx('readwrite',function(s){s.clear();});});},
  backup:function(pass,data,created){return seal(pass,pack(data)).then(function(b){return JSON.stringify({app:'crystal-crowned',kind:'backup',v:1,created:created,iter:b.iter,salt:b64(b.salt),iv:b64(b.iv),ct:b64(b.ct)});});},
  readBackup:function(text){var o=JSON.parse(text);if(!o||o.app!=='crystal-crowned'||o.kind!=='backup'||!o.ct||!(o.iter>=100000&&o.iter<=5000000))throw new Error('not a backup');return o;},
  openBackup:function(pass,o){return unseal(pass,{salt:unb64(o.salt),iv:unb64(o.iv),ct:unb64(o.ct),iter:o.iter}).then(function(p){return JSON.parse(TD.decode(p));});}
};
})(window);
