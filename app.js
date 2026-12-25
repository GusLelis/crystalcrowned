/* Crystal Crowned screens: check-ins, Do Not Forget, reading, week, report, backup. */
(function(){
'use strict';
var VERSION='1.1.0 · stage 2',IDLE=5*60*1000;
var D=null,screen='',tab='today',date=null,mon=null,sheet=null,draft={},err='',last=Date.now(),sparkle=false;
var gateRec=false,newCode='',rp={r:'4w',from:'',to:''},bk=null,rs=null,wipeAsk=false,timer=null,sc=null,imp=null,lib={q:'',s:'all',all:false},upd='',fresh=false;
var ACT={},FORM={},CHG={},app=document.getElementById('app');
var WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function el(id){return document.getElementById(id);}
function val(id){var e=el(id);return e?e.value:'';}
function short(ds){var d=CC.parse(ds);return d.getDate()+' '+MO[d.getMonth()];}
function toast(m){var t=el('toast');t.textContent=m;t.className='on';clearTimeout(timer);timer=setTimeout(function(){t.className='';},2400);}
function save(m){return Vault.save(D).then(function(){if(m)toast(m);return true;},function(){toast('Could not save. Check the phone storage.');return false;});}
function dayRef(ds){if(!D.days[ds])D.days[ds]={slots:{}};return D.days[ds];}

/* pieces */
var IC={plus:'<path d="M12 5v14M5 12h14"/>',book:'<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',week:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',rep:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',l:'<path d="m14 6-6 6 6 6"/>',r:'<path d="m10 6 6 6-6 6"/>'};
function ic(n){return '<svg class="ui" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';}
function card(t,meta,b){return '<section class="card"><div class="in">'+(t?'<header class="hd"><h2>'+h(t)+'</h2>'+(meta||'')+'</header>':'')+b+'</div></section>';}
function chip(label,cls){return '<span class="chip '+(cls||'')+'">'+h(label)+'</span>';}
var PC={Planned:'blue',Floor:'sky',Missed:'violet'},KC={Steady:'blue',Strained:'sky',Overloaded:'violet'};
function planChip(p,ds){return p.open?chip(CC.dow(ds)===0?'Free day':'Open','open'):p.label==='—'?chip('No slot'):chip(p.label,PC[p.label]);}
function checkChip(c){return c.label==='—'?'':chip(c.label,KC[c.label]);}
function crystal(k){
  var f={plan:'M5 38H29L17 50Z',hold:'M4 27H30V37L17 50L4 37Z',floor:'M17 2L30 15V37L17 50L4 37V15Z'}[k];
  return '<svg width="27" height="42" viewBox="0 0 34 52" aria-hidden="true">'+(f?'<path d="'+f+'" fill="#ece9ff"/>':'')+'<path d="M17 2L30 15V37L17 50L4 37V15ZM4 15L17 21L30 15M17 21V50" fill="none" stroke="#a7a1d8" stroke-width="1.5" stroke-linejoin="round"'+(f?'':' stroke-dasharray="3 3"')+'/></svg>';
}
var STAR='<path d="M10 0 L12 8 L20 10 L12 12 L10 20 L8 12 L0 10 L8 8 Z"/>';
function star(){return '<div class="star" aria-hidden="true"><i></i><svg viewBox="0 0 20 20">'+STAR+'</svg><i></i></div>';}
function halo(n,of){var r=59,c=2*Math.PI*r;return '<div class="halo'+(sparkle?' kept':'')+'"><svg width="132" height="132" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#cfc8ff"/><stop offset="1" stop-color="#9fe6ff"/></linearGradient></defs><circle class="tr" cx="66" cy="66" r="59" fill="none" stroke-width="6"/>'+(n?'<circle class="ar" cx="66" cy="66" r="59" fill="none" stroke="url(#hg)" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+c.toFixed(1)+'" stroke-dashoffset="'+(c*(1-n/of)).toFixed(1)+'" transform="rotate(-90 66 66)"/>':'')+'</svg><svg class="spark" viewBox="0 0 20 20" aria-hidden="true">'+STAR+'</svg><div><b>'+n+' / '+of+'</b><span class="label">Logged</span></div></div>';}
function seg(act,opts,cur,cls){return '<div class="seg '+(cls||'')+'">'+opts.map(function(o){return '<button type="button" data-a="'+act+'" data-v="'+h(o[0])+'" aria-pressed="'+(cur===o[0])+'">'+h(o[1])+'</button>';}).join('')+'</div>';}
function fld(label,body){return '<div class="fld"><span class="label">'+h(label)+'</span>'+body+'</div>';}
function inp(id,label,type,v,extra){return '<label class="fld"><span class="label">'+h(label)+'</span><input id="'+id+'" type="'+type+'" value="'+h(v||'')+'" '+(extra||'')+'></label>';}
function crown(c,big){
  function one(i,d,x){var on=c[i]>0;return '<path d="'+d+'" fill="none" stroke="'+(on?'#ece9ff':'#a7a1d8')+'" stroke-width="'+(big?.7:1.5)+'" stroke-linejoin="round"'+(on?'':' stroke-dasharray="'+(big?'1.5 1.5':'2.5 2.5')+'"')+'/>'+(big?'':'<text x="'+x+'" y="46" text-anchor="middle" fill="'+(on?'#ece9ff':'#a7a1d8')+'">'+c[i]+'</text>');}
  return '<svg class="crown" viewBox="0 0 84 '+(big?34:48)+'" aria-hidden="true">'+one(0,'M6 28L4 13L13 8L24 28M4 13L14 17L13 8M14 17L15 28',14)+one(1,'M28 28L31 10L42 2L53 10L56 28M31 10L42 14L53 10M42 14V28',42)+one(2,'M60 28L71 8L80 13L78 28M71 8L70 17L80 13M70 17L69 28',70)+'<path d="M4 31H80" stroke="#c08a5a" stroke-width="'+(big?1.4:2.5)+'" stroke-linecap="round"/></svg>';
}
function top(t,sub){
  var c=CC.counts(D);
  return '<div class="bar"><div class="wrap"><button class="crownbtn" data-a="tab" data-v="dnf"'+(tab==='dnf'?' aria-current="page"':'')+' aria-label="Do Not Forget: '+c[0]+' due in 24 hours, '+c[1]+' this week, '+c[2]+' this month">'+crown(c)+'</button><span class="grow"></span><button class="icon" data-a="dnew" aria-label="Add to Do Not Forget">'+ic('plus')+'</button><button class="icon" data-a="lock" aria-label="Lock">'+ic('lock')+'</button></div></div><header class="top"><div class="wrap"><div><div class="label">'+h(sub)+'</div><h1>'+h(t)+'</h1></div></div></header>';
}

/* gate: setup, code, lock */
function gate(t,b){return '<div class="gate"><img src="icon-192.png" alt=""><h1>'+h(t)+'</h1>'+card('','',b)+'</div>';}
function pins(btn){return inp('p1','PIN or passphrase, 6+ characters','password','','autocomplete="new-password"')+inp('p2','Again','password','','autocomplete="new-password"')+'<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" id="go">'+btn+'</button>';}
function vSetup(){
  var ios=/iPhone|iPad/.test(navigator.userAgent),home=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
  if(ios&&!home)return gate('Crystal Crowned','<p class="strong">Add it to your Home Screen first.</p><p class="muted" style="margin-top:8px">Tap Share, then Add to Home Screen, and open the app from its icon. The Home Screen app keeps its own data, so create your PIN there.</p>');
  return gate('Crystal Crowned','<p>Your PIN encrypts everything you log. The data stays on this phone.</p><form id="f-setup">'+pins('Create')+'</form>');
}
function vCode(){return gate('Recovery code','<p>This is the only way back in if you forget your PIN. Write it on paper; it is shown once.</p><div class="code">'+h(newCode)+'</div><label class="tick"><input type="checkbox" id="wrote"> I wrote it down</label><div class="err" role="alert" id="err"></div><button class="primary wide" data-a="codeok">Continue</button>');}
function vLock(){return gate('Crystal Crowned','<form id="f-unlock">'+(gateRec?inp('sec','Recovery code','text','','autocapitalize="characters" autocomplete="off" spellcheck="false"'):inp('sec','PIN or passphrase','password','','autocomplete="current-password"'))+'<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" id="go">Unlock</button></form><button class="link wide" data-a="rec">'+(gateRec?'Use my PIN':'Use the recovery code')+'</button>');}
function vNewPin(){return gate('New PIN','<form id="f-newpin">'+pins('Save new PIN')+'</form>');}

/* today */
function sleepForm(night){
  var s=draft.sleep||(draft.sleep=Object.assign({out:D.settings.bed,wake:D.settings.wake,fast:null,many:null},CC.day(D,night).sleep||{}));
  return '<div class="two">'+inp('s-out','Lights out','time',s.out,'data-c="sout"')+inp('s-wake','Woke up','time',s.wake,'data-c="swake"')+'</div>'+
    fld('Fell asleep fast?',seg('sfast',[['1','Yes'],['0','No']],s.fast==null?'':s.fast?'1':'0'))+fld('Wake-ups',seg('smany',[['0','0–1'],['1','2 or more']],s.many==null?'':s.many?'1':'0'))+
    (sheet?'':'<div class="err" role="alert" id="err">'+h(err)+'</div>')+'<button class="primary wide" data-a="ssave">Save sleep</button>';
}
function sleepCard(ds){
  var n=CC.add(ds,-1),s=CC.day(D,n).sleep,meta='<span class="label">'+h(short(n))+' → '+h(short(ds))+'</span>';
  if(s&&!draft.sleep)return card('Last night',meta,'<div class="row"><div><span class="strong">'+CC.sleepHours(s).toFixed(1)+' h · '+CC.sleepQuality(s)+'</span><div class="muted small">'+s.out+' to '+s.wake+'</div></div><button data-a="sedit">Edit</button></div>');
  return card('Last night',meta,sleepForm(n));
}
function slotCard(ds,g){
  var E=CC.entries(D,ds),o=CC.slotsFor(ds).map(function(id){
    var S=CC.SLOTS[id],e=CC.day(D,ds).slots[id],ss=E.filter(function(x){return x.slot===id&&x.sessions;})[0],name=id==='channel'&&CC.dow(ds)===0?'Channel · backup':S.n,sub=[];
    if(e)sub.push(e.min+' min · '+CC.STREAMS[e.stream]+(e.floor?' · floor':''));
    if(ss)sub.push(ss.min+' min · Reading session'+(ss.sessions.length>1?'s':'')+(ss.min>=10&&ss.floor?' · floor':''));
    if(!sub.length)sub.push(id==='lunch'||(id==='feed'&&CC.dow(ds)===6)?'Bonus':'Not logged');
    return '<div class="row"><button class="tap" data-a="slot" data-v="'+id+'"><span class="strong">'+h(name)+'</span>'+sub.map(function(x){return '<span class="muted small" style="display:block">'+h(x)+'</span>';}).join('')+'</button>'+(e?'<button data-a="slot" data-v="'+id+'">Edit</button>':ss?'<button data-a="slot" data-v="'+id+'">Add</button>':'<button class="'+(id==='lunch'||id==='feed'?'':'primary')+'" data-a="keep" data-v="'+id+'">Kept</button>')+'</div>';
  }).join('');
  if(g==='floor')o='<p class="muted" style="margin-bottom:12px">Floor week: 10–20 min of reading is a full day.</p>'+o;
  return card('Slots',planChip(CC.plan(D,ds),ds),o);
}
function checkCard(ds){
  var c=CC.day(D,ds).check||{},k=CC.check(D,ds);
  var o=fld('Stress',seg('stress',[['0','Low'],['1','Medium'],['2','High']],c.stress==null?'':String(c.stress)))+fld('Disposition',seg('disp',[['0','Good'],['1','Flat'],['2','Low']],c.disp==null?'':String(c.disp)));
  if(k.open)o+='<p class="muted small" style="margin-top:12px">Provisional until the next morning’s sleep log.</p>';
  return card('Day check',checkChip(k),o);
}
function backupDue(){var n=Object.keys(D.days).length,b=D.settings.lastBackup;return b?Date.now()-b>30*864e5:n>=3;}
function vToday(){
  var t=CC.appToday(),ds=date||t,isT=ds===t,g=CC.guidance(D,ds),n=(CC.day(D,CC.add(ds,-1)).sleep?1:0)+(CC.entries(D,ds).length?1:0)+(CC.check(D,ds).label!=='—'?1:0),o='';
  o+=top(isT?'Today':WD[CC.dow(ds)],(isT?WD[CC.dow(ds)]+' · ':'')+ds)+'<main class="wrap">';
  o+='<div class="hero">'+halo(n,3)+'<div class="facts"><div class="fact"><span class="label">Plan</span>'+planChip(CC.plan(D,ds),ds)+'</div><div class="fact"><span class="label">This week</span><div class="load">'+crystal(g)+'<div><div class="strong">'+(g?CC.LOAD[g].n:'No rating yet')+'</div><div class="muted small">'+(g?CC.LOAD[g].d:'Starts after the first Sunday')+'</div></div></div></div></div></div>';
  if(D.live)o+=liveCard();
  if(fresh)o+='<div class="banner"><span>A new version is ready.</span><button data-a="restart">Restart</button></div>';
  if(isT){var od=D.dnf.filter(function(x){return !x.closed&&CC.late(x);}).length;if(od)o+='<div class="banner"><span>'+od+' past due in Do Not Forget.</span><button data-a="tab" data-v="dnf">Open</button></div>';}
  if(backupDue())o+='<div class="banner"><span>'+(D.settings.lastBackup?'Your last backup is over a month old.':'No backup yet. This phone holds the only copy.')+'</span><button data-a="tab" data-v="settings">Back up</button></div>';
  var due=CC.dow(t)===0?CC.monday(t):CC.add(CC.monday(t),-7);
  if(isT&&CC.add(due,6)>=D.start&&!(D.weeks[due]||{}).load)o+='<div class="banner"><span>Load check for the week of '+h(short(due))+' is waiting.</span><button data-a="goweek" data-v="'+due+'">Open</button></div>';
  var S=sleepCard(ds),L=slotCard(ds,g),C=checkCard(ds);
  o+=CC.day(D,CC.add(ds,-1)).sleep&&!draft.sleep?L+C+S:S+L+C;
  o+='<div class="seg"><button data-a="day" data-v="-1">Previous day</button>'+(isT?'':'<button data-a="day" data-v="0">Today</button><button data-a="day" data-v="1">Next day</button>')+'</div>';
  return o+'</main>';
}
function vSlot(){
  var s=sheet,o='<h2>'+h(CC.SLOTS[s.id].n)+'</h2>';
  o+=fld('Minutes','<div class="seg tight" style="margin-bottom:8px">'+(s.floor?[10,15,20]:[15,30,45,60,90]).map(function(m){return '<button type="button" data-a="xmin" data-v="'+m+'" aria-pressed="'+(+s.min===m)+'">'+m+'</button>';}).join('')+'</div><input id="x-min" aria-label="Minutes" type="number" inputmode="numeric" min="1" max="600" value="'+h(s.min)+'" data-c="xmin">');
  o+=fld('Floor',seg('xfloor',[['0','Full slot'],['1','Floor, 10–20 min reading']],s.floor?'1':'0'));
  if(!s.floor)o+='<label class="fld"><span class="label">Stream</span><select data-c="xstream">'+Object.keys(CC.STREAMS).map(function(k){return '<option value="'+k+'"'+(k===s.stream?' selected':'')+'>'+h(CC.STREAMS[k])+'</option>';}).join('')+'</select></label>';
  o+='<div class="fld"><label class="tick"><input type="checkbox" data-c="xbook"'+(s.book?' checked':'')+'> Finished a book</label><label class="tick"><input type="checkbox" data-c="xpiece"'+(s.piece?' checked':'')+'> Finished an output piece</label></div>';
  o+='<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" data-a="xsave">Save</button>'+(s.has?'<button class="wide" data-a="xdel">Remove from this day</button>':'')+'<button class="link wide" data-a="close">Cancel</button>';
  return o;
}

/* week */
function hm(m){return Math.floor(m/60)+' h '+CC.pad(m%60)+' min';}
function screenCard(m,W){
  if(sc&&sc.busy)return '<p>Reading the screenshot… <span id="sc-p"></span></p><p class="muted small" style="margin-top:8px">The first time takes longer.</p>';
  if(sc){
    var ck=sc.check||{},miss=sc.total==null||sc.social==null||sc.ent==null||!sc.days;
    return '<p>'+(miss?'Some values weren’t found. Fill in the empty ones.':ck.social||ck.ent?'Two readings disagreed on a value marked “check”. Compare it with the screenshot.':'Check these against the screenshot.')+'</p><p class="muted small" style="margin-top:4px">Totals for the whole week. The app works out the daily average.</p><form id="f-shot">'+
      '<div class="two">'+inp('q-s','Social'+(ck.social?' · check':''),'text',sc.social==null?'':dur(sc.social),'placeholder="1h 49m" autocomplete="off"')+inp('q-e','Entertainment'+(ck.ent?' · check':''),'text',sc.ent==null?'':dur(sc.ent),'placeholder="1h 42m" autocomplete="off"')+'</div>'+
      '<div class="two">'+inp('q-d','Days covered','number',sc.days||'','inputmode="numeric" min="1" max="7"')+'<label class="fld"><span class="label">Save to week of</span><select id="q-w">'+sc.opts.map(function(w){return '<option value="'+w+'"'+(w===sc.week?' selected':'')+'>'+h(short(w))+'</option>';}).join('')+'</select></label></div>'+
      '<div class="err" role="alert" id="e-shot"></div><button class="primary wide">Save</button></form><button class="link wide" data-a="scno">Cancel</button>';
  }
  var o=W.screen==null?'<p class="muted">Social and Entertainment, daily average.</p>':'<div class="stats"><div style="grid-column:1/-1"><b>'+dur(W.screen)+'</b><span class="label">Social + Entertainment a day</span></div></div>'+(W.screenDays&&W.screenDays<7?'<p class="muted small" style="margin-top:8px">'+W.screenDays+' of 7 days. Import again when the week is over.</p>':'');
  return o+'<label class="filebtn">Import a screenshot<input type="file" accept="image/*" data-c="shot"></label><p class="muted small" style="margin-top:8px">iPhone Settings → Screen Time → See All App & Website Activity → Week, showing categories. The picture is read on this phone and not kept.</p><button class="link wide" data-a="scman">Type it instead</button>';
}
function dur(m){return (m>=60?Math.floor(m/60)+'h ':'')+(m%60)+'m';}
function vWeek(){
  var t=CC.appToday(),now=CC.monday(t),m=mon||now,w=CC.week(D,m),W=D.weeks[m]||{},o=top('Week',m+' → '+CC.add(m,6))+'<main class="wrap">',rows='';
  o+=card('','','<div class="stats"><div><b>'+(w.rate==null?'—':w.rate+'%')+'</b><span class="label">Plan rate</span></div><div><b>'+(w.avgSleep==null?'—':w.avgSleep.toFixed(1))+'</b><span class="label">Sleep h</span></div><div><b>'+h(w.quality||'—')+'</b><span class="label">Usual sleep</span></div></div>');
  for(var i=0;i<7;i++){var ds=CC.add(m,i);if(ds>t)continue;var s=CC.day(D,ds).sleep,mm=CC.mindMin(D,ds);
    rows+='<button class="dayrow" data-a="open" data-v="'+ds+'"><span><span class="strong">'+WD[CC.dow(ds)].slice(0,3)+'</span><br><span class="muted small">'+h(short(ds))+'</span></span><span class="chips">'+planChip(CC.plan(D,ds),ds)+checkChip(CC.check(D,ds))+'</span><span class="sl"><span class="strong">'+(s?CC.sleepHours(s).toFixed(1)+' h':'—')+'</span><br><span class="muted small">'+(mm==null?'— min':mm+' min')+'</span></span></button>';}
  o+=card('Days','<span class="label">Tap to edit</span>','<div class="days">'+rows+'</div>');
  var b;
  if(m===now&&CC.dow(t)!==0&&!W.load)b='<p class="muted">Rate the week on Sunday. It sets the effort for the week after, Body and Mind.</p>';
  else b=(w.suggest?'<p>Suggested: <span class="strong">'+CC.LOAD[w.suggest].n+'</span>. '+h(w.why)+'.</p>':'<p class="muted">Nothing logged to base a suggestion on.</p>')+'<div class="crys">'+Object.keys(CC.LOAD).map(function(k){return '<button data-a="load" data-v="'+k+'" aria-pressed="'+(W.load===k)+'">'+crystal(k)+'<span>'+CC.LOAD[k].n+'</span><small>'+CC.LOAD[k].d+'</small></button>';}).join('')+'</div><p class="muted small" style="margin-top:12px">'+(W.load?'Confirmed. It sets the week of '+h(short(CC.add(m,7)))+'.':'Tap one to confirm. It sets next week, Body and Mind.')+'</p>';
  o+=card('Load check','',b);
  var a=(D.weeks['2026-12-28']||{}).screen,z=(D.weeks['2027-01-04']||{}).screen,base=a!=null&&z!=null?Math.round((a+z)/2):null;
  o+=card('Screen time','',screenCard(m,W)+(base!=null?'<p style="margin-top:12px">Baseline: <span class="strong">'+hm(base)+'</span></p>':''));
  o+='<div class="seg"><button data-a="wk" data-v="-7">Previous week</button>'+(m<now?'<button data-a="wk" data-v="7">Next week</button>':'')+'</div>';
  return o+'</main>';
}

/* report */
function range(){var t=CC.appToday(),m=CC.monday(t),f=rp.r==='1w'?m:rp.r==='4w'?CC.add(m,-21):(rp.from||CC.add(m,-21)),to=rp.r==='custom'?(rp.to||t):t,first=Object.keys(D.days).sort()[0]||D.start;if(first>D.start)first=D.start;if(rp.r!=='custom'&&f<first)f=first;if(to>t)to=t;if(f>to)f=to;if(CC.add(f,400)<to)f=CC.add(to,-400);return [f,to];}
function vReport(){
  var r=range(),x=CC.report(D,r[0],r[1]);
  var b=seg('rng',[['4w','4 weeks'],['1w','This week'],['custom','Custom']],rp.r)+(rp.r==='custom'?'<div class="two">'+inp('r-f','From','date',r[0],'data-c="rfrom"')+inp('r-t','To','date',r[1],'data-c="rto"')+'</div>':'');
  b+='<button class="primary wide" data-a="copy">Copy for Overall</button><button class="wide" data-a="share">Share as a file</button>';
  return top('Report','Numbers and labels only')+'<main class="wrap">'+card('Export','',b)+card('Preview','','<pre>'+h(x)+'</pre><p class="muted small" style="margin-top:12px">Days that are still open show —. Streams, taps, sleep times and screen time stay in the app.</p>')+'</main>';
}

/* settings */
function vSettings(){
  var s=D.settings,o=top('Settings','Encrypted on this phone')+'<main class="wrap">',b;
  if(bk)b='<p>Ready: <span class="strong">'+h(bk.name)+'</span></p><button class="primary wide" data-a="bksave">Save or send the file</button><button class="link wide" data-a="bkno">Cancel</button>';
  else b='<p class="muted">'+(s.lastBackup?'Last backup: '+CC.ymd(new Date(s.lastBackup))+'.':'No backup yet.')+' Nobody can open the file without its passphrase.</p><form id="f-bk">'+inp('b1','Backup passphrase, 12+ characters','password','','autocomplete="new-password"')+inp('b2','Again','password','','autocomplete="new-password"')+'<div class="err" role="alert" id="e-bk"></div><button class="primary wide" id="b-go">Encrypt a backup</button></form>';
  o+=card('Backup','',b);
  if(rs&&rs.data)b='<p>This backup holds '+Object.keys(rs.data.days).length+' days and '+rs.data.books.length+' books. It replaces everything in the app now.</p><button class="primary wide" data-a="rsyes">Replace</button><button class="link wide" data-a="rsno">Cancel</button>';
  else if(rs)b='<p>Backup from <span class="strong">'+h(rs.box.created||'an unknown date')+'</span></p><form id="f-rs">'+inp('r1','Backup passphrase','password','','autocomplete="current-password"')+'<div class="err" role="alert" id="e-rs"></div><button class="primary wide" id="r-go">Open</button></form><button class="link wide" data-a="rsno">Cancel</button>';
  else b='<label class="filebtn" style="margin-top:0">Choose a backup file<input type="file" data-c="rsfile"></label>';
  o+=card('Restore','',b);
  b='<p>One daily “Check Crystal Crowned” alert in the iPhone calendar.</p><label class="fld"><span class="label">Time</span><select data-c="alert">';
  for(var q=0;q<48;q++){var qt=CC.pad(Math.floor(q/2))+':'+(q%2?'30':'00');b+='<option'+(qt===s.alertTime?' selected':'')+'>'+qt+'</option>';}
  b+='</select></label><button class="wide" data-a="ics">Add to Calendar</button><p class="muted small" style="margin-top:12px">Needs a connection. To change the time later, delete the old event first.</p>';
  o+=card('Calendar alert','',b);
  b=newCode?'<p>The old recovery code no longer works. Write this one down.</p><div class="code">'+h(newCode)+'</div><button class="wide" data-a="codehide">I wrote it down</button>':'<form id="f-pin">'+inp('n1','New PIN, 6+ characters','password','','autocomplete="new-password"')+inp('n2','Again','password','','autocomplete="new-password"')+'<div class="err" role="alert" id="e-pin"></div><button class="wide" id="n-go">Change PIN</button></form><button class="link wide" data-a="mkcode">Make a new recovery code</button>';
  o+=card('Security','',b);
  o+=card('Version','','<p>Crystal Crowned '+h(VERSION)+'</p><p class="muted" id="up-m" role="status" style="margin-top:4px">'+h(upd)+'</p>'+(fresh?'<button class="primary wide" data-a="restart">Restart with the new version</button>':'<button class="wide" data-a="update">Check for updates</button>'));
  o+=card('Erase','',wipeAsk?'<p>This erases everything on this phone. Backup files stay where you saved them.</p>'+inp('w1','Type ERASE','text','','autocapitalize="characters" autocomplete="off"')+'<button class="wide" data-a="wipe">Erase everything</button><button class="link wide" data-a="wipeno">Cancel</button>':'<button class="wide" style="margin-top:0" data-a="wipeask">Erase all data</button>');
  return o+star()+'<p class="muted small" style="text-align:center">Locks after 5 minutes without use</p></main>';
}
function nav(){return '<nav aria-label="Main"><div class="wrap">'+[['today','Today','sun'],['reading','Reading','book'],['week','Week','week'],['report','Report','rep'],['settings','Settings','set']].map(function(x){return '<button data-a="tab" data-v="'+x[0]+'"'+(tab===x[0]?' aria-current="page"':'')+'>'+ic(x[2])+x[1]+'</button>';}).join('')+'</div></nav>';}
var SHEET={};
function render(up){
  var y=window.scrollY,sb=document.querySelector('.sheet'),sy=sb?sb.scrollTop:0;
  if(screen==='main'&&D)app.innerHTML={today:vToday,dnf:vDnf,reading:vReading,week:vWeek,report:vReport,settings:vSettings}[tab]()+nav()+(sheet?'<div class="sheetbg" data-a="bg"><div class="sheet" role="dialog" aria-modal="true">'+SHEET[sheet.kind]()+'</div></div>':'');
  else app.innerHTML={setup:vSetup,code:vCode,lock:vLock,newpin:vNewPin}[screen]();
  sparkle=false;err='';window.scrollTo(0,up?0:y);if(sheet&&(sb=document.querySelector('.sheet')))sb.scrollTop=sy;
}
SHEET.slot=vSlot;
/* Copies what is typed in a sheet before anything redraws it. */
function grab(){if(sheet)document.querySelectorAll('.sheet [data-k]').forEach(function(e){sheet[e.getAttribute('data-k')]=e.type==='checkbox'?e.checked:e.value;});}
function sin(k,label,type,extra){return '<label class="fld"><span class="label">'+h(label)+'</span><input data-k="'+k+'" id="f-'+k+'" type="'+type+'" value="'+h(sheet[k]==null?'':sheet[k])+'" '+(extra||'')+'></label>';}
function ssel(k,label,opts){return '<label class="fld"><span class="label">'+h(label)+'</span><select data-k="'+k+'">'+opts.map(function(o){return '<option value="'+h(o[0])+'"'+(String(sheet[k])===String(o[0])?' selected':'')+'>'+h(o[1])+'</option>';}).join('')+'</select></label>';}
function foot(a,label,del){return '<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" data-a="'+a+'">'+label+'</button>'+(del||'')+'<button class="link wide" data-a="close">Cancel</button>';}
function bad(m){err=m;render();}
function uid(){return Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(4)),function(x){return (x%36).toString(36);}).join('');}

/* Do Not Forget */
var REM={none:'No alert of its own',once:'Once',daily:'Daily',weekly:'Weekly'};
function dueText(x){
  if(!x.due)return 'No date';var d=Math.round((CC.parse(x.due)-CC.parse(CC.appToday()))/864e5);
  return (d<0?(d===-1?'Yesterday':-d+' days ago'):d===0?'Today':d===1?'Tomorrow':WD[CC.dow(x.due)].slice(0,3)+' '+short(x.due))+(x.time?', '+x.time:'');
}
function vDnf(){
  var c=CC.counts(D),t=CC.appToday(),open=D.dnf.filter(function(x){return !x.closed;}).sort(function(a,b){return ((a.due||'9999')+(a.time||'99')).localeCompare((b.due||'9999')+(b.time||'99'));}),o=top('Do Not Forget',t)+'<main class="wrap">';
  o+=card('','','<div class="bigcrown">'+crown(c,true)+'</div><div class="stats" style="text-align:center">'+[['24 h',0],['7 days',1],['30 days',2]].map(function(x){return '<div><b>'+c[x[1]]+'</b><span class="label">'+x[0]+'</span></div>';}).join('')+'</div>');
  o+='<button class="primary wide" style="margin:0 0 24px" data-a="dnew">Add something</button>';
  var past=open.filter(function(x){return CC.late(x);}),rest=open.filter(function(x){return !CC.late(x);});
  if(past.length)o+=card('Past due','','<p class="muted small" style="margin-bottom:12px">Each one stays until you close or extend it.</p>'+past.map(function(x){return '<div class="item"><button class="tap" data-a="dedit" data-v="'+x.id+'"><span class="strong">'+h(x.text)+'</span><span class="muted small">'+h(dueText(x))+'</span></button><div class="seg tight"><button data-a="ddone" data-v="'+x.id+'">Done</button><button data-a="dext" data-v="'+x.id+'">Extend</button><button data-a="dgo" data-v="'+x.id+'">Let go</button></div></div>';}).join(''));
  o+=card('Open','',rest.length?rest.map(function(x){return '<div class="row"><button class="tap" data-a="dedit" data-v="'+x.id+'"><span class="strong">'+h(x.text)+'</span><span class="muted small">'+h(dueText(x))+(x.remind!=='none'?' · alert '+REM[x.remind].toLowerCase():'')+'</span></button><button data-a="ddone" data-v="'+x.id+'">Done</button></div>';}).join(''):'<p class="muted">Nothing waiting.</p>');
  var cl=D.dnf.filter(function(x){return x.closed;}).sort(function(a,b){return b.closed.localeCompare(a.closed);}).slice(0,10);
  if(cl.length)o+=card('Closed','',cl.map(function(x){return '<div class="row"><div><span class="muted">'+h(x.text)+'</span><div class="muted small">'+(x.how==='letgo'?'Let go':'Done')+' '+h(short(x.closed))+'</div></div><button data-a="dback" data-v="'+x.id+'">Reopen</button></div>';}).join(''));
  return o+'</main>';
}
function item(id){return D.dnf.filter(function(x){return x.id===id;})[0];}
SHEET.dnf=function(){
  var s=sheet,o='<h2>'+(s.id?'Edit':'Do not forget')+'</h2>'+sin('text','What','text','maxlength="300" autocomplete="off"');
  o+=fld('Remember until',seg('dq',[['0','Today'],['1','Tomorrow'],['7','1 week'],['30','1 month'],['x','No date']],''));
  o+='<div class="two">'+sin('due','Date','date')+sin('time','Time, optional','time')+'</div>';
  o+=ssel('remind','Own calendar alert',Object.keys(REM).map(function(k){return [k,REM[k]];}))+'<p class="muted small" style="margin-top:8px">The daily alert already covers the whole list. The calendar only ever shows “Check Crystal Crowned”.</p>';
  return o+foot('dsave','Save',s.id?'<button class="wide" data-a="dgo" data-v="'+s.id+'">Let go</button>':'');
};
SHEET.ics=function(){return '<h2>Saved</h2><p>Add its alert to the iPhone calendar? If iOS offers to save a password first, cancel that and carry on.</p><button class="primary wide" data-a="dics">Add to Calendar</button><button class="link wide" data-a="close">Not now</button>';};
SHEET.ext=function(){return '<h2>Extend</h2><p>'+h(item(sheet.id).text)+'</p>'+fld('Until',seg('eq',[['1','Tomorrow'],['7','1 week'],['30','1 month']],''))+sin('due','Or pick a date','date')+foot('esave','Extend');};
ACT.dnew=function(){sheet={kind:'dnf',text:'',due:'',time:'',remind:'none'};render();var e=el('f-text');if(e)e.focus();};
ACT.dedit=function(id){var x=item(id);sheet={kind:'dnf',id:id,text:x.text,due:x.due||'',time:x.time||'',remind:x.remind};render();};
ACT.dq=function(v){sheet.due=v==='x'?'':CC.add(CC.appToday(),+v);if(v==='x')sheet.time='';render();};
ACT.dsave=function(){
  var s=sheet,x=s.id?item(s.id):null,t=s.text.trim();if(!t)return bad('Write what to remember.');
  if(s.time&&!s.due)return bad('A time needs a date.');if(s.remind==='once'&&!s.due)return bad('An alert once needs a date.');
  var n={id:s.id||uid(),text:t,due:s.due||null,time:s.time||null,remind:s.remind,closed:null,how:'done'},ch=!x||x.due!==n.due||x.time!==n.time||x.remind!==n.remind;
  if(n.remind==='once'&&ch&&CC.dueIn(Object.assign({},n,{time:n.time||'18:00'}))<0)return bad('That alert time has already passed.');
  if(x)D.dnf[D.dnf.indexOf(x)]=n;else D.dnf.push(n);
  sheet=n.remind!=='none'&&ch?{kind:'ics',id:n.id}:null;save('Saved');render();
};
ACT.dics=function(){var x=item(sheet.id);sheet=null;render();location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(CC.itemIcs(x));};
function close(how){return function(id){var x=item(id);x.closed=CC.appToday();x.how=how;sheet=null;save((how==='done'?'Done':'Let go')+(x.remind==='none'?'':'. Delete its calendar alert too'));render();};}
ACT.ddone=close('done');ACT.dgo=close('letgo');
ACT.dback=function(id){item(id).closed=null;save('Reopened');render();};
ACT.dext=function(id){sheet={kind:'ext',id:id,due:''};render();};
ACT.eq=function(v){sheet.due=CC.add(CC.appToday(),+v);ACT.esave();};
ACT.esave=function(){var x=item(sheet.id);if(!sheet.due||sheet.due<CC.appToday())return bad('Pick a date from today on.');x.due=sheet.due;if(CC.late(x))x.time=null;sheet=null;save('Extended');render();};

/* Reading */
function book(id){return D.books.filter(function(b){return b.id===id;})[0]||null;}
function dig(b){return /digital/i.test(b.format);}
function at(b,n){return b.unit==='%'?n+'%':'page '+n;}
function liveCard(){
  var L=D.live,b=book(L.book);
  return card('Reading now','<span class="label">Since '+L.start.slice(11)+'</span>','<p class="strong">'+h(b.title)+'</p><p class="muted small">Started at '+at(L,L.from)+(L.start.slice(0,10)!==CC.local(Date.now()).slice(0,10)?' on '+h(short(L.start.slice(0,10))):'')+'</p><button class="primary wide" data-a="fin">Finish session</button>');
}
function curCard(k){
  var b=book(D.cur[k]),t=k==='paper'?'Paper book':'Digital book';
  if(!b)return card(t,'','<p class="muted">No '+k+' book open.</p><button class="wide" data-a="pick" data-v="'+k+'">Choose a book</button>');
  var o='<p class="bookt">'+h(b.title)+'</p><p class="muted">'+h(b.author)+'</p><p class="small" style="margin-top:8px">Last stop: '+(b.page==null?'not started':at(b,b.page))+'</p>';
  if(!D.live)o+='<button class="primary wide" data-a="start" data-v="'+k+'">Start reading session</button>';
  return card(t,'<button class="link mini" data-a="pick" data-v="'+k+'">Change</button>',o);
}
function sesRow(x){var b=book(x.book);return '<div class="row"><button class="tap" data-a="ses" data-v="'+x.id+'"><span class="strong">'+h(b?b.title:'Removed book')+(x.done?' · finished':'')+'</span><span class="muted small">'+h(short(x.start.slice(0,10)))+', '+x.start.slice(11)+'–'+x.end+' · '+x.from+(x.unit==='%'?'%':'')+' → '+x.to+(x.unit==='%'?'%':'')+'</span></button><span class="strong">'+x.min+' min</span></div>';}
function libRows(){
  var q=Books.norm(lib.q),a=D.books.filter(function(b){return (lib.s==='all'||b.status===lib.s)&&(!q||Books.norm(b.title+' '+b.author+' '+b.series+' '+b.genre).indexOf(q)>=0);}),n=lib.all?a.length:12;
  return (a.slice(0,n).map(function(b){return '<div class="row"><button class="tap" data-a="book" data-v="'+b.id+'"><span class="strong">'+h(b.title)+'</span><span class="muted small">'+h(b.author)+(b.series&&!/^standalone$/i.test(b.series)?' · '+h(b.series):'')+'</span></button><span class="muted small" style="text-align:right">'+h(b.status)+(b.finished?'<br>'+h(b.finished):'')+'</span></div>';}).join('')||'<p class="muted">No books here.</p>')+(a.length>n?'<button class="wide" data-a="liball">Show all '+a.length+'</button>':'');
}
function vReading(){
  if(imp)return vImport();
  var o=top('Reading',D.books.length?D.books.length+' books':'Library')+'<main class="wrap">'+(D.live?liveCard():'');
  if(!D.books.length)o+=card('Start here','','<p>Import <span class="strong">book-list.md</span> to fill your Library, or add books one by one.</p><label class="filebtn">Import the file<input type="file" data-c="list"></label><button class="wide" data-a="lpaste">Paste the text instead</button><button class="wide" data-a="badd">Add a book</button>');
  else{
    o+=curCard('paper')+curCard('digital');
    var y=CC.appToday().slice(0,4),f=D.books.reduce(function(n,b){return n+[b.finished].concat(b.past).filter(function(d){return d.slice(0,4)===y;}).length;},0),mins=D.sessions.filter(function(s){return s.day>=CC.monday(CC.appToday());}).reduce(function(n,s){return n+s.min;},0);
    o+=card('','','<div class="stats two2"><div><b>'+f+'</b><span class="label">Finished in '+y+'</span></div><div><b>'+mins+'</b><span class="label">Session min this week</span></div></div>');
    var ss=D.sessions.slice().sort(function(a,b){return b.start.localeCompare(a.start);}).slice(0,lib.log?200:5);
    o+=card('Sessions','',(ss.map(sesRow).join('')||'<p class="muted">No sessions yet.</p>')+(D.sessions.length>5&&!lib.log?'<button class="wide" data-a="logall">Show more</button>':''));
    o+=card('Library','<button class="link mini" data-a="badd">Add a book</button>','<input id="lib-q" type="search" aria-label="Search the Library" placeholder="Search" value="'+h(lib.q)+'" autocomplete="off"><select aria-label="Status" style="margin-top:8px" data-c="libs"><option value="all">All statuses</option>'+Books.STATUS.map(function(s){var n=D.books.filter(function(b){return b.status===s;}).length;return n?'<option value="'+s+'"'+(lib.s===s?' selected':'')+'>'+s+' ('+n+')</option>':'';}).join('')+'</select><div id="lib-rows" style="margin-top:16px">'+libRows()+'</div>');
    o+=card('book-list.md','','<p class="muted">Bring your list to the project and back. Nothing changes here until you confirm it.</p><button class="wide" data-a="lexp">Export the list</button><label class="filebtn">Import the file<input type="file" data-c="list"></label><button class="wide" data-a="lpaste">Paste the text instead</button>');
  }
  return o+'</main>';
}
function vImport(){
  var c=imp,o=top('Import','book-list.md')+'<main class="wrap">',L={title:'Title',author:'Author',series:'Series',genre:'Genre',released:'Released',format:'Format',status:'Status',finished:'Finished',review:'Review',rating:'Rating'};
  o+=card('What’s in the file','','<div class="stats"><div><b>'+c.add.length+'</b><span class="label">New</span></div><div><b>'+c.change.length+'</b><span class="label">Changed</span></div><div><b>'+c.missing.length+'</b><span class="label">Not in file</span></div></div><p class="muted small" style="margin-top:12px">'+c.same+' unchanged.'+(c.dup.length?' Skipped repeats: '+h(c.dup.join(', '))+'.':'')+'</p>');
  if(c.add.length)o+=card('New','','<details><summary>Show '+c.add.length+'</summary>'+c.add.map(function(b){return '<div class="row"><div><span class="strong">'+h(b.title)+'</span><div class="muted small">'+h(b.author)+' · '+h(b.status)+'</div></div></div>';}).join('')+'</details>');
  if(c.change.length)o+=card('Changed','',c.change.map(function(x,i){return '<div class="item"><span class="strong">'+h(x.app.title)+'</span>'+x.fields.map(function(f){return '<div class="muted small">'+L[f]+': app “'+h(x.app[f]||'empty')+'”, file “'+h(x.file[f]||'empty')+'”</div>';}).join('')+(x.both?'<div class="small" style="margin-top:4px">May have changed on both sides. Pick one.</div>':'')+'<div class="seg" style="margin-top:8px"><button data-a="iuse" data-v="'+i+':app" aria-pressed="'+(x.use==='app')+'">Keep app</button><button data-a="iuse" data-v="'+i+':file" aria-pressed="'+(x.use==='file')+'">Use file</button></div></div>';}).join(''));
  if(c.missing.length)o+=card('Not in the file','','<p>'+h(c.missing.map(function(b){return b.title;}).slice(0,30).join(', '))+(c.missing.length>30?' and '+(c.missing.length-30)+' more':'')+'</p><div class="seg" style="margin-top:12px"><button data-a="imiss" data-v="0" aria-pressed="'+!c.drop+'">Keep them</button><button data-a="imiss" data-v="1" aria-pressed="'+!!c.drop+'">Remove them</button></div>');
  return o+'<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" data-a="iok">Save to the Library</button><button class="link wide" data-a="ino">Cancel</button></main>';
}
function takeList(x){if(!D)return;var c=Books.compare(D.books,x,D.listDoc);if(!c.found){toast('No Library table found in it.');return;}sheet=null;imp=c;render(true);}
SHEET.paste=function(){return '<h2>Paste book-list.md</h2><p class="muted">Copy the whole document, from the title to the end.</p><textarea data-k="txt" aria-label="Text of book-list.md" rows="8">'+h(sheet.txt)+'</textarea>'+foot('pasteok','Continue');};
ACT.lpaste=function(){sheet={kind:'paste',txt:''};render();};ACT.pasteok=function(){takeList(sheet.txt);};
CHG.list=function(t){var f=t.files[0];if(!f)return;f.text().then(takeList,function(){toast('Could not open that file.');});};
ACT.iuse=function(v){var p=v.split(':');imp.change[+p[0]].use=p[1];render();};ACT.imiss=function(v){imp.drop=v==='1';render();};ACT.ino=function(){imp=null;render(true);};
ACT.iok=function(){
  if(imp.change.some(function(x){return !x.use;}))return bad('Pick a side for every changed book.');
  imp.add.forEach(function(b){D.books.push(Object.assign({id:uid()+Math.floor(Math.random()*1e4).toString(36),page:null,unit:'page',past:[]},b));});
  imp.change.forEach(function(x){var b=book(x.id);b.k=x.file.k;if(x.use==='file')Books.F.forEach(function(f){b[f]=x.file[f];});});
  if(imp.drop){var gone=imp.missing.map(function(b){return b.id;});D.books=D.books.filter(function(b){return gone.indexOf(b.id)<0;});unlink();}
  D.listDoc=imp.text;D=CC.clean(D,CC.appToday());imp=null;save('Library saved');render(true);
};
function unlink(){['paper','digital'].forEach(function(k){if(!book(D.cur[k]))D.cur[k]=null;});if(D.live&&!book(D.live.book))D.live=null;}
ACT.lexp=function(){var x=Books.write(D.books,D.listDoc);send('book-list.md',x,'text/markdown').then(function(ok){if(!ok||!D)return;D.listDoc=x;D.books.forEach(function(b){b.k=Books.key(b);});save('List exported');});};
ACT.liball=function(){lib.all=true;render();};ACT.logall=function(){lib.log=true;render();};
CHG.libs=function(t){lib.s=t.value;lib.all=false;render();};
document.addEventListener('input',function(e){if(e.target.id==='lib-q'){lib.q=e.target.value;lib.all=false;el('lib-rows').innerHTML=libRows();}});

SHEET.pick=function(){
  var k=sheet.for,a=D.books.filter(function(b){return (k==='digital'?dig(b):!dig(b))&&b.id!==D.cur[k];}),r={Reading:0,Paused:1,'To Be Read':2,'To confirm':3,Finished:4,Dropped:5};
  a.sort(function(x,y){return (r[x.status]==null?6:r[x.status])-(r[y.status]==null?6:r[y.status]);});
  return '<h2>'+(k==='paper'?'Paper book':'Digital book')+'</h2><input id="pick-q" type="search" aria-label="Search" placeholder="Search" style="margin-top:12px" autocomplete="off"><div id="pick-rows" style="margin:16px 0">'+(a.map(function(b){return '<div class="row" data-n="'+h(Books.norm(b.title+' '+b.author+' '+b.series))+'"><button class="tap" data-a="setcur" data-v="'+b.id+'"><span class="strong">'+h(b.title)+'</span><span class="muted small">'+h(b.author)+' · '+h(b.status)+'</span></button></div>';}).join('')||'<p class="muted">No '+k+' books in the Library.</p>')+'</div>'+(D.cur[k]?'<button class="wide" data-a="setcur" data-v="">Close the current book</button>':'')+'<button class="link wide" data-a="close">Cancel</button>';
};
document.addEventListener('input',function(e){if(e.target.id==='pick-q'){var q=Books.norm(e.target.value);document.querySelectorAll('#pick-rows .row').forEach(function(r){r.hidden=r.getAttribute('data-n').indexOf(q)<0;});}});
ACT.pick=function(k){sheet={kind:'pick',for:k};render();};
ACT.setcur=function(id){
  var k=sheet.for,old=book(D.cur[k]),b=book(id),m='Saved';if(D.live&&old&&D.live.book===old.id){toast('Finish the open session first.');return;}
  if(old&&old.status==='Reading'){old.status='Paused';m=old.title+' is paused';}
  D.cur[k]=b?b.id:null;if(b){if(b.status==='Finished'){b.page=null;}b.status='Reading';}sheet=null;save(m);render();
};
SHEET.start=function(){var b=book(sheet.book);return '<h2>'+h(b.title)+'</h2>'+(dig(b)?fld('Count in',seg('unit',[['page','Pages'],['%','Percent']],sheet.unit)):'')+sin('from',sheet.unit==='%'?'Starting at, %':'Starting page','number','inputmode="numeric" min="0"')+foot('begin','Start now');};
ACT.start=function(k){var b=book(D.cur[k]);sheet={kind:'start',book:b.id,unit:dig(b)?b.unit:'page',from:b.page==null?(b.unit==='%'?0:1):b.page};render();};
ACT.unit=function(v){if(sheet.unit!==v){sheet.unit=v;sheet.from='';}render();};
function pg(v,u){v=String(v).trim();return /^\d{1,5}$/.test(v)&&(u!=='%'||+v<=100)?+v:null;}
ACT.begin=function(){var s=sheet,n=pg(s.from,s.unit);if(n==null)return bad(s.unit==='%'?'Enter a percentage, 0 to 100.':'Enter the starting page.');if(D.live){sheet=null;return render();}var b=book(s.book);b.unit=s.unit;D.live={book:b.id,start:CC.local(Date.now()),from:n,unit:s.unit};sheet=null;save('Session started');render();};
SHEET.ses=function(){
  var s=sheet,b=book(s.book),ds=CC.appToday(CC.parse(s.start.slice(0,10)).setHours(+s.st.slice(0,2)||0,+s.st.slice(3)||0)),o='<h2>'+(s.id?'Session':'Finish session')+'</h2><p>'+h(b?b.title:'Removed book')+'</p>';
  if(s.long)o+='<p class="strong" style="margin-top:12px">This session has been open since '+h(short(s.start.slice(0,10)))+', '+s.st+'. When did you stop?</p>';
  o+='<div class="two">'+sin('from',s.unit==='%'?'From, %':'From page','number','inputmode="numeric" min="0"')+sin('to',s.unit==='%'?'Stopped at, %':'Stopped at page','number','inputmode="numeric" min="0"')+'</div>';
  o+='<div class="two">'+sin('st','Started','time')+sin('en','Finished','time')+'</div>'+ssel('slot','Slot',CC.slotsFor(ds).filter(function(k){return k!=='channel';}).map(function(k){return [k,CC.SLOTS[k].n];}));
  if(b)o+='<label class="tick" style="margin-top:12px"><input type="checkbox" data-k="done"'+(s.done?' checked':'')+(s.id&&s.was?' disabled':'')+'> Finished the book</label>';
  if(!s.id)o+='<button class="wide" data-a="sdrop">Discard this session</button>';
  return o+foot('sessave','Save',s.id?'<button class="wide" data-a="sesdel">Delete this session</button>':'');
};
ACT.fin=function(){
  var L=D.live,mins=(Date.now()-new Date(L.start))/6e4,st=L.start.slice(11),long=mins>240;
  sheet={kind:'ses',book:L.book,start:L.start,st:st,en:long?'':CC.local(Date.now()).slice(11),from:L.from,to:'',unit:L.unit,slot:CC.slotAt(CC.appToday(new Date(L.start).getTime()),st),done:false,long:long};render();var e=el('f-to');if(e)e.focus();
};
ACT.ses=function(id){var x=D.sessions.filter(function(s){return s.id===id;})[0];sheet={kind:'ses',id:id,book:x.book,start:x.start,st:x.start.slice(11),en:x.end,from:x.from,to:x.to,unit:x.unit,slot:x.slot,done:x.done,was:x.done};render();};
ACT.sdrop=function(){D.live=null;sheet=null;save('Session discarded');render();};
ACT.sesdel=function(){D.sessions=D.sessions.filter(function(s){return s.id!==sheet.id;});last_page(sheet.book);sheet=null;save('Session deleted');render();};
function last_page(id){var b=book(id),a=D.sessions.filter(function(s){return s.book===id;}).sort(function(x,y){return y.start.localeCompare(x.start);})[0];if(b&&a&&b.status!=='Finished'){b.page=a.to;b.unit=a.unit;}}
ACT.sessave=function(){
  var s=sheet,f=pg(s.from,s.unit),t=pg(s.to,s.unit),b=book(s.book);
  if(f==null||t==null)return bad(s.unit==='%'?'Enter both percentages, 0 to 100.':'Enter both pages.');if(t<f)return bad('You stopped before where you started. Check the numbers.');
  if(!s.st||!s.en)return bad('Enter both times.');
  var start=s.start.slice(0,10)+'T'+s.st,m=CC.span(start,s.en);
  if(!m&&!s.id)m=1;if(!m)return bad('Check the two times.');if(m>720)return bad('That is over 12 hours. Check the times.');
  var ds=CC.appToday(new Date(start).getTime()),slot=CC.slotsFor(ds).indexOf(s.slot)>=0?s.slot:CC.slotAt(ds,s.st),x={id:s.id||uid(),book:s.book,day:ds,start:start,end:s.en,min:m,from:f,to:t,unit:s.unit,slot:slot,done:!!(s.done||s.was)},msg=m+' min saved',old=CC.day(D,ds).slots[slot];
  if(s.id)D.sessions=D.sessions.filter(function(q){return q.id!==s.id;});else D.live=null;
  D.sessions.push(x);if(old&&old.stream==='reading'&&!s.id){delete dayRef(ds).slots[slot];msg+='. It replaces the '+old.min+' min typed for '+CC.SLOTS[slot].n.toLowerCase();}
  last_page(s.book);
  if(b&&s.done&&!s.was){if(b.finished)b.past.push(b.finished);b.status='Finished';b.finished=start.slice(0,7);b.page=null;['paper','digital'].forEach(function(k){if(D.cur[k]===b.id)D.cur[k]=null;});msg='Finished: '+b.title;}
  sheet=null;sparkle=true;save(msg);render();
};
SHEET.book=function(){
  var s=sheet,fm=['Paper','Digital','Digital (Apple Books)','?'],st=Books.STATUS.slice();if(fm.indexOf(s.format)<0)fm.push(s.format);if(st.indexOf(s.status)<0)st.push(s.status);
  var o='<h2>'+(s.id?'Edit book':'Add a book')+'</h2>'+sin('title','Title','text','maxlength="300"')+sin('author','Author','text','maxlength="300"')+sin('series','Series','text','maxlength="300" placeholder="Standalone"')+'<div class="two">'+sin('genre','Genre','text','maxlength="60"')+sin('released','Released','text','maxlength="30"')+'</div>';
  o+='<div class="two">'+ssel('format','Format',fm.map(function(x){return [x,x==='?'?'Not sure':x];}))+ssel('status','Status',st.map(function(x){return [x,x];}))+'</div><div class="two">'+sin('finished','Finished, YYYY-MM','text','maxlength="7" placeholder="2027-01"')+sin('rating','Rating, 0–10','number','inputmode="decimal" min="0" max="10" step="0.5"')+'</div>';
  return o+foot('bsave','Save',s.id?(s.ask?'<p style="margin-top:12px">Remove it from the Library? Its sessions stay in your minutes.</p><button class="wide" data-a="bdel">Yes, remove</button>':'<button class="wide" data-a="bask">Remove this book</button>'):'');
};
ACT.badd=function(){sheet={kind:'book',title:'',author:'',series:'',genre:'',released:'',format:'Paper',status:'To Be Read',finished:'',review:'N',rating:''};render();};
ACT.book=function(id){sheet=Object.assign({},book(id),{kind:'book'});render();};
ACT.bask=function(){sheet.ask=true;render();};
ACT.bdel=function(){if(D.live&&D.live.book===sheet.id)return bad('Finish the open session first.');D.books=D.books.filter(function(b){return b.id!==sheet.id;});unlink();sheet=null;save('Removed');render();};
ACT.bsave=function(){
  var s=sheet,b=s.id&&book(s.id),v={};Books.F.forEach(function(f){v[f]=String(s[f]==null?'':s[f]).trim();});if(!v.title)return bad('Add the title.');
  if(v.finished&&!/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(v.finished))return bad('Write the finish date as 2027-01.');if(v.rating&&!(+v.rating>=0&&+v.rating<=10))return bad('The rating is 0 to 10.');
  if(!v.series)v.series='Standalone';if(D.books.some(function(q){return q.id!==s.id&&Books.key(q)===Books.key(v);}))return bad('That book is already in the Library.');
  if(b){Object.assign(b,v);if(b.status!=='Reading')['paper','digital'].forEach(function(k){if(D.cur[k]===b.id&&!(D.live&&D.live.book===b.id))D.cur[k]=null;});}else D.books.push(Object.assign({id:uid(),k:Books.key(v),page:null,unit:'page',past:[]},v));
  sheet=null;save('Saved');render();
};

/* updates */
function upMsg(m){upd=m;var e=el('up-m');if(e)e.textContent=m;}
ACT.update=function(){
  if(!navigator.serviceWorker||!navigator.onLine){upMsg('You’re offline. Try again with a connection.');return;}upMsg('Checking…');
  fetch('sw.js?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(t){
    var m=t.match(/PREFIX\+'v([\d.]+)/),now=VERSION.split(' ')[0];if(!m)throw 0;if(m[1]===now){upMsg('You have the latest version, '+now+'.');return;}
    upMsg('Downloading '+m[1]+'…');var files=(t.match(/'[\w./-]+\.(?:js|css|html|png|woff2|webmanifest)'/g)||[]).map(function(x){return x.slice(1,-1);}).filter(function(x){return x.indexOf('ocr/')!==0;});
    return Promise.all(files.map(function(f){return fetch(f+'?t='+Date.now(),{cache:'no-store'}).then(function(r){return r.ok?null:f;});})).then(function(b){b=b.filter(Boolean);if(b.length){upMsg('Not updated. Missing on GitHub: '+b.join(', '));return;}
      return navigator.serviceWorker.getRegistration().then(function(g){return g.update();}).then(function(){setTimeout(function(){if(!fresh)upMsg('Still downloading. If nothing happens in a minute, check that the last run in GitHub’s Actions tab is green.');},20000);});});
  }).catch(function(){upMsg('Could not check. Try again in a minute.');});
};
ACT.restart=function(){location.reload();};
function fail(id,m,btn,label){var e=el(id);if(e)e.textContent=m;var b=el(btn);if(b){b.disabled=false;if(label)b.textContent=label;}}
function busy(id,m){var b=el(id);if(b){b.disabled=true;b.textContent=m;}}
function pair(a,b,n,e){var x=val(a);if(x.length<n){fail(e,'Use at least '+n+' characters.');return null;}if(x!==val(b)){fail(e,'The two entries differ.');return null;}return x;}

/* lock */
function lock(){Vault.lock();D=null;sc=imp=null;sheet=null;lib={q:'',s:'all',all:false};draft={};newCode='';bk=rs=null;wipeAsk=false;date=mon=null;tab='today';gateRec=false;rp={r:'4w',from:'',to:''};screen='lock';render(true);}
function enter(){screen='main';tab='today';last=Date.now();newCode='';if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});render(true);}
function idle(){if(Vault.open()&&Date.now()-last>IDLE)lock();}
['pointerdown','keydown','input'].forEach(function(e){document.addEventListener(e,function(){if(Vault.open()&&Date.now()-last>IDLE)lock();last=Date.now();},{capture:true,passive:true});});
setInterval(idle,10000);
var shown=null;
document.addEventListener('visibilitychange',function(){if(document.hidden)return;idle();if(screen==='main'&&shown!==CC.appToday()){shown=CC.appToday();date=null;draft={};render();}});

