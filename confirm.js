// Reads the text of a confirmation email into booking details. Runs on this device; nothing is sent anywhere and the text isn't kept.
// It only reports what it can see: anything unclear is left out, or listed in .check so the form can point at it.
// readConfirmation(text,{start,end,places,airports}) -> {kind,title,provider,conf,...,legs,ret,free,check:[...],extra}
const readConfirmation=(()=>{
const pad=n=>String(n).padStart(2,'0');
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
const MN='(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const CODES={UA:'United',AA:'American Airlines',DL:'Delta',WN:'Southwest',AS:'Alaska Airlines',B6:'JetBlue',NK:'Spirit',F9:'Frontier',G4:'Allegiant',SY:'Sun Country',HA:'Hawaiian Airlines',MX:'Breeze',AC:'Air Canada',WS:'WestJet',BA:'British Airways',VS:'Virgin Atlantic',LH:'Lufthansa',LX:'SWISS',OS:'Austrian',SN:'Brussels Airlines',AF:'Air France',KL:'KLM',AZ:'ITA Airways',IB:'Iberia',VY:'Vueling',TP:'TAP Air Portugal',EI:'Aer Lingus',FR:'Ryanair',U2:'easyJet',SK:'SAS',AY:'Finnair',FI:'Icelandair',LO:'LOT',TK:'Turkish Airlines',EK:'Emirates',QR:'Qatar Airways',EY:'Etihad',NH:'ANA',JL:'Japan Airlines',KE:'Korean Air',OZ:'Asiana',SQ:'Singapore Airlines',CX:'Cathay Pacific',QF:'Qantas',NZ:'Air New Zealand',AM:'Aeromexico',Y4:'Volaris',CM:'Copa Airlines',LA:'LATAM',AV:'Avianca',BW:'Caribbean Airlines',PD:'Porter',A3:'Aegean',W6:'Wizz Air',DY:'Norwegian',DE:'Condor',EW:'Eurowings'};
const NAMES={united:'United','united airlines':'United',american:'American Airlines','american airlines':'American Airlines',delta:'Delta','delta air lines':'Delta',southwest:'Southwest','southwest airlines':'Southwest',alaska:'Alaska Airlines','alaska airlines':'Alaska Airlines',jetblue:'JetBlue',spirit:'Spirit',frontier:'Frontier','frontier airlines':'Frontier',allegiant:'Allegiant','allegiant air':'Allegiant','sun country':'Sun Country','hawaiian airlines':'Hawaiian Airlines',breeze:'Breeze','air canada':'Air Canada',westjet:'WestJet','british airways':'British Airways','virgin atlantic':'Virgin Atlantic',lufthansa:'Lufthansa','air france':'Air France',klm:'KLM','ita airways':'ITA Airways',iberia:'Iberia','aer lingus':'Aer Lingus',ryanair:'Ryanair',easyjet:'easyJet','turkish airlines':'Turkish Airlines',emirates:'Emirates',icelandair:'Icelandair'};
const SITES=['Booking.com','Expedia','Hotels.com','Airbnb','Vrbo','Priceline','Agoda','Hotwire','Orbitz','Travelocity','Kayak','Costco Travel','Capital One Travel','Chase Travel'];
const CARS=['Enterprise','Hertz','Avis','Budget','National','Alamo','Sixt','Thrifty','Dollar','Turo','Europcar','Payless','Fox Rent A Car'];
const RAIL=['Amtrak','Trenitalia','Italo','Eurostar','Trainline','Rail Europe','SNCF','Renfe','VIA Rail','Brightline','Deutsche Bahn'];
const LINES_=['Royal Caribbean','Carnival','Norwegian Cruise Line','Celebrity Cruises','Princess Cruises','Disney Cruise Line','MSC Cruises','Holland America','Virgin Voyages','Viking'];
const TOURS=['Viator','GetYourGuide','Klook','Tiqets','Airbnb Experiences','Ticketmaster','Recreation.gov'];
const TABLES=['OpenTable','Resy','Tock','TheFork','Yelp'];
const LOTS=['SpotHero','ParkWhiz','ParkMobile','Way.com','The Parking Spot'];
const rx=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const firstOf=(list,t)=>{let b='',at=1e9;for(const n of list){const m=new RegExp('(?<![\\w.])'+rx(n)+'(?!\\w)',/^(Budget|National|Dollar|Spirit|Way\.com|Italo|Viking|Tock|Fox)/.test(n)?'':'i').exec(t);if(m&&m.index<at){b=n;at=m.index}}return b};

function clean(t){return String(t||'').slice(0,60000).normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u200b-\u200f\u2060\ufeff\u00ad\u034f]/g,'').replace(/[\u00a0\u2007\u2009\u202f]/g,' ').replace(/[\u2010-\u2012]/g,'-').replace(/\u2019/g,"'")
 .replace(/<(?:https?:|mailto:|tel:)[^>]*>/gi,' ').replace(/https?:\/\/\S+/gi,' ').replace(/\[image:[^\]]*\]/gi,' ').replace(/[*_]{1,3}(?=\S)|(?<=\S)[*_]{1,3}/g,'').replace(/\t+/g,'\n').split('\n').map(l=>l.replace(/^[>\s|•·▪-]+|[\s|]+$/g,'').replace(/ {2,}/g,' ')).filter(Boolean)}
// Email headers and "booked on" lines carry dates that have nothing to do with the trip.
function drop(L){return L.filter((l,i)=>{if(/^(from|to|cc|bcc|reply-to)\s*:.*@/i.test(l))return false;if(/^(sent|received)\s*:/i.test(l))return false;
 if(/^date\s*:/i.test(l)&&L.slice(Math.max(0,i-4),i+5).some(x=>/^subject\s*:/i.test(x)))return false;if(/^on .{6,60} wrote:$/i.test(l))return false;
 return !/\b(booked on|booking date|date booked|purchased? (on|date)|date of (purchase|issue|booking)|issued? (on|date)|order(ed)? (date|on)|invoice date|payment date|charged on|expir(es|y|ation))\b/i.test(l)})}

