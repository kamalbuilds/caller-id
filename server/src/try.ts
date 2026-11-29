// Browser twin of the glasses lens: GET /try. One self-contained document, no external assets.
// Typography is deliberately monospace-led: the product's own voice is the lens, and the whole
// page is the same surface a judge would see if the glasses were a screen.
const CSS = `
:root{
  --ink:#e9e9ec; --muted:#8b8b93; --dim:#5c5c64;
  --bg:#070708; --panel:#0d0d0f; --line:#1e1e22; --line2:#2a2a30;
  --lens:#3dff7a; --lens-dim:#1b6b39; --danger:#ff5252; --warn:#ffb454;
  --mono:ui-monospace,"SF Mono",SFMono-Regular,Menlo,Consolas,monospace;
}
*{box-sizing:border-box}
html,body{margin:0;background:var(--bg);color:var(--ink)}
body{font-family:var(--mono);font-size:14px;line-height:1.5;-webkit-font-smoothing:antialiased}
a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--line2)}
a:hover{border-color:var(--lens)}
.wrap{max-width:1180px;margin:0 auto;padding:20px 20px 64px}

/* status bar */
.status{display:flex;justify-content:space-between;align-items:baseline;gap:16px;flex-wrap:wrap;
  border-bottom:1px solid var(--line);padding-bottom:12px;margin-bottom:26px}
.brand{font-size:15px;letter-spacing:.22em;font-weight:600}
.brand b{color:var(--lens);font-weight:600}
.watch{color:var(--muted);font-size:12px;letter-spacing:.04em}
.watch i{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--lens);margin-right:7px;vertical-align:1px;animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}

h1{font-size:30px;line-height:1.15;letter-spacing:-.01em;font-weight:600;margin:0 0 8px;max-width:22ch}
.lede{color:var(--muted);margin:0 0 30px;max-width:62ch;font-size:13px}

/* lens */
.stage{display:grid;grid-template-columns:minmax(0,576px) minmax(260px,1fr);gap:28px;align-items:start}
.frame{border:1px solid var(--line2);background:#000;border-radius:6px;overflow:hidden;position:relative}
.frame:before{content:"";position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 60px rgba(61,255,122,.05)}
#lens{width:576px;height:288px;transform-origin:0 0;margin:0;padding:10px 12px;background:#000;color:var(--lens);
  font-family:var(--mono);font-size:21px;line-height:31px;white-space:pre;overflow:hidden;text-shadow:0 0 12px rgba(61,255,122,.35)}
.frame .tag{position:absolute;right:8px;bottom:6px;font-size:10px;letter-spacing:.14em;color:var(--lens-dim)}

/* controls */
.controls{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px}
button{font-family:var(--mono);font-size:13px;letter-spacing:.04em;color:var(--ink);background:transparent;
  border:1px solid var(--line2);padding:11px 16px;border-radius:4px;cursor:pointer;min-height:44px;transition:border-color .15s,background .15s,color .15s}
button:hover{border-color:var(--lens);color:#fff}
button:disabled{opacity:.35;cursor:not-allowed;border-color:var(--line)}
button.answer{background:var(--lens);color:#03170a;border-color:var(--lens);font-weight:700;letter-spacing:.08em}
button.answer:hover{background:#5bff95;color:#03170a}
button.decline{color:#ff8f8f;border-color:#3a1f22}
button.decline:hover{border-color:var(--danger);color:#fff;background:#1a0c0d}
button.on{border-color:var(--lens);color:var(--lens)}
.seg{display:flex;align-items:center;gap:6px;margin-left:auto}
.seg .k{color:var(--dim);font-size:11px;letter-spacing:.12em;margin-right:4px}
.seg button{padding:9px 12px;min-height:38px}
.hint{color:var(--dim);font-size:11px;margin:10px 0 0;letter-spacing:.03em}

/* record panel */
.record{border:1px solid var(--line);background:var(--panel);border-radius:6px;padding:18px}
.record h2{margin:0 0 14px;font-size:11px;letter-spacing:.16em;color:var(--dim);font-weight:600}
.who{font-size:16px;margin:0 0 2px}
.who b{color:#fff}
.who span{color:var(--muted);font-size:12px}
.metrics{display:grid;grid-template-columns:1fr 1fr;gap:14px 18px;margin:16px 0 0}
.metric .n{font-size:26px;line-height:1;font-variant-numeric:tabular-nums;color:#fff}
.metric .n.good{color:var(--lens)}
.metric .n.bad{color:var(--danger)}
.metric .l{font-size:10px;letter-spacing:.12em;color:var(--dim);margin-top:6px;text-transform:uppercase}

/* ruler */
.ruler{margin-top:18px}
.ruler .cap{display:flex;justify-content:space-between;font-size:10px;letter-spacing:.12em;color:var(--dim);margin-bottom:8px}
.bars{position:relative;height:64px;border-left:1px solid var(--line2)}
.bar{position:absolute;left:0;height:12px;border-radius:2px}
.bar.stop{background:#5a4a22;top:8px}
.bar.liq{background:var(--lens-dim);top:34px}
.bar span{position:absolute;left:calc(100% + 8px);top:-3px;font-size:11px;color:var(--muted);white-space:nowrap}
.x{margin-top:6px;font-size:12px;color:var(--muted)}
.x b{color:var(--lens)}

/* ledger */
.ledger{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:6px;overflow:hidden;margin-top:34px}
.step{background:var(--panel);padding:16px 18px}
.step .s{font-size:10px;letter-spacing:.14em;color:var(--dim)}
.step .h{font-size:13px;margin:8px 0 6px;color:#fff}
.step .b{font-size:12px;color:var(--muted);line-height:1.55}
.step .v{color:var(--lens)}

/* voicemail */
.vm{margin-top:34px;border-top:1px solid var(--line);padding-top:22px}
.vm h2{font-size:11px;letter-spacing:.16em;color:var(--dim);margin:0 0 12px;font-weight:600}
.rows{border:1px solid var(--line);border-radius:6px;overflow:hidden}
.row{display:grid;grid-template-columns:minmax(120px,1.2fr) 90px 110px 1fr 60px;gap:12px;align-items:center;
  padding:11px 14px;background:var(--panel);border-top:1px solid var(--line);font-size:12px;cursor:pointer;transition:background .12s}
.row:first-child{border-top:0}
.row:hover{background:#141418}
.row .h{color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row .c{color:var(--muted)}
.row .t{color:var(--dim);text-align:right;font-variant-numeric:tabular-nums}
.chip{display:inline-block;font-size:10px;letter-spacing:.08em;padding:3px 7px;border-radius:3px;border:1px solid var(--line2);color:var(--muted)}
.chip.late{border-color:#4a3a1c;color:var(--warn)}
.chip.unproven{border-color:#2a2a30;color:var(--dim)}
.chip.missed{border-color:#3a1f22;color:#ff8f8f}
.empty{padding:16px 14px;color:var(--muted);background:var(--panel);font-size:12px}

/* explain drawer */
.drawer{margin-top:34px;border:1px solid var(--line);background:var(--panel);border-radius:6px}
.drawer header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--line);font-size:11px;letter-spacing:.14em;color:var(--dim)}
.drawer .body{padding:6px 16px 16px}
.kv{padding:10px 0;border-bottom:1px solid var(--line);font-size:12px;color:var(--muted);line-height:1.6}
.kv:last-child{border-bottom:0}
.kv .k{font-size:10px;letter-spacing:.12em;color:var(--dim);display:block;margin-bottom:3px}
.kv b{color:#fff;font-weight:600}
.kv .neg{color:var(--danger)}
.kv .pos{color:var(--lens)}

footer{margin-top:44px;padding-top:16px;border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;font-size:11px;color:var(--dim)}
footer .badge{border:1px solid #2a3a2c;color:var(--lens);padding:2px 7px;border-radius:3px;letter-spacing:.1em}

@media(max-width:900px){
  .stage{grid-template-columns:1fr}
  .ledger{grid-template-columns:1fr}
  .row{grid-template-columns:1fr auto;row-gap:4px}
  .row .t,.row .c{text-align:left}
  h1{font-size:24px}
  .wrap{padding:16px 14px 48px}
}
`