/* actions */
ACT.lock=lock;
ACT.rec=function(){gateRec=!gateRec;render();};
ACT.codeok=function(){if(!el('wrote').checked){fail('err','Tick the box once it’s on paper.');return;}enter();};
ACT.tab=function(v){sc=imp=null;lib={q:'',s:'all',all:false};upd='';tab=v;date=mon=null;draft={};newCode='';render(true);};
ACT.goweek=function(v){tab='week';mon=v;render(true);};
ACT.open=function(v){sc=null;tab='today';date=v;draft={};render(true);};
ACT.day=function(v){var t=CC.appToday();date=v==='0'?null:CC.add(date||t,+v);if(date>=t)date=null;draft={};render(true);};
ACT.wk=function(v){sc=null;var n=CC.monday(CC.appToday());mon=CC.add(mon||n,+v);if(mon>=n)mon=null;render(true);};
ACT.sfast=function(v){draft.sleep.fast=v==='1';render();};
ACT.smany=function(v){draft.sleep.many=v==='1';render();};
ACT.sedit=function(){draft.sleep=Object.assign({},CC.day(D,CC.add(date||CC.appToday(),-1)).sleep);render();};
CHG.sout=function(t){draft.sleep.out=t.value;};CHG.swake=function(t){draft.sleep.wake=t.value;};
ACT.ssave=function(){
  var s=draft.sleep,hrs=CC.sleepHours(s);s.out=val('s-out');s.wake=val('s-wake');hrs=CC.sleepHours(s);
  if(hrs==null||hrs>16){err='Check the two times.';render();return;}
  if(s.fast==null||s.many==null){err='Answer both questions.';render();return;}
  dayRef(CC.add(date||CC.appToday(),-1)).sleep={out:s.out,wake:s.wake,fast:s.fast,many:s.many};D.settings.bed=s.out;D.settings.wake=s.wake;draft={};save('Sleep saved');render();
};
ACT.keep=function(id){
  var ds=date||CC.appToday(),f=CC.guidance(D,ds)==='floor',S=CC.SLOTS[id];
  dayRef(ds).slots[id]=f&&S.stream==='reading'?{min:15,stream:'reading',floor:true,book:false,piece:false}:{min:D.settings.mins[id]||S.min,stream:S.stream,floor:false,book:false,piece:false};
  sparkle=true;save('Kept');render();
};
ACT.slot=function(id){var ds=date||CC.appToday(),e=CC.day(D,ds).slots[id],S=CC.SLOTS[id];sheet=Object.assign({kind:'slot',min:D.settings.mins[id]||S.min,stream:S.stream,floor:false},e||{},{id:id,has:!!e});render();};
ACT.close=function(){sheet=null;render();};
ACT.xmin=function(v){sheet.min=+v;render();};CHG.xmin=function(t){sheet.min=t.value;};
ACT.xfloor=function(v){sheet.floor=v==='1';if(sheet.floor){sheet.stream='reading';sheet.min=15;}render();};
CHG.xstream=function(t){sheet.stream=t.value;};CHG.xbook=function(t){sheet.book=t.checked;};CHG.xpiece=function(t){sheet.piece=t.checked;};
ACT.xsave=function(){
  var s=sheet,m=Math.round(+val('x-min'));if(!(m>=1&&m<=600)){err='Enter the minutes, 1 to 600.';render();return;}
  if(s.floor&&(m<10||m>20)){err='The floor is 10 to 20 minutes. For more, choose Full slot.';render();return;}
  dayRef(date||CC.appToday()).slots[s.id]={min:m,stream:s.stream,floor:!!s.floor,book:!!s.book,piece:!!s.piece};if(!s.floor)D.settings.mins[s.id]=m;
  sheet=null;sparkle=true;save('Saved');render();
};
ACT.xdel=function(){delete dayRef(date||CC.appToday()).slots[sheet.id];sheet=null;save('Removed');render();};
function tap(k){return function(v){var d=dayRef(date||CC.appToday());d.check=d.check||{stress:null,disp:null};d.check[k]=+v;save();render();};}
ACT.stress=tap('stress');ACT.disp=tap('disp');
ACT.load=function(v){var m=mon||CC.monday(CC.appToday());D.weeks[m]=D.weeks[m]||{};D.weeks[m].load=v;save('Load check: '+CC.LOAD[v].n);render();};
ACT.rng=function(v){rp.r=v;render();};CHG.rfrom=function(t){if(t.value){rp.from=t.value;render();}};CHG.rto=function(t){if(t.value){rp.to=t.value;render();}};
function rtext(){var r=range();return CC.report(D,r[0],r[1]);}
ACT.copy=function(){(navigator.clipboard?navigator.clipboard.writeText(rtext()):Promise.reject()).then(function(){toast('Copied');},function(){toast('Could not copy. Use Share.');});};
ACT.share=function(){send('crystal-crowned-report-'+CC.appToday()+'.md',rtext(),'text/markdown');};
function send(name,text,mime){
  var f=new File([text],name,{type:mime});
  if(navigator.canShare&&navigator.canShare({files:[f]}))return navigator.share({files:[f]}).then(function(){return true;},function(e){if(e&&e.name==='AbortError')return false;return down(name,text,mime);});
  return Promise.resolve(down(name,text,mime));
}
function down(name,text,mime){var a=document.createElement('a'),u=URL.createObjectURL(new Blob([text],{type:mime}));a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},5000);return true;}
CHG.alert=function(t){if(t.value){D.settings.alertTime=t.value;save();}};
ACT.ics=function(){location.href='alerts/'+D.settings.alertTime.replace(':','')+'.ics';};
ACT.bksave=function(){send(bk.name,bk.text,'application/json').then(function(ok){if(!ok||!D)return;D.settings.lastBackup=Date.now();bk=null;save('Backup done');render();});};
ACT.bkno=function(){bk=null;render();};ACT.rsno=function(){rs=null;render();};
ACT.rsyes=function(){D=rs.data;rs=null;save('Backup restored');tab='today';render(true);};
CHG.rsfile=function(t){var f=t.files[0];if(!f)return;f.text().then(function(x){rs={box:Vault.readBackup(x)};render();}).catch(function(){toast('That isn’t a Crystal Crowned backup.');});};
ACT.mkcode=function(){Vault.newCode().then(function(c){newCode=c;render();},function(){toast('Could not make a new code.');});};ACT.codehide=function(){newCode='';render();};
ACT.wipeask=function(){wipeAsk=true;render();};ACT.wipeno=function(){wipeAsk=false;render();};
ACT.wipe=function(){if(val('w1').trim().toUpperCase()!=='ERASE'){toast('Type ERASE to confirm.');return;}Vault.wipe().then(function(){lock();screen='setup';render(true);});};

