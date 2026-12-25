/* Reads an iPhone Screen Time screenshot on this phone. The picture is never saved or sent.
   parse() works on words with positions; read() runs the bundled text reader. */
(function(root){
'use strict';
function digits(s){return Number(String(s).replace(/[Oo]/g,'0').replace(/[Il|tT]/g,'1').replace(/[Ss]/g,'5'));}
function minutes(t){
  t=t.replace(/[.,]/g,'').trim();var m=t.match(/^([0-9OoIl|tT]{1,3})\s*h(?:\s*([0-9OoIl|Ss]{1,2})\s*m)?$/);
  if(m){var a=digits(m[1]),b=m[2]?digits(m[2]):0;return b<60?a*60+b:null;}
  m=t.match(/^([0-9OoIl|tT]{1,2})\s*m$/);if(m)return digits(m[1]);
  return /^\d{1,2}\s*s$/.test(t)?0:null;
}
/* lines: [[{t,x0,y0,x1,y1}]]. Words close together form one group. */
function parse(lines,W){
  var g=[],words=[];
  lines.forEach(function(l){var c=null;l.slice().sort(function(a,b){return a.x0-b.x0;}).forEach(function(w){
    words.push(w);var hh=Math.max(w.y1-w.y0,c?c.y1-c.y0:0);
    if(c&&w.x0-c.x1<hh*0.9){c.t+=' '+w.t;c.x1=w.x1;c.y0=Math.min(c.y0,w.y0);c.y1=Math.max(c.y1,w.y1);}else{c={t:w.t,x0:w.x0,y0:w.y0,x1:w.x1,y1:w.y1};g.push(c);}
  });});
  var times=g.map(function(x){return {m:minutes(x.t),x0:x.x0,y:(x.y0+x.y1)/2,b:x};}).filter(function(x){return x.m!=null;});
  function below(L,max){var y=(L.y0+L.y1)/2,c=times.filter(function(t){return t.y-y>W*0.02&&t.y-y<W*max;});c.sort(function(a,b){return Math.abs(a.x0-L.x0)-Math.abs(b.x0-L.x0);});return c[0]||null;}
  function cat(re){var v=null;words.forEach(function(w){if(v==null&&re.test(w.t.replace(/[^a-z]/gi,'')))v=below(w,0.075);});return v;}
  var tot=g.filter(function(x){return /total\s*screen\s*time/i.test(x.t);})[0],avg=g.filter(function(x){return /average$/i.test(x.t.trim());})[0],o={box:{social:cat(/^social$/i),ent:cat(/^entertainment$/i)},total:null,avg:null,days:null,last:false};
  if(tot){var y=(tot.y0+tot.y1)/2,r=times.filter(function(t){return Math.abs(t.y-y)<W*0.03;})[0];if(r)o.box.total=r;}
  if(avg){o.box.avg=below(avg,0.12);o.last=/last\s*week/i.test(avg.t);}
  ['social','ent','total','avg'].forEach(function(k){var t=o.box[k];o[k]=t?t.m:null;o.box[k]=t?t.b:null;});o.ok=!!tot||!!avg;return span(o);
}
/* Total divided by the daily average gives the days covered. */
function span(o){
  o.days=null;if(o.total&&o.avg){var d=Math.round(o.total/o.avg);if(d>=1&&d<=7&&Math.abs(o.total/o.avg-d)<0.15)o.days=d;}
  return o;
}
/* Turns the screenshot into plain black text on white; bars and backgrounds drop out. */
function prep(img){
  var c=document.createElement('canvas');c.width=img.width;c.height=img.height;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0);
  var p=x.getImageData(0,0,c.width,c.height),d=p.data,s=0,n=0,i;
  for(i=0;i<d.length;i+=4*997){s+=d[i]+d[i+1]+d[i+2];n+=3;}
  var dark=s/n<128;
  for(i=0;i<d.length;i+=4){var v=dark?255-Math.max(0,Math.min(255,(Math.max(d[i],d[i+1],d[i+2])-60)*9)):Math.max(0,Math.min(255,(Math.min(d[i],d[i+1],d[i+2])-175)*6));d[i]=d[i+1]=d[i+2]=v;d[i+3]=255;}
  x.putImageData(p,0,0);return c;
}
/* Counts the characters on each side of the widest gap, e.g. "11h 8m" = [3,2]. */
function glyphs(c,b){
  var x0=Math.max(0,b.x0-4),w=Math.min(c.width-x0,b.x1-b.x0+8),h=b.y1-b.y0,d=c.getContext('2d').getImageData(x0,b.y0,w,h).data,runs=[],on=false,x,y;
  for(x=0;x<w;x++){var ink=false;for(y=0;y<h&&!ink;y++)ink=d[(y*w+x)*4]<110;if(ink&&!on)runs.push([x,x]);if(ink)runs[runs.length-1][1]=x;on=ink;}
  var at=0,big=0;for(x=1;x<runs.length;x++){var gap=runs[x][0]-runs[x-1][1];if(gap>big){big=gap;at=x;}}
  return big>h*0.38?[at,runs.length-at]:[0,runs.length];
}
/* The reader tends to see "11" as "1". Returns the corrected minutes, or null when the count agrees. */
function recount(m,n){
  var hh=Math.floor(m/60),mm=m%60,H=n[0]?String(hh).length+1:0,M=String(mm).length+1;
  if(!n[0]){if(hh&&!mm)return n[1]>String(hh).length+1&&hh===1?660:n[1]>String(hh).length+1?m:null;return n[1]>M?(mm===1?11:m):null;}
  if(n[0]<=H&&n[1]<=M)return null;
  if(n[0]>H&&hh===1)hh=11;if(n[1]>M&&mm===1)mm=11;return hh*60+mm;
}
/* Reads each number again, enlarged. A number that comes out different is marked for checking. */
function again(w,c,o){
  o.check={};var ks=['social','ent','total','avg'].filter(function(k){return o.box[k];});
  return w.setParameters({tessedit_pageseg_mode:'7'}).then(function(){
    return ks.reduce(function(pr,k){return pr.then(function(){
      var b=o.box[k],H=b.y1-b.y0,px=Math.round(H*0.5),py=Math.round(H*0.35),s=72/H,x=document.createElement('canvas'),bw=b.x1-b.x0+2*px,bh=H+2*py;
      x.width=Math.round(bw*s);x.height=Math.round(bh*s);var g=x.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,x.width,x.height);g.imageSmoothingQuality='high';g.drawImage(c,b.x0-px,b.y0-py,bw,bh,0,0,x.width,x.height);
      return w.recognize(x,{},{text:true}).then(function(r){x.width=x.height=0;var m=minutes(r.data.text);if(m!=null&&m!==o[k])o.check[k]=true;
      var n=glyphs(c,b),fit=[o[k],m].filter(function(v){return v!=null&&recount(v,n)==null;});
      if(fit.length)o[k]=fit[0];else{o.check[k]=true;o[k]=recount(o[k],n);}});
    });},Promise.resolve());
  }).then(function(){delete o.box;return span(o);});
}
function load(){return root.Tesseract?Promise.resolve():new Promise(function(ok,no){var s=document.createElement('script');s.src='ocr/tesseract.min.js';s.onload=ok;s.onerror=function(){s.remove();no(new Error('reader'));};document.head.appendChild(s);});}
function read(file,progress){
  var w=null,c=null;
  function done(){if(c)c.width=c.height=0;if(w)w.terminate();}
  return load().then(function(){return Tesseract.createWorker('eng',1,{workerPath:'ocr/worker.min.js',corePath:'ocr/tesseract-core-simd-lstm.wasm.js',langPath:'ocr',workerBlobURL:false,gzip:true,cacheMethod:'none',errorHandler:function(){},logger:function(m){if(m.status==='recognizing text')progress(Math.round(m.progress*100));}});})
  .then(function(x){w=x;return createImageBitmap(file);}).then(function(b){c=prep(b);b.close();return w.setParameters({tessedit_pageseg_mode:'11'});}).then(function(){return w.recognize(c,{},{blocks:true});}).then(function(r){
    var L=[];(r.data.blocks||[]).forEach(function(b){b.paragraphs.forEach(function(p){p.lines.forEach(function(l){L.push(l.words.map(function(q){return {t:q.text,x0:q.bbox.x0,y0:q.bbox.y0,x1:q.bbox.x1,y1:q.bbox.y1};}));});});});
    return again(w,c,parse(L,c.width));}).then(function(o){done();return o;
  }).catch(function(e){done();throw e;});
}
root.ScreenRead={read:read,parse:parse,minutes:minutes,recount:recount};
})(window);
