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
function kept(D,ds,id){return day(D,ds).slots[id]||null;}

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
function hasReading(D,ds){var s=day(D,ds).slots,m=0;Object.keys(s).forEach(function(k){if(s[k].stream==='reading')m+=s[k].min;});return m>=10;}
function full(e){return !!e&&!e.floor;}
/* Plan label. open:true = the label can still change. */
function plan(D,ds,now){
  var d=dow(ds),label=null;
  if(d===0){
    var satCh=full(kept(D,add(ds,-1),'channel')),ch=full(kept(D,ds,'channel'))&&satCh;
    if(ch||full(kept(D,ds,'feed')))label='Planned';else if(hasReading(D,ds))label='Floor';
    return {label:label||'—',open:!label&&!closed(D,ds,now)};
  }
  if(d===6){
    if(full(kept(D,ds,'channel'))||full(kept(D,add(ds,1),'channel')))label='Planned';
    else if(hasReading(D,ds))label='Floor';
  }else{
    if(full(kept(D,ds,'bed'))||full(kept(D,ds,'gap')))label='Planned';
    else if(hasReading(D,ds))label='Floor';
  }
  if(label)return {label:label,open:false};
  if(ds<D.start)return {label:'—',open:false};
  var shut=d===6?closed(D,add(ds,1),now):closed(D,ds,now);
  return shut?{label:'Missed',open:false}:{label:'—',open:true};
}
function mindMin(D,ds){var s=day(D,ds).slots,k=Object.keys(s);return k.length?k.reduce(function(a,x){return a+s[x].min;},0):null;}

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
  return o;
}
root.CC={pad:pad,ymd:ymd,parse:parse,add:add,dow:dow,monday:monday,appToday:appToday,SLOTS:SLOTS,STREAMS:STREAMS,LOAD:LOAD,slotsFor:slotsFor,day:day,sleepHours:sleepHours,sleepQuality:sleepQuality,plan:plan,mindMin:mindMin,check:check,week:week,guidance:guidance,report:report,ics:ics,clean:clean};
if(typeof module!=='undefined')module.exports=root.CC;
})(typeof window!=='undefined'?window:globalThis);