FORM['f-setup']=function(){var p=pair('p1','p2',6,'err');if(!p)return;busy('go','Creating…');D=CC.clean({},CC.appToday());Vault.create(p,D).then(function(c){newCode=c;screen='code';render(true);},function(){fail('err','Could not create the vault. Open the app from its https address.','go','Create');});};
FORM['f-unlock']=function(){var s=val('sec');if(!s)return;busy('go','Unlocking…');Vault.unlock(s,gateRec).then(function(x){D=CC.clean(x,CC.appToday());last=Date.now();if(gateRec){gateRec=false;screen='newpin';render(true);}else enter();},function(){fail('err',gateRec?'That code doesn’t match.':'Wrong PIN.','go','Unlock');});};
FORM['f-newpin']=function(){var p=pair('p1','p2',6,'err');if(!p)return;busy('go','Saving…');Vault.setPin(p).then(enter,function(){fail('err','Could not save. Try again.','go','Save new PIN');});};
FORM['f-pin']=function(){var p=pair('n1','n2',6,'e-pin');if(!p)return;busy('n-go','Saving…');Vault.setPin(p).then(function(){render();toast('PIN changed');},function(){fail('e-pin','Could not save.','n-go','Change PIN');});};
FORM['f-bk']=function(){var p=pair('b1','b2',12,'e-bk');if(!p)return;busy('b-go','Encrypting…');var t=CC.ymd(new Date());Vault.backup(p,D,t).then(function(x){if(!D)return;bk={name:'crystal-crowned-backup-'+t+'.json',text:x};render();},function(){fail('e-bk','Could not encrypt. Try again.','b-go','Encrypt a backup');});};
FORM['f-rs']=function(){busy('r-go','Opening…');Vault.openBackup(val('r1'),rs.box).then(function(x){if(!rs)return;rs.data=CC.clean(x,CC.appToday());render();},function(){fail('e-rs','Wrong passphrase, or the file is damaged.','r-go','Open');});};
/* An iPhone week usually runs Sunday to Saturday; it is filed under the Monday inside it. */
function shotWeek(last){var t=CC.appToday(),w=CC.add(t,1-CC.dow(t)-(last?7:0)),n=CC.monday(t);return w>n?n:w;}
function shotOpen(x){var n=CC.monday(CC.appToday()),o=[];for(var i=0;i<6;i++)o.push(CC.add(n,-7*i));x.opts=o;if(o.indexOf(x.week)<0)o.push(x.week);sc=x;render();}
CHG.shot=function(t){
  var f=t.files[0],me={busy:1};if(!f)return;sc=me;render();
  ScreenRead.read(f,function(n){last=Date.now();var e=el('sc-p');if(e)e.textContent=n+'%';}).then(function(r){
    if(sc!==me||!D)return;if(!r.ok){sc=null;render();toast('That doesn’t look like the Screen Time week view.');return;}
    r.week=r.last||!mon?shotWeek(r.last):mon;shotOpen(r);
  },function(){if(sc!==me)return;sc=null;render();toast('Could not read it. Check the connection the first time, or type it.');});
};
ACT.scman=function(){var m=mon||CC.monday(CC.appToday());shotOpen({social:null,ent:null,days:7,total:0,week:m});};
ACT.scno=function(){sc=null;render();};
FORM['f-shot']=function(){
  var a=ScreenRead.minutes(val('q-s')),b=ScreenRead.minutes(val('q-e')),d=Math.round(+val('q-d')),w=val('q-w');
  if(a==null||b==null){fail('e-shot','Write times like 1h 49m or 44m.');return;}if(!(d>=1&&d<=7)){fail('e-shot','Days covered is 1 to 7.');return;}
  if((a+b)/d>1440){fail('e-shot','That is more than 24 hours a day.');return;}
  D.weeks[w]=D.weeks[w]||{};D.weeks[w].screen=Math.round((a+b)/d);D.weeks[w].screenDays=d;sc=null;mon=w===CC.monday(CC.appToday())?null:w;save('Screen time saved');render();
};
document.addEventListener('submit',function(e){e.preventDefault();if(FORM[e.target.id])FORM[e.target.id]();});
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b||!document.contains(b))return;var a=b.getAttribute('data-a');if(a==='bg'){if(e.target===b&&sheet.kind!=='ses')ACT.close();return;}grab();if(ACT[a])ACT[a](b.getAttribute('data-v'));});
document.addEventListener('change',function(e){var k=e.target.getAttribute('data-c');if(k&&CHG[k])CHG[k](e.target);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet)ACT.close();});

shown=CC.appToday();
if(!(window.crypto&&crypto.subtle&&window.indexedDB))app.textContent='Open Crystal Crowned from its https address.';
else Vault.exists().then(function(x){screen=x?'lock':'setup';render();},function(){app.textContent='This browser can’t store data here. Private browsing may be on.';});
if('serviceWorker' in navigator){
  if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener('controllerchange',function(){if(fresh)return;fresh=true;upd='The new version is ready.';if(!D&&!val('sec')&&!val('p1'))location.reload();else if(D&&!sheet&&!imp&&(tab==='today'||tab==='settings'))render();});
  navigator.serviceWorker.register('sw.js').catch(function(){});
}
})();
