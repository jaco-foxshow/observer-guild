// Archive retention only. Dry run unless --apply is passed.
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
const app = initializeApp({credential:applicationDefault(),databaseURL:'https://observer-guild-default-rtdb.asia-southeast1.firebasedatabase.app'});
const db=getDatabase(app);
const cutoff=Date.now()-7*24*60*60*1000;
const apply=process.argv.includes('--apply');
const expired=x=>x&&typeof x.time==='number'&&Number.isFinite(x.time)&&x.time<cutoff;
try {
 const old=db.ref('guildV08/audit7');
 const snap=await old.get();
 if(snap.exists()){
  const parse=raw=>{const a=JSON.parse(raw);if(!Array.isArray(a))throw Error('Unexpected audit7 format');return a};
  const a=parse(snap.val());
  console.log('Observer archive expired:',a.filter(expired).length);
  if(apply&&a.some(expired)) await old.transaction(raw=>raw===null?undefined:JSON.stringify(parse(raw).filter(x=>!expired(x))));
 }
 const guest=db.ref('guildV09/activity');
 const users=(await guest.get()).val()||{};
 let count=0;
 for(const [uid,entries] of Object.entries(users)){
  for(const [id,item] of Object.entries(entries||{})){
   if(!expired(item))continue;
   count++;
   if(apply)await guest.child(uid).child(id).transaction(x=>expired(x)?null:undefined);
  }
 }
 console.log('Guest archive expired:',count,'mode:',apply?'apply':'dry-run');
} finally {await app.delete();}
