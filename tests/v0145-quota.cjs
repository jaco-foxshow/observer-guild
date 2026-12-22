const fs=require('fs'),vm=require('vm'),assert=require('assert');
const path=require('path'),root=path.resolve(__dirname,'..');
const base=fs.readFileSync(path.join(root,'guild-base.html'),'utf8'),poll=fs.readFileSync(path.join(root,'guild-v0128.js'),'utf8'),arcade=fs.readFileSync(path.join(root,'guild-v0136.js'),'utf8');
const section=(s,a,b)=>{let i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert(i>=0&&j>i,a);return s.slice(i,j)};
const drain=async()=>{for(let i=0;i<5;i++)await Promise.resolve()};
const makeElement=()=>({style:{},dataset:{},children:[],textContent:'',title:'',hidden:false,append(...x){this.children.push(...x)},prepend(...x){this.children.unshift(...x)},before(...x){this.beforeItems=x},remove(){this.removed=true},setAttribute(){},addEventListener(n,fn){this[n]=fn},querySelector(sel){return this.children.find(x=>'.'+x.className===sel)||null},querySelectorAll(){return []}});
const dbHarness=()=>{
 let calls=[],subs=new Map(),data={},id=0;
 const snap=v=>({val:()=>v??null,exists:()=>v!=null});
 const ref=(d,p='')=>p;
 const dbApi={ref,serverTimestamp:()=>({'.sv':'timestamp'}),set:async(p,v)=>calls.push(['set',p,v]),update:async(p,v)=>calls.push(['update',p,v]),remove:async(p)=>calls.push(['remove',p]),onDisconnect:p=>({remove:async()=>calls.push(['disconnect',p]),cancel:async()=>{}}),get:async p=>{calls.push(['get',p]);return snap(data[p])},onValue(p,fn,err){const k=++id;subs.set(k,{p,fn,err});calls.push(['listen',p]);return ()=>{subs.delete(k);calls.push(['unlisten',p])}},query:(p,...args)=>p,orderByChild:k=>k,limitToLast:n=>n};
 return {calls,subs,data,dbApi,emit(p,v){for(const s of [...subs.values()])if(s.p===p)s.fn(snap(v))},active:p=>[...subs.values()].filter(s=>s.p===p).length};
};
(async()=>{
// Actual changed function bodies: admin activity append, selective presence writes, archive subscriptions, established login.
{
 const h=dbHarness(),els={modal:makeElement(),archiveList:makeElement(),onlineCount:makeElement()};els.modal.open=true;
 const ctx={console,Date,Promise,Map,Set,document:{hidden:false,handlers:{},addEventListener(n,fn){this.handlers[n]=fn},createElement:makeElement},$:(k)=>els[k],cloud:{db:{},dbApi:h.dbApi},current:{uid:'admin'},cloudReady:true,admin:()=>true,uid:()=>String(++ctx.n),n:0,cloudFailed:false,cloudStatus(){},auditWrites:new Set(),logs:[],guestLogs:[],presenceRef:null,presenceDisconnect:null,presenceTimer:null,presenceRows:{},liveToken:0,liveConnected:false,liveServerOffset:0,liveLast:null,r145PresenceStop:null,r145LastSent:0,r145ConnectionSeq:0,r145ArchiveStops:[],r145ArchiveEpoch:0,liveError(e){throw e},livePayload:()=>({name:'Jaco',appearance:'toy-model',position:ctx.pos,activity:'待命',time:{'.sv':'timestamp'}}),pos:'base',drawOnline(){},refreshArchive(){},stops:[],setInterval:()=>1,clearInterval(){},setTimeout:()=>1,clearTimeout(){},liveEls:new Map(),defaults:[{uid:'admin'}],people:[],me:{},cloudEpoch:0,fields:['people','tasks','events','machines','audit7','stock7','mail7'],fresh:()=>({people:[{uid:'admin'}],tasks:[],events:{},machines:[false,false,false,false],audit7:[],stock7:[],mail7:[]}),clone:x=>JSON.parse(JSON.stringify(x)),applyField(k,v){if(k==='people')ctx.people=v; if(k==='audit7')ctx.logs=v},baseline:{},pending:{},queues:{},eq:(a,b)=>JSON.stringify(a)===JSON.stringify(b),render(){},loginStage:async(_n,f)=>f()};
 vm.createContext(ctx);
 vm.runInContext(section(base,'function record(action,major=false)','\nfunction warehouse')+section(base,'function sendPresence(force=false)','function drawOnline(){')+section(base,'function r145StopArchive(){','const fresh=')+section(base,'async function connectCloud(profile){','async function disconnectCloud(){'),ctx);
 for(let i=0;i<30;i++)ctx.record('點擊');await drain();assert.equal(h.calls.filter(x=>x[0]==='set'&&x[1].startsWith('guildV09/activity/')).length,30);assert(!h.calls.some(x=>x[1]==='guildV08/audit7'));
 h.data['guildV08/identityRevision']=2;h.data['guildV08/people']=JSON.stringify([{uid:'admin'}]);
 h.calls.length=0;await ctx.connectCloud({uid:'admin'});assert(!h.calls.some(x=>x[1]==='guildV08'||x[1]==='guildV08/audit7'));assert.equal(ctx.current.uid,'admin');
 ctx.connectLive();assert.equal(h.active('guildV09/activity'),0);assert.equal(h.active('guildV09/presence'),1);h.emit('.info/connected',true);await drain();
 let writes=h.calls.filter(x=>x[0]==='set'&&x[1].startsWith('guildV09/presence/'));assert.equal(writes.length,1);assert.deepEqual(Object.keys(writes[0][2]).sort(),['activity','appearance','name','position','time']);
 h.calls.length=0;ctx.sendPresence();ctx.sendPresence();assert.equal(h.calls.length,0);ctx.r145LastSent=Date.now()-61000;ctx.sendPresence();assert.deepEqual(Object.keys(h.calls[0][2]),['time']);
 h.calls.length=0;ctx.pos='arcadeBakiFour';ctx.sendPresence();assert.equal(h.calls[0][0],'update');assert.deepEqual(Object.keys(h.calls[0][2]).sort(),['position','time']);
 ctx.document.hidden=true;ctx.r145PresenceVisibility();assert.equal(h.active('guildV09/presence'),0);h.calls.length=0;ctx.r145LastSent=Date.now()-61000;ctx.sendPresence();assert.equal(h.calls.length,0);
 ctx.document.hidden=false;ctx.r145PresenceVisibility();assert.equal(h.active('guildV09/presence'),1);assert.deepEqual(Object.keys(h.calls.find(x=>x[0]==='update')[2]),['time']);
 h.emit('.info/connected',false);h.calls.length=0;h.emit('.info/connected',true);await drain();assert(h.calls.some(x=>x[0]==='set'&&x[2].appearance==='toy-model'),'reconnect sends full state');
 ctx.r145StartArchive();assert.equal(h.active('guildV08/audit7'),1);assert.equal(h.active('guildV09/activity'),1);
 h.emit('guildV08/audit7',JSON.stringify([{id:'old',who:'admin',time:1}]));h.emit('guildV09/activity',{admin:{new:{id:'new',who:'admin',time:2}}});assert.equal(ctx.logs.length+ctx.guestLogs.length,2);
 ctx.r145StopArchive();assert.equal(h.active('guildV08/audit7'),0);assert.equal(h.active('guildV09/activity'),0);
 await ctx.stopLive();assert.equal(h.active('guildV09/presence'),0);
 console.log('PASS: login skips audit/root; admin 30 individual rows; movement delta + 60s idle timestamp; hidden suspend, reconnect, archive legacy/new, cleanup.');
}
// Real poll reminder functions with synthetic DOM & remote responses.
{
 const h=dbHarness(),map=makeElement(),modal=makeElement(),panel=makeElement();modal.open=false;modal.querySelector=()=>({textContent:''});
 const ctx={console,Map,Set,Date,document:{hidden:false,createElement:makeElement,querySelector:()=>map,addEventListener(){}},$:(x)=>x==='modal'?modal:x==='c128-reminder-panel'&&modal.open?panel:null,current:{uid:'member'},r127Visitor:false,c128Member:()=>true,c128Key:k=>/^[\w-]+$/.test(k),v11Ref:p=>p,c128Root:'guildV128',liveServerOffset:0,cloud:{dbApi:h.dbApi},pos:'base',setInterval:()=>1,clearInterval(){}};
 vm.createContext(ctx);vm.runInContext(section(poll,"let c128ReminderOwner=","const c128ReminderRender="),ctx);
 ctx.c128ReminderStart();assert.equal(h.active('guildV128/polls'),0);
 ctx.pos='counter';ctx.c128ReminderStart();assert.equal(h.active('guildV128/polls'),1);
 h.emit('guildV128/polls',{p1:{closed:false,deadline:Date.now()+10000,image:'large'}});assert.equal(h.active('guildV128/ballots/p1/member'),1);h.emit('guildV128/ballots/p1/member',null);assert.equal(map.children[0].textContent,'1');assert(!map.children[0].hidden);
 h.emit('guildV128/ballots/p1/member',{voted:true});assert(map.children[0].hidden);
 ctx.pos='base';ctx.c128ReminderStart();assert.equal(h.active('guildV128/polls'),0);assert.equal(h.active('guildV128/ballots/p1/member'),0);
 ctx.pos='counter';ctx.c128ReminderStart();h.emit('guildV128/polls',{p1:{closed:false}});assert.equal(h.active('guildV128/ballots/p1/member'),1);
 ctx.document.hidden=true;ctx.c128ReminderStart();assert.equal(h.active('guildV128/polls'),0);
 ctx.document.hidden=false;ctx.current={uid:'visitor'};ctx.r127Visitor=true;ctx.c128ReminderStart();h.emit('guildV128/polls',{p1:{closed:false}});assert.equal(h.active('guildV128/ballots/p1/visitor'),0);assert.equal(map.children[0].textContent,'1');
 ctx.current=null;ctx.c128ReminderStart();assert.equal(h.active('guildV128/polls'),0);console.log('PASS: poll scope, per-user ballot, voted badge, cached status, hide/return, visitor no ballot, logout.');
}
// Real arcade module, no actual network/images; check all four positions, query limits, rank score.
{
 const h=dbHarness(),old=makeElement(),scene=makeElement();scene.querySelector=s=>s.includes('classroom')?old:null;
 class Img{constructor(){this.style={};this.naturalWidth=242;this.naturalHeight=360}set src(v){this.complete=true;queueMicrotask(()=>this.onload?.())}}
 const nodes={},edges=[],moves=[];
 const ctx={scene,nodes,edges,WIDTH:1142,HEIGHT:1215,Image:Img,document:{createElement:makeElement,addEventListener(){},hidden:false},window:{addEventListener(){}},console,current:{uid:'tester'},pos:'base',DN:(x,y)=>[x,y],hotboxes:[],at(){},place(){},drawOnline(){},move(...a){moves.push(a)},initCloud:async()=>{},cloud:{db:{},dbApi:h.dbApi},setTimeout,clearTimeout,queueMicrotask};
 vm.createContext(ctx);vm.runInContext(arcade,ctx);await new Promise(r=>setTimeout(r,50));assert(ctx.window.r0145RankSync);assert.equal(h.calls.filter(x=>x[0]==='listen').length,0);const layer=scene.children.find(x=>x.dataset?.arcadeRoom),links=layer.children.filter(x=>x.href);assert.equal(links.length,4);assert.deepEqual(links.map(a=>a.style.left||'19%'),['19%','39%','59%','79%']);
 ctx.pos='arcadeBakiFour';ctx.window.r0145RankSync();await drain();
 for(const [g,s] of Object.entries({exorcist:100,booompie:200,pizzaboy:300,bakifour:699997776})){assert.equal(h.active('guildArcadeV01/'+g+'/scores'),1);h.emit('guildArcadeV01/'+g+'/scores',{a:{score:s,at:1,name:'Jaco'}})}
 assert(links[3].children.some(x=>x.textContent==='🏆 Jaco\n6關 3:42.3'));assert(links[3].href.includes('BAKI-FOUR-v0.1.7'));assert(edges.some(e=>e[0]==='arcadePizzaBoy'&&e[1]==='arcadeBakiFour'));links[3].click();assert.equal(moves[0][0],'arcadeBakiFour');
 ctx.document.hidden=true;ctx.window.r0145RankSync();assert.equal(h.subs.size,0);assert(links[3].children.some(x=>x.textContent==='🏆 Jaco\n6關 3:42.3'));
 ctx.document.hidden=false;ctx.window.r0145RankSync();await drain();assert.equal(h.subs.size,4);ctx.pos='base';ctx.window.r0145RankSync();assert.equal(h.subs.size,0);
 ctx.current=null;ctx.window.r0145RankSync();assert.equal(h.subs.size,0);console.log('PASS: 4 cabinets, immediate scope attach, correct 6關 3:42.3, link/movement, hidden/leave/logout stop, cached champion.');
}
})().catch(e=>{console.error(e);process.exit(1)});
