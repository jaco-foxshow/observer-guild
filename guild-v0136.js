// V0.14.4: four cabinets, equal spacing and independent image loading; never hide the arcade for failed art.
(()=>{const root='./assets/arcade/',url='https://jaco-foxshow.github.io/observer-arcade/EXORCIST-v0.1.4-GitHub-Pages/?v=0141';
// Use the standard load/error lifecycle, not Image.decode(), and allow one fresh retry.
const loadOnce=(file,retry=false)=>new Promise(resolve=>{
 const img=new Image();let done=false,timeout;
 const finish=ok=>{if(done)return;done=true;clearTimeout(timeout);img.onload=null;img.onerror=null;resolve(ok&&img.naturalWidth>0&&img.naturalHeight>0?img:null)};
 img.onload=()=>finish(true);img.onerror=()=>finish(false);
 timeout=setTimeout(()=>finish(false),8000);
 img.src=root+file+'?v=0144'+(retry?'&retry='+Date.now():'');
 if(img.complete&&img.naturalWidth>0&&img.naturalHeight>0)finish(true);
});
const loadArt=async file=>(await loadOnce(file))||(await loadOnce(file,true));
// Defer until the base and remaining add-ons have completed synchronous setup.
Promise.resolve().then(()=>{
const old=scene.querySelector('.hot[data-dest="classroom"]');if(!old)return;
const layer=document.createElement('div');layer.dataset.arcadeRoom='loading';layer.style.cssText='position:absolute;left:71.8%;top:42.81%;width:28.2%;height:38.86%;z-index:3;pointer-events:none';
const slots=[[19,37],[39,37],[59,37],[79,37]];
// Same coordinate system as the cabinet layer. Stand below each cabinet's visible foot.
const arcadeX=x=>WIDTH*(.718+.282*x/100),arcadeY=y=>HEIGHT*(.4281+.3886*y/100);
const cabinetHH=WIDTH*.282*.19*1.5/2,standY=arcadeY(slots[0][1])+cabinetHH+36;
nodes.arcadeAisle=[arcadeX(14),standY];
nodes.arcadeExorcist=[arcadeX(slots[0][0]),standY];
nodes.arcadeBooompie=[arcadeX(slots[1][0]),standY];
nodes.arcadePizzaBoy=[arcadeX(slots[2][0]),standY];
nodes.arcadeBakiFour=[arcadeX(slots[3][0]),standY];
// Access the front walkway via the left side, never through the machines.
edges.push(['labDoor','arcadeAisle'],['arcadeAisle','arcadeExorcist'],['arcadeAisle','arcadeBooompie'],['arcadeExorcist','arcadeBooompie'],['arcadeBooompie','arcadePizzaBoy'],['arcadePizzaBoy','arcadeBakiFour']);
const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='opener';link.title='驅魔人－帝獄';link.setAttribute('aria-label','遊玩驅魔人－帝獄（另開視窗）');link.style.cssText='position:absolute;pointer-events:auto;left:'+slots[0][0]+'%;top:'+slots[0][1]+'%;width:19%;aspect-ratio:2/3;transform:translate(-50%,-50%);display:block';const fitCabinet=(anchor,img,box)=>{const [x,y,w,h]=box;const frame=document.createElement('span');frame.style.cssText='position:absolute;inset:0;display:block;pointer-events:none;z-index:0';img.style.cssText=`position:absolute;display:block;width:auto;height:${img.naturalHeight/h*100}%;top:${-y/h*100}%;left:50%;transform:translateX(-${(x+w/2)/img.naturalWidth*100}%);pointer-events:none`;frame.append(img);anchor.append(frame)};const mountCabinet=(anchor,file,label,box)=>{
 const fallback=document.createElement('span');fallback.textContent=label;fallback.style.cssText='position:absolute;inset:0;display:grid;place-items:center;box-sizing:border-box;border:1px solid #987044;border-radius:6px;background:#202936;color:#f4e2b9;text-align:center;font-size:clamp(4px,.85vw,12px);line-height:1.25;padding:2px;pointer-events:none';
 anchor.dataset.cabinetState='loading';anchor.append(fallback);
 loadArt(file).then(img=>{if(!img){anchor.dataset.cabinetState='fallback';return}img.alt=label;fitCabinet(anchor,img,box);fallback.remove();anchor.dataset.cabinetState='ready'}).catch(()=>{anchor.dataset.cabinetState='fallback'});
};
mountCabinet(link,'exorcist-cabinet.webp','驅魔人',[23,1,106,159]);const bubble=document.createElement('span');bubble.style.cssText='position:absolute;bottom:103%;left:50%;transform:translateX(-50%);white-space:pre;text-align:center;width:100%;height:2.95em;box-sizing:border-box;display:flex;align-items:center;justify-content:center;background:#f4e2b9;color:#352719;border:1px solid #987044;border-radius:5px;padding:1px 1px;font-size:clamp(3px,.77vw,11px);line-height:1.2;pointer-events:none;box-shadow:0 1px 3px #0008;z-index:1';bubble.title='雲端排行榜';link.append(bubble);const shortName=name=>{let out='',units=0;for(const c of String(name||'旅人')){const n=/^[\x20-\x7e]$/.test(c)?1:2;if(units+n>10)break;out+=c;units+=n}return out||'旅人'};let rankStop=null,rankConnecting=false;const rankLabel=top=>{bubble.textContent=top?'🏆 '+shortName(top.name)+'\n★ '+top.score.toLocaleString('zh-TW'):'尚無紀錄';bubble.title=top?'雲端排行榜：'+top.name+'／'+top.score.toLocaleString('zh-TW'):'雲端排行榜：尚無紀錄'};const unavailable=()=>{rankStop?.();rankStop=null;rankConnecting=false;bubble.textContent='排行榜未連線';bubble.title='雲端排行榜暫時無法讀取'};const refresh=async()=>{if(rankStop||rankConnecting)return;rankConnecting=true;try{await initCloud();const {db,dbApi}=cloud;const q=dbApi.query(dbApi.ref(db,'guildArcadeV01/exorcist/scores'),dbApi.orderByChild('score'),dbApi.limitToLast(10));rankStop=dbApi.onValue(q,ss=>{const rows=Object.entries(ss.val()||{}).map(([key,value])=>({...value,key})).filter(x=>typeof x.name==='string'&&Number.isSafeInteger(x.score)&&x.score>=0&&Number.isFinite(x.at)).sort((a,b)=>b.score-a.score||a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:0));rankLabel(rows[0])},unavailable)}catch(_){unavailable()}finally{rankConnecting=false}};bubble.textContent='排行榜連線中';const firstRankReady=refresh();window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});link.addEventListener('click',()=>{if(current)move('arcadeExorcist','遊玩驅魔人');if(typeof r0140TrackClick==='function')r0140TrackClick('exorcist')});
// Coordinates measured on the replacement artwork (1919 x 793 reference).
const remapFullRoom=()=>{
 const pt=(x,y)=>DN(x*1142/1919,y*472/793);
 const positions={down:[456,95],corridor:[570,265],baseLeft:[680,390],base:[1015,620],notice:[1010,380],training:[1010,590],archive:[465,550],toilet:[545,230],classroom:[1575,350],baseRight:[1280,380],lowerEast:[1280,610],lowerWest:[675,610],labDoor:[1435,230],entry:[1015,730]};
 for(const [id,p] of Object.entries(positions))nodes[id]=pt(...p);
 const signs={notice:[993,200,135,48],archive:[347,322,135,48],toilet:[361,168,110,48],training:[1010,553,140,48]};
 for(const [id,[x,y,w,h]] of Object.entries(signs)){const b=scene.querySelector('.hot[data-dest="'+id+'"]'),box=hotboxes.find(v=>v.id===id);if(!b||!box)continue;const [nx,ny]=pt(x,y),nw=w*857/1919,nh=h*354/793;at(b,nx,ny);b.style.width=nw/WIDTH*100+'%';b.style.height=nh/HEIGHT*100+'%';Object.assign(box,{x:nx,y:ny,w:nw,h:nh});}
 // Keep paths on the open aisles rather than crossing the training table.
 const remove=(a,b)=>{const i=edges.findIndex(e=>e.includes(a)&&e.includes(b));if(i>=0)edges.splice(i,1)};
 remove('base','training');edges.push(['base','training']);remove('lowerWest','training');remove('baseLeft','archive');
 nodes.archiveApproach=pt(565,550);edges.push(['baseLeft','archiveApproach'],['archiveApproach','archive']);
 nodes.labApproach=pt(1280,230);remove('baseRight','labDoor');edges.push(['baseRight','labApproach'],['labApproach','labDoor']);
 place();
};
layer.append(link);scene.append(layer);old.hidden=true;old.style.display='none';
// Background and machines load independently. A failed background keeps all links usable.
const roomReady=async()=>{
 const room=await loadArt('basement-arcade.png');
 if(room){room.alt='街機訓練室';room.style.cssText='position:absolute;left:0;top:42.81%;width:100%;height:38.86%;z-index:2;pointer-events:none;display:block';scene.append(room);layer.dataset.arcadeRoom='ready';remapFullRoom();drawOnline();return}
 const fallback=await loadArt('training-room.webp');
 if(fallback){fallback.alt='街機訓練室';fallback.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;z-index:-1;pointer-events:none';layer.prepend(fallback);layer.dataset.arcadeRoom='alternate';return}
 layer.style.backgroundColor='#263344';layer.dataset.arcadeRoom='fallback';
};
roomReady().catch(()=>{if(layer.dataset.arcadeRoom==='loading'){layer.style.backgroundColor='#263344';layer.dataset.arcadeRoom='fallback'}console.warn('Arcade background unavailable; game links retained')});
// BOOOMP!E: second reserved cabinet. Its loading and ranking failures never affect Exorcist.
{
 const boomLink=document.createElement('a');boomLink.href='https://jaco-foxshow.github.io/observer-arcade/BOOOMP-E-v0.3.1-GitHub-Pages/?v=0141';boomLink.target='_blank';boomLink.rel='noopener noreferrer';boomLink.title='蚌派：BOOOMP!E';boomLink.setAttribute('aria-label','遊玩蚌派（另開視窗）');boomLink.style.cssText=link.style.cssText;boomLink.style.left=slots[1][0]+'%';boomLink.style.top=slots[1][1]+'%';mountCabinet(boomLink,'booompie-cabinet.webp','蚌派',[26,0,117,178]);
 const boomBubble=document.createElement('span');boomBubble.style.cssText=bubble.style.cssText;boomBubble.textContent='排行榜連線中';boomBubble.title='蚌派雲端排行榜';boomLink.append(boomBubble);layer.append(boomLink);
 let stop=null,connecting=false;
 const unavailableBoom=()=>{stop?.();stop=null;connecting=false;boomBubble.textContent='排行榜未連線';boomBubble.title='蚌派排行榜暫時無法讀取'};
 const refreshBoom=async()=>{if(stop||connecting)return;connecting=true;try{await firstRankReady;if(!cloud){unavailableBoom();return}const {db,dbApi}=cloud;const q=dbApi.query(dbApi.ref(db,'guildArcadeV01/booompie/scores'),dbApi.orderByChild('score'),dbApi.limitToLast(10));stop=dbApi.onValue(q,ss=>{const rows=Object.entries(ss.val()||{}).map(([key,value])=>({...value,key})).filter(x=>typeof x.name==='string'&&Number.isSafeInteger(x.score)&&x.score>=0&&Number.isFinite(x.at)).sort((a,b)=>b.score-a.score||a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:0));const top=rows[0];boomBubble.textContent=top?'🏆 '+shortName(top.name)+'\n★ '+top.score.toLocaleString('zh-TW'):'尚無紀錄';boomBubble.title=top?'蚌派雲端排行榜：'+top.name+'／'+top.score.toLocaleString('zh-TW'):'蚌派雲端排行榜：尚無紀錄'},unavailableBoom)}catch(_){unavailableBoom()}finally{connecting=false}};
 refreshBoom();window.addEventListener('focus',refreshBoom);window.addEventListener('pageshow',refreshBoom);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBoom()});boomLink.addEventListener('click',()=>{if(current)move('arcadeBooompie','遊玩蚌派');if(typeof r0140TrackClick==='function')r0140TrackClick('booompie')});
}
// PIZZA BOY: independent third cabinet; failures never affect either existing game.
{
 const pizzaLink=document.createElement('a');pizzaLink.href='https://jaco-foxshow.github.io/observer-arcade/PIZZA-BOY-v0.1.13-GitHub-Pages/?v=0142';pizzaLink.target='_blank';pizzaLink.rel='noopener noreferrer';pizzaLink.title='披薩小弟：美食星人歷險記';pizzaLink.setAttribute('aria-label','遊玩披薩小弟（另開視窗）');pizzaLink.style.cssText=link.style.cssText;pizzaLink.style.left=slots[2][0]+'%';pizzaLink.style.top=slots[2][1]+'%';mountCabinet(pizzaLink,'pizzaboy-cabinet.webp','披薩小弟',[17,1,213,357]);
 const pizzaBubble=document.createElement('span');pizzaBubble.style.cssText=bubble.style.cssText;pizzaBubble.textContent='排行榜連線中';pizzaBubble.title='披薩小弟雲端排行榜';pizzaLink.append(pizzaBubble);layer.append(pizzaLink);
 let stop=null,connecting=false;
 const unavailablePizza=()=>{stop?.();stop=null;connecting=false;pizzaBubble.textContent='排行榜未連線';pizzaBubble.title='披薩小弟排行榜暫時無法讀取'};
 const refreshPizza=async()=>{if(stop||connecting)return;connecting=true;try{await firstRankReady;if(!cloud){unavailablePizza();return}const {db,dbApi}=cloud;const q=dbApi.query(dbApi.ref(db,'guildArcadeV01/pizzaboy/scores'),dbApi.orderByChild('score'),dbApi.limitToLast(10));stop=dbApi.onValue(q,ss=>{const rows=Object.entries(ss.val()||{}).map(([key,value])=>({...value,key})).filter(x=>typeof x.name==='string'&&Number.isSafeInteger(x.score)&&x.score>=0&&Number.isFinite(x.at)).sort((a,b)=>b.score-a.score||a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:0));const top=rows[0];pizzaBubble.textContent=top?'🏆 '+shortName(top.name)+'\n★ '+'$'+top.score.toLocaleString('zh-TW'):'尚無紀錄';pizzaBubble.title=top?'披薩小弟雲端排行榜：'+top.name+'／'+'$'+top.score.toLocaleString('zh-TW'):'披薩小弟雲端排行榜：尚無紀錄'},unavailablePizza)}catch(_){unavailablePizza()}finally{connecting=false}};
 refreshPizza();window.addEventListener('focus',refreshPizza);window.addEventListener('pageshow',refreshPizza);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshPizza()});pizzaLink.addEventListener('click',()=>{if(current)move('arcadePizzaBoy','遊玩披薩小弟');});
}

 // BAKI × FOUR: fourth cabinet; encoded score preserves stage-first, time-second order.
{
 const bakiLink=document.createElement('a');bakiLink.href='https://jaco-foxshow.github.io/observer-arcade/BAKI-FOUR-v0.1.7-GitHub-Pages/?v=0144';bakiLink.target='_blank';bakiLink.rel='noopener noreferrer';bakiLink.title='巴奇 × 四號：狂犬反擊';bakiLink.setAttribute('aria-label','遊玩巴奇 × 四號（另開視窗）');bakiLink.style.cssText=link.style.cssText;bakiLink.style.left=slots[3][0]+'%';bakiLink.style.top=slots[3][1]+'%';mountCabinet(bakiLink,'bakifour-cabinet.webp','巴奇 × 四號',[0,0,242,360]);
 const bakiBubble=document.createElement('span');bakiBubble.style.cssText=bubble.style.cssText;bakiBubble.textContent='排行榜連線中';bakiBubble.title='巴奇 × 四號雲端排行榜';bakiLink.append(bakiBubble);layer.append(bakiLink);
 const scoreLabel=s=>{const n=100000000,stage=Math.floor(s/n),t=n-1-s%n;return stage+'關 '+Math.floor(t/600)+':'+String(Math.floor(t/10)%60).padStart(2,'0')+'.'+t%10};
 let stop=null,connecting=false;
 const unavailableBaki=()=>{stop?.();stop=null;connecting=false;bakiBubble.textContent='排行榜未連線';bakiBubble.title='巴奇 × 四號排行榜暫時無法讀取'};
 const refreshBaki=async()=>{if(stop||connecting)return;connecting=true;try{await firstRankReady;if(!cloud){unavailableBaki();return}const {db,dbApi}=cloud;const q=dbApi.query(dbApi.ref(db,'guildArcadeV01/bakifour/scores'),dbApi.orderByChild('score'),dbApi.limitToLast(10));stop=dbApi.onValue(q,ss=>{const rows=Object.entries(ss.val()||{}).map(([key,value])=>({...value,key})).filter(x=>typeof x.name==='string'&&Number.isSafeInteger(x.score)&&x.score>=100000000&&x.score<=999999999999&&Number.isFinite(x.at)).sort((a,b)=>b.score-a.score||a.at-b.at||(a.key<b.key?-1:a.key>b.key?1:0));const top=rows[0];bakiBubble.textContent=top?'🏆 '+shortName(top.name)+'\n'+scoreLabel(top.score):'尚無紀錄';bakiBubble.title=top?'巴奇 × 四號雲端排行榜：'+top.name+'／'+scoreLabel(top.score):'巴奇 × 四號雲端排行榜：尚無紀錄'},unavailableBaki)}catch(_){unavailableBaki()}finally{connecting=false}};
 refreshBaki();window.addEventListener('focus',refreshBaki);window.addEventListener('pageshow',refreshBaki);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBaki()});bakiLink.addEventListener('click',()=>{if(current)move('arcadeBakiFour','遊玩巴奇 × 四號')});
}
drawOnline();
}).catch(()=>console.warn('Arcade setup unavailable'));})();