const JS = `
var MAXC=44,MAXL=9
var st={feed:null,card:null,view:'call',risk:1,result:null,busy:false,err:'',picked:null}
var $=function(i){return document.getElementById(i)}
function fmt(n){if(typeof n!=='number'||!isFinite(n))return '?';var a=Math.abs(n),d=a>=1000?1:a>=1?2:4,p=Math.pow(10,d);return String(Math.round(n*p)/p)}
function pct(r){return r==null?'--':Math.round(r*100)+'%'}
function wrap(t){var out=[],l='',w=String(t).split(/\\s+/).filter(Boolean);for(var i=0;i<w.length;i++){if(!l)l=w[i];else if(l.length+1+w[i].length<=MAXC)l+=' '+w[i];else{out.push(l);l=w[i]}while(l.length>MAXC){out.push(l.slice(0,MAXC));l=l.slice(MAXC)}}if(l)out.push(l);return out}
function fit(a){return a.map(function(x){return x.length>MAXC?x.slice(0,MAXC):x}).slice(0,MAXL).join('\\n')}
function rej(c){return c.order&&c.order.reject!=null}
function shortReason(c){if(rej(c)&&/not listed/i.test(c.order.reject))return 'not on HL';if(c.entryState==='MISSED')return 'missed';if(c.entryState==='CHASING')return 'chasing';if(rej(c))return 'risk cap';if(c.record.closed<5)return 'unproven';return c.screen==='voicemail'?'below bar':'ringing'}
function renderIncoming(c,risk){
 var lev=c.statedLeverage!=null?' '+c.statedLeverage+'x':'',ours=c.stopSource==='ours'?' ours':''
 var L=['INCOMING  @'+c.handle,c.side.toUpperCase()+' '+c.coin+lev+'  entry '+fmt(c.entry)+'  stop '+fmt(c.stop)+ours]
 var t=c.targets.slice(0,4),tp='TP '+t.map(fmt).join(' / ')
 while(tp.length>MAXC&&t.length>1){t=t.slice(0,-1);tp='TP '+t.map(fmt).join(' / ')}
 L.push(tp)
 L.push('TP1 '+pct(c.record.tp1Rate)+'  '+(c.record.avgR==null?'--':(c.record.avgR>=0?'+':'')+c.record.avgR.toFixed(1)+'R')+' avg  '+c.record.calls+' calls')
 if(c.statedLeverage!=null&&c.record.liqAtStated.of>0)L.push('At '+c.statedLeverage+'x: liquidated '+c.record.liqAtStated.n+'/'+c.record.liqAtStated.of)
 L.push(c.entryState+' '+(c.distancePct>=0?'+':'')+c.distancePct.toFixed(2)+'%')
 if(rej(c)){L=L.concat(wrap(c.order.reject).slice(0,2));L.push('decline')}
 else{var o=c.order;L.push('risk '+fmt(risk)+'%  '+(o.size>=1000?Math.round(o.size):fmt(o.size))+' '+c.coin+'  '+o.leverage+'x  liq '+fmt(o.liqPx));L.push('answer / decline')}
 return fit(L)}
function renderAnswered(c,r){
 var head=c.side.toUpperCase()+' '+c.coin+'  @'+c.handle,oid=r.oid!=null?'  oid '+r.oid:''
 if(r.status==='error')return fit(['NOT FILLED',head].concat(wrap(r.error||'Order failed').slice(0,2),['dismiss']))
 if(r.status==='filled'){var L=['FILLED',head,'fill '+(r.fillPx!=null?fmt(r.fillPx):fmt(c.entry))+oid];if(!rej(c))L.push('stop '+fmt(c.order.stop)+'  TP1 '+fmt(c.order.tp1)+'  '+c.order.leverage+'x');L.push('dismiss');return fit(L)}
 return fit(['RESTING',head,'entry '+fmt(c.entry)+oid,'limit on book','dismiss'])}
function renderVoicemail(cs){
 var n=cs.slice().sort(function(a,b){return b.postedAt<a.postedAt?-1:1}),L=['VOICEMAIL  '+n.length]
 n.slice(0,MAXL-1).forEach(function(c){var s=' '+(c.side==='long'?'L':'S')+' '+c.coin+' '+shortReason(c);L.push('@'+c.handle.slice(0,Math.max(0,MAXC-s.length-1))+s)})
 if(!n.length)L.push('none')
 return fit(L)}
function renderWaiting(f){
 return fit(['CALLER ID','watching '+f.channels+' channels',f.lastCallAgo?'last call '+f.lastCallAgo+' ago':'no calls yet','voicemail '+f.voicemail.length,'','answer or decline when it rings'])}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function kv(k,b){return '<div class="kv"><span class="k">'+k+'</span>'+b+'</div>'}
function ago(iso){var s=(Date.now()-Date.parse(iso))/1000;if(!isFinite(s))return '';if(s<60)return Math.max(1,Math.round(s))+'s ago';if(s<3600)return Math.round(s/60)+'m ago';if(s<86400)return Math.round(s/3600)+'h ago';return Math.round(s/86400)+'d ago'}
function chipClass(c){var r=shortReason(c);return r==='missed'?'missed':(r==='chasing'||r==='below bar')?'late':r==='unproven'?'unproven':''}

function record(){
 var c=st.picked||st.card
 if(!c){$('rec').innerHTML='<h2>Caller record</h2><div class="who"><span>waiting for the next call</span></div>'+
   '<div class="metrics"><div class="metric"><div class="n">'+((st.feed&&st.feed.channels)||0)+'</div><div class="l">channels read</div></div>'+
   '<div class="metric"><div class="n">'+((st.feed&&st.feed.voicemail.length)||0)+'</div><div class="l">screened out</div></div></div>';return}
 var r=c.record,avg=r.avgR,liq=r.liqAtStated
 var h='<h2>Caller record</h2><div class="who"><b>@'+esc(c.handle)+'</b><br><span>'+c.side.toUpperCase()+' '+esc(c.coin)+' posted '+ago(c.postedAt)+'</span></div>'
 h+='<div class="metrics">'
 h+='<div class="metric"><div class="n">'+r.calls+'</div><div class="l">calls graded</div></div>'
 h+='<div class="metric"><div class="n">'+pct(r.tp1Rate)+'</div><div class="l">hit TP1</div></div>'
 h+='<div class="metric"><div class="n '+(avg==null?'':avg>=0?'good':'bad')+'">'+(avg==null?'--':(avg>=0?'+':'')+avg.toFixed(2)+'R')+'</div><div class="l">avg result</div></div>'
 h+='<div class="metric"><div class="n '+(liq.of&&liq.n/liq.of>=0.4?'bad':'')+'">'+(liq.of?liq.n+'/'+liq.of:'--')+'</div><div class="l">liquidated at stated</div></div>'
 h+='</div>'
 if(!rej(c)){var o=c.order,gl=Math.abs(c.entry-o.liqPx),gs=Math.abs(c.entry-o.stop),x=gs>0?gl/gs:0
  var wS=Math.max(6,Math.min(46,gs/Math.max(gl,gs)*46)),wL=46
  h+='<div class="ruler"><div class="cap"><span>STOP '+fmt(gs)+'</span><span>LIQUIDATION '+fmt(gl)+'</span></div>'
  h+='<div class="bars"><div class="bar stop" style="width:'+wS+'%"><span>stop '+fmt(o.stop)+'</span></div>'
  h+='<div class="bar liq" style="width:'+wL+'%"><span>liq '+fmt(o.liqPx)+'</span></div></div>'
  h+='<div class="x">liquidation sits <b>'+x.toFixed(1)+'x</b> further than the stop</div></div>'}
 $('rec').innerHTML=h}

function steps(){
 var c=st.picked||st.card
 if(!c){$('steps').innerHTML='';return}
 var r=c.record,h=''
 h+='<div class="step"><div class="s">01 ENTRY</div><div class="h">'+esc(c.entryState)+'</div><div class="b">Mid <span class="v">'+fmt(c.mid)+'</span>, '+(c.distancePct>=0?'+':'')+c.distancePct.toFixed(2)+'% from the caller entry. '+(c.entryState==='TAKEABLE'?'An order now fills where the caller said.':'The move has already started, so this does not ring.')+'</div></div>'
 h+='<div class="step"><div class="s">02 SIZE</div><div class="h">'+ (rej(c)?'No order':fmt(c.order.riskUsd==null?0:c.order.riskUsd)+' USD at risk') +'</div><div class="b">'+(rej(c)?esc(c.order.reject):'Sized from your risk budget, not the caller leverage: <span class="v">'+fmt(c.order.size)+' '+esc(c.coin)+'</span> at <span class="v">'+c.order.leverage+'x</span> isolated.')+'</div></div>'
 h+='<div class="step"><div class="s">03 PROTECTION</div><div class="h">'+ (rej(c)?'Screened out':'Stop and TP1 attached') +'</div><div class="b">'+(rej(c)?'This call goes to voicemail with its reason.':'One bracket: entry, reduce-only stop and TP1. Liquidation sits at least twice the stop distance away.')+'</div></div>'
 $('steps').innerHTML=h}

function voicemail(){
 var f=st.feed,rows=f?f.voicemail:[]
 var h='<h2>Voicemail '+rows.length+'</h2><div class="rows">'
 if(!rows.length)h+='<div class="empty">Nothing screened out yet. Calls that are late, unproven or unsafe land here instead of ringing.</div>'
 rows.slice(0,8).forEach(function(c){
  h+='<div class="row" data-id="'+esc(c.id)+'"><div class="h">@'+esc(c.handle)+'</div><div class="c">'+(c.side==='long'?'LONG':'SHORT')+' '+esc(c.coin)+'</div><div><span class="chip '+chipClass(c)+'">'+esc(shortReason(c))+'</span></div><div class="c" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+esc(c.screenReason||'')+'</div><div class="t">'+ago(c.postedAt)+'</div></div>'})
 h+='</div>'
 $('vm').innerHTML=h
 ;[].forEach.call($('vm').querySelectorAll('.row'),function(r){r.onclick=function(){var id=r.getAttribute('data-id');var all=(st.feed.voicemail||[]).concat(st.feed.ringing?[st.feed.ringing]:[]);st.picked=all.filter(function(c){return c.id===id})[0]||null;draw()}})}

function explain(){
 var c=st.picked||st.card,h=''
 if(!c){h=kv('WHY','The lens rings only for a takeable call from a caller with a proven record. Everything else goes to voicemail with the reason it was refused.')}
 else{
  var r=c.record
  h+=kv('WHO IS CALLING','<b>@'+esc(c.handle)+'</b> posted a '+c.side+' on '+esc(c.coin)+'. '+(c.stopSource==='caller'?'The caller gave a stop.':'The caller gave no stop, so Caller ID set one from the average range.')+' Targets '+c.targets.map(fmt).join(', ')+'.')
  h+=kv('THEIR RECORD','<b>'+r.calls+'</b> calls graded, <b>'+r.closed+'</b> closed. TP1 hit <b>'+pct(r.tp1Rate)+'</b>, average <b>'+(r.avgR==null?'--':r.avgR.toFixed(2)+'R')+'</b> after fees. 1R is the distance to the stop.')
  if(c.statedLeverage!=null&&r.liqAtStated.of>0)h+=kv('LEVERAGE HONESTY','Following this caller at the stated <b>'+c.statedLeverage+'x</b> with no stop, <b>'+r.liqAtStated.n+' of '+r.liqAtStated.of+'</b> past calls were liquidated before reaching TP1.')
  h+=kv('WHY THIS SCREEN','<b>'+esc(c.screen)+'</b>. '+esc(c.screenReason||''))
  if(!rej(c)){var o=c.order;h+=kv('THE ORDER','Risk <b>'+fmt(o.riskPct)+'%</b> is <b>'+fmt(o.riskUsd)+' USD</b> if the stop hits. That sizes '+fmt(o.size)+' '+esc(c.coin)+' (notional '+fmt(o.notional)+' USD) at <b>'+o.leverage+'x</b> isolated. Stop '+fmt(o.stop)+', TP1 '+fmt(o.tp1)+', liquidation '+fmt(o.liqPx)+'.')}
  else h+=kv('NO ORDER','<b>'+esc(c.order.reject)+'</b>')
  if(st.result)h=kv('ORDER RESULT',st.result.status==='error'?'Not filled. The exchange said: '+esc(st.result.error):st.result.status==='filled'?'<span class="pos">Filled</span>'+(st.result.fillPx!=null?' at '+fmt(st.result.fillPx):'')+(st.result.oid!=null?', Hyperliquid order id <b>'+st.result.oid+'</b>':'')+'. Stop and TP1 placed with it.':'Resting on the book as a limit order'+(st.result.oid!=null?', id '+st.result.oid:'')+'.')+h
 }
 $('why').innerHTML=h}

function draw(){
 var f=st.feed,t
 if(st.err&&!f)t=fit(['CALLER ID','','feed unreachable',st.err])
 else if(st.result&&st.card)t=renderAnswered(st.card,st.result)
 else if(st.view==='voicemail'&&f)t=renderVoicemail(f.voicemail)
 else if(st.picked)t=renderIncoming(st.picked,st.risk)
 else if(st.card)t=renderIncoming(st.card,st.risk)
 else if(f)t=renderWaiting(f)
 else t='CALLER ID\\nconnecting...'
 $('lens').textContent=t
 var live=!!st.card&&!st.result&&st.view==='call'
 $('ans').disabled=!live||st.busy||rej(st.card)
 $('dec').disabled=!live||st.busy
 $('dis').style.display=st.result?'':'none'
 $('ans').style.display=$('dec').style.display=st.result?'none':''
 ;[].forEach.call(document.querySelectorAll('[data-r]'),function(b){b.className=(+b.dataset.r===st.risk)?'on':''})
 $('vmbtn').className=st.view==='voicemail'?'on':''
 $('vmbtn').textContent='Voicemail'+(f?' ('+f.voicemail.length+')':'')
 $('watchn').textContent=f?('watching '+f.channels+' channels · '+(f.lastCallAgo?'last call '+f.lastCallAgo+' ago':'no calls yet')):'connecting'
 record();steps();explain();voicemail()}

function getJson(u,o){return fetch(u,o).then(function(r){return r.json().then(function(b){return {ok:r.ok,status:r.status,body:b}})})}
function loadCard(){
 var id=st.feed&&st.feed.ringing&&st.feed.ringing.id
 if(!id){st.card=null;return Promise.resolve()}
 return getJson('/api/calls/'+encodeURIComponent(id)+'?riskPct='+st.risk).then(function(r){st.card=r.ok?r.body:st.feed.ringing})}
function poll(){
 if(st.result||st.busy)return
 getJson('/api/feed?riskPct='+st.risk).then(function(r){if(!r.ok)throw new Error(r.body.error||'HTTP '+r.status);st.feed=r.body;st.err='';return loadCard()}).catch(function(e){st.err=String(e.message||e)}).then(draw)}
function answer(){
 if(!st.card||st.result||st.busy||rej(st.card))return
 st.busy=true;st.picked=null;draw()
 getJson('/api/calls/'+encodeURIComponent(st.card.id)+'/answer',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({riskPct:st.risk})})
 .then(function(r){st.result=r.ok?r.body:{status:'error',error:r.body.error||'HTTP '+r.status}})
 .catch(function(e){st.result={status:'error',error:String(e.message||e)}})
 .then(function(){st.busy=false;draw()})}
function decline(){
 if(!st.card||st.result||st.busy)return
 var id=st.card.id;st.busy=true;st.picked=null;draw()
 getJson('/api/calls/'+encodeURIComponent(id)+'/decline',{method:'POST'}).then(function(){st.card=null;st.feed.ringing=null}).catch(function(){}).then(function(){st.busy=false;draw();poll()})}
function dismiss(){st.result=null;st.card=null;st.picked=null;draw();poll()}
function setRisk(r){st.risk=r;if(st.card&&!st.result)loadCard().then(draw);else draw()}
function scale(){var w=$('frame').clientWidth,s=Math.min(1,w/576);$('lens').style.transform='scale('+s+')';$('frame').style.height=Math.round(288*s)+'px'}
document.addEventListener('keydown',function(e){
 if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))return
 if(e.key==='Enter'){e.preventDefault();st.result?dismiss():answer()}
 else if(e.key==='Backspace'||e.key==='Escape'){e.preventDefault();st.result?dismiss():decline()}})
$('ans').onclick=answer;$('dec').onclick=decline;$('dis').onclick=dismiss
$('vmbtn').onclick=function(){st.view=st.view==='voicemail'?'call':'voicemail';st.picked=null;draw()}
;[].forEach.call(document.querySelectorAll('[data-r]'),function(b){b.onclick=function(){setRisk(+b.dataset.r)}})
window.addEventListener('resize',scale)
scale();draw();poll();setInterval(poll,3000)
`

