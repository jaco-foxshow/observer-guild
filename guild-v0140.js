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
// Fixed per-day counters, not per-person or per-event rows.
const r0148Fields=[["exorcist","exorcistClicks","驅魔人・帝獄","街機"],["booompie","booompieClicks","蚌派","街機"],["pizzaboy","pizzaboyClicks","披薩小弟","街機"],["bakifour","bakifourClicks","巴奇 × 四號","街機"],["arcadeRoom","arcadeRoomClicks","訓練室","街機"],["quest","questClicks","任務欄","公會內容"],["storyteller","storytellerClicks","說書人","公會內容"],["storyChapter","storyChapterClicks","故事章節開啟","公會內容"],["lounge","loungeClicks","交誼廳／作品牆","公會內容"],["videos","videoClicks","YouTube 影片","公會內容"],["links","linkWallClicks","連結牆","公會內容"],["music","musicClicks","點唱機","公會內容"],["counter","counterClicks","櫃檯","公會內容"],["notice","noticeClicks","公告欄","公會內容"],["messages","messageClicks","公會留言板","公會內容"],["polls","pollClicks","公會投票所","公會內容"],["training","trainingTableClicks","訓練桌","公會內容"],["tavern","tavernClicks","泡芙酒吧","外部連結"],["portal","portalClicks","時空之門","外部連結"]];
const r0148FieldByKey=new Map(r0148Fields.map(([key,field])=>[key,field]));
const r0148LastClicks=new Map();
async function r0140TrackClick(key){
 const field=r0148FieldByKey.get(key);
 if(!r127Visitor||!current||!field)return;
 const owner=current.uid,now=Date.now(),previous=r0148LastClicks.get(field);
 // Suppress rapid double taps and duplicate navigation; keep only one fixed entry per category in memory.
 if(previous?.owner===owner&&now-previous.at<1200)return;
 const stamp={owner,at:now};r0148LastClicks.set(field,stamp);
 try{
  await initCloud();if(!r127Visitor||current?.uid!==owner||cloud.auth.currentUser)return;
  const day=r0140Day(r0140Now()),{dbApi,db}=cloud;
  await dbApi.update(dbApi.ref(db,r0140StatsPath+'/'+day),{[field]:dbApi.increment(1)});
 }catch(e){if(r0148LastClicks.get(field)===stamp)r0148LastClicks.delete(field);console.warn('Visitor content stats unavailable.',e?.code||e?.message)}
}
const r0140Count=(row,k)=>Number.isSafeInteger(row?.[k])&&row[k]>=0?row[k]:0;
const r0140Num=n=>n.toLocaleString('zh-TW');
function r0140Rows(data,today,days){return Array.from({length:days},(_,i)=>{const day=today-i*r0140DayMs;return {day,row:data[String(day)]||null}})}
function r0140Draw(data,today,range){
 const rows=r0140Rows(data,today,range),now=data[String(today)]||null;
 const sum=k=>rows.reduce((s,x)=>s+r0140Count(x.row,k),0);
 const recent=Math.max(0,...r0140Rows(data,today,30).map(x=>Number.isFinite(x.row?.lastVisit)?x.row.lastVisit:0));
 const tile=(label,value)=>'<div class="r0140-tile"><small>'+label+'</small><strong>'+value+'</strong></div>';
 const val=(row,k)=>row?r0140Num(r0140Count(row,k)):'—';
 const groups=['街機','公會內容','外部連結'];
 const areaRows=groups.map(group=>'<div class="r0148-group">'+group+'</div>'+r0148Fields.filter(x=>x[3]===group).map(([,field,label])=>'<div class="r0148-stat-row"><span>'+label+'</span><strong>'+r0140Num(r0140Count(now,field))+'</strong><span>'+r0140Num(sum(field))+'</span></div>').join('')).join('');
 const dayRows=rows.map(({day,row})=>{
  const total=r0148Fields.reduce((s,[,field])=>s+r0140Count(row,field),0);
  const daily=row?r0148Fields.filter(([,field])=>r0140Count(row,field)>0).map(([,field,label])=>'<div class="r0148-detail"><span>'+label+'</span><b>'+r0140Num(r0140Count(row,field))+'</b></div>').join(''):'';
  return '<details class="r0148-day"><summary><span>'+r0140Date(day).slice(5)+'</span><span>'+val(row,'browsers')+'</span><span>'+val(row,'visits')+'</span><span>'+ (row?r0140Num(total):'—')+'</span></summary><div class="r0148-day-inner">'+(daily||'<p class="muted">沒有內容點擊紀錄</p>')+'</div></details>';
 }).join('');
 return '<p class="muted">台灣時間 '+r0140Date(today)+'｜僅主觀察者可查閱</p><div class="r0140-grid">'+
 tile('今日訪客（瀏覽器估算）',r0140Num(r0140Count(now,'browsers')))+tile('今日造訪次數',r0140Num(r0140Count(now,'visits')))+
 '</div><p>最近一次造訪：<strong>'+(recent?r0140Time(recent):'尚無紀錄')+'</strong></p><div class="r0140-controls"><strong>統計範圍</strong><button type="button" data-range="7" aria-pressed="'+(range===7)+'">7 天</button><button type="button" data-range="30" aria-pressed="'+(range===30)+'">30 天</button></div>'+
 '<h3>訪客參觀次數</h3><div class="r0148-stats"><div class="r0148-stat-row r0140-head"><span>內容／區域</span><span>今日</span><span>近 '+range+' 天</span></div>'+areaRows+'</div>'+
 '<h3>每日紀錄</h3><p class="muted">累計造訪 '+r0140Num(sum('visits'))+' 次；點日期查看各項明細。</p><div class="r0148-day-head r0140-head"><span>日期</span><span>訪客</span><span>造訪</span><span>內容點擊</span></div>'+dayRows+
 '<p class="muted r0140-note">僅計訪客模式中的參觀操作；同類快速重複點擊會略過，不代表不同人數、實際遊玩、讀完故事或離站後的行為。新版項目上線前未記錄；今日以前的紀錄可手動清除。</p>';
}
let r0140ReadToken=0,r0140Range=7;
async function r0140OpenStats(){
 if(!r0140Allowed())return;
 const owner=current.uid,token=++r0140ReadToken;
 open('檔案室・訪客統計','<div class="r0140-controls"><button id="r0140-back">返回活動紀錄</button><button id="r0140-refresh">重新整理</button><button id="r0148-delete" disabled>清除今日以前紀錄</button></div><div id="r0140-body"><p>讀取匿名統計…</p></div>');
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
  const clear=$('r0148-delete');clear.disabled=false;
  clear.onclick=async()=>{
   if(!active()||clear.disabled||!confirm('確定永久清除台灣時間今天以前的所有訪客統計？今天的資料、公會與排行榜不會刪除。'))return;
   clear.disabled=true;$('r0140-refresh').disabled=true;
   let deleted=0;
   try{
    // One-time bounded pages; server rules independently reject deleting today's row.
    while(active()&&cloud.auth.currentUser?.uid===owner){
     const old=dbApi.query(dbApi.ref(db,r0140StatsPath),dbApi.orderByKey(),dbApi.endAt(String(today-1)),dbApi.limitToFirst(100));
     const page=await dbApi.get(old);if(!active()||cloud.auth.currentUser?.uid!==owner)return;
     const keys=Object.keys(page.val()||{}).filter(k=>/^\d{13}$/.test(k)&&Number(k)<today);
     if(!keys.length)break;
     await dbApi.update(dbApi.ref(db,r0140StatsPath),Object.fromEntries(keys.map(k=>[k,null])));
     deleted+=keys.length;
     if(keys.length<100)break;
    }
    if(active()){alert('已清除 '+deleted+' 天的舊訪客紀錄，今日資料保留。');r0140OpenStats()}
   }catch(e){if(active()){alert('清除未完全成功，已清除 '+deleted+' 天。'+(e?.code||e?.message||'連線失敗'));r0140OpenStats()}}
  };
  const draw=()=>{if(!active())return;body.innerHTML=r0140Draw(data,today,r0140Range);for(const b of body.querySelectorAll('[data-range]'))b.onclick=()=>{r0140Range=Number(b.dataset.range)===30?30:7;draw()}};
  draw();
 }catch(e){if(active())body.textContent='訪客統計暫時無法讀取：'+(e?.code||e?.message||'連線失敗')+'。原有公會功能不受影響。'}
}
const r0140Style=document.createElement('style');
r0140Style.textContent='.r0140-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.r0140-tile{padding:11px;border:1px solid #8d7549;border-radius:7px;background:#192334}.r0140-tile small{display:block;color:#d4c5a4;font-size:12px}.r0140-tile strong{display:block;color:#f5d68e;font-size:24px;margin-top:3px;font-variant-numeric:tabular-nums}.r0140-controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.r0140-controls [aria-pressed="true"]{background:#655033;border-color:#e8bf75}.r0140-table{display:grid;gap:4px;margin-top:10px}.r0140-row{display:grid;grid-template-columns:minmax(44px,.9fr) minmax(36px,.7fr) minmax(80px,1.6fr) minmax(34px,.7fr) minmax(34px,.7fr);gap:6px;align-items:center;font-variant-numeric:tabular-nums;font-size:12px;padding:5px;border-bottom:1px solid #fff1}.r0140-row>span:not(:first-child){text-align:right}.r0140-head{color:#dac391;font-weight:bold;font-size:11px}.r0140-barcell{position:relative;overflow:hidden;min-height:21px;display:block}.r0140-barcell i{position:absolute;left:0;top:4px;height:13px;border-radius:3px;background:#8d754966}.r0140-barcell b{position:relative;z-index:1;padding-right:3px}.r0140-note{font-size:12px;line-height:1.5;margin-top:12px}';
r0140Style.textContent+='.r0148-stats{border:1px solid #665b44;border-radius:7px;overflow:hidden}.r0148-stat-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(48px,.38fr) minmax(60px,.45fr);gap:8px;padding:7px 10px;align-items:center;border-bottom:1px solid #ffffff10;font-size:13px;font-variant-numeric:tabular-nums}.r0148-stat-row>:not(:first-child){text-align:right}.r0148-stat-row strong{color:#f5d68e}.r0148-group{padding:5px 10px;background:#3c3940;color:#e7cc9a;font-size:12px;font-weight:bold}.r0148-day-head,.r0148-day summary{display:grid;grid-template-columns:minmax(60px,1fr) repeat(3,minmax(48px,.7fr));gap:6px;text-align:right;padding:7px 9px;font-size:12px;font-variant-numeric:tabular-nums}.r0148-day-head>:first-child,.r0148-day summary>:first-child{text-align:left}.r0148-day summary>:first-child:before{content:"▸ ";color:#d2b680}.r0148-day[open] summary>:first-child:before{content:"▾ "}.r0148-day{border-bottom:1px solid #ffffff15}.r0148-day-inner{padding:5px 12px;background:#192334}.r0148-detail{display:flex;justify-content:space-between;padding:3px 0;font-size:12px}#r0148-delete{border-color:#a66b63;color:#f1b4ab}';
document.head.append(r0140Style);
const r0140ArchiveOriginal=archiveRoom;
archiveRoom=function(){const result=r0140ArchiveOriginal();if(r0140Allowed()&&$('archiveList')&&!$('r0140-open')){const b=document.createElement('button');b.id='r0140-open';b.textContent='訪客統計';b.onclick=r0140OpenStats;$('archiveList').before(b)}return result};


