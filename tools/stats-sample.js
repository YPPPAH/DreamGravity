// A made-up month of the game in the stand-in database's shape (server/memory-db.js), to look at the owner's stats
// page with (tools/play-local.mjs, /admin.html?sample) and for its tests. Every player and number is made up, and the
// same each time for one `now`.
import { OLD_CLOAKS } from '../js/data/looks.js';
import { CARDS } from '../js/data/cards.js';
import { T } from '../js/data/tuning.js';
import { newSave } from '../js/game/save.js';
import { mint, isStack, uidOf, countOf } from '../js/game/cards.js';
import { packCard } from '../js/game/cardrows.js';
import { makeRng } from '../js/game/rng.js';
import { playerXpFor } from '../js/game/player.js';
import { PLACE } from '../server/record.js';

export const NAMES=['Ana','Leo','Kim','Dan','Fay','Gus','Mia','Ben','Eli','Hana','Jun','Cat','Ivo','Noor'];
export function world(now, { id = (i) => `${String(i+1).padStart(8,'0')}-1111-4111-8111-111111111111`, spanDays = 45 } = {}) {
  const r = makeRng(77), D = 86400000, day = (ms) => new Date(ms).toISOString().slice(0,10), any = (l) => l[r.int(l.length)];
  const all = Object.values(CARDS), num = all.filter(c=>!isStack(c.id)&&c.rarity!=='event'&&c.kind!=='treasure').map(c=>c.id), stk = all.filter(c=>isStack(c.id)).map(c=>c.id), fish = all.filter(c=>c.kind==='fish').map(c=>c.id);
  const db={saves:{},saveCards:{},serials:{},cards:[],spots:{},joins:[],gifts:{},board:{},prizes:{},casino:{},casinoPrizes:{},trade:[],owed:[],sales:[],orders:[],finds:[],shakes:{},seen:{},otters:{},owners:[id(0)],stats:{days:{},users:{},cards:{},stages:{}}};
  const add=(o,k,v)=>{if(v)o[k]=k.startsWith('max.')?Math.max(o[k]||0,v):(o[k]||0)+v};
  const giveCard=(c,at)=>{const n=db.serials[c]=(db.serials[c]||0)+1;db.cards.push({card:c,n,owner:null,at});return n};
  NAMES.forEach((name,i)=>{
    const u=id(i), s=newSave(1000+i,now-(88-i*5)*D), big=1-i/16; delete s.cards;
    s.profile= i===4?undefined:{name,look:OLD_CLOAKS[i%OLD_CLOAKS.length]}; if(i===4) delete s.profile;
    s.coins=Math.round(400000*big**4)+r.int(9000); s.player={xp:playerXpFor(Math.max(1,Math.round(40*big)))}; s.progress={cleared:Math.round(95*big**1.3)}; s.fishing.xp=Math.round(40000*big*big);
    for(const k of Object.keys(s.counters)) s.counters[k]=Math.round(r.int(400)*big); s.counters.farm=Math.round(9000*big); s.counters.battle=Math.round(700*big); s.counters.pack=Math.round(900*big);
    for(let k=0;k<30;k++) s.stacks[any(stk)]=1+r.int(60);
    const rows=db.saveCards[u]={}, mine={creature:[],equipment:[],blessing:[]};
    for(let k=0;k<Math.round(150*big)+8;k++){const cid=any(num),m=r.int(30)===0?(r.int(8)?'gold':'rainbow'):undefined,at=now-Math.floor(r.next()**1.4*(85-i*4)*D); const card=mint(cid,r,0,at); if(m)card.m=m; card.n=giveCard(countOf(cid,m),at); card.xp=CARDS[cid].kind==='creature'?r.int(3000):0; const uid=uidOf(card); rows[uid]=packCard(uid,card); mine[CARDS[cid].kind]?.push(uid); s.index[cid]={n:(s.index[cid]?.n||0)+1,first:at,best:10};}
    for(let k=0;k<12;k++) s.index[any(fish)]={n:1+r.int(80),first:now,best:0,g:200+r.int(40000)};
    s.fishing.today={d:day(now),g:900+r.int(5000),bestFish:any(fish),fish:r.int(130),xp:900};
    s.squad=s.squad.map((_,k)=>({c:mine.creature[k]||null,e:mine.equipment[k]||null,b:mine.blessing[k]||null}));
    db.saves[u]={data:s,rev:5,lockUntil:0,at:now-[0,60e3,240e3,20*60e3,3600e3,2*3600e3,3*3600e3,5*3600e3,6*3600e3,D,1.2*D,4*D,9*D,16*D][i]}; if(i%3) db.seen[u]=db.saves[u].at-5000;
    if(i<9){const bet=2000+r.int(90000),net=r.int(16000)-9000;db.casino[u]={name,date:i<5?day(now):day(now-3*D),day:{bet,net,win:r.int(5000),game:'slots'},ever:{bet:bet*9,net:net*3,win:3000+r.int(30000),game:any(['slots','roulette','blackjack','dice'])}};}
  });
  for(let k=0;k<60;k++) giveCard(any(stk),now-60*D);     // (old numbered fish and materials: not to be counted)
  const PL=[...new Set(Object.values(PLACE))], moves=Object.keys(PLACE), packs=Object.keys(T.packs);
  for(let d=spanDays;d>=0;d--){ const at=now-d*D, k=day(at), o=db.stats.days[k]={}, us=db.stats.users[k]={}, cs=db.stats.cards[k]={};
    for(const u of NAMES.map((_,i)=>id(i)).filter((_,i)=>r.int(14)>=i*.7)){ const m=us[u]={here:1+r.int(90)}; for(const p of PL) if(r.int(3)) add(m,p,1+r.int(40)); add(m,'opened',r.int(40)); if(!r.int(8)) add(m,'refused',1+r.int(30)); add(m,'max.coins',100+r.int(8000)); if(d===1&&u===id(5))m.opened=214; if(d===2&&u===id(2))m['max.coins']=90000; }
    add(o,'coin+.tick',9000+r.int(9000)+(spanDays-d)*300); add(o,'coin+.sellFish',r.int(9000)); add(o,'coin+.finishBattle',r.int(2000)); add(o,'coin-.buyPack',8000+r.int(9000)+(spanDays-d)*150); add(o,'coin-.upgrade',r.int(5000)); add(o,'trade-.tradeBuy',r.int(9000)); add(o,'trade+.marketGot',r.int(9000));
    for(const p of packs){ if(T.packs[p].price!=null) add(o,`pack+.${p}.buyPack`,r.int(20)); add(o,`pack+.${p}.${any(['finishBattle','fishReel','openAdvent','claimLetter','forestClaim','forestFight','merchantTrade'])}`,r.int(6)); add(o,`pack-.${p}`,r.int(20)); }
    for(let j=0;j<40;j++){ add(o,`gone.${any(['feed','feed','feed','merchantTrade'])}.${any(num)}`,1+r.int(3)); add(o,`in.${any(stk)}`,1+r.int(30)); add(o,`out.${any(['craft','sellFish','cook','upgrade'])}.${any(stk)}`,1+r.int(20)); }
    for(const [g,k] of [['slots',.05],['wheel',.6],['shell',.05],['flip',.04],['roulette',.027],['twentyone',.06],['hilo',.09],['dice',.06],['duel',.05]]){ const n=2+r.int(g==='slots'?140:30), bet=n*(g==='wheel'?50:10+r.int(60)); add(o,`chip.${g}.n`,n); add(o,`chip.${g}.bet`,bet); add(o,`chip.${g}.back`,Math.round(bet*(1-k+(r.next()-.5)*.5))); add(o,`max.win.${g}`,50+r.int(900)); for(const u of Object.keys(us)) if(!r.int(3)) add(us[u],`casino.${g}`,1+r.int(8)); } add(o,'chip.wheel.free',r.int(6)); add(o,'chip.wheel.gift',r.int(90)); add(o,'pack+.materials.casinoWheel',r.int(5));
    // shakes (what fell) and what came out of packs (server/record.js shake. and pk.)
    for(const sc of ['outpost','forest','lake','river']) for(const kd of ['tree','bush','rock']){ const n=r.int(25); add(o,`shake.n.${sc}.${kd}`,n); for(let j=0;j<n;j++){ const t=any(['none','none','junk','junk','junk','uncommon','uncommon','rare','epic']); add(o,`shake.tier.${kd}.${t}`,1); if(t!=='none'){ const pool=stk.filter((id)=>CARDS[id].kind==='material'&&CARDS[id].rarity===(t==='junk'?'junk':t)); if(pool.length) add(o,`shake.got.${any(pool)}`,1); } } }
    if(!r.int(12)) add(o,`shake.tier.tree.treasure`,1);
    for(const p of packs.filter((x)=>Object.keys(T.packs[x].odds).length)){ const P=T.packs[p], n=r.int(p.startsWith('mutated')?3:18); add(o,`pk.n.${p}`,n); const ods=Object.entries(P.odds), all=ods.reduce((a,[,v])=>a+v,0); const kind=P.holds.material?'material':'creature';
      for(let j=0;j<n*3;j++){ let x=r.next()*all, rar=ods[0][0]; for(const [k,v] of ods){ if(x<v){rar=k;break;} x-=v; } const pool=Object.keys(CARDS).filter((id)=>CARDS[id].kind===kind&&CARDS[id].rarity===rar); if(!pool.length) continue; const id=any(pool); add(o,`pk.r.${p}.${rar}`,1); add(o,`pk.c.${p}.${id}`,1); if(P.mutation) add(o,`pk.m.${p}.${r.int(7)?'gold':'rainbow'}`,1); }
      if(P.up&&!r.int(15)) add(o,`pk.up.${p}`,1); }
    for(const st of [50,100,200,300,500,1000]) add(o,`move.${st}`,r.int(900)); if(!r.int(2)) add(o,'move.slow',r.int(5)); o['move.n']=Object.entries(o).filter(([x])=>/^move\.\d/.test(x)).reduce((a,[,v])=>a+v,0); add(o,'max.ms.openPack',300+r.int(2000)); add(o,'max.ms.none',200+r.int(900)); if(!r.int(12)) add(o,'error',1); if(!r.int(3)) add(o,'refused',r.int(20));
    for(const mode of ['hand','farm','forest']){ const F=mode==='hand'?80:mode==='farm'?500:50; add(o,`fights.${mode}`,F); if(mode!=='farm') add(o,`even.${mode}`,Math.round(F*.45));
      for(const c of num.filter((_,x)=>x%4===0||r.int(5)===0)){ const str=(makeRng(c.length*97+c.charCodeAt(1)).next()-.5)*.24, n=r.int(Math.ceil(F/6)); if(!n||(mode==='forest'&&CARDS[c].kind!=='creature'))continue; const en=mode==='farm'?0:Math.round(n*.45), ew=Math.min(en,Math.max(0,Math.round(en*(.5+str)+r.next()-.5)));
        cs[`${mode}.${c}`]={n,w:Math.min(n,Math.round(n*.7)),en,ew,ex:en/2,...(CARDS[c].kind==='creature'?{dn:n,dmg:n*(120+r.int(200)),team:n*600,taken:n*r.int(150),heal:n*r.int(40),alive:r.int(n+1)}:{dn:0,dmg:0,team:0,taken:0,heal:0,alive:0})}; } }
  }
  NAMES.forEach((_,i)=>{const c=db.saves[id(i)].data.progress.cleared, st=db.stats.stages[id(i)]={}; for(let k=Math.max(1,c-12);k<=c;k++) st[k]={tries:k%5===0?3+r.int(9):1+r.int(2),wonAt:now-Math.round((c-k+1)*(i%4===2?9:2)*D)}; if(i%2) st[c+1]={tries:4+r.int(25),wonAt:null};});
  for(let k=1;k<=90;k++){ const cid=any(num), card=mint(cid,r,0,now); card.n=giveCard(countOf(cid),now-r.int(80)*D); const s=r.int(14); let b=r.int(14); if(b===s)b=(b+1)%14; const auction=r.int(3)===0, listed=now-Math.round(r.next()*40*D), state=k>64?'open':any(['sold','sold','back','cancelled']);
    const l={id:k,seller:id(s),name:NAMES[s],count:countOf(cid),card,kind:CARDS[cid].kind,rarity:CARDS[cid].rarity,price:10*(5+r.int(90)),auction,bid:0,bidder:null,bidderName:'',bids:0,listed,ends:state==='open'?now+(k+1)*3600e3:listed+3*D,state:state==='sold'&&auction?'won':state};
    if(auction&&state!=='back'&&(state!=='open'||r.int(2))){l.bid=l.price+10*r.int(40);l.bids=1+r.int(8);l.bidder=id(b);l.bidderName=NAMES[b]} if(l.state==='sold'||l.state==='won'){l.buyer=id(b);l.soldAt=Math.min(now-1000,listed+Math.round(r.next()*2*D)); db.sales.push({item:cid,price:auction?l.bid:l.price,at:l.soldAt,listing:k});} db.trade.push(l); }
  for(let k=0;k<160;k++){const item=any(stk),at=now-Math.round(r.next()*40*D),n=1+r.int(6);for(let j=0;j<n;j++)db.sales.push({item,price:10+r.int(90),at,listing:undefined});}
  for(let k=1;k<=40;k++){const w=r.int(14),q=1+r.int(80),state=any(['open','open','done']);db.orders.push({id:k,user:id(w),name:NAMES[w],side:any(['sell','buy']),item:any(stk.slice(0,18)),price:5+r.int(120),qty:q,left:state==='done'?0:1+r.int(q),state,at:now-r.int(30)*D});}
  ['tide_pearl','golden_acorn','sunken_crown','golden_apple'].forEach((c,k)=>(db.saves[id(k*2)].data.index[c]={n:1,first:now,best:0},db.finds.push({id:k+1,user:id(k*2),name:NAMES[k*2],card:c,n:k+1,at:now-(k*4+1)*D})));
  // trades between players (the post box's offers, as server/memory-db.js swapAdd keeps them): swaps and gifts, most of
  // them taken; their own dice, so the numbers above stay the same
  { const q=makeRng(91), side=(at)=>{ const cards=[], stacks={}; for(let j=1+q.int(3);j>0;j--){ if(q.int(2)){ const cid=num[q.int(num.length)], c=mint(cid,q,0,at); c.n=1+q.int(60); cards.push(c); } else stacks[stk[q.int(stk.length)]]=1+q.int(25); } return {cards,stacks}; };
    db.swaps=[];
    for(let k=1;k<=70;k++){ const s=q.int(12); let t=q.int(12); if(t===s)t=(t+1)%12; const at=now-Math.round(q.next()**1.3*40*D), gift=q.int(3)===0, give=side(at), ask=gift?{cards:[],stacks:{}}:side(at);
      const state=k%9===0?'declined':k%11===0?'expired':k%13===0?'cancelled':k>66?'open':'done';
      db.swaps.push({id:k,from:id(s),fromName:NAMES[s],to:id(t),toName:NAMES[t],kind:gift?'gift':'swap',give,ask,took:state==='done'?(gift?{}:structuredClone(ask)):null,state,live:true,sentRev:1,tookRev:null,heart:gift&&q.int(2)===0,at,ends:at+3*D}); }
    // (Ivo gives Noor dear cards, again and again: what the page points out)
    num.filter((x)=>CARDS[x].rarity==='epic').slice(0,4).forEach((cid,k)=>{ const at=now-(k*2+1)*D-3600e3, c=mint(cid,q,0,at); c.n=900+k;
      db.swaps.push({id:71+k,from:id(12),fromName:NAMES[12],to:id(13),toName:NAMES[13],kind:'gift',give:{cards:[c],stacks:{}},ask:{cards:[],stacks:{}},took:{},state:'done',live:true,sentRev:1,tookRev:null,heart:k===0,at,ends:at+3*D}); }); }
  // by the hour, the last two days (as stats_add keeps them): busier in the evening, a few players an hour
  db.stats.hours={}; db.stats.hourUsers={};
  for(let h=Math.floor((now-48*3600e3)/3600e3)*3600e3;h<=now;h+=3600e3){ const busy=1+Math.round(3*Math.max(0,Math.sin((new Date(h).getHours()-7)/24*2*Math.PI))), x=(n)=>busy*r.int(n);
    db.stats.hours[h]={'coin+':x(900),'coin-':x(800),gone:x(6),in:x(40),out:x(25),'pack-':x(4),'move.n':x(120),'move.slow':r.int(4)?0:1,error:0,refused:r.int(6)?0:1};
    db.stats.hourUsers[h]=Object.fromEntries(NAMES.map((_,i)=>id(i)).filter(()=>r.int(6)<busy).map((u)=>[u,1])); }
  // what players did with each other, the last 20 days (server/record.js social.): their own dice, so the numbers above stay the same
  { const q=makeRng(57);
    for(let d=Math.min(spanDays,20);d>=0;d--){ const k=day(now-d*D), o=db.stats.days[k], us=db.stats.users[k];
      for(const u of Object.keys(us)){ const sn=q.int(3)?0:q.int(25);
        for(const [x,v] of [['chat',q.int(4)?q.int(30):0],['wave',q.int(6)],['heart',q.int(5)],['snow',sn],['hit',Math.round(sn*.7)],['met',q.int(4)]]) if(v){ add(us[u],`social.${x}`,v); add(o,`social.${x}`,v); } } } }
  for (const l of db.cards) l.owner=id(0);
  return db;
}
