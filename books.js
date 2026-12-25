/* Reads, compares and writes back book-list.md (Library and Wish List tables) and book-reviews.md.
   Everything these parts don't cover is kept exactly as it is in the file. */
(function(root){
'use strict';
var LIB={id:'lib',sec:/library/i,head:'## Book Library',F:['title','author','series','genre','released','format','status','finished','review','rating'],HEAD:['Book Title','Author','Series','Genre','Released','Format','Status','Finished','Review','Rating']};
var WISH={id:'wish',sec:/wish/i,head:'## Wish List',group:true,F:['title','author','series','released','role','wave','source'],HEAD:['Book Title','Author','Series or Standalone','Released','Role','Wave','Source']};
var REV={id:'rev',F:['title','author','rating','finished','line','worked','didnt','steal','more']};
var STATUS=['To Be Read','Reading','Finished','Paused','Dropped','To confirm'];
var ASK=[['line','In one line'],['worked','What worked'],['didnt','What didn\'t'],['steal','What I\'d steal for my own writing'],['more','Read more by this author?']];
var RTEXT='# Book Reviews\n\nReviews, newest first. When a review is added, set **Review** to Y and fill in the rating in the Library.\n\n## Template\n### *Title*, Author · Rating: _/10 · Finished: YYYY-MM\n- **In one line:**\n- **What worked:**\n- **What didn\'t:**\n- **What I\'d steal for my own writing:**\n- **Read more by this author?** Y/N\n\n---\n\n## Reviews\n*(none yet)*\n';
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function plain(s){return String(s||'').replace(/\*+/g,'');}
function key(b){return norm(b.title)+'|'+norm(b.author);}
function cells(line){return line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(function(c){return c.trim().replace(/\\\|/g,'|');});}
function row(b,S){return '| '+S.F.map(function(f){var v=String(b[f]==null?'':b[f]).replace(/\s+/g,' ').replace(/\|/g,'\\|');return f==='title'&&S===LIB?'*'+v+'*':v;}).join(' | ')+' |';}
function headRows(S){return ['| '+S.HEAD.join(' | ')+' |','|'+S.HEAD.map(function(){return '---';}).join('|')+'|'];}
function parse(text,S){
  var L=String(text||'').split(/\r?\n/),o={lines:L,rows:[],tables:[],dup:[],from:-1,to:-1},on=false,map=null,g=null,seen={};
  L.forEach(function(l,i){
    if(/^##\s/.test(l)){if(on)o.to=i;on=o.from<0&&S.sec.test(l);if(on)o.from=i;map=null;g=null;}
    if(!on)return;
    if(/^###\s/.test(l)){g={name:plain(l.replace(/^###\s+/,'')).trim(),at:i};map=null;return;}
    if(!/^\s*\|/.test(l)){map=null;return;}
    var c=cells(l);
    if(!map){var ix=S.HEAD.map(function(h){return c.indexOf(h);});if(ix[0]>=0&&ix[1]>=0){map=ix;o.tables.push({name:g?g.name:'',at:g?g.at:-1,end:i+1});}return;}
    var T=o.tables[o.tables.length-1];T.end=i;if(/^[\s|:-]+$/.test(l))return;
    var b={};S.F.forEach(function(f,n){b[f]=map[n]>=0?c[map[n]]||'':'';});
    if(S===LIB)b.title=b.title.replace(/^\*+|\*+$/g,'').trim();if(S.group)b.genre=T.name;if(!norm(b.title))return;
    var k=key(b);if(seen[k]){o.dup.push(plain(b.title));return;}seen[k]=1;b.k=k;o.rows.push({at:i,b:b,t:T});
  });
  if(on)o.to=L.length;return o;
}
function find(list,k){return list.filter(function(b){return b.k===k;})[0]||list.filter(function(b){return key(b)===k;})[0]||null;}
function fields(S){return S.group?S.F.concat('genre'):S.F;}
function diff(a,b,S){return fields(S||LIB).filter(function(f){return String(a[f]==null?'':a[f])!==String(b[f]==null?'':b[f]);});}
/* base = the file as last shared, so we know which side changed.
   add: new in the file · gone: removed in the app · missing: removed from the file · fresh: new in the app */
function match(list,rows,base,S){
  var B={},o={id:S.id,add:[],gone:[],change:[],missing:[],fresh:[],same:0,found:rows.length,F:fields(S)},hit={};
  base.forEach(function(b){B[b.k]=b;});
  rows.forEach(function(r){
    var a=find(list,r.k);if(!a){(B[r.k]?o.gone:o.add).push(r);return;}
    hit[a.id]=1;var d=diff(a,r,S);if(!d.length){o.same++;return;}
    var bs=B[r.k],app=!bs||diff(a,bs,S).length>0,file=!bs||diff(r,bs,S).length>0;
    o.change.push({id:a.id,app:a,file:r,fields:d,both:app&&file,use:app&&file?null:file?'file':'app'});
  });
  list.forEach(function(b){if(!hit[b.id])(B[b.k]||B[key(b)]?o.missing:o.fresh).push(b);});
  return o;
}
function compare(list,text,base,S){var P=parse(text,S),o=match(list,P.rows.map(function(r){return r.b;}),base?parse(base,S).rows.map(function(r){return r.b;}):[],S);o.dup=P.dup;return o;}
function write(list,text,S){
  text=text||'# Book List\n';var P=parse(text,S),out=P.lines.map(function(l){return [l];}),used={},ren={};
  var keep=P.rows.map(function(r){var b=find(list.filter(function(x){return !used[x.id];}),r.b.k);if(b)used[b.id]=1;return {r:r,b:b};});
  if(S.group)P.tables.forEach(function(t){ /* a renamed genre keeps its place: only the heading changes */
    var g={};keep.forEach(function(x){if(x.r.t===t&&x.b)g[x.b.genre]=1;});g=Object.keys(g);
    if(g.length===1&&g[0]!==t.name&&t.at>=0&&!P.tables.some(function(u){return u.name===g[0];})&&!Object.keys(ren).some(function(n){return ren[n]===g[0];})){ren[t.name]=g[0];out[t.at]=['### '+g[0]];}
  });
  function name(t){return ren[t.name]||t.name;}
  var extra=[];
  keep.forEach(function(x){
    if(!x.b){out[x.r.at]=[];return;}
    if(S.group&&x.b.genre!==name(x.r.t)){out[x.r.at]=[];extra.push(x.b);return;}
    if(S.F.some(function(f){return String(x.b[f]||'')!==String(x.r.b[f]||'');}))out[x.r.at]=[row(x.b,S)];
  });
  extra=extra.concat(list.filter(function(b){return !used[b.id];}));
  var tail=[];
  if(S.group){
    var by={};extra.forEach(function(b){(by[b.genre||'Other']=by[b.genre||'Other']||[]).push(row(b,S));});
    Object.keys(by).forEach(function(g){var t=P.tables.filter(function(u){return name(u)===g;})[0];if(t)out[t.end]=out[t.end].concat(by[g]);else tail=tail.concat(['### '+g],headRows(S),by[g],['']);});
  }else if(extra.length){var t=P.tables[P.tables.length-1],rows=extra.map(function(b){return row(b,S);});if(t)out[t.end]=out[t.end].concat(rows);else tail=headRows(S).concat(rows,['']);}
  if(tail.length){
    if(P.from<0){var at=S===WISH?parse(text,LIB).from:-1,sec=[S.head,''].concat(tail);if(at>=0)out[at]=sec.concat(out[at]);else out.push([''].concat(sec));}
    else{var last=P.tables[P.tables.length-1];if(last)out[last.end]=out[last.end].concat([''],tail.slice(0,-1));else out[P.from]=out[P.from].concat([''],tail);}
  }
  return out.reduce(function(a,b){return a.concat(b);},[]).join('\n');
}
/* ---- reviews ---- */
function parseRev(text){
  var L=String(text||'').split(/\r?\n/),o={lines:L,items:[],from:-1,to:L.length,dup:[]},on=false,c=null,f=null,seen={};
  L.forEach(function(l,i){
    if(/^##\s/.test(l)){if(on){on=false;o.to=i;}else if(o.from<0&&/^##\s+reviews\s*$/i.test(l)){on=true;o.from=i;}c=null;return;}
    if(!on)return;
    var m=l.match(/^###\s+(.+?)\s+·\s+Rating:\s*(.*?)\s*\/\s*10\s+·\s+Finished:\s*(.*?)\s*$/);
    if(m){var t=m[1].match(/^\*(.+?)\*(?:,\s*(.*))?$/)||[0,m[1],''];c={title:t[1],author:t[2]||'',rating:/^\d/.test(m[2])?m[2].replace(',','.'):'',finished:/^\d{4}/.test(m[3])?m[3]:'',line:'',worked:'',didnt:'',steal:'',more:'',extra:''};f=null;c.k=key(c);if(seen[c.k]){o.dup.push(c.title);return;}seen[c.k]=1;o.items.push(c);return;}
    if(!c)return;
    var b=l.match(/^-\s+\*\*(.+?)\*\*\s*(.*)$/),n=b&&norm(b[1].replace(/’/g,"'")),a=b&&ASK.filter(function(x){return norm(x[1])===n;})[0];
    if(a){f=a[0];c[f]=f==='more'?(/^y\s*$/i.test(b[2])?'Y':/^n\s*$/i.test(b[2])?'N':''):b[2];}
    else if(f&&/^ {2}/.test(l))c[f]+='\n'+l.slice(2);
    else if(l.trim()&&!/^-{3,}$/.test(l.trim())){c.extra+=(c.extra?'\n':'')+l;f=null;}
  });
  return o;
}
function block(r){
  return ['### *'+r.title+'*'+(r.author?', '+r.author:'')+' · Rating: '+(r.rating||'_')+'/10 · Finished: '+(r.finished||'YYYY-MM')].concat(ASK.map(function(a){
    var v=String(r[a[0]]||'').trim();return '- **'+a[1]+(a[0]==='more'?'':':')+'**'+(a[0]==='more'?' '+(v||'Y/N'):v?' '+v.replace(/\n/g,'\n  '):'');}),r.extra?[r.extra]:[]).join('\n');
}
function compareRev(list,text,base){var P=parseRev(text),o=match(list,P.items,base?parseRev(base).items:[],REV);o.dup=P.dup;o.found=P.from>=0?1:0;return o;}
function writeRev(list,text){
  text=text||RTEXT;var c=compareRev(list,text,'');if(!c.add.length&&!c.change.length&&!c.fresh.length&&!c.missing.length)return text;
  var P=parseRev(text),s=list.slice().sort(function(a,b){return String(b.finished||'').localeCompare(String(a.finished||''));}),body=s.length?s.map(block).join('\n\n'):'*(none yet)*';
  var pre=P.from<0?P.lines.concat(['','## Reviews']):P.lines.slice(0,P.from+1),post=P.from<0?[]:P.lines.slice(P.to);
  return pre.join('\n')+'\n'+body+'\n'+(post.length&&post.join('')?'\n'+post.join('\n'):'');
}
/* ---- series ---- */
function series(b){
  var s=String(b.series||'').trim();if(!s||/^standalone$/i.test(s)||/^\d+ volumes?$/i.test(s)||/^complete collection$/i.test(s))return null;
  var n=s.match(/\((\d+(?:\.\d+)?) of/i)||s.match(/#(\d+)/),name=s.replace(/\s*\([^)]*\)\s*$/,'').replace(/\s*#\d.*$/,'').trim();return {name:name,key:norm(name),n:n?+n[1]:null};
}
/* Books of one series, in order. A book without a number goes where its release year puts it. */
function shelf(books,b){
  var me=series(b);if(!me)return [b];
  var a=books.filter(function(x){var s=series(x);return s&&s.key===me.key;}).map(function(x){var y=String(x.released||'').match(/\d{4}/);return {b:x,n:series(x).n,y:y?+y[0]:9999};});
  a.forEach(function(x){x.o=x.n;if(x.n==null){x.o=0.5;a.forEach(function(z){if(z.n!=null&&z.y<=x.y&&z.n+0.5>x.o)x.o=z.n+0.5;});}});
  return a.sort(function(x,z){return x.o-z.o||x.y-z.y||x.b.title.localeCompare(z.b.title);}).map(function(x){return x.b;});
}
root.Books={LIB:LIB,WISH:WISH,REV:REV,F:LIB.F,STATUS:STATUS,ASK:ASK,norm:norm,plain:plain,key:key,parse:parse,compare:compare,write:write,parseRev:parseRev,compareRev:compareRev,writeRev:writeRev,series:series,shelf:shelf};
if(typeof module!=='undefined')module.exports=root.Books;
})(typeof window!=='undefined'?window:globalThis);