function context(o){const base=o.start||'';const now=o.now||new Date();const y0=base?+base.slice(0,4):now.getFullYear();const ref=base?new Date(base+'T00:00').getTime():now.getTime();
 const ok=(y,m,d)=>{const x=new Date(y,m-1,d);return m>=1&&m<=12&&x.getDate()===d&&x.getMonth()===m-1&&y>1999&&y<2100};
 const iso=(y,m,d)=>ok(y,m,d)?y+'-'+pad(m)+'-'+pad(d):'';
 const near=(m,d)=>{let b='',bd=1e18;for(const y of [y0-1,y0,y0+1]){const s=iso(y,m,d);if(!s)continue;const t=new Date(s+'T00:00').getTime();const x=Math.abs(t-ref)+(!base&&t<ref-864e5?2e10:0);if(x<bd){bd=x;b=s}}return b};
 const yr=y=>y.length===2?2000+ +y:+y;
 const inTrip=s=>o.start&&s>=o.start&&s<=(o.end||o.start);
 // Every date in a piece of text: {d:'2027-03-05',i,e,odd}. odd = the order of day and month had to be guessed.
 const dates=s=>{const out=[];const add=(m,d,odd)=>{if(d&&!out.some(x=>m.index<x.e&&m.index+m[0].length>x.i))out.push({d,i:m.index,e:m.index+m[0].length,odd})};let m;
  let r=/\b(20\d\d)-(\d\d)-(\d\d)(?!\d)/g;while(m=r.exec(s))add(m,iso(+m[1],+m[2],+m[3]));
  // "March 5 - 9, 2027"
  r=new RegExp('\\b'+MN+'\\.?\\s+(\\d{1,2})\\s*(?:-|–|—|to)\\s*(\\d{1,2}),?\\s+(20\\d\\d)\\b','gi');
  while(m=r.exec(s)){const mo=MON[m[1].slice(0,3).toLowerCase()],a=iso(+m[4],mo,+m[2]),b=iso(+m[4],mo,+m[3]);if(a&&b&&b>a){out.push({d:a,i:m.index,e:m.index+m[0].length-1},{d:b,i:m.index+m[0].length-1,e:m.index+m[0].length})}}
  r=new RegExp('\\b'+MN+'\\.?\\s*(\\d{1,2})(?:st|nd|rd|th)?(?![\\d:])(?:,?\\s*(20\\d\\d)\\b(?!:))?','gi');while(m=r.exec(s)){const mo=MON[m[1].slice(0,3).toLowerCase()];add(m,m[3]?iso(+m[3],mo,+m[2]):near(mo,+m[2]))}
  r=new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:de |of )?'+MN+'(?![a-z])\\.?(?:,?\\s*(20\\d\\d|\\d\\d(?![\\d:]))\\b(?!:))?','gi');while(m=r.exec(s)){const mo=MON[m[2].slice(0,3).toLowerCase()];add(m,m[3]?iso(yr(m[3]),mo,+m[1]):near(mo,+m[1]))}
  r=/(?<![\d/.-])(\d{1,2})([/.-])(\d{1,2})\2(20\d\d|\d\d)(?![\d/])/g;while(m=r.exec(s)){const a=+m[1],b=+m[3],y=yr(m[4]);const us=iso(y,a,b),eu=iso(y,b,a);if(m[2]==='.')add(m,eu);else if(us&&eu&&us!==eu){const u=inTrip(us),e=inTrip(eu);if(o.order)add(m,o.order==='eu'?eu:us);else add(m,e&&!u?eu:us,!(u!==e))}else add(m,us||eu)}
  return out.sort((a,b)=>a.i-b.i)};
 // One date that can only be read one way settles the order for the rest.
 const order=s=>{for(const m of s.matchAll(/(?<![\d/-])(\d{1,2})([/-])(\d{1,2})\2(20\d\d|\d\d)(?![\d/])/g)){const y=yr(m[4]),us=iso(y,+m[1],+m[3]),eu=iso(y,+m[3],+m[1]);if(us&&!eu||us&&eu&&us!==eu&&inTrip(us)&&!inTrip(eu))return'us';if(eu&&!us||us&&eu&&us!==eu&&inTrip(eu)&&!inTrip(us))return'eu'}return''};
 return{dates,inTrip,order}}
// Every clock time: {t:'15:00',i,e}
function times(s){const out=[];let m;const r=/(?<![\d:$€£.,])(?:(\d{1,2})[:.](\d{2})(?::\d{2})?\s*([ap])\.?\s?m\b\.?|(\d{1,2})\s*([ap])\.?\s?m\b\.?|(\d{1,2}):(\d{2})(?::\d{2})?(?![\d:])(?!\s*(?:h(?:ou)?rs?\b|h\b(?!\d)))|(\d{1,2})h(\d{2})\b|\b(noon|midnight)\b)/gi;
 while(m=r.exec(s)){let H,M=0,ap;if(m[1]){H=+m[1];M=+m[2];ap=m[3]}else if(m[4]){H=+m[4];ap=m[5]}else if(m[6]){H=+m[6];M=+m[7]}else if(m[8]){H=+m[8];M=+m[9];if(/\b(duration|travel time|flight time|total|layover|stop)/i.test(s.slice(Math.max(0,m.index-25),m.index))||H<6)continue}else{H=/noon/i.test(m[10])?12:0}
  if(ap){if(H<1||H>12)continue;H=H%12+(/p/i.test(ap)?12:0)}if(H>23||M>59)continue;out.push({t:pad(H)+':'+pad(M),i:m.index,e:m.index+m[0].length,mid:/midnight/i.test(m[10]||'')})}return out}

// ---- What kind of booking is it? ----
function kindOf(T,hasFlights){const n=(re,w,max=2)=>Math.min(max,(T.match(re)||[]).length)*w;const inout=/check[\s-]?in\b/i.test(T)&&/check[\s-]?out\b/i.test(T);const lift=/(pick[\s-]?up)/i.test(T)&&/(drop[\s-]?off|\breturn)/i.test(T);
 const s={flight:(hasFlights?5:0)+n(/\b(flights?|airlines?|boarding|record locator|e-?ticket|layover|carry-on)\b/gi,1,4),
  hotel:(inout?5:!hasFlights&&/\barriv/i.test(T)&&/\bdepart/i.test(T)?2:0)+n(/\b(hotel|resort|lodge|inn|nights?|guest ?rooms?|room type|king bed|queen beds?|your stay|property|suite|entire (home|place)|hosted by)\b/gi,1,4)+(firstOf(['Airbnb','Vrbo','Hotels.com'],T)?2:0),
  car:(lift?4:0)+n(/\b(rental car|car rental|vehicle|car class|renter|rental (agreement|location|details)|mileage|(midsize|full-?size|compact|economy|standard|intermediate) (suv|car|sedan)?)/gi,1.5,4)+(lift&&firstOf(CARS,T)?3:0),
  train:(firstOf(RAIL,T)?4:0)+n(/\b(train|rail|coach|carriage|platform|station)\b/gi,1,3),
  cruise:(firstOf(LINES_,T)?4:0)+n(/\b(cruise|stateroom|sail(ing)? date|embark\w*|disembark\w*|ship)\b/gi,1.5,4),
  dining:(firstOf(TABLES,T)?3:0)+n(/\b(table for|party of|party size|your table|dinner reservation)\b/gi,3,2)+n(/\brestaurant\b/gi,1.5,1),
  tour:(firstOf(TOURS,T)?4:0)+n(/\b(tour|meeting point|tour guide|excursion|admission|activity|experience|e-?voucher|event)\b/gi,1.2,4),
  parking:(firstOf(LOTS,T)?5:0)+n(/\b(parking (reservation|pass|facility|spot|lot)|parking garage)\b/gi,2.5,3)};
 const l=Object.entries(s).sort((a,b)=>b[1]-a[1]);return l[0][1]>=2.5?l[0][0]:''}

