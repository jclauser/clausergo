// Private trip links: scrambling, the storage service's API, and merging. No page code here; index.html has the screens.
// A link is <app>#t=<secret>. The secret (16 random bytes) makes three things: where the trip is stored, the token that
// allows access, and the key that scrambles it. Only the first two ever leave the device.
const TripSync=(()=>{
const FORMAT=4; // Raise this when a synced trip gains a field. Older copies of the app then stop syncing instead of dropping it.
const enc=new TextEncoder(),dec=new TextDecoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';b=new Uint8Array(b);for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const newSecret=()=>b64(crypto.getRandomValues(new Uint8Array(16))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
// Finds the secret in a link, or in a whole message that contains one.
const secretIn=txt=>/#t=([A-Za-z0-9_-]{22})(?![A-Za-z0-9_-])/.exec(String(txt||''))?.[1]||'';
const KEYS=new Map();
function keys(secret){if(!KEYS.has(secret))KEYS.set(secret,(async()=>{
 const base=await crypto.subtle.importKey('raw',unb64(secret.replace(/-/g,'+').replace(/_/g,'/')+'=='),'HKDF',false,['deriveBits','deriveKey']);
 const how=info=>({name:'HKDF',hash:'SHA-256',salt:enc.encode('clausergo-trip-v1'),info:enc.encode(info)});
 const [id,token,key]=await Promise.all([crypto.subtle.deriveBits(how('id'),base,128),crypto.subtle.deriveBits(how('token'),base,256),
  crypto.subtle.deriveKey(how('data'),base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])]);
 return{id:hex(id),token:hex(token),key}})());return KEYS.get(secret)}
// The version number is sealed in with the data, so storage can't pass off an old copy as a new one.
const seal=(k,rev)=>enc.encode('v1|'+k.id+'|'+rev);
async function lock(k,rev,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:seal(k,rev)},k.key,enc.encode(JSON.stringify(obj))));const out=new Uint8Array(12+ct.length);out.set(iv);out.set(ct,12);return b64(out)}
async function unlock(k,rev,blob){const b=unb64(blob);return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:seal(k,rev)},k.key,b.subarray(12))))}
// Errors carry .code: offline, ended (turned off or not there), changed (someone saved first), big, full, busy, bad (can't be read)
const fail=code=>Object.assign(new Error(code),{code});
async function call(url,secret,method,q,body){const k=await keys(secret);const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),20000);
 try{let r,j=null;try{r=await fetch(url+'/v1/t/'+k.id+(q||''),{method,cache:'no-store',referrerPolicy:'no-referrer',signal:ac.signal,headers:{Authorization:'Bearer '+k.token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});if(r.status===200)j=await r.json()}catch(e){throw fail('offline')}
  if(r.status===200||r.status===204)return j;
  throw fail({403:'ended',404:'ended',409:'changed',410:'ended',413:'big',429:'full'}[r.status]||'busy')}finally{clearTimeout(tm)}}
// null = nothing newer than rev
async function get(url,secret,rev){const r=await call(url,secret,'GET',rev?'?rev='+rev:'');if(!r)return null;let doc;try{doc=await unlock(await keys(secret),r.rev,r.blob)}catch(e){throw fail('bad')}return{rev:r.rev,doc}}
async function put(url,secret,rev,doc){const k=await keys(secret);const r=await call(url,secret,'PUT','',{rev,blob:await lock(k,rev+1,doc)});return r.rev}
const end=(url,secret)=>call(url,secret,'DELETE');

// ---- Merging ----
// base = the trip as last synced, L = this device now, R = storage now. A change on one side is kept. If both sides changed
// the same detail, the later change wins (lt and rt hold when each was changed). An item deleted on one side and edited on the other stays.
const LISTS=['bookings','packing','contacts','ideas','todos','guide'];
const SETS=['travelers','intl.add','intl.hide'];
// Details that only make sense together move as one.
const TOGETHER={'':{dates:['start','end']},bookings:{what:['kind','title','provider','from','to','start','end','legs','term','gate','aterm','seats'],call:['phone','ext'],cost:['price','cur'],bal:['bal','due']},contacts:{call:['phone','ext']}};
const plain=v=>JSON.stringify(v,(k,x)=>x===undefined?null:x);
// Reminders get new ids each time a booking is saved, so ids don't count as a change.
// A detail added in a later format is missing from older copies; missing and empty count as the same.
const same=(u,a,b)=>u==='rem'?plain((a||[]).map(({id,...r})=>r))===plain((b||[]).map(({id,...r})=>r)):plain(a??'')===plain(b??'');
function units(kind,o){const out={},g=TOGETHER[kind]||{},used=new Set(['id',...(kind?[]:[...LISTS,'travelers','intl','days','skip'])]);
 for(const u in g){out[u]=Object.fromEntries(g[u].map(k=>[k,o?.[k]]));g[u].forEach(k=>used.add(k))}
 for(const k of Object.keys(o||{}))if(!used.has(k))out[k]=o[k];return out}
