
/* V0.11.1 collaboration layer. V08 remains a read-only migration source for tasks/stock. */
let v11Active=false,v11Index={},v11Rows={},v11Aliases={},v11Revoked={},v11Access={},v11Stock={},v11Subs=[],v11Generation=0,v11LegacyTasks=[],v11LegacyStock=[];
const v11Main=()=>current?.uid===defaults[0].uid;
const v11Ref=p=>cloud.dbApi.ref(cloud.db,p);
const v11Get=async p=>(await cloud.dbApi.get(v11Ref(p))).val();
const v11Set=(p,v)=>cloud.dbApi.set(v11Ref(p),v);
const v11Update=(v)=>cloud.dbApi.update(v11Ref('guildV11'),v);
const v11Numbered=()=>!!current&&!!directoryCodes[current.uid]&&!v11Revoked[current.uid];
const v11CanCreate=()=>v11Active&&!!current&&(admin()||v11Numbered());
const v11CanEdit=t=>!!t&&v11CanCreate()&&(admin()||!!t.acl?.[current.uid]);
const v11CanStock=()=>v11Active&&!!current&&(admin()||(!v11Revoked[current.uid]&&['read','edit'].includes(v11Access[current.uid])));
const v11EditStock=()=>v11CanStock()&&(admin()||v11Access[current.uid]==='edit');
const v11Error=e=>{console.error(e);alert('操作失敗：'+(e.code||e.message));};
const v11Stop=()=>{v11Generation++;v11Subs.forEach(f=>f());v11Subs=[];v11Active=false;v11Index={};v11Rows={};v11Aliases={};v11Revoked={};v11Access={};v11Stock={};};
const v11Watch=(p,fn,fail=console.error)=>v11Subs.push(cloud.dbApi.onValue(v11Ref(p),ss=>fn(ss.val()||{}),fail));
function v11Directory(){for(const p of people){if(v11Aliases[p.uid])p.name=v11Aliases[p.uid];}people=people.filter(p=>!v11Revoked[p.uid]);if(current){if(v11Revoked[current.uid]){v11Stop();disconnectCloud().then(()=>{render();login();alert('此角色已撤銷。')});return;}const p=people.find(p=>p.uid===current.uid);if(p){current=p;me={...p};}}}
function v11SyncTasks(){if(!v11Active||!current)return;tasks=Object.entries(v11Index).filter(([id])=>/^\d+$/.test(id)).map(([id,s])=>{const r=v11Rows[id];if(!r)return {id:Number(id),title:'',body:'',codes:'',start:'',end:'',steps:[],notes:'',closed:false,publicPct:Number(s.progress)||0};const codes=Object.keys(r.acl||{}).map(u=>directoryCodes[u]||'').filter(Boolean).join(',');return {...r,id:Number(id),codes,steps:Object.values(r.steps||{}),secret:'',publicPct:undefined};});render();}
let v11RowStops=[];
function v11RefreshRows(){v11RowStops.forEach(f=>f());v11RowStops=[];v11Rows={};if(!current||!v11Active)return;const gen=++v11Generation;for(const [id,s] of Object.entries(v11Index)){if(!/^\d+$/.test(id)||(!admin()&&!v11Numbered()))continue;v11RowStops.push(cloud.dbApi.onValue(v11Ref('guildV11/tasks/'+id),ss=>{if(gen!==v11Generation)return;if(ss.exists())v11Rows[id]=ss.val();else delete v11Rows[id];v11SyncTasks();},()=>{if(gen!==v11Generation)return;delete v11Rows[id];v11SyncTasks();}));}v11SyncTasks();}
function v11TaskData(t,acl){return {title:String(t.title||''),body:String(t.body||''),start:String(t.start||''),end:String(t.end||''),steps:t.steps||[],notes:String(t.notes||''),closed:!!t.closed,acl:acl||{},progress:pct({...t,publicPct:undefined})};}
function v11Acl(codes){const out={};for(const c of String(codes||'').split(/[,， ]+/).filter(Boolean)){const p=people.find(p=>p.code===c);if(!p||v11Revoked[p.uid])throw Error('無效編號 '+c);out[p.uid]=true;}return out;}
async function v11Migrate(){if(!admin())return;const {dbApi}=cloud;const old=await v11Get('guildV08');const ts=JSON.parse(old?.tasks||'[]'),st=JSON.parse(old?.stock7||'[]');const initial={ready:true,tasks:{},index:{},secrets:{},stock:{}};for(const t of ts){const acl={};for(const c of String(t.codes||'').split(/[,， ]+/).filter(Boolean)){const match=Object.keys(directoryCodes).filter(u=>directoryCodes[u]===c);if(match.length===1&&!v11Revoked[match[0]])acl[match[0]]=true;}const d=v11TaskData(t,acl);initial.tasks[t.id]=d;initial.index[t.id]={progress:d.progress};if(t.secret)initial.secrets[t.id]=String(t.secret);}for(let i=0;i<16;i++)initial.stock[i]=String(st[i]||'');await dbApi.runTransaction(v11Ref('guildV11'),v=>v?.ready?undefined:{...v,...initial},{applyLocally:false});}
const v11OrigMerge=mergeDirectory;
mergeDirectory=function(){v11OrigMerge();if(v11Active){v11Directory();v11RefreshRows();}};
const v11OrigApply=applyField;
applyField=function(k,v){if(v11Active&&k==='tasks'){v11LegacyTasks=v;return;}if(v11Active&&k==='stock7'){v11LegacyStock=v;return;}v11OrigApply(k,v);};
const v11OrigViews=applyViews;
applyViews=function(){if(!v11Active)return v11OrigViews();if(!admin())events=me.code?calendarText:calendarFlags;v11SyncTasks();};
const v11OrigPublish=publishViews;
publishViews=async function(){if(!v11Active)return v11OrigPublish();if(!admin()||!current)return;const data=await v11Get('guildV08'),es=JSON.parse(data?.events||'{}'),flags={},announcements={};for(const [k,v] of Object.entries(es))if(v){flags[k]=true;announcements[k]=v;}await cloud.dbApi.update(v11Ref('guildV09'),{announcementFlags:flags,announcements});};
const v11OrigCloudSave=cloudSave;
cloudSave=function(full,value){if(v11Active&&['tasks','stock7'].includes(full.slice(key.length)))return;return v11OrigCloudSave(full,value);};
const v11OrigShared=connectShared;
connectShared=async function(){try{await v11OrigShared();}catch(e){console.error('舊版同步失敗',e);}if(!current)return;if(!admin()){const machineUid=current.uid;document.querySelectorAll('.machine').forEach(b=>{b.querySelector('small').textContent='同步中';b.classList.remove('active');});v11Watch('guildV08/machines',raw=>{if(current?.uid!==machineUid)return;try{const m=typeof raw==='string'?JSON.parse(raw):raw;if(!Array.isArray(m)||m.length!==4||m.some(x=>typeof x!=='boolean'))throw Error('機器資料格式錯誤');machines=m;machineUpdates.forEach(fn=>fn());}catch(e){console.error(e);document.querySelectorAll('.machine small').forEach(b=>b.textContent='狀態未知');}},e=>{console.error(e);document.querySelectorAll('.machine small').forEach(b=>b.textContent='尚未授權');});}try{let ready=await v11Get('guildV11/ready');if(!ready&&admin()){await v11Migrate();ready=await v11Get('guildV11/ready');}if(!ready){cloudStatus('V0.11.1 尚未初始化，請觀察者登入');return;}if(admin()){const idx=await v11Get('guildV11/index')||{},patch={};for(const [id,r] of Object.entries(idx))if(r.acl)patch['index/'+id+'/acl']=null;if(Object.keys(patch).length)await v11Update(patch);}v11Active=true;v11Watch('guildV11/aliases',x=>{v11Aliases=x;v11Directory();render();});v11Watch('guildV11/revoked',x=>{v11Revoked=x;v11Directory();v11RefreshRows();});if(admin())v11Watch('guildV11/access',x=>{v11Access=x;v11RefreshStock();});else{const u=current.uid;v11Watch('guildV11/access/'+u,x=>{v11Access={[u]:typeof x==='string'?x:'none'};v11RefreshStock();});}v11Watch('guildV11/index',x=>{v11Index=x;v11RefreshRows();});cloudStatus('V0.11.2 雲端已連線');}catch(e){console.error(e);cloudStatus('V0.11.1 協作權限未啟用：'+(e.code||e.message));}};
const v11OrigDisconnect=disconnectCloud;
disconnectCloud=async function(){v11RowStops.forEach(f=>f());v11RowStops=[];v11StockStop?.();v11StockStop=null;v11Stop();return v11OrigDisconnect();};
let v11StockStop=null;
function v11RefreshStock(){v11StockStop?.();v11StockStop=null;v11Stock={};v11StockLoaded=false;if(v11CanStock())v11StockStop=cloud.dbApi.onValue(v11Ref('guildV11/stock'),ss=>{v11Stock=ss.val()||{};v11StockLoaded=true;},e=>{v11StockLoaded=false;console.error(e);});}
const v11OrigBoard=board,v11OrigDetail=detail,v11OrigEdit=editTask,v11OrigStore=storeTask,v11OrigDelete=deleteTask,v11OrigToggle=toggleStep,v11OrigNotes=saveNotes;
board=function(){if(!v11Active){if(current&&!admin()&&me.code)return open('公會任務欄','<p>協作權限尚未啟用，請聯絡觀察者確認 Firebase 規則。</p><button onclick="v11OrigBoard()">查看原有任務</button>');return v11OrigBoard();}if(!current)return login();open('公會任務欄',`<div class="row">${v11CanCreate()?'<button onclick="editTask()">＋ 新增任務</button>':''}${admin()?'<button onclick="gantt()">甘特圖</button>':''}</div><div class="cards">${tasks.map(t=>`<div class="task" onclick="detail(${t.id})"><small>QUEST ${t.id}</small><h3>${v11Rows[t.id]?esc(t.title):'ᚱᚨᛗᚷᛟᚾ'}</h3>${v11Rows[t.id]?'<p>'+esc(t.codes||'未指派')+' · '+esc(t.end)+'</p>':''}<progress max="100" value="${pct(t)}"></progress>${pct(t)}%</div>`).join('')}</div>`);};
detail=async function(id){if(!v11Active)return v11OrigDetail(id);const t=tasks.find(t=>t.id===id);if(!t)return board();if(!v11Rows[id])return open('封印卷宗',`<progress max="100" value="${pct(t)}"></progress>${pct(t)}%<p><button onclick="board()">返回</button></p>`);const edit=v11CanEdit(t);let secret='';if(admin())try{secret=await v11Get('guildV11/secrets/'+id)||'';}catch(e){return v11Error(e);}open(esc(t.title),`<p>${esc(t.body)}</p><p>${esc(t.codes)} ｜ ${esc(t.start)} ～ ${esc(t.end)}</p><progress max="100" value="${pct(t)}"></progress>${pct(t)}%<h3>進度表</h3>${t.steps.map((s,i)=>`<label><input type="checkbox" ${s.done?'checked':''} ${edit?'':'disabled'} onchange="toggleStep(${id},${i},this.checked)">${esc(s.t)}</label>`).join('')}<label>專案備註</label><textarea id="notes" ${edit?'':'readonly'}>${esc(t.notes)}</textarea>${admin()?'<label>觀察者機密備註</label><textarea id="secret">'+esc(secret)+'</textarea>':''}<p>${edit?'<button onclick="saveNotes('+id+')">保存備註</button> <button onclick="editTask('+id+')">編輯任務</button>':''} <button onclick="board()">返回</button></p>`);};
editTask=function(id){if(!v11Active)return v11OrigEdit(id);const t=tasks.find(t=>t.id===id);if(id?!v11CanEdit(t):!v11CanCreate())return;const a=t||{title:'',body:'',codes:me.code||'',start:'',end:'',steps:[],closed:false};open('編輯任務',`<label>名稱</label><input id="tt" value="${esc(a.title)}"><label>內容</label><textarea id="tb">${esc(a.body)}</textarea><label>指派編號</label><input id="tc" value="${esc(a.codes)}" ${admin()?'':'readonly'}>${admin()?'<p class="muted">'+people.filter(p=>p.code).map(p=>esc(p.code+' '+p.name)).join(' / ')+'</p>':''}<label>開始／截止</label><input type="date" id="ts" value="${esc(a.start)}"> <input type="date" id="te" value="${esc(a.end)}"><label>進度項目（每行一項）</label><textarea id="tp">${esc(a.steps.map(s=>s.t).join('\n'))}</textarea><label><input type="checkbox" id="closed" ${a.closed?'checked':''}>已結案</label><p><button onclick="storeTask(${id||0})">保存</button> ${id&&admin()?'<button onclick="deleteTask('+id+')">刪除</button>':''} <button onclick="board()">取消</button></p>`);};
async function v11WriteTask(id,t,acl,secret){const d=v11TaskData(t,acl),changes={};if(admin()||!v11Rows[id]){changes['tasks/'+id]=d;changes['index/'+id]={progress:d.progress,revision:Date.now()};}else{for(const k of ['title','body','start','end','steps','notes','closed','progress'])changes['tasks/'+id+'/'+k]=d[k];changes['index/'+id+'/progress']=d.progress;}if(secret!==undefined)changes['secrets/'+id]=secret;await v11Update(changes);}
storeTask=async function(id){if(!v11Active)return v11OrigStore(id);const old=tasks.find(t=>t.id===id);if(id?!v11CanEdit(old):!v11CanCreate())return;try{const title=$('tt').value.trim(),start=$('ts').value,end=$('te').value;if(!title||!start||!end||end<start)throw Error('請確認名稱及日期');const acl=admin()?v11Acl($('tc').value):old?.acl||{[current.uid]:true};const t={title,body:$('tb').value,start,end,steps:$('tp').value.split('\n').filter(Boolean).map(x=>({t:x,done:old?.steps.find(s=>s.t===x)?.done||false})),notes:old?.notes||'',closed:$('closed').checked};const newId=id||Date.now()*1000+Math.floor(Math.random()*1000);await v11WriteTask(newId,t,acl);record((id?'修改':'新增')+'任務：'+title,true);board();}catch(e){v11Error(e);}};
toggleStep=async function(id,i,v){if(!v11Active)return v11OrigToggle(id,i,v);const t=tasks.find(t=>t.id===id);if(!v11CanEdit(t)||!t.steps[i])return;try{const next=clone(t);next.steps[i].done=v;await v11WriteTask(id,next,t.acl);record('修改任務進度：'+t.title,true);detail(id);}catch(e){v11Error(e);}};
saveNotes=async function(id){if(!v11Active)return v11OrigNotes(id);const t=tasks.find(t=>t.id===id);if(!v11CanEdit(t))return;try{await v11WriteTask(id,{...t,notes:$('notes').value},t.acl,admin()?$('secret').value:undefined);record('修改任務備註：'+t.title,true);detail(id);}catch(e){v11Error(e);}};
deleteTask=async function(id){if(!v11Active)return v11OrigDelete(id);if(!admin()||!confirm('刪除任務？'))return;try{await v11Update({['tasks/'+id]:null,['index/'+id]:null,['secrets/'+id]:null});board();}catch(e){v11Error(e);}};
let v11StockLoaded=false;
const v11OrigWarehouse=warehouse,v11OrigSaveStock=saveStock;
warehouse=function(){if(!v11Active){if(!admin())return open('倉庫','<p>協作權限尚未啟用，請聯絡觀察者。</p>');return v11OrigWarehouse();}if(!v11CanStock())return open('倉庫','<p>尚未取得庫存許可。</p>');if(!v11StockLoaded)return open('倉庫','<p>庫存同步中，請重新開啟倉庫。</p>');const edit=v11EditStock();open('倉庫・庫存紀錄',`<p>兩排八格｜${edit?'可編輯':'僅閱讀'}</p><div class="warehouse-scroll"><div class="warehouse-grid">${Array.from({length:16},(_,i)=>`<label>第 ${i+1} 格<textarea id="stock${i}" ${edit?'':'readonly'}>${esc(v11Stock[i]||'')}</textarea></label>`).join('')}</div></div><p>${edit?'<button onclick="saveStock()">儲存庫存</button>':''}</p>`);};
saveStock=async function(){if(!v11Active)return v11OrigSaveStock();if(!v11EditStock()||!v11StockLoaded)return;try{const changes={};for(let i=0;i<16;i++){const x=$('stock'+i).value;if(x!==(v11Stock[i]||''))changes['stock/'+i]=x;}if(Object.keys(changes).length){await v11Update(changes);record('修改倉庫庫存',true);}warehouse();}catch(e){v11Error(e);}};
const v11OrigMembers=members;
const v11OrigGrant=grant;
grant=function(id){if(!admin())return;return v11OrigGrant(id);};
members=function(){if(!v11Active){v11OrigMembers();if(admin())$('modal').insertAdjacentHTML('beforeend','<p class="muted">倉庫授權須先啟用 V0.11.1 Firebase 協作規則。</p>');return;}if(!admin())return;open('公會名冊',people.map(p=>`<p>${esc(p.name)} ${defaults.some(d=>d.uid===p.uid)?'★ 觀察者':esc(p.code||'旅人')+' <button onclick="grant(\''+p.uid+'\')">編號</button> <button onclick="v11GrantStock(\''+p.uid+'\')">倉庫：'+esc(v11Access[p.uid]||'none')+'</button>'} ${v11Main()?'<button onclick="v11Rename(\''+p.uid+'\')">改名</button> '+(!defaults.some(d=>d.uid===p.uid)?'<button onclick="v11Remove(\''+p.uid+'\')">撤銷角色</button>':''):''}</p>`).join('')+(v11Main()?'<p><button id="v141-sync-names" onclick="v141SyncAll()">同步街機名稱</button></p>':''));};
async function v11GrantStock(id){if(!admin())return;const p=people.find(x=>x.uid===id);if(!p||defaults.some(d=>d.uid===id)||v11Revoked[id])return;open('倉庫許可・'+esc(p.name),'<select id="v11access"><option value="none">不開放</option><option value="read">僅閱讀</option><option value="edit">可編輯</option></select><button onclick="v11SaveAccess(\''+id+'\')">保存</button>');$('v11access').value=v11Access[id]||'none';}
async function v11SaveAccess(id){if(!admin()||defaults.some(d=>d.uid===id)||v11Revoked[id])return;try{const value=$('v11access').value;if(!['none','read','edit'].includes(value))throw Error('無效權限');await v11Set('guildV11/access/'+id,value);v11Access[id]=value;members();}catch(e){v11Error(e);}}

