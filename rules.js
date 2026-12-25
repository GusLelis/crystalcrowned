/* Crystal Crowned rules: days, labels, scores, load check and export. No screen or storage code here. */
(function(root){
'use strict';
var DAY_START=3; /* before 03:00 still counts as the day before */
function pad(n){return String(n).padStart(2,'0');}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function parse(s){var p=s.split('-').map(Number);return new Date(p[0],p[1]-1,p[2]);}
function add(s,n){var d=parse(s);d.setDate(d.getDate()+n);return ymd(d);}
function dow(s){return parse(s).getDay();}
function monday(s){return add(s,-((dow(s)+6)%7));}
function appToday(now){var d=new Date(now||Date.now());d.setHours(d.getHours()-DAY_START);return ymd(d);}

var SLOTS={
 bed:{n:'In bed',min:60,stream:'reading'},
 gap:{n:'Evening gap',min:30,stream:'meditation'},
 lunch:{n:'Solo lunch',min:30,stream:'reading'},
 channel:{n:'Channel',min:45,stream:'meditation'},
 feed:{n:'Weekend feed',min:45,stream:'reading'}
};
var STREAMS={reading:'Reading',meditation:'Meditation',worldbuilding:'Worldbuilding & fiction',drawing:'Drawing',watch:'Watch list'};
function slotsFor(ds){var d=dow(ds);return d===6?['channel','feed']:d===0?['channel','feed']:['bed','gap','lunch'];}
function day(D,ds){return D.days[ds]||{slots:{}};}

/* A night of sleep. Row D = the night that starts on the evening of D. */
function sleepHours(s){
  if(!s||!s.out||!s.wake)return null;
  function m(t){var p=t.split(':').map(Number);return p[0]*60+p[1];}
  var x=(m(s.wake)-m(s.out)+1440)%1440;return x?Math.round(x/6)/10:null;
}
function sleepQuality(s){if(!s||s.fast==null||s.many==null)return null;var miss=(s.fast?0:1)+(s.many?1:0);return ['Deep','Light','Poor'][miss];}

/* A day closes when its night is logged, or at noon the next day. */
function closed(D,ds,now){
  var t=appToday(now);if(ds>=t)return false;
  if(add(ds,1)<t)return true;
  return !!day(D,ds).sleep||new Date(now||Date.now()).getHours()>=12;
}
/* Everything logged on a day: typed slots plus reading sessions, one line per slot. Up to 20 min of sessions in a slot is a Floor. */
function entries(D,ds){
  var s=day(D,ds).slots,o=Object.keys(s).map(function(k){return Object.assign({slot:k},s[k]);}),by={};
  D.sessions.forEach(function(x){if(x.day===ds){var e=by[x.slot]||(by[x.slot]={slot:x.slot,min:0,stream:'reading',sessions:[]});e.min+=x.min;e.sessions.push(x);}});
  Object.keys(by).forEach(function(k){by[k].floor=by[k].min<=20;o.push(by[k]);});return o;
}
function hasReading(D,ds){return entries(D,ds).reduce(function(m,e){return m+(e.stream==='reading'?e.min:0);},0)>=10;}
function full(D,ds,id){return entries(D,ds).some(function(e){return e.slot===id&&!e.floor;});}
/* Plan label. open:true = the label can still change. */
function plan(D,ds,now){
  var d=dow(ds),label=null;
  if(d===0){
    var satCh=full(D,add(ds,-1),'channel'),ch=full(D,ds,'channel')&&satCh;
    if(ch||full(D,ds,'feed'))label='Planned';else if(hasReading(D,ds))label='Floor';
    return {label:label||'—',open:!label&&!closed(D,ds,now)};
  }
  if(d===6){
    if(full(D,ds,'channel')||full(D,add(ds,1),'channel'))label='Planned';
    else if(hasReading(D,ds))label='Floor';
  }else{
    if(full(D,ds,'bed')||full(D,ds,'gap'))label='Planned';
    else if(hasReading(D,ds))label='Floor';
  }
  if(label)return {label:label,open:false};
  if(ds<D.start)return {label:'—',open:false};
  var shut=d===6?closed(D,add(ds,1),now):closed(D,ds,now);
  return shut?{label:'Missed',open:false}:{label:'—',open:true};
}
function mindMin(D,ds){var e=entries(D,ds);return e.length?e.reduce(function(a,x){return a+x.min;},0):null;}

/* Day check: stress 0-2 + disposition 0-2 + 1 if the day was Missed. */
function check(D,ds,now){
  var c=day(D,ds).check;if(!c||c.stress==null||c.disp==null)return {label:'—',open:false,score:null};
  var p=plan(D,ds,now),s=c.stress+c.disp+(p.label==='Missed'?1:0);
  return {label:s<=1?'Steady':s<=3?'Strained':'Overloaded',score:s,open:p.open&&dow(ds)!==0};
}
var LOAD={plan:{n:'On plan',e:'🟢',d:'Plan as is'},hold:{n:'Hold',e:'🟡',d:'Add nothing new'},floor:{n:'Floor only',e:'🔴',d:'Minimum all week'}};
function week(D,mon,now){
  var o={mon:mon,planned:0,kept:0,strained:0,over:0,checks:0,rate:null,avgSleep:null,quality:null,suggest:null,why:''},hrs=[],q={Deep:0,Light:0,Poor:0};
  for(var i=0;i<7;i++){
    var ds=add(mon,i),p=plan(D,ds,now),c=check(D,ds,now),s=day(D,ds).sleep,h=sleepHours(s),k=sleepQuality(s);
    if(p.label!=='—'){o.planned++;if(p.label!=='Missed')o.kept++;}
    if(c.label!=='—'){o.checks++;if(c.label!=='Steady')o.strained++;if(c.label==='Overloaded')o.over++;}
    if(h!=null)hrs.push(h);if(k)q[k]++;
  }
  if(o.planned)o.rate=Math.round(o.kept/o.planned*100);
  if(hrs.length)o.avgSleep=Math.round(hrs.reduce(function(a,b){return a+b;},0)/hrs.length*10)/10;
  ['Poor','Light','Deep'].forEach(function(k){if(q[k]&&(!o.quality||q[k]>q[o.quality]))o.quality=k;});
  if(o.over>=2){o.suggest='floor';o.why=o.over+' Overloaded days';}
  else if(o.strained>=3){o.suggest='hold';o.why=o.strained+' days Strained or worse';}
  else if(o.planned&&o.kept/o.planned<0.7){o.suggest='hold';o.why='Plan rate '+o.rate+'%';}
  else if(o.checks||o.planned){o.suggest='plan';o.why='No strain signals';}
  o.load=(D.weeks[mon]||{}).load||null;
  return o;
}
/* The rating confirmed for one week sets the effort of the next. */
function guidance(D,ds){return (D.weeks[add(monday(ds),-7)]||{}).load||null;}
function dash(v){return v==null||v===''?'—':String(v);}
function report(D,from,to,now){
  var o=['# Crystal Crowned · Export','Period: '+from+' → '+to+' · Generated: '+appToday(now),'','## Daily','| Date | Mind min | Plan | Sleep h | Sleep quality | Day check |','|---|---|---|---|---|---|'],ds;
  for(ds=from;ds<=to;ds=add(ds,1)){
    var s=day(D,ds).sleep,h=sleepHours(s),c=check(D,ds,now);
    o.push('| '+[ds,dash(mindMin(D,ds)),plan(D,ds,now).label,h==null?'—':h.toFixed(1),dash(sleepQuality(s)),c.open?'—':c.label].join(' | ')+' |');
  }
  o.push('','## Weekly','| Week | Plan rate | Load check | Average sleep h | Usual quality |','|---|---|---|---|---|');
  for(ds=monday(from);ds<=to;ds=add(ds,7)){
    var w=week(D,ds,now);
    o.push('| '+[ds,w.rate==null?'—':w.rate+'%',w.load?LOAD[w.load].e:'—',w.avgSleep==null?'—':w.avgSleep.toFixed(1),dash(w.quality)].join(' | ')+' |');
  }
  return o.join('\n')+'\n';
}
function ics(time,today){
  var t=time.replace(':','')+'00',d=add(today,1).replace(/-/g,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Crystal Crowned//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:crystal-crowned-daily','DTSTAMP:'+today.replace(/-/g,'')+'T000000Z','DTSTART:'+d+'T'+t,'DURATION:PT5M','RRULE:FREQ=DAILY','SUMMARY:Check Crystal Crowned','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Check Crystal Crowned','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
/* Which slot a reading session belongs to, from its start time. */
function slotAt(ds,time){
  var d=dow(ds),t=Number(time.slice(0,2))*60+Number(time.slice(3));if(d===0||d===6)return 'feed';
  return t>=21*60+30||t<DAY_START*60?'bed':t>=17*60?'gap':'lunch';
}
function span(start,endTime){ /* minutes from a local start to a clock time, past midnight if needed */
  var a=Number(start.slice(11,13))*60+Number(start.slice(14,16)),b=Number(endTime.slice(0,2))*60+Number(endTime.slice(3));return (b-a+1440)%1440;
}
function local(ms){var d=new Date(ms);return ymd(d)+'T'+pad(d.getHours())+':'+pad(d.getMinutes());}

/* Do Not Forget. Each open item counts once, in its nearest window; past due counts in 24 h. */
function dueIn(x,now){
  if(!x.due)return null;var n=new Date(now||Date.now());
  if(x.time){var p=parse(x.due);p.setHours(+x.time.slice(0,2),+x.time.slice(3));return (p-n)/864e5;}
  return Math.round((parse(x.due)-parse(appToday(now)))/864e5);
}
function late(x,now){var d=dueIn(x,now);return d!=null&&d<0;}
function counts(D,now){var c=[0,0,0];D.dnf.forEach(function(x){var d=x.closed?null:dueIn(x,now);if(d==null)return;if(d<=1)c[0]++;else if(d<=7)c[1]++;else if(d<=30)c[2]++;});return c;}
function itemIcs(x,now){
  var t=x.time||'18:00',first=x.due,n=new Date(now||Date.now()),z=ymd(n);
  if(x.remind!=='once'){first=z;if(t<=pad(n.getHours())+':'+pad(n.getMinutes()))first=add(z,1);}
  var s=ics(t,add(first,-1)).replace('UID:crystal-crowned-daily','UID:crystal-crowned-'+x.id);
  return x.remind==='once'?s.replace('RRULE:FREQ=DAILY\r\n',''):s.replace('RRULE:FREQ=DAILY','RRULE:FREQ='+(x.remind==='weekly'?'WEEKLY':'DAILY')+(x.due?';UNTIL='+x.due.replace(/-/g,'')+'T235959':''));
}
/* Keeps only known fields, so a damaged or edited file can't bring anything else in. */
function clean(x,today){
  function isD(s){return typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&ymd(parse(s))===s;}
  function isT(s){return typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s);}
  function num(v,lo,hi){v=Math.round(Number(v));return v>=lo&&v<=hi?v:null;}
  x=x&&typeof x==='object'?x:{};var st=x.settings||{};
  var o={v:1,start:isD(x.start)?x.start:today,days:{},weeks:{},settings:{lastBackup:Number(st.lastBackup)||0,alertTime:isT(st.alertTime)&&/:[03]0$/.test(st.alertTime)?st.alertTime:'18:00',bed:isT(st.bed)?st.bed:'23:00',wake:isT(st.wake)?st.wake:'05:00',mins:{}}};
  Object.keys(SLOTS).forEach(function(k){var m=num((st.mins||{})[k],1,600);if(m)o.settings.mins[k]=m;});
  Object.keys(x.days||{}).forEach(function(ds){
    var a=x.days[ds];if(!isD(ds)||!a)return;var b={slots:{}};
    Object.keys(SLOTS).forEach(function(k){var e=(a.slots||{})[k],m=e&&num(e.min,1,600);if(m)b.slots[k]={min:m,stream:Object.prototype.hasOwnProperty.call(STREAMS,e.stream)?e.stream:SLOTS[k].stream,floor:!!e.floor,book:!!e.book,piece:!!e.piece};});
    if(a.sleep&&isT(a.sleep.out)&&isT(a.sleep.wake))b.sleep={out:a.sleep.out,wake:a.sleep.wake,fast:!!a.sleep.fast,many:!!a.sleep.many};
    if(a.check)b.check={stress:a.check.stress==null?null:num(a.check.stress,0,2),disp:a.check.disp==null?null:num(a.check.disp,0,2)};
    o.days[ds]=b;
  });
  Object.keys(x.weeks||{}).forEach(function(w){if(!isD(w)||monday(w)!==w)return;var a=x.weeks[w]||{},b={};if(Object.prototype.hasOwnProperty.call(LOAD,a.load))b.load=a.load;if(a.screen!=null){var s=num(a.screen,0,1440),sd=num(a.screenDays,1,7);if(s!=null){b.screen=s;if(sd)b.screenDays=sd;}}o.weeks[w]=b;});
  function str(s,n){return typeof s==='string'?s.replace(/[\u0000-\u001f]+/g,' ').trim().slice(0,n):'';}
  function id(s){return typeof s==='string'&&/^[a-z0-9]{4,24}$/.test(s);}
  function list(a){var h={};return (Array.isArray(a)?a:[]).filter(function(q){if(!q||!id(q.id)||h[q.id])return false;h[q.id]=1;return true;});}
  o.dnf=list(x.dnf).map(function(q){return {id:q.id,text:str(q.text,300),due:isD(q.due)?q.due:null,time:isT(q.time)?q.time:null,remind:['once','daily','weekly'].indexOf(q.remind)>=0?q.remind:'none',closed:isD(q.closed)?q.closed:null,how:q.how==='letgo'?'letgo':'done'};}).filter(function(q){return q.text;});
  var ok={};
  o.books=list(x.books).map(function(q){var b={id:q.id,k:str(q.k,600)};['title','author','series','genre','released','format','status','finished','review','rating'].forEach(function(f){b[f]=str(q[f],300);});b.page=q.page==null||q.page===''?null:num(q.page,0,99999);b.unit=q.unit==='%'?'%':'page';b.past=(Array.isArray(q.past)?q.past:[]).map(function(s){return str(s,10);}).filter(Boolean);return b;}).filter(function(b){if(b.title)ok[b.id]=1;return b.title;});
  function stamp(s){return typeof s==='string'&&isD(s.slice(0,10))&&s[10]==='T'&&isT(s.slice(11));}
  o.sessions=list(x.sessions).filter(function(q){return id(q.book)&&isD(q.day)&&stamp(q.start)&&isT(q.end)&&num(q.min,1,1439)&&Object.prototype.hasOwnProperty.call(SLOTS,q.slot);}).map(function(q){return {id:q.id,book:q.book,day:q.day,start:q.start,end:q.end,min:num(q.min,1,1439),from:num(q.from,0,99999)||0,to:num(q.to,0,99999)||0,unit:q.unit==='%'?'%':'page',slot:q.slot,done:!!q.done};});
  var cu=x.cur||{};o.cur={paper:ok[cu.paper]?cu.paper:null,digital:ok[cu.digital]?cu.digital:null};
  var lv=x.live;o.live=lv&&ok[lv.book]&&stamp(lv.start)?{book:lv.book,start:lv.start,from:num(lv.from,0,99999)||0,unit:lv.unit==='%'?'%':'page'}:null;
  o.listDoc=typeof x.listDoc==='string'?x.listDoc.slice(0,2e6):'';
  function long(s,n){return typeof s==='string'?s.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f]+/g,' ').trim().slice(0,n):'';}
  o.wish=Array.isArray(x.wish)?list(x.wish).map(function(q){var w={id:q.id,k:str(q.k,600)};['title','author','series','released','role','wave','source','genre'].forEach(function(f){w[f]=str(q[f],400);});return w;}).filter(function(w){return w.title;}):null;
  o.revDoc=typeof x.revDoc==='string'?x.revDoc.slice(0,2e6):'';
  o.reviews=list(x.reviews).map(function(q){var r={id:q.id,k:str(q.k,600)};['title','author','rating','finished'].forEach(function(f){r[f]=str(q[f],300);});['line','worked','didnt','steal','extra'].forEach(function(f){r[f]=long(q[f],8000);});r.more=q.more==='Y'||q.more==='N'?q.more:'';return r;}).filter(function(r){return r.title;});
  o.people=list(x.people).map(function(q){return {id:q.id,name:str(q.name,120),who:long(q.who,2000),books:(Array.isArray(q.books)?q.books:[]).filter(function(b,i,z){return ok[b]&&z.indexOf(b)===i;})};}).filter(function(q){return q.name&&q.books.length;});
  var who={};o.people.forEach(function(q){who[q.id]=q;});
  o.notes=list(x.notes).filter(function(q){return ok[q.book]&&['char','plot','idea'].indexOf(q.type)>=0&&(q.type!=='char'||(who[q.person]&&who[q.person].books.indexOf(q.book)>=0));}).map(function(q){return {id:q.id,book:q.book,type:q.type,person:q.type==='char'?q.person:null,text:long(q.text,8000),place:str(q.place,40),day:isD(q.day)?q.day:today};}).filter(function(q){return q.text;});
  o.draft=null;if(x.draft&&['note','person','review'].indexOf(x.draft.kind)>=0){o.draft={};Object.keys(x.draft).slice(0,30).forEach(function(k){var v=x.draft[k];if(/^[a-z]{1,10}$/.test(k)&&(v===null||typeof v==='boolean'||typeof v==='string'))o.draft[k]=typeof v==='string'?v.slice(0,8000):v;});}
  return o;
}
root.CC={pad:pad,ymd:ymd,parse:parse,add:add,dow:dow,monday:monday,appToday:appToday,SLOTS:SLOTS,STREAMS:STREAMS,LOAD:LOAD,slotsFor:slotsFor,day:day,sleepHours:sleepHours,sleepQuality:sleepQuality,plan:plan,mindMin:mindMin,check:check,week:week,guidance:guidance,report:report,ics:ics,clean:clean,entries:entries,slotAt:slotAt,span:span,local:local,dueIn:dueIn,late:late,counts:counts,itemIcs:itemIcs};
if(typeof module!=='undefined')module.exports=root.CC;
})(typeof window!=='undefined'?window:globalThis);