/* V0.14.5: only user movement / foreground visibility activates scoped feeds. */
const r145OriginalPlace=place;
place=function(){const result=r145OriginalPlace();window.r0145RankSync?.();c128ReminderStart();return result};
const r145OriginalOpen=open;
open=function(...args){const result=r145OriginalOpen(...args);c128ReminderStart();return result};


// V0.14.8 public content navigation and last world destination.
// No listener on private areas, account or role changes.
const r0148Wrap=(fn,key)=>function(...args){r0140TrackClick(key);return fn.apply(this,args)};
board=r0148Wrap(board,'quest');
notifications=r0148Wrap(notifications,'counter');
c128Messages=r0148Wrap(c128Messages,'messages');
c128Polls=r0148Wrap(c128Polls,'polls');
r127OpenPlayer=r0148Wrap(r127OpenPlayer,'music');
const r0148ResourcesOpen=v12Open;
v12Open=function(region='lounge',tab='showcase',loaded=false){
 if(!loaded){const key=region==='lounge'?({showcase:'lounge',igposts:'lounge',videos:'videos',links:'links',music:'music'}[tab]):region==='training'?'training':null;
 if(key)r0140TrackClick(key)}
 return r0148ResourcesOpen.apply(this,arguments)
};
// Calendar month redraws are not new entrance clicks.
scene.querySelector('[data-dest="notice"]')?.addEventListener('click',()=>r0140TrackClick('notice'));
const r0148Tavern=Array.from(document.querySelectorAll('#world .world-card')).find(a=>a.tagName==='A'&&a.getAttribute('href')==='https://pufftavern.com/');
r0148Tavern?.addEventListener('click',()=>r0140TrackClick('tavern'));
// The mine and tavern were reordered previously; use the real final card, not the original index of the tavern.
{
 const cards=document.querySelectorAll('#world .world-card'),last=cards[cards.length-1];
 if(last&&last.tagName==='BUTTON'&&last.disabled&&last.querySelector('img')?.alt==='機密'){
  const portal=document.createElement('a');portal.className=last.className;portal.href='https://linktr.ee/60million';portal.target='_blank';portal.rel='noopener noreferrer';portal.title='時空之門｜另開網站';portal.setAttribute('aria-label','時空之門（另開網站）');
  portal.append(...last.childNodes);portal.querySelector('img').alt='時空之門';const sign=document.createElement('span');sign.className='puff-tavern-sign';sign.textContent='時空之門';portal.append(sign);portal.addEventListener('click',()=>r0140TrackClick('portal'));last.replaceWith(portal);
 }
}
