/* The Library table of book-list.md: read, compare and write back. Everything else in the file is kept as it is. */
(function(root){
'use strict';
var F=['title','author','series','genre','released','format','status','finished','review','rating'];
var HEAD=['Book Title','Author','Series','Genre','Released','Format','Status','Finished','Review','Rating'];
var STATUS=['To Be Read','Reading','Finished','Paused','Dropped','To confirm'];
function norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
function key(b){return norm(b.title)+'|'+norm(b.author);}
function cells(line){return line.trim().replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(function(c){return c.trim().replace(/\\\|/g,'|');});}
function row(b){return '| '+F.map(function(f){var v=String(b[f]==null?'':b[f]).replace(/\s+/g,' ').replace(/\|/g,'\\|');return f==='title'?'*'+v+'*':v;}).join(' | ')+' |';}
/* Finds the Library rows. at = line number, tables = last line of each table. */
function parse(text){
  var L=text.split(/\r?\n/),inLib=false,map=null,rows=[],ends=[],seen={},dup=[];
  L.forEach(function(l,i){
    if(/^##\s/.test(l)){inLib=/library/i.test(l);map=null;}
    if(!inLib)return;
    if(!/^\s*\|/.test(l)){map=null;return;}
    var c=cells(l);
    if(!map){var ix=HEAD.map(function(h){return c.indexOf(h);});if(ix[0]>=0&&ix[1]>=0){map=ix;ends.push(i+1);}return;}
    if(/^[\s|:-]+$/.test(l)){ends[ends.length-1]=i;return;}
    var b={};F.forEach(function(f,n){b[f]=map[n]>=0?c[map[n]]||'':'';});
    b.title=b.title.replace(/^\*+|\*+$/g,'').trim();if(!b.title)return;
    ends[ends.length-1]=i;var k=key(b);if(seen[k]){dup.push(b.title);return;}seen[k]=1;b.k=k;rows.push({at:i,b:b});
  });
  return {lines:L,rows:rows,ends:ends,dup:dup};
}
function find(books,k){return books.filter(function(b){return b.k===k;})[0]||books.filter(function(b){return key(b)===k;})[0]||null;}
function diff(a,b){return F.filter(function(f){return String(a[f]||'')!==String(b[f]||'');});}
/* base = the file as it was last imported or exported, so we know which side changed. */
function compare(books,text,base){
  var P=parse(text),B={},o={text:text,add:[],change:[],missing:[],same:0,dup:P.dup,found:P.rows.length},hit={};
  if(base)parse(base).rows.forEach(function(r){B[r.b.k]=r.b;});
  P.rows.forEach(function(r){
    var a=find(books,r.b.k);if(!a){o.add.push(r.b);return;}
    hit[a.id]=1;var d=diff(a,r.b);if(!d.length){o.same++;return;}
    var bs=B[r.b.k],appCh=!bs||diff(a,bs).length>0,fileCh=!bs||diff(r.b,bs).length>0;
    o.change.push({id:a.id,app:a,file:r.b,fields:d,both:appCh&&fileCh,use:appCh&&fileCh?null:fileCh?'file':'app'});
  });
  o.missing=books.filter(function(b){return !hit[b.id];});
  return o;
}
function write(books,text){
  if(!text)text='# Book List\n\n## Book Library\n\n| '+HEAD.join(' | ')+' |\n|'+HEAD.map(function(){return '---';}).join('|')+'|\n';
  var P=parse(text),used={},out=P.lines.slice(),drop={};
  P.rows.forEach(function(r){var b=find(books.filter(function(x){return !used[x.id];}),r.b.k);if(!b){drop[r.at]=1;return;}used[b.id]=1;if(diff(b,r.b).length)out[r.at]=row(b);});
  var extra=books.filter(function(b){return !used[b.id];}).map(row),end=P.ends[P.ends.length-1];
  if(extra.length){
    if(end==null){out.push('','## Book Library','','| '+HEAD.join(' | ')+' |','|'+HEAD.map(function(){return '---';}).join('|')+'|');out=out.concat(extra,['']);}
    else out[end]=(drop[end]?[]:[out[end]]).concat(extra).join('\n'),drop[end]=0;
  }
  return out.filter(function(l,i){return !drop[i];}).join('\n');
}
root.Books={F:F,HEAD:HEAD,STATUS:STATUS,norm:norm,key:key,parse:parse,compare:compare,write:write,diff:diff};
if(typeof module!=='undefined')module.exports=root.Books;
})(typeof window!=='undefined'?window:globalThis);