// V0.14.1: only repair existing scores' official display names. Score and record time are never sent.
let v141SyncBusy=false;
function v141CanSync(owner){return !!owner&&v11Active&&v11Main()&&current?.uid===owner&&!r127Visitor&&!v11Revoked[owner]&&cloud?.auth?.currentUser?.uid===owner}
async function v141SyncOne(id,name,owner){
 const result={updated:0,failed:0};
 if(typeof name!=='string'||!name.trim()||name.length>40)return result;
 for(const game of ['exorcist','booompie','pizzaboy','bakifour']){
  if(!v141CanSync(owner)){result.failed++;continue}
  try{
   const path='guildArcadeV01/'+game+'/scores/'+id,row=await v11Get(path);
   if(!row||row.name===name)continue;
   if(!v141CanSync(owner)){result.failed++;continue}
   await cloud.dbApi.update(v11Ref(path),{name});result.updated++;
  }catch(e){result.failed++;console.warn('Arcade name sync failed',e?.code||e?.message)}
 }
 return result;
}
async function v141SyncAll(){
 const owner=current?.uid;
 if(!v141CanSync(owner)||v141SyncBusy)return;
 v141SyncBusy=true;const button=$('v141-sync-names');if(button){button.disabled=true;button.textContent='同步中…'}
 try{
  const aliases=await v11Get('guildV11/aliases')||{};let updated=0,failed=0;
  for(const [id,name] of Object.entries(aliases)){
   if(!v141CanSync(owner))return;
   if(v11Revoked[id]||!people.some(p=>p.uid===id))continue;
   const result=await v141SyncOne(id,name,owner);updated+=result.updated;failed+=result.failed;
  }
  if(v141CanSync(owner))alert('街機名稱同步完成：更新 '+updated+' 筆。'+(failed?' '+failed+' 筆尚未同步，請稍後重試。':''));
 }catch(e){if(v141CanSync(owner))alert('街機名稱同步失敗，請稍後重試。');console.warn('Arcade name sync unavailable',e?.code||e?.message)}
 finally{v141SyncBusy=false;if(button?.isConnected){button.disabled=false;button.textContent='同步街機名稱'}}
}