export function tryPage(): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Caller ID: screen the call before you take the trade</title>
<meta name="description" content="A trade call from a Telegram channel rings on the Even G2 lens with the caller's graded record and an order sized to your risk.">
<style>${CSS}</style></head><body><div class="wrap">

<div class="status">
  <div class="brand">CALLER<b>ID</b></div>
  <div class="watch"><i></i><span id="watchn">connecting</span></div>
</div>

<h1>Before you answer, you see who is calling.</h1>
<p class="lede">This is the exact screen the Even G2 lens shows, 576 by 288 and nine lines, fed by the same live API. Every call below was posted in a public Telegram channel in the last hours and graded on Hyperliquid candles. Answer places a testnet bracket with the stop attached.</p>

<div class="stage">
  <section>
    <div class="frame" id="frame"><pre id="lens"></pre><div class="tag">G2 576x288</div></div>
    <div class="controls">
      <button id="ans" class="answer">Answer</button>
      <button id="dec" class="decline">Decline</button>
      <button id="dis" style="display:none" class="answer">Dismiss</button>
      <div class="seg">
        <span class="k">RISK</span>
        <button data-r="0.5">0.5%</button><button data-r="1" class="on">1%</button><button data-r="2">2%</button>
        <button id="vmbtn">Voicemail</button>
      </div>
    </div>
    <p class="hint">Enter answers. Backspace declines. Swipes on the lens change risk. The feed refreshes every 3 seconds.</p>
  </section>
  <aside class="record" id="rec"></aside>
</div>

<div class="ledger" id="steps"></div>

<div class="drawer"><header><span>WHY THIS CALL</span><span id="whyk">READING</span></header><div class="body" id="why"></div></div>

<div class="vm" id="vm"></div>

<footer>
  <span>Caller ID · Hyperliquid testnet · Telegram public channels</span>
  <span class="badge">TESTNET</span>
  <span><a href="https://github.com/kamalbuilds/caller-id">github.com/kamalbuilds/caller-id</a></span>
</footer>
</div><script>${JS}</script></body></html>`
}
