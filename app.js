/* Crystal Crowned screens. Stage 1: check-ins, week, report, backup, calendar alert test. */
(function(){
'use strict';
var VERSION='1.0.1 · stage 1',IDLE=5*60*1000;
var D=null,screen='',tab='today',date=null,mon=null,sheet=null,draft={},err='',last=Date.now(),sparkle=false;
var gateRec=false,newCode='',rp={r:'4w',from:'',to:''},bk=null,rs=null,wipeAsk=false,timer=null,sc=null;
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
var IC={sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',week:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',rep:'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>',set:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',l:'<path d="m14 6-6 6 6 6"/>',r:'<path d="m10 6 6 6-6 6"/>'};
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
function top(t,sub,right){return '<header class="top"><div class="wrap"><div><div class="label">'+h(sub)+'</div><h1>'+h(t)+'</h1></div><button class="icon" data-a="lock" aria-label="Lock">'+ic('lock')+'</button></div></header>';}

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
    '<div class="err" role="alert" id="err">'+h(err)+'</div><button class="primary wide" data-a="ssave">Save sleep</button>';
}
function sleepCard(ds){
  var n=CC.add(ds,-1),s=CC.day(D,n).sleep,meta='<span class="label">'+h(short(n))+' → '+h(short(ds))+'</span>';
  if(s&&!draft.sleep)return card('Last night',meta,'<div class="row"><div><span class="strong">'+CC.sleepHours(s).toFixed(1)+' h · '+CC.sleepQuality(s)+'</span><div class="muted small">'+s.out+' to '+s.wake+'</div></div><button data-a="sedit">Edit</button></div>');
  return card('Last night',meta,sleepForm(n));
}
function slotCard(ds,g){
  var o=CC.slotsFor(ds).map(function(id){
    var S=CC.SLOTS[id],e=CC.day(D,ds).slots[id],name=id==='channel'&&CC.dow(ds)===0?'Channel · backup':S.n;
    var sub=e?e.min+' min · '+CC.STREAMS[e.stream]+(e.floor?' · floor':''):id==='lunch'?'Bonus':id==='feed'&&CC.dow(ds)===6?'Bonus':'Not logged';
    return '<div class="row"><button class="tap" data-a="slot" data-v="'+id+'"><span class="strong">'+h(name)+'</span><span class="muted small">'+h(sub)+'</span></button>'+(e?'<button data-a="slot" data-v="'+id+'">Edit</button>':'<button class="'+(id==='lunch'||id==='feed'?'':'primary')+'" data-a="keep" data-v="'+id+'">Kept</button>')+'</div>';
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
  var t=CC.appToday(),ds=date||t,isT=ds===t,g=CC.guidance(D,ds),d=CC.day(D,ds),n=(CC.day(D,CC.add(ds,-1)).sleep?1:0)+(Object.keys(d.slots).length?1:0)+(CC.check(D,ds).label!=='—'?1:0),o='';
  o+=top(isT?'Today':WD[CC.dow(ds)],(isT?WD[CC.dow(ds)]+' · ':'')+ds)+'<main class="wrap">';
  o+='<div class="hero">'+halo(n,3)+'<div class="facts"><div class="fact"><span class="label">Plan</span>'+planChip(CC.plan(D,ds),ds)+'</div><div class="fact"><span class="label">This week</span><div class="load">'+crystal(g)+'<div><div class="strong">'+(g?CC.LOAD[g].n:'No rating yet')+'</div><div class="muted small">'+(g?CC.LOAD[g].d:'Starts after the first Sunday')+'</div></div></div></div></div></div>';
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
  return '<div class="sheetbg" data-a="bg"><div class="sheet" role="dialog" aria-modal="true">'+o+'</div></div>';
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
  if(rs&&rs.data)b='<p>This backup holds '+Object.keys(rs.data.days).length+' days. It replaces everything in the app now.</p><button class="primary wide" data-a="rsyes">Replace</button><button class="link wide" data-a="rsno">Cancel</button>';
  else if(rs)b='<p>Backup from <span class="strong">'+h(rs.box.created||'an unknown date')+'</span></p><form id="f-rs">'+inp('r1','Backup passphrase','password','','autocomplete="current-password"')+'<div class="err" role="alert" id="e-rs"></div><button class="primary wide" id="r-go">Open</button></form><button class="link wide" data-a="rsno">Cancel</button>';
  else b='<label class="filebtn" style="margin-top:0">Choose a backup file<input type="file" data-c="rsfile"></label>';
  o+=card('Restore','',b);
  b='<p>One daily “Check Crystal Crowned” alert in the iPhone calendar.</p><label class="fld"><span class="label">Time</span><select data-c="alert">';
  for(var q=0;q<48;q++){var qt=CC.pad(Math.floor(q/2))+':'+(q%2?'30':'00');b+='<option'+(qt===s.alertTime?' selected':'')+'>'+qt+'</option>';}
  b+='</select></label><button class="wide" data-a="ics">Add to Calendar</button><p class="muted small" style="margin-top:12px">Needs a connection. To change the time later, delete the old event first.</p>';
  o+=card('Calendar alert','',b);
  b=newCode?'<p>The old recovery code no longer works. Write this one down.</p><div class="code">'+h(newCode)+'</div><button class="wide" data-a="codehide">I wrote it down</button>':'<form id="f-pin">'+inp('n1','New PIN, 6+ characters','password','','autocomplete="new-password"')+inp('n2','Again','password','','autocomplete="new-password"')+'<div class="err" role="alert" id="e-pin"></div><button class="wide" id="n-go">Change PIN</button></form><button class="link wide" data-a="mkcode">Make a new recovery code</button>';
  o+=card('Security','',b);
  o+=card('Erase','',wipeAsk?'<p>This erases everything on this phone. Backup files stay where you saved them.</p>'+inp('w1','Type ERASE','text','','autocapitalize="characters" autocomplete="off"')+'<button class="wide" data-a="wipe">Erase everything</button><button class="link wide" data-a="wipeno">Cancel</button>':'<button class="wide" style="margin-top:0" data-a="wipeask">Erase all data</button>');
  return o+star()+'<p class="muted small" style="text-align:center">Crystal Crowned '+h(VERSION)+'<br>Locks after 5 minutes without use</p></main>';
}
function nav(){return '<nav aria-label="Main"><div class="wrap">'+[['today','Today','sun'],['week','Week','week'],['report','Report','rep'],['settings','Settings','set']].map(function(x){return '<button data-a="tab" data-v="'+x[0]+'"'+(tab===x[0]?' aria-current="page"':'')+'>'+ic(x[2])+x[1]+'</button>';}).join('')+'</div></nav>';}
function render(up){
  var y=window.scrollY;
  if(screen==='main'&&D)app.innerHTML={today:vToday,week:vWeek,report:vReport,settings:vSettings}[tab]()+nav()+(sheet?vSlot():'');
  else app.innerHTML={setup:vSetup,code:vCode,lock:vLock,newpin:vNewPin}[screen]();
  sparkle=false;err='';window.scrollTo(0,up?0:y);
}
function fail(id,m,btn,label){var e=el(id);if(e)e.textContent=m;var b=el(btn);if(b){b.disabled=false;if(label)b.textContent=label;}}
function busy(id,m){var b=el(id);if(b){b.disabled=true;b.textContent=m;}}
function pair(a,b,n,e){var x=val(a);if(x.length<n){fail(e,'Use at least '+n+' characters.');return null;}if(x!==val(b)){fail(e,'The two entries differ.');return null;}return x;}

/* lock */
function lock(){Vault.lock();D=null;sc=null;sheet=null;draft={};newCode='';bk=rs=null;wipeAsk=false;date=mon=null;tab='today';gateRec=false;rp={r:'4w',from:'',to:''};screen='lock';render(true);}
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
ACT.tab=function(v){sc=null;tab=v;date=mon=null;draft={};newCode='';render(true);};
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
ACT.slot=function(id){var ds=date||CC.appToday(),e=CC.day(D,ds).slots[id],S=CC.SLOTS[id];sheet=Object.assign({min:D.settings.mins[id]||S.min,stream:S.stream,floor:false},e||{},{id:id,has:!!e});render();};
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
document.addEventListener('click',function(e){var b=e.target.closest('[data-a]');if(!b)return;var a=b.getAttribute('data-a');if(a==='bg'){if(e.target===b)ACT.close();return;}if(ACT[a])ACT[a](b.getAttribute('data-v'));});
document.addEventListener('change',function(e){var k=e.target.getAttribute('data-c');if(k&&CHG[k])CHG[k](e.target);});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sheet)ACT.close();});

shown=CC.appToday();
if(!(window.crypto&&crypto.subtle&&window.indexedDB))app.textContent='Open Crystal Crowned from its https address.';
else Vault.exists().then(function(x){screen=x?'lock':'setup';render();},function(){app.textContent='This browser can’t store data here. Private browsing may be on.';});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(function(){});
})();