async function v11Rename(id){if(!v11Main())return;const p=people.find(x=>x.uid===id);if(!p)return;const n=prompt('新顯示名稱（登入帳號不變）',p.name);if(n===null)return;try{if(!n.trim()||n.trim().length>40)throw Error('名稱限1–40字');const owner=current.uid,name=n.trim();await v11Set('guildV11/aliases/'+id,name);if(!v141CanSync(owner))return;const result=await v141SyncOne(id,name,owner);if(!v141CanSync(owner))return;members();if(result.failed)alert('公會名稱已修改，部分街機紀錄尚未同步。請稍後使用「同步街機名稱」。');}catch(e){v11Error(e);}}
async function v11Remove(id){if(!v11Main()||defaults.some(d=>d.uid===id)||!confirm('撤銷角色及權限？歷史紀錄保留。'))return;try{await v11Update({['revoked/'+id]:true,['access/'+id]:null,['aliases/'+id]:null});await cloud.dbApi.update(v11Ref('guildV09'),{['codes/'+id]:null,['profiles/'+id]:null,['presence/'+id]:null});members();}catch(e){v11Error(e);}}
/* Resolve the current handlers at click time. Map buttons were created before the collaboration layer. */
for(const [dest,action,fn] of [['quest','閱讀任務',()=>board()],['storage','整理物品',()=>warehouse()],['archive','整理卷宗',()=>archiveRoom()]]){
 const b=document.querySelector('[data-dest="'+dest+'"]');
 if(b)b.onclick=()=>{if(!current)return login();if(dest==='archive'&&!admin())return open('檔案室','<p>僅觀察者可進入。</p>');move(dest,action);fn();};
}
const v11OrigArchive=archiveRoom;
archiveRoom=function(){v11OrigArchive();if(v11Active&&v11Main()&&$('archiveList')){const b=document.createElement('button');b.textContent='立即清除七天前紀錄';b.onclick=v11Prune; $('archiveList').before(b);}};
async function v11Prune(){if(!v11Main()||!confirm('清除七天以前的活動紀錄？')||!confirm('此操作無法復原，確認執行？'))return;try{const cutoff=Date.now()-604800000;await cloud.dbApi.runTransaction(v11Ref('guildV08/audit7'),raw=>raw===null?undefined:JSON.stringify(JSON.parse(raw).filter(x=>typeof x.time!=='number'||x.time>=cutoff)),{applyLocally:false});const a=await v11Get('guildV09/activity')||{},changes={};for(const [u,rows] of Object.entries(a))for(const [i,x] of Object.entries(rows||{}))if(typeof x.time==='number'&&x.time<cutoff)changes[u+'/'+i]=null;if(Object.keys(changes).length)await cloud.dbApi.update(v11Ref('guildV09/activity'),changes);archiveRoom();}catch(e){v11Error(e);}}

