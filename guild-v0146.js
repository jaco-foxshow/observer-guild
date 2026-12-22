/* V0.14.6 independent private seat message boards. Read only on demand, max 20 per page. */
const v146Root='guildSeatV01',v146PageSize=20;
let v146SeatState=null;
const v146CanRead=()=>v11Active&&c128Member()&&!cloud.auth.currentUser.isAnonymous&&(admin()||(!!directoryProfiles[current.uid]&&/^O-(00[1-9]|0[1-9][0-9]|100)$/.test(directoryCodes[current.uid]||'')));
const v146ValidSeat=n=>Number.isInteger(n)&&n>=1&&n<=6;
const v146ValidId=id=>typeof id==='string'&&/^[-A-Za-z0-9_]{1,128}$/.test(id);
const v146Path=seat=>v146Root+'/'+seat+'/messages';
const v146Alive=s=>s&&s===v146SeatState&&s.owner===current?.uid&&v146CanRead()&&s.root?.isConnected&&$('modal').open;
function v146Clear(){const s=v146SeatState;v146SeatState=null;if(s?.root?.isConnected)s.root.replaceChildren()}
$('modal').addEventListener('close',()=>{if(!$('modal').open)v146Clear()});
const v146OriginalRender=render;render=function(){const result=v146OriginalRender();if(v146SeatState&&!v146Alive(v146SeatState))v146Clear();return result};
function v146OpenSeat(seat){
 if(!v146ValidSeat(seat)||!v146CanRead())return;
 v146Clear();open(seat+' 號座位留言板','<div id="v146-seat-board"><div class="c128-card"><label for="v146-message">留下訊息</label><textarea id="v146-message" rows="4" maxlength="2000" placeholder="輸入留言內容…"></textarea><p class="muted">以 '+esc(current.name)+' 的身分留言</p><button id="v146-send">送出留言</button> <button id="v146-refresh">重新整理</button><p id="v146-status" class="muted" role="status"></p></div><div id="v146-rows"></div><button id="v146-older" hidden>查看較早留言</button></div>');
 const s={seat,owner:current.uid,root:$('v146-seat-board'),busy:false,rows:[],more:false};v146SeatState=s;
 s.root.querySelector('#v146-send').onclick=()=>v146Post(s);
 s.root.querySelector('#v146-refresh').onclick=()=>v146Load(s,false);
 s.root.querySelector('#v146-older').onclick=()=>v146Load(s,true);
 v146Load(s,false);
}
function v146SetStatus(s,text){if(v146Alive(s))s.root.querySelector('#v146-status').textContent=text}
function v146Busy(s,busy){s.busy=busy;if(!v146Alive(s))return;for(const id of ['v146-send','v146-refresh','v146-older'])s.root.querySelector('#'+id).disabled=busy}
function v146Name(m){return v11Aliases[m.uid]||people.find(p=>p.uid===m.uid)?.name||m.name||'成員'}
function v146Draw(s){
 if(!v146Alive(s))return;
 const list=s.root.querySelector('#v146-rows');list.replaceChildren();
 if(!s.rows.length){const p=document.createElement('p');p.className='muted';p.textContent='此座位尚無留言。';list.append(p)}
 for(const m of s.rows){
  const card=document.createElement('div');card.className='c128-card';
  const author=document.createElement('b');author.textContent=v146Name(m);const time=document.createElement('small');time.textContent='　'+fmt(m.created);
  const text=document.createElement('p');text.className='c128-body';text.textContent=m.text;card.append(author,time,text);
  if(m.uid===s.owner){const b=document.createElement('button');b.textContent='編輯';b.onclick=()=>v146Edit(s,m.id);card.append(b)}
  if(m.uid===s.owner||admin()){const b=document.createElement('button');b.textContent='刪除';b.onclick=()=>v146Delete(s,m.id);card.append(b)}
  list.append(card);
 }
 s.root.querySelector('#v146-older').hidden=!s.more;
}
async function v146ReadPage(s,older){
 const {dbApi}=cloud,base=v11Ref(v146Path(s.seat)),params=[dbApi.orderByChild('created')];
 if(older){const last=s.rows.at(-1);if(!last)return [];params.push(dbApi.endBefore(last.created,last.id))}
 params.push(dbApi.limitToLast(v146PageSize));
 const snap=await dbApi.get(dbApi.query(base,...params));
 const result=[];snap.forEach(child=>{const m=child.val();if(v146ValidId(child.key)&&m&&typeof m.uid==='string'&&typeof m.name==='string'&&typeof m.text==='string'&&Number.isFinite(m.created))result.push({...m,id:child.key})});
 return result.reverse();
}
async function v146Load(s,older=false){
 if(!v146Alive(s)||s.busy||(older&&!s.more))return;
 v146Busy(s,true);v146SetStatus(s,'讀取中…');
 try{const page=await v146ReadPage(s,older);if(!v146Alive(s))return;s.rows=older?[...s.rows,...page.filter(m=>!s.rows.some(o=>o.id===m.id))]:page;s.more=page.length===v146PageSize;v146Draw(s);v146SetStatus(s,'')}
 catch(e){if(v146Alive(s)){s.rows=[];s.more=false;v146Draw(s);v146SetStatus(s,'留言讀取失敗，請稍後重新整理。');console.warn('Seat board read failed',e?.code||e?.message)}}
 finally{v146Busy(s,false)}
}
async function v146Mutation(s,write,done){
 if(!v146Alive(s)||s.busy)return;
 v146Busy(s,true);v146SetStatus(s,'儲存中…');
 let saved=false;
 try{await write();saved=true;if(!v146Alive(s))return;done?.();const rows=await v146ReadPage(s,false);if(!v146Alive(s))return;s.rows=rows;s.more=rows.length===v146PageSize;v146Draw(s);v146SetStatus(s,'已儲存')}
 catch(e){v146SetStatus(s,saved?'已儲存，但讀取失敗；請重新整理。':'儲存失敗，請稍後重試。');console.warn('Seat board mutation failed',e?.code||e?.message)}
 finally{v146Busy(s,false)}
}
function v146Post(s){
 if(!v146Alive(s)||s.busy)return;
 const input=s.root.querySelector('#v146-message'),text=input.value.trim();if(!text||text.length>2000){v146SetStatus(s,'請輸入 1～2000 字留言。');return}
 const data={uid:s.owner,name:current.name,text,created:cloud.dbApi.serverTimestamp()};
 return v146Mutation(s,()=>{const key=cloud.dbApi.push(v11Ref(v146Path(s.seat))).key;if(!v146ValidId(key))throw Error('invalid message id');return v11Set(v146Path(s.seat)+'/'+key,data)},()=>{if(input.value.trim()===text)input.value=''})
}
function v146Edit(s,id){
 if(!v146Alive(s)||s.busy||!v146ValidId(id))return;const m=s.rows.find(o=>o.id===id);if(m?.uid!==s.owner)return;
 const value=prompt('編輯留言',m.text);if(value===null||!value.trim()||value.trim().length>2000)return;
 return v146Mutation(s,()=>v11Set(v146Path(s.seat)+'/'+id+'/text',value.trim()))
}
function v146Delete(s,id){
 if(!v146Alive(s)||s.busy||!v146ValidId(id))return;const m=s.rows.find(o=>o.id===id);if(!m||(m.uid!==s.owner&&!admin())||!confirm('刪除這則留言？'))return;
 return v146Mutation(s,()=>v11Set(v146Path(s.seat)+'/'+id,null))
}