const ununit=(kind,u)=>{const o={},g=TOGETHER[kind]||{};for(const k in u)if(g[k])Object.assign(o,u[k]);else o[k]=u[k];return o};
// Every separately mergeable detail that is in both copies, by path.
function* pairs(a,b){const both=function*(p,kind,x,y){const ux=units(kind,x),uy=units(kind,y);for(const u of new Set([...Object.keys(ux),...Object.keys(uy)]))yield[p+u,u,ux[u],uy[u]]};
 yield*both('','',a,b);
 for(const l of LISTS){const m=new Map(a[l].map(x=>[x.id,x]));for(const y of b[l])if(m.has(y.id))yield*both(l+'/'+y.id+'/',l,m.get(y.id),y)}
 for(const d in b.days)if(a.days[d])yield*both('days/'+d+'/','days',a.days[d],b.days[d])}
// When each detail was changed here. Keeps the first time a value was seen, so later saves of other things don't refresh it.
function stamp(base,cur,old,now=Date.now()){const out={};for(const [p,u,x,y] of pairs(base,cur)){if(same(u,x,y))continue;const v=plain(y);out[p]=old?.[p]?.[0]===v?old[p]:[v,now]}return out}
function merge(base,L,R,lt,rt){const mt={...rt};
 const one=(p,kind,b,l,r)=>{const ub=units(kind,b),ul=units(kind,l),ur=units(kind,r),out={};
  for(const u of new Set([...Object.keys(ul),...Object.keys(ur)])){const x=ub[u],a=ul[u],c=ur[u];let v=c;
   if(!same(u,a,c)&&!same(u,a,x)&&(same(u,c,x)||(lt[p+u]||0)>=(rt[p+u]||0))){v=a;mt[p+u]=lt[p+u]||Date.now()}out[u]=v}
  return ununit(kind,out)};
 const D=one('','',base,L,R);
 const set=(b,l,r)=>{const B=new Set(b),A=new Set(l),C=new Set(r);const out=(plain(l)!==plain(b)?[...l,...r]:[...r,...l]).filter(x=>B.has(x)?A.has(x)&&C.has(x):true);return[...new Set(out)]};
 const at=(o,p)=>p.split('.').reduce((x,k)=>x?.[k],o)||[];
 D.intl={};for(const p of SETS){const v=set(at(base,p),at(L,p),at(R,p));if(p==='travelers')D.travelers=v;else D.intl[p.slice(5)]=v}
 D.skip={};for(const k of new Set([...Object.keys(L.skip),...Object.keys(R.skip)])){const b=base.skip[k],l=L.skip[k],r=R.skip[k];const v=same('',l,b)?r:l;if(v)D.skip[k]=v}
 const touched=(p,kind,b,x)=>{const ub=units(kind,b),ux=units(kind,x);return Object.keys({...ub,...ux}).some(u=>!same(u,ub[u],ux[u]))};
 const pickItem=(p,kind,b,l,r)=>l&&r?one(p,kind,b,l,r):l?(!b||touched(p,kind,b,l)?l:null):r?(!b||touched(p,kind,b,r)?r:null):null;
 for(const k of LISTS){const [B,A,C]=[base,L,R].map(o=>new Map(o[k].map(x=>[x.id,x])));const got=new Map();
  for(const id of new Set([...A.keys(),...C.keys()])){const v=pickItem(k+'/'+id+'/',k,B.get(id),A.get(id),C.get(id));if(v)got.set(id,{id,...v})}
  // Order: whoever rearranged the list wins; new items go after the item they followed on the other side.
  const rel=(m,n)=>plain([...m.keys()].filter(i=>n.has(i)));const mine=rel(A,B)!==rel(B,A);const [first,other]=mine?[A,C]:[C,A];
  const order=[...first.keys()].filter(i=>got.has(i));let prev=null;
  for(const i of other.keys()){if(!got.has(i))continue;if(!order.includes(i))order.splice(prev===null?0:order.indexOf(prev)+1,0,i);prev=i}
  D[k]=order.map(i=>got.get(i))}
 D.days={};for(const d of [...new Set([...Object.keys(L.days),...Object.keys(R.days)])].sort()){const v=pickItem('days/'+d+'/','days',base.days[d],L.days[d],R.days[d]);if(v)D.days[d]=v}
 for(const p in mt){const [k,id]=p.split('/');if(LISTS.includes(k)&&!D[k].some(x=>x.id===id))delete mt[p]}
 return{doc:D,mt}}
return{FORMAT,LISTS,newSecret,secretIn,keys,lock,unlock,get,put,end,stamp,merge,plain}})();
if(typeof module!=='undefined')module.exports=TripSync;
