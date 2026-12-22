// V0.14.0 Visitor statistics. Anonymous, bounded daily aggregate counters only.
// No guest accounts, names, device identifiers, or individual event records are created.
const r0140StatsPath='guildVisitorV01/days',r0140DayMs=86400000,r0140Tz=28800000;
const r0140Day=(time=Date.now())=>Math.floor((time+r0140Tz)/r0140DayMs)*r0140DayMs-r0140Tz;
const r0140Now=()=>Date.now()+(Number.isFinite(liveServerOffset)?liveServerOffset:0);
const r0140Date=day=>new Date(Number(day)+r0140Tz).toISOString().slice(0,10);
const r0140Time=t=>new Intl.DateTimeFormat('zh-TW',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(t);
const r0140Allowed=()=>!!current&&v11Main()&&!r127Visitor&&!v11Revoked[current.uid];
const r0140DayMarker='og-visitor-day-v1';
let r0140MemoryDay=null,r0140MarkerSeq=0;
// Only local date marker; no personal or device ID is transmitted. Mark before the write
// to avoid repeat counts in normal multi-tab use; clear our own failed marker for retry.
function r0140ClaimBrowser(day){
 if(r0140MemoryDay===day)return null;
 let token=String(day)+'|'+Date.now()+'|'+(++r0140MarkerSeq)+'|'+Math.random().toString(36).slice(2);
 try{
  if((localStorage.getItem(r0140DayMarker)||'').split('|')[0]===String(day)){r0140MemoryDay=day;return null}
  localStorage.setItem(r0140DayMarker,token);
 }catch(_){}
 r0140MemoryDay=day;
 return ()=>{if(r0140MemoryDay===day)r0140MemoryDay=null;try{if(localStorage.getItem(r0140DayMarker)===token)localStorage.removeItem(r0140DayMarker)}catch(_){}};
}
async function r0140TrackVisit(){
 if(!r127Visitor||!current)return;
 let undo=null;
 try{
  await initCloud();if(cloud.auth.currentUser)return;
  const day=r0140Day(r0140Now()),{dbApi,db}=cloud;
  // Web Locks serializes same-origin daily browser claims where supported.
  const claim=()=>r0140ClaimBrowser(day);
  undo=typeof navigator!=='undefined'&&navigator.locks?await navigator.locks.request('og-visitor-day-v1',claim):claim();
  const change={visits:dbApi.increment(1),lastVisit:dbApi.serverTimestamp()};
  if(undo)change.browsers=dbApi.increment(1);
  await dbApi.update(dbApi.ref(db,r0140StatsPath+'/'+day),change);
 }catch(e){undo?.();console.warn('Visitor stats unavailable; normal guild operation retained.',e?.code||e?.message)}
}
async function r0140TrackClick(game){
 if(!r127Visitor||!current||!['exorcist','booompie'].includes(game))return;
 try{
  await initCloud();if(cloud.auth.currentUser)return;
  const day=r0140Day(r0140Now()),{dbApi,db}=cloud;
  const field=game==='exorcist'?'exorcistClicks':'booompieClicks';
  await dbApi.update(dbApi.ref(db,r0140StatsPath+'/'+day),{[field]:dbApi.increment(1)});
 }catch(e){console.warn('Visitor arcade stats unavailable.',e?.code||e?.message)}
}
const r0140Count=(row,k)=>Number.isSafeInteger(row?.[k])&&row[k]>=0?row[k]:0;
const r0140Num=n=>n.toLocaleString('zh-TW');
function r0140Rows(data,today,days){return Array.from({length:days},(_,i)=>{const day=today-i*r0140DayMs;return {day,row:data[String(day)]||null}})}
function r0140Draw(data,today,range){
 const rows=r0140Rows(data,today,range),now=data[String(today)]||null;
 const sum=k=>rows.reduce((s,x)=>s+r0140Count(x.row,k),0);
 const recent=Math.max(0,...r0140Rows(data,today,30).map(x=>Number.isFinite(x.row?.lastVisit)?x.row.lastVisit:0));
 const max=Math.max(1,...rows.map(x=>r0140Count(x.row,'visits')));
 const tile=(label,value)=>'<div class="r0140-tile"><small>'+label+'</small><strong>'+value+'</strong></div>';
 const val=(row,k)=>row?r0140Num(r0140Count(row,k)):'—';
 const dayRows=rows.map(({day,row})=>{
  const visits=r0140Count(row,'visits');
  return '<div class="r0140-row"><span>'+r0140Date(day).slice(5)+'</span><span>'+val(row,'browsers')+'</span><span class="r0140-barcell"><i style="width:'+(visits/max*100)+'%"></i><b>'+val(row,'visits')+'</b></span><span>'+val(row,'exorcistClicks')+'</span><span>'+val(row,'booompieClicks')+'</span></div>';
 }).join('');
 return '<p class="muted">台灣時間 '+r0140Date(today)+'｜僅主觀察者可查閱</p><div class="r0140-grid">'+
 tile('今日訪客（瀏覽器估算）',val(now,'browsers'))+tile('今日造訪次數',val(now,'visits'))+tile('今日驅魔人點擊',val(now,'exorcistClicks'))+tile('今日蚌派點擊',val(now,'booompieClicks'))+
 '</div><p>最近一次造訪：<strong>'+(recent?r0140Time(recent):'尚無紀錄')+'</strong></p><div class="r0140-controls"><strong>最近 '+range+' 天</strong><button type="button" data-range="7" '+(range===7?'aria-pressed="true"':'aria-pressed="false"')+'>7 天</button><button type="button" data-range="30" '+(range===30?'aria-pressed="true"':'aria-pressed="false"')+'>30 天</button></div>'+
 '<p class="muted">累計造訪 '+r0140Num(sum('visits'))+' 次　｜　驅魔人 '+r0140Num(sum('exorcistClicks'))+' 次　｜　蚌派 '+r0140Num(sum('booompieClicks'))+' 次</p>'+
 '<div class="r0140-table"><div class="r0140-row r0140-head"><span>日期</span><span>訪客</span><span>造訪</span><span>帝獄</span><span>蚌派</span></div>'+dayRows+'</div>'+
 '<p class="muted r0140-note">訪客＝當天使用訪客模式的瀏覽器估算；同一瀏覽器當日通常只計一次，重新進入訪客模式則增加造訪次數。街機計基地內訪客點擊，不代表成功遊玩或登錄成績。— 表示無紀錄；上線前資料無法追溯。</p>';
}
let r0140ReadToken=0,r0140Range=7;
async function r0140OpenStats(){
 if(!r0140Allowed())return;
 const owner=current.uid,token=++r0140ReadToken;
 open('檔案室・訪客統計','<div class="r0140-controls"><button id="r0140-back">返回活動紀錄</button><button id="r0140-refresh">重新整理</button></div><div id="r0140-body"><p>讀取匿名統計…</p></div>');
 $('r0140-back').onclick=()=>{r0140ReadToken++;archiveRoom()};
 $('r0140-refresh').onclick=r0140OpenStats;
 const body=$('r0140-body');
 const active=()=>token===r0140ReadToken&&r0140Allowed()&&current.uid===owner&&$('r0140-body')===body&&$('modal').open;
 try{
  await initCloud();if(!active())return;
  if(cloud.auth.currentUser?.uid!==owner)throw Error('登入身分未同步，請重新登入。');
  const {dbApi,db}=cloud,today=r0140Day(r0140Now());
  const query=dbApi.query(dbApi.ref(db,r0140StatsPath),dbApi.orderByKey(),dbApi.startAt(String(today-29*r0140DayMs)),dbApi.endAt(String(today)));
  const snap=await dbApi.get(query);if(!active())return;
  const data=snap.val()||{};
  const draw=()=>{if(!active())return;body.innerHTML=r0140Draw(data,today,r0140Range);for(const b of body.querySelectorAll('[data-range]'))b.onclick=()=>{r0140Range=Number(b.dataset.range)===30?30:7;draw()}};
  draw();
 }catch(e){if(active())body.textContent='訪客統計暫時無法讀取：'+(e?.code||e?.message||'連線失敗')+'。原有公會功能不受影響。'}
}
const r0140Style=document.createElement('style');
r0140Style.textContent='.r0140-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.r0140-tile{padding:11px;border:1px solid #8d7549;border-radius:7px;background:#192334}.r0140-tile small{display:block;color:#d4c5a4;font-size:12px}.r0140-tile strong{display:block;color:#f5d68e;font-size:24px;margin-top:3px;font-variant-numeric:tabular-nums}.r0140-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.r0140-controls [aria-pressed="true"]{background:#655033;border-color:#e8bf75}.r0140-table{display:grid;gap:4px;margin-top:10px}.r0140-row{display:grid;grid-template-columns:minmax(44px,.9fr) minmax(36px,.7fr) minmax(80px,1.6fr) minmax(34px,.7fr) minmax(34px,.7fr);gap:6px;align-items:center;font-variant-numeric:tabular-nums;font-size:12px;padding:5px;border-bottom:1px solid #fff1}.r0140-row>span:not(:first-child){text-align:right}.r0140-head{color:#dac391;font-weight:bold;font-size:11px}.r0140-barcell{position:relative;overflow:hidden;min-height:21px;display:block}.r0140-barcell i{position:absolute;left:0;top:4px;height:13px;border-radius:3px;background:#8d754966}.r0140-barcell b{position:relative;z-index:1;padding-right:3px}.r0140-note{font-size:12px;line-height:1.5;margin-top:12px}';
document.head.append(r0140Style);
const r0140ArchiveOriginal=archiveRoom;
archiveRoom=function(){const result=r0140ArchiveOriginal();if(r0140Allowed()&&$('archiveList')&&!$('r0140-open')){const b=document.createElement('button');b.id='r0140-open';b.textContent='訪客統計';b.onclick=r0140OpenStats;$('archiveList').before(b)}return result};


/* V0.14.5: only user movement / foreground visibility activates scoped feeds. */
const r145OriginalPlace=place;
place=function(){const result=r145OriginalPlace();window.r0145RankSync?.();c128ReminderStart();return result};
const r145OriginalOpen=open;
open=function(...args){const result=r145OriginalOpen(...args);c128ReminderStart();return result};