// ---- Labelled values ----
// The text after a label: the rest of its line, then the next few lines.
function after(L,re,n=2){const out=[];L.forEach((l,i)=>{const m=re.exec(l);if(m)out.push({rest:l.slice(m.index+m[0].length).replace(/^[\s:#.–-]+/,''),next:L.slice(i+1,i+1+n),line:l,i})});return out}
const CNUM='[\\s:#]*(?:(?:number|no\\.?|num\\.?|code|id|ref(?:erence)?|#|is)[\\s:#.]*){0,3}';
const NUMLAB=[['conf',/\bconfirmation(?! (?:email|e-mail|page|letter|message|has|was|from|for|and|below|details))/i],['conf',/\b(?:airline |flight )?record locator\b|\bPNR\b|\bbooking (?:code|locator)\b/i],['conf',/\breservation (?:number|no\.?|code|id|#)|\breservation\s*[#:]/i],['conf',/\bbooking (?:number|no\.?|id|ref(?:erence)?|#)|\bbooking\s*[#:]/i],['conf',/\b(?:order|voucher|reference) (?:number|no\.?|code|id|#)|\breference\s*[#:]/i],['Itinerary',/\bitinerary(?: (?:number|no\.?|#|id)|\s*[#:])/i]];
const isNum=v=>v.length>=5&&v.length<=24&&(/\d/.test(v)?!/^(19|20)\d\d$/.test(v)&&!/^\d{1,2}[-/]\d{1,2}[-/]\d{2,4}$/.test(v)&&!/^\d+(am|pm)$/i.test(v):/^[A-Z]{6}$/.test(v)&&!/^(NUMBER|PLEASE|FLIGHT|TRAVEL|UNITED|HOTELS?|GUESTS?|STATUS|ONLINE|MANAGE|DETAIL)$/.test(v));
function numbers(L){const got=[];for(const [k,re] of NUMLAB)for(const a of after(L,re,2)){if(/loyalty|member|frequent|account|phone/i.test(a.line))continue;
  const pick=s=>{const m=new RegExp('^'+CNUM+'(\\d{3,4}(?:\\.\\d{3}){2,3}|[A-Z0-9][A-Z0-9-]{4,23})(?![\\w@.]*@)(?![\\w-])').exec(s)||new RegExp('^'+CNUM+'([A-Za-z0-9][A-Za-z0-9-]{4,23})(?![\\w-])','i').exec(s);return m&&isNum(m[1])?m[1]:''};
  let v=pick(a.rest);if(!v&&a.rest.replace(new RegExp('^'+CNUM,'i'),'').length<3){v=pick(a.next[0]||'')||(/^[A-Z][a-z ]+:?$/.test(a.next[0]||'')?'':a.next[0]?.length<4?pick(a.next[1]||''):'')}
  if(v&&!got.some(x=>x.v===v))got.push({k,v})}
 const c=got.find(x=>x.k==='conf')||got[0];const refs=[];
 for(const g of got)if(g!==c)refs.push({label:g.k==='conf'?'Booking number':g.k,value:g.v,who:''});
 const tk=/\be-?ticket(?: number| no\.?| #)?s?[\s:#]*(\d{3}-?\d{10})\b/i.exec(L.join(' '));if(tk)refs.push({label:'E-ticket',value:tk[1],who:''});
 return{conf:c?.v||'',refs:refs.slice(0,3)}}

function phone(L,addrAt){let b=null,bs=.9;const r=/(?<![\w-])(\+?\(?\d[\d\s().\/-]{7,18}\d)(?:\s*(?:ext\.?|x)\s*(\d{1,6}))?(?![\w-])/gi;L.forEach((l,i)=>{let m;r.lastIndex=0;while(m=r.exec(l)){const dg=m[1].replace(/\D/g,'');if(dg.length<9||dg.length>15)continue;
  const lab=(L[i-1]||'').length<30?L[i-1]||'':'';let s=0;if(/\b(phone|tel(ephone)?|call|contact)\b/i.test(l)||/\b(phone|tel(ephone)?)\b/i.test(lab))s+=2;if(m[1][0]==='+')s+=1.5;if(/^\(?\d{3}\)?[\s.-]\d{3}[.-]\d{4}$/.test(m[1]))s+=1;if(addrAt>=0&&i>=addrAt&&i-addrAt<4)s+=1.5;
  if(/customer (service|care)|support|help|fax|24\/7|24 hours|toll|reservations?\b/i.test(l+' '+lab))s-=1.2;if(/confirmation|itinerary|ticket|member|booking (number|id)|order|card/i.test(l))s-=3;if(s>bs){bs=s;b={phone:m[1].trim(),ext:m[2]||''}}}});return b}

const ST='A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|P[AR]|RI|S[CD]|T[NX]|UT|V[AIT]|W[AIVY]';
const STN='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming';
const USZ=new RegExp("([A-Z][\\w.' -]+),?\\s+("+ST+'|'+STN+")\\.?,?\\s+\\d{5}(?:-\\d{4})?\\b");
const STREET=/^\d{1,6}[A-Z]?\s+(?!nights?\b|guests?\b|adults?\b|rooms?\b|hours?\b|days?\b)[\w.' ]+/i;
function address(L,labels){
 for(const a of after(L,labels,3)){let v=a.rest;const nx=[...a.next];if(v.length<6)v=nx.shift()||'';if(!v||/^(view|get|see|map|directions)/i.test(v)||!/\d|,/.test(v)||times(v).length||/@/.test(v)||v.length>140)continue;
  if(!USZ.test(v)&&nx[0]&&(USZ.test(nx[0])||/^[A-Z]?-?\d{4,5}\s+[A-Z]/.test(nx[0]))&&nx[0].length<80)v+=', '+nx[0];return{v:v.replace(/,\s*,/g,','),i:a.i}}
 for(let i=0;i<L.length;i++){const l=L[i].replace(/^.*[a-z\d)][.!?]\s+(?=\d)/,'');if(l.length>140)continue;const m=USZ.exec(l);if(m){const s=/\d{1,6}\s+\S/.exec(l);if(s&&s.index<m.index+m[1].length&&/^\d/.test(l.slice(s.index)))return{v:l.slice(s.index).replace(/\.$/,''),i};if(STREET.test(L[i-1]||'')&&L[i-1].length<80)return{v:L[i-1]+', '+l,i:i-1};if(STREET.test(L[i-2]||'')&&L[i-2].length<80&&L[i-1].length<40)return{v:L[i-2]+', '+L[i-1]+', '+l,i:i-2}}
  // "Via Nazionale 98, 00184 Roma, Italy"
  if(/^[A-ZÀ-Þ][^:!?]{4,60}\d+\w?,\s*[^:!?]{0,40}\b\d{4,5}\b[^:!?]{0,50}$/.test(l)&&!times(l).length&&!/\b(total|usd|eur|night|confirmation|check)\b/i.test(l)&&!new RegExp('\\b'+MN+'\\b','i').test(l))return{v:l,i}}
 return null}
function cityFrom(addr,T,places){const m=USZ.exec(addr||'');if(m)return m[1].split(',').pop().trim().replace(/^.*\b(?:St|Street|Ave|Avenue|Blvd|Boulevard|Rd|Road|Dr|Drive|Ln|Lane|Way|Hwy|Pkwy)\.?\s+/,'')+', '+m[2];
 const f=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();for(const src of [addr||'',T]){const x=f(src);for(const p of places||[]){const c=f(p.split(',')[0].trim());if(c.length>2&&new RegExp('(?<![a-z])'+rx(c)+'(?![a-z])').test(x))return p}}return''}

const CUR={'$':'USD','US$':'USD','CA$':'CAD','C$':'CAD','MX$':'MXN','A$':'AUD','AU$':'AUD','€':'EUR','£':'GBP','¥':'JPY'};
function price(L){const S='(?:(US\\$|CA\\$|C\\$|MX\\$|AU?\\$|[$€£¥]|(?:USD|EUR|GBP|CAD|MXN|AUD|JPY|CHF)\\b)\\s*(?:\\$\\s*)?(\\d[\\d.,]*\\d|\\d)|(\\d[\\d.,]*\\d|\\d)\\s*(€|£|(?:USD|EUR|GBP|CAD|MXN|AUD|JPY|CHF)\\b))';
 const num=s=>{const m=/^(.*?)[.,](\d{2})$/.exec(s);return(m?m[1].replace(/[.,]/g,'')+'.'+m[2]:s.replace(/[.,]/g,''))};
 let b=null,bs=0;const seen=new RegExp(S,'g');L.forEach((l,i)=>{if(!/\btotal\b|amount (paid|due|charged)|\bprice\b|you paid|\bcost\b/i.test(l))return;let s=/grand total|total (price|cost|charge|amount|paid|due|for)|trip total|total \(/i.test(l)?4:/\btotal\b/i.test(l)?3:1.5;if(/sub-?total|tax(es)? (total|and fees\s*:)|per night|nightly|points|savings|saved|deposit/i.test(l))s-=2.5;
  const at=new RegExp(S).exec(l)?l:(L[i+1]||'').length<40?L[i+1]||'':'';seen.lastIndex=0;const m=[...at.matchAll(seen)].pop();if(m&&s>bs){const cur=m[1]||m[4];bs=s;b={price:num(m[2]||m[3]),cur:CUR[cur]||cur}}});return b}

// ---- Free cancellation ----
const LAST=(d,n)=>{const [y,m,x]=d.split('-').map(Number);const z=new Date(y,m-1,x+n);return z.getFullYear()+'-'+pad(z.getMonth()+1)+'-'+pad(z.getDate())};
function freeUntil(L,C,start){const S=[];L.forEach((l,i)=>{const p=l.replace(/\b([ap])\.\s?m\./gi,'$1m').split(/(?<=[a-z\d)]{2}[.!?])\s+(?=[A-Z]|\d+%)/);S.push(...p);if(l.length<60&&/cancel|refund/i.test(l)&&L[i+1])S.push(l.replace(/\b([ap])\.\s?m\./gi,'$1m')+' '+L[i+1].replace(/\b([ap])\.\s?m\./gi,'$1m').split(/(?<=[a-z\d)]{2}[.!?])\s+(?=[A-Z]|\d+%)/)[0])});
 let rel=null;
 for(const s of S){if(!/cancel|refund/i.test(s)||/partial(ly)? refund|50% refund/i.test(s)&&!/full(y)? refund|100% refund/i.test(s))continue;
  if(/non-?refundable|not refundable|no refund/i.test(s)&&!/free|full refund|100% refund|fully refundable/i.test(s))continue;
  const good=/\bfree\b|without (a |any )?(penalty|charge|fee|cost)|no (charge|fee|penalty|cost)|full refund|100% refund|fully refundable|refundable (until|before|through)|avoid (a |any )?(penalty|charge|fee)|not be charged|cancel[^.]*[€$£]\s?0(?![\d.,]*[1-9])/i.test(s);
  const bad=/(cancel\w*|made|if)[^.]{0,60}\b(after|later than|on or after|from)\b[^.]{0,80}(charg|fee|penalt|forfeit|non-?refundable|cost)/i.test(s)||/(charg|fee|penalt|forfeit)[^.]{0,80}\b(after|later than)\b/i.test(s);
  if(!good&&!bad)continue;const ds=C.dates(s);
  if(!ds.length&&good&&start&&start.length>10&&!/\d+\s*-?(hours?|hrs?|days?|weeks?)\b/i.test(s)&&/\b(any ?time|up until|until|before)\b[^.\d]{0,20}\b(check-?in|pick-?up|arrival|start|reservation (starts|begins))/i.test(s))return{at:start,sure:false};
  if(ds.length){const w=ds.map(d=>({d,w:/\b(until|before|by|through|up to|prior to|till|after|later than|from|ends?|on)\b[^.]{0,45}$/i.exec(s.slice(0,d.i))})).find(x=>x.w)||(/refund|cancel/i.test(s)&&ds.length===1&&good&&s.length<90?{d:ds[0],w:['until']}:null);if(!w)continue;
   const ts=times(s),near=ts.find(t=>t.i>=w.d.e&&t.i-w.d.e<22)||ts.filter(t=>t.e<=w.d.i&&w.d.i-t.e<48).pop();const word=(/(before|prior to|on or after|from)/i.exec(w.w[0])||[''])[0];
   if(near)return{at:(near.mid&&near.i>w.d.i?w.d.d+'T23:59':w.d.d+'T'+near.t),sure:!w.d.odd&&!near.mid};return{at:(word?LAST(w.d.d,-1):w.d.d)+'T23:59',sure:false}}
  const m=/\b(\d{1,3}|one|two|three|seven)\s*[- ]?(hours?|hrs?|days?|weeks?)\b[^.]{0,30}\b(before|prior|in advance|ahead)/i.exec(s);
  if(m&&start&&!rel){const n={one:1,two:2,three:3,seven:7}[m[1].toLowerCase()]||+m[1];const u=/^h/i.test(m[2])?1:/^d/i.test(m[2])?24:168;const x=new Date(start.length>10?start:start+'T00:00');x.setHours(x.getHours()-n*u);rel={at:x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())+'T'+pad(x.getHours())+':'+pad(x.getMinutes()),sure:false,rel:m[0].replace(/\s+/g,' ')}}}
 return rel}

// ---- Dates with labels ----
// Finds the date and time that belong to a start label and an end label, whether they share a line or sit under each other.
function span(L,a,b,C){const read=(re,other)=>{for(const x of after(L,re,3)){if(/online|cancel|before check/i.test(x.line)&&!C.dates(x.rest).length)continue;let txt=x.rest,cut=other.exec(txt);const both=!!cut;if(cut)txt=txt.slice(0,cut.index);
   const used=[];if(!C.dates(txt).length||!times(txt).length)for(const n of x.next){if(other.test(n)||(re.test(n)&&C.dates(txt).length))break;if(C.dates(txt).length&&(C.dates(n).length||!times(n).length))break;used.push(n);txt+=' \n '+n}
   const d=C.dates(txt);if(d.length){const T=times(txt);return{d:d[0].d,t:T[0]?.t||'',odd:d[0].odd,i:x.i,ds:d,ts:T,both}}}
  return null};
 // "Check-in  Check-out" on one line with both dates below it
 for(let i=0;i<L.length;i++){const l=L[i],m=a.exec(l),n=m&&b.exec(l.slice(m.index+m[0].length));if(!m||!n||C.dates(l).length)continue;const txt=L.slice(i+1,i+4).join(' \n '),d=C.dates(txt),T=times(txt);if(d.length>=2)return{s:{d:d[0].d,t:T[0]?.t||'',odd:d[0].odd},e:{d:d[1].d,t:T[1]?.t||'',odd:d[1].odd}}}
 const at=(L,re)=>L.findIndex(l=>re.test(l)&&!/online/i.test(l));
 // Labels on two lines in a row, then the two dates
 const p=at(L,a);if(p>=0&&!C.dates(L[p]).length&&b.test(L[p+1]||'')&&!C.dates(L[p+1]).length){const txt=L.slice(p+2,p+7).join(' \n '),d=C.dates(txt),T=times(txt);if(d.length>=2)return{s:{d:d[0].d,t:T[0]?.t||'',odd:d[0].odd},e:{d:d[1].d,t:T[1]?.t||'',odd:d[1].odd}}}
 const s=read(a,b),e=read(b,a);if(s&&!e&&s.ds.length>1)return{s,e:{d:s.ds[1].d,t:s.ts[1]?.t||'',odd:s.ds[1].odd}};return{s,e}}
// "Check-in time: 3:00 PM" on its own
const loneTime=(L,re)=>{for(const x of after(L,re,1)){const t=times(x.rest)[0]||(x.rest.length<3||/^time/i.test(x.rest)?times(x.next[0]||'')[0]:null);if(t)return t.t}return''};

// ---- Flights ----
const NOTAPT=new Set('ALL AND ARE THE USD EUR GBP CAD AUD MXN JPY CHF PNR NOT YOU FOR SEP MAR MAY JUN JUL AUG OCT NOV DEC JAN FEB APR MON TUE WED THU FRI SAT SUN EST CST MST PST EDT CDT MDT PDT CET GMT UTC MRS MSG FAQ TSA WWW COM NEW DAY OFF OUT SEE ANY CAN HAS WAS OUR ONE TWO TAX FEE AIR VIA ETA ETD ARR DEP PDF APP ADD MAP BUS CAR ETK SSR'.split(' '));
function flights(L,C,airports){const T=L.join('\n');const known=airports?new Set(airports):null;const tok=[];let m;
 // Airport codes: in brackets, or on their own in capitals. Sea and similar words count only in brackets.
 let r=/\(([A-Z]{3})(?:\s*[-–,][^)]{0,40})?\)|(?<![A-Za-z0-9/-]|[^A-Z][A-Z]{1,2}-)([A-Z]{3})(?![A-Za-z0-9/])|(?<=\b[A-Z]{3}-)([A-Z]{3})(?![A-Za-z0-9/-])/g;while(m=r.exec(T)){const c=m[1]||m[2]||m[3];if(known&&!known.has(c))continue;if(!m[1]){if(!known||NOTAPT.has(c)&&!/(?:→|->|–|-|\bto)\s*$/.test(T.slice(Math.max(0,m.index-5),m.index))&&!/^\s*(?:→|->|–|-|\bto\b)\s*\(?[A-Z]{3}\b/.test(T.slice(m.index+3,m.index+12)))continue}else if(NOTAPT.has(c)&&!known)continue;tok.push({k:'a',v:c,i:m.index})}
 const nums=[];const addF=(i,e,airline,num)=>{if(!nums.some(x=>i<x.e&&e>x.i))nums.push({k:'f',i,e,airline,num})};
 r=/(?<![A-Za-z0-9])([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?0{0,3}(\d{1,4})(?![\dA-Za-z:/]|[.,]\d)/g;while(m=r.exec(T))if(CODES[m[1]]){const n=T.slice(m.index+m[0].length,m.index+m[0].length+12);if(/^\s*(am|pm|%)/i.test(n))continue;const bf=T.slice(Math.max(0,m.index-14),m.index);if(m[1]==='AM'&&/\d\s*$/.test(bf))continue;addF(m.index,m.index+m[0].length,CODES[m[1]],m[1]+' '+m[2])}
 const nm=Object.keys(NAMES).sort((a,b)=>b.length-a.length).map(rx).join('|');r=new RegExp('\\b('+nm+')\\s*(?:airlines?|airways)?[\\s,:-]*(?:(?:flight|flt)\\.?\\s*)?(?:number|no\\.?|#)?\\s*#?\\s*(\\d{1,4})(?![\\d:/%]|[.,]\\d|\\s*(?:am|pm|miles|points|hours?|bags?|passengers?)\\b)','gi');while(m=r.exec(T)){const a=NAMES[m[1].toLowerCase()];const code=Object.keys(CODES).find(k=>CODES[k]===a)||'';addF(m.index,m.index+m[0].length,a,(code?code+' ':'')+m[2])}
 r=/\b(?:flight|flt)\.?\s*(?:number|no\.?|#)?[\s:#]*(\d{1,4})(?![\d:/%]|[.,]\d|\s*(?:am|pm|of|hours?|hrs?|h|min|stops?)\b)/gi;const main=(()=>{const low=T.toLowerCase();let b='',at=1e9;for(const n in NAMES){const x=new RegExp('\\b'+rx(n)+'\\b').exec(low);if(x&&x.index<at&&(n.includes(' ')||/^(delta|southwest|jetblue|united|westjet|lufthansa|klm|allegiant|ryanair|easyjet|emirates|icelandair|iberia)$/.test(n))){at=x.index;b=NAMES[n]}}return b})();
 while(m=r.exec(T)){const code=main?Object.keys(CODES).find(k=>CODES[k]===main)||'':'';addF(m.index,m.index+m[0].length,main,(code?code+' ':'')+m[1])}
 if(!nums.length&&tok.length<2)return{legs:[],n:0};
 nums.sort((a,b)=>a.i-b.i);
 const D=C.dates(T).map(d=>({k:'d',v:d.d,i:d.i,odd:d.odd})),H=times(T).map(t=>({k:'t',v:t.t,i:t.i}));
 // Only look at the times and airports near flights: skip lines about checking in, boarding and cancelling.
 const skip=[];let p=0;for(const l of L){if(/\b(boarding (time|begins|starts)|boards|check-?in (opens|by|closes)|doors close|cancel|refund|layover|connection|arrive at the airport|hours before)\b/i.test(l)&&!/\b(depart|arriv(es|al|ing))\b/i.test(l))skip.push([p,p+l.length]);p+=l.length+1}
 const ok=x=>!skip.some(([a,b])=>x.i>=a&&x.i<b);
 const all=[...tok.filter(ok),...D.filter(ok),...H.filter(ok)].sort((a,b)=>a.i-b.i);
 const build=(lo,hi,f)=>{const g=all.filter(x=>x.i>=lo&&x.i<hi);const A=[];for(const x of g)if(x.k==='a'&&A[A.length-1]?.v!==x.v)A.push(x);const t=g.filter(x=>x.k==='t'),d=g.filter(x=>x.k==='d');
  const prev=all.filter(x=>x.k==='d'&&x.i<lo).pop();const from=A[0]?.v||'',to=A.find(x=>x.v!==from)?.v||'';
  // A date after the departure time belongs to the arrival when an earlier date is already known.
  const first=t[0]&&d.find(x=>x.i<t[0].i);let dd=first||(d[0]&&(!prev||!t[0]||d[0].i<(t[1]?.i??1e9))?d[0]:null)||prev||d[0];
  const seg=T.slice(lo,hi);const plus=/(\+\s?1\b(?!\s*[\d(])|\bnext day\b|\+1 day)/i.test(seg);let s='',e='';if(dd){s=dd.v+(t[0]?'T'+t[0].v:'');const d2=t[1]&&d.find(x=>x.i>dd.i&&x.v>dd.v&&x.i<t[1].i+30);let ed=d2&&(new Date(d2.v)-new Date(dd.v))<=2*864e5?d2.v:dd.v;if(t[1]){if(ed===dd.v&&(plus||t[1].v<t[0].v))ed=LAST(ed,1);e=ed+'T'+t[1].v}}
  const seat=/\bseats?\b[\s:#]*((?:\d{1,2}[A-L]\b[\s,/&]*)+)/i.exec(seg),tm=[...seg.matchAll(/\bterminal[\s:]+([A-Z]|\d{1,2}[A-Z]?)\b/gi)],gt=/\bgate[\s:]+([A-Z]?\d{1,3}[A-Z]?)\b/i.exec(seg);
  return{leg:{from,to,airline:f?.airline||'',num:f?.num||'',start:s,end:e,term:tm.length>1?tm[0][1]:'',gate:gt?.[1]||'',aterm:tm.length>1?tm[1][1]:'',seats:seat?seat[1].trim().replace(/[\s,/&]+$/,''):''},score:(from?1:0)+(to?2:0)+(t[0]?1:0)+(t[1]?1:0)+(dd?1:0),odd:dd?.odd}};
 let segs=[];
 if(nums.length){const fw=nums.map((f,i)=>build(f.i,nums[i+1]?.i??T.length,f)),bw=nums.map((f,i)=>build(i?nums[i-1].e:0,f.e,f));const sum=l=>l.reduce((a,x)=>a+x.score,0);
  // Lines such as "ORD to FCO UA 972 5:00 PM" put the airports first and the times after.
  const TL=L.map((l,i)=>({l,i:L.slice(0,i).reduce((a,x)=>a+x.length+1,0)}));const row=nums.map((f,i)=>{const x=TL.find(q=>f.i>=q.i&&f.i<=q.i+q.l.length);return build(x.i,x.i+x.l.length+1,f)});
  segs=[fw,bw,row].sort((a,b)=>sum(b)-sum(a))[0]}
 else{const A=[];for(const x of all)if(x.k==='a'&&A[A.length-1]?.v!==x.v)A.push(x);if(A.length>=2)segs=[build(0,T.length,null)]}
 // The same flight is often listed twice (summary, then details): keep the fuller one.
 const by=new Map();for(const s of segs){const l=s.leg,k=l.num?l.num+'|'+(l.start?.slice(0,10)||''):'x'+by.size;const o=by.get(k)||[...by.entries()].filter(([q,v])=>l.num&&q.startsWith(l.num+'|')&&(!l.start||!v.leg.start)).map(x=>x[1])[0];if(!o)by.set(k,s);else if(s.score>o.score){for(const [q,v] of by)if(v===o)by.set(q,s)}}
 const legs=[...by.values()].filter(s=>s.score>=2||s.leg.num);legs.sort((a,b)=>a.leg.start&&b.leg.start?(a.leg.start<b.leg.start?-1:1):0);
 return{legs:legs.map(s=>s.leg),odd:legs.some(s=>s.odd),n:nums.length}}
// Split flights into trips out and back: a gap of more than a day, or a stay of several hours before heading home again.
function trips(l){const g=[[]];l.forEach((x,i)=>{const p=l[i-1];if(p){const gap=x.start&&(p.end||p.start)?(new Date(x.start)-new Date(p.end||p.start))/36e5:0;const home=g[g.length-1][0].from;if(gap>24||(gap>8&&x.to&&x.to===home))g.push([])}g[g.length-1].push(x)});return g}

// ---- Names ----
const trimName=s=>s.replace(/\s*\([^)]*\)\s*$/,'').replace(/^(the reservation|your reservation)\b/i,'').replace(/^[\s:,–-]+|[\s:,.!–-]+$/g,'').replace(/\s+(is|has been|was|are)\s+(now\s+)?(confirmed|booked|complete).*$/i,'').trim();
const okName=s=>s&&s.length>2&&s.length<70&&!/[@$€£?]/.test(s)&&!/^(us|our)\b/i.test(s)&&!/^(your|you|we|the|a|this|hotel|property|details|reservation|booking|confirmed|confirmation|information|address|phone|policy|name)$/i.test(s)&&!/^(view|manage|print|check|see|get|modify|cancel|change|total|dear|hi|hello|thank|room|guest|please|contact|your)\b/i.test(s);
const cut=s=>s.split(/\s+(?:on|from|for)\s+(?=(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d))|[!|]|\s[–-]\s(?=confirm|reserv|book|itiner)|\.(?:\s|$)|\s+(?:is|has been|was)\s+/i)[0];
function named(L,labels,phrases){for(const re of labels)for(const a of after(L,re,1)){const v=trimName(a.rest||a.next[0]||'');if(okName(v)&&!times(v).length)return v}
 for(const re of phrases)for(const l of L){const m=re.exec(l);if(m){const v=trimName(cut(m[1]));if(okName(v))return v}}return''}

return function(text,o={}){
 const raw=clean(text);const L=drop(raw);const T=L.join('\n');const out={kind:'',title:'',provider:'',conf:'',refs:[],phone:'',ext:'',address:'',city:'',start:'',end:'',price:'',cur:'',status:'confirmed',legs:[],ret:null,free:'',check:[],extra:0};
 if(T.replace(/\W/g,'').length<20)return null;
 const C=context(o={...o});o.order=C.order(T);const fl=flights(L,C,o.airports);const good=fl.legs.filter(l=>l.num&&(l.from&&l.to||l.start.length>10&&l.end));out.kind=kindOf(T,good.length>0);if(!out.kind&&good.length)out.kind='flight';
 if(/\b(has been|was|is|been) cancell?ed\b|\bcancell?ation (confirmed|confirmation|number)\b/i.test(raw.slice(0,12).join(' '))){out.status='cancelled'}
 else if(/\b(request (has been )?(received|sent|pending)|awaiting confirmation|not yet confirmed|pending confirmation|waitlist)/i.test(raw.slice(0,15).join(' ')))out.status='pending';
 Object.assign(out,numbers(L));const k=out.kind;const pr=price(L);if(pr)Object.assign(out,pr);
 let odd=false;const put=(x,which)=>{if(!x)return;out[which]=x.d+(x.t?'T'+x.t:'');odd=odd||x.odd};
 const pair=(a,b,ta,tb)=>{const r=span(L,a,b,C);if(r.s&&!r.s.t)r.s.t=loneTime(L,ta||a);if(r.e&&!r.e.t)r.e.t=loneTime(L,tb||b);if(r.s&&r.e&&r.e.d<r.s.d)r.e=null;put(r.s,'start');put(r.e,'end')};
 const plain=()=>{for(let i=0;i<L.length;i++){if(/cancel|refund|copyright|©/i.test(L[i]))continue;const d=C.dates(L[i])[0];if(!d)continue;const near=[L[i],L[i+1]||'',L[i-1]||'',L[i+2]||''];let t=[];for(const n of near){if(/cancel/i.test(n))continue;t=times(n);if(t.length)break}put({d:d.d,t:t[0]?.t||'',odd:d.odd},'start');if(t[1]&&t[1].t>t[0].t)out.end=d.d+'T'+t[1].t;return}};
 let ad=null;
 if(k==='flight'){const g=trips(fl.legs);out.legs=g[0];if(g[1]?.length)out.ret=g[1];out.extra=g.slice(2).flat().length;odd=fl.odd;out.start=out.legs[0]?.start||'';out.end=out.legs[out.legs.length-1]?.end||'';if(!out.legs.length)plain()}
 else if(k==='hotel'){pair(/\b(?:check[\s-]?in|arrival|arrive|arriving)\b(?! online)/i,/\b(?:check[\s-]?out|departure|depart|departing|checkout)\b/i);
  if(!out.start){const r=L.map(l=>/cancel/i.test(l)?[]:C.dates(l)).find(d=>d.length===2&&d[1].d>d[0].d);if(r){put({d:r[0].d,t:loneTime(L,/check[\s-]?in/i),odd:r[0].odd},'start');put({d:r[1].d,t:loneTime(L,/check[\s-]?out/i),odd:r[1].odd},'end')}}
  ad=address(L,/^(?:(?:hotel|property|street)\s+)?(?:address|location|where)\b/i);
  out.title=named(L,[/^(?:hotel|property|accommodation|hotel name|property name)\s*:/i],[/^([A-Z][\w&' ]{2,40}) reservation (?:is |has been )?confirmed/,/(?:reservation|booking|stay|book(?:ed|ing)|room) (?:at|with) (?:the )?(.+)/i,/(?:looking forward to|excited to) (?:welcoming|host\w*) you (?:at|to) (?:the )?(.+)/i,/(?:choosing|thank you for booking(?: with)?|thanks for booking) (?:the )?(.+)/i,/^(?:subject:\s*)?welcome to (?:the )?(.+)/i,/\bat (?:the )?((?:Hotel|Inn|Resort|Albergo|Villa) [A-Z].+|[A-Z][\w&' ]+ (?:Hotel|Inn|Resort|Suites|Lodge))\b/]);
  {const i=L.findIndex(l=>/\bhosted by\b|^property id\b|^entire (home|place|cond|rental|cabin|villa)/i.test(l));if(i>0&&okName(L[i-1])&&!/^trip to/i.test(L[i-1])&&!C.dates(L[i-1]).length)out.title=trimName(L[i-1])}
  if(!out.title||SITES.includes(out.title)){out.title='';const cand=ad&&[L[ad.i-1],L[ad.i-2]].find(x=>okName(x||'')&&!/[:\d]/.test(x)&&!C.dates(x).length&&/[A-Z]/.test(x[0]));const h=L.find(l=>l.length<60&&/\b(hotel|inn|resort|suites?|lodge|marriott|hilton|hyatt|sheraton|westin|courtyard|hampton|b&b|villa|ritz|fairfield|residence|albergo|palazzo)\b/i.test(l)&&okName(l)&&!/[:.!]/.test(l)&&!/\b(room|bed|night|policy|book|reservation|confirm)/i.test(l));out.title=trimName(cand||h||'')}
  const site=firstOf(SITES,raw.join('\n'));if(site&&site!==out.title)out.provider=site}
 else if(k==='car'){pair(/\b(?:pick[\s-]?up)\b/i,/\b(?:drop[\s-]?off|return)\b/i);ad=address(L,/\bpick[\s-]?up (?:and return )?(?:location|address)\b|^(?:rental )?location\b|^address\b/i);out.provider=firstOf(CARS,T);const c=/\b((?:economy|compact|intermediate|midsize|mid-size|standard|full[- ]?size|premium|luxury)(?: (?:elite|crossover))?(?: (?:suv|car|sedan))?|minivan|(?:jeep|suv|pickup truck))\b/i.exec(T);out.title=[out.provider,c?c[1][0].toUpperCase()+c[1].slice(1):'rental car'].filter(Boolean).join(' ');if(!out.provider&&!c)out.title='Rental car'
  if(!ad){const v=named(L,[/\bpick[\s-]?up location\b/i,/^location\b/i],[]);if(v&&!C.dates(v).length)ad={v,i:-1}}}
 else if(k==='train'){pair(/\b(?:depart(?:s|ure|ing)?|leaves?|outbound)\b/i,/\b(?:arriv(?:es?|al|ing))\b/i);if(!out.start)plain();const v=firstOf(RAIL,T),n=/\btrain\s*(?:number|no\.?|#)?[\s:#]*([A-Z]{0,3}\s?\d{1,5})\b/i.exec(T);out.provider=[v,n?.[1]].filter(Boolean).join(' ');
  const lab=(re)=>{for(const a of after(L,re,1)){const x=trimName((a.rest||a.next[0]||'').split(/\s{2,}|,\s*(?=\d)/)[0]);if(okName(x)&&!C.dates(x).length&&!times(x).length)return x}return''};out.from=lab(/^(?:from|origin)\b\s*:?/i);out.to=lab(/^(?:to|destination)\b\s*:?/i);
  if(!out.from||!out.to)for(const l of L){const m=/^(?:.*?:\s*)?([A-ZÀ-Þ][\w.'À-ÿ ]{2,35}?)\s*(?:→|->|–|\bto\b)\s*([A-ZÀ-Þ][\w.'À-ÿ ]{2,35})(?:$|[,(])/.exec(l)||/^([A-Z][A-Za-z. ]+, [A-Z]{2})\s*[-–]\s*([A-Z][A-Za-z. ]+, [A-Z]{2})$/.exec(l);if(m&&!/\b(welcome|how|need|want|thank|ticket)\b/i.test(l)){out.from=trimName(m[1]);out.to=trimName(m[2]);break}}
  if(out.from&&out.to)out.title=out.from+' to '+out.to}
 else if(k==='cruise'){pair(/\b(?:embark(?:ation|s)?|sail(?:ing)? date|sails?|departure|departs?)\b/i,/\b(?:disembark(?:ation)?|debark(?:ation)?|return|arrival|ends?)\b/i);if(!out.start){const r=L.map(l=>C.dates(l)).find(d=>d.length===2&&d[1].d>d[0].d);if(r){put({...r[0],t:''},'start');put({...r[1],t:''},'end')}else plain()}
  const line=firstOf(LINES_,T),ship=named(L,[/^(?:ship|vessel)(?: name)?\b\s*:?/i],[/\b(?:aboard|onboard|on board)\s+(?:the )?([A-Z][\w']+(?: (?:of|the)(?= [A-Z])| [A-Z][\w']+){0,4})/]);out.provider=line||'';out.ship=ship||'';
  // Only a cabin number, never a cabin type such as "Balcony" or "guarantee".
  {const m=/\b(?:stateroom|cabin)(?:\s*(?:number|no\.?|#))?\s*[:#]?\s*([A-Z]{0,2}\d{3,5})\b/i.exec(T);if(m)out.cabin=m[1].toUpperCase()}
  {const l=L.find(l=>/\b(?:final|remaining) (?:payment|balance)\b|\bbalance\b.*\bdue\b/i.test(l)&&C.dates(l).length===1);if(l){out.due=C.dates(l)[0].d;out.check.push('the balance due date')}}
  out.title=(/\b(\d{1,2})[- ]night\b[^\n.!]{0,40}?\bcruise\b/i.exec(T)||[''])[0]||(ship?ship+' cruise':line?line+' cruise':'')}
 else if(k){pair(/^(?:enter after|arriving|parking start|starts?|from|check[\s-]?in|drop[\s-]?off)\b/i,/^(?:exit before|leaving|parking end|ends?|until|to|check[\s-]?out|pick[\s-]?up)\b/i);if(!out.start)plain();
  ad=address(L,/^(?:meeting point|address|location|where|venue|restaurant address|facility address)\b/i);
  if(k==='dining'){out.title=named(L,[/^restaurant\s*:/i],[/(?:reservation|table|booking|dining|booked) (?:is |has been )?(?:confirmed )?at (?:the )?(.+)/i,/(?:looking forward to seeing you at) (.+)/i]);{const i=L.findIndex(l=>/^(table for|party of)\b/i.test(l));if(!out.title&&i>0&&okName(L[i-1])&&!/opentable|resy|confirm/i.test(L[i-1]))out.title=trimName(L[i-1])}out.provider=firstOf(TABLES,T);const p=/\b(?:party of|table for|party size:?)\s*(\d{1,2})\b/i.exec(T);if(p)out.notes='Party of '+p[1]}
  else if(k==='tour'){out.title=named(L,[/^(?:tour|activity|experience|event|product)(?: name)?\s*:/i],[/\bconfirm(?:ed|ation)\s*:\s*(?!#?\S*\d)(.+)/i,/(?:booking|reservation|tickets?|booked|confirmed) (?:for|:) (?:the )?(.+)/i,/you're going (?:to|on) (?:the )?(.+)/i])||trimName(L.find(l=>l.length>8&&l.length<90&&/\b(tour|tickets?|excursion|cruise|class|tasting|admission)\b/i.test(l)&&!/[:.!?]/.test(l)&&!/\b(your|view|manage|print)\b/i.test(l))||'');out.provider=firstOf(TOURS,T);const mp=after(L,/^meeting (?:point|place|location)\b/i,1)[0];if(mp)out.meet=(mp.rest||mp.next[0]||'').slice(0,140)}
  else if(k==='parking'){out.provider=firstOf(LOTS,T);out.title=named(L,[/^(?:facility|lot|garage|parking (?:facility|location))(?: name)?\s*:/i],[/(?:reservation|parking) (?:at|for) (.+)/i])||out.provider||'Parking'}}
 if(ad){out.address=ad.v.slice(0,160)}
 const ph=phone(L,ad?ad.i:-1);if(ph&&k!=='flight')Object.assign(out,ph);
 if(['hotel','car','tour','dining'].includes(k))out.city=cityFrom(out.address,T,o.places);
 const f=['flight','train'].includes(k)?null:freeUntil(L,C,out.start);if(f&&(!out.start||f.at<=(out.end||out.start+'~'))){out.free=f.at;if(!f.sure)out.check.push(f.rel?'the free cancellation date, worked out from "'+f.rel+'"':'the time free cancellation ends')}
 if(odd)out.check.push('the dates, because the day and month could be read either way round');
 if(o.start&&out.start&&(out.start.slice(0,10)<LAST(o.start,-3)||out.start.slice(0,10)>LAST(o.end||o.start,3)))out.check.push('the dates, because they fall outside this trip');
 return out}})();
if(typeof module!=='undefined')module.exports=readConfirmation;
