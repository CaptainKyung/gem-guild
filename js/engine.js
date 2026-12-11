// 보석상 길드 — 규칙 엔진과 AI (브라우저와 Node 양쪽에서 동작)
const GEM=[{n:'다이아몬드',f:'#f5f5f2',lt:1},{n:'사파이어',f:'#2f6fd8'},{n:'에메랄드',f:'#1e9a5a'},{n:'루비',f:'#d23b3b'},{n:'오닉스',f:'#2b2b30'},{n:'황금',f:'#e6b52c',lt:1}];
const CK=[[0,3,0,0,0,0],[0,0,0,0,3,0],[0,0,0,3,0,0],[3,0,0,0,0,0],[0,0,3,0,0,0],[0,0,0,2,1,0],[1,0,0,0,2,0],[2,1,0,0,0,0],[0,2,1,0,0,0],[0,0,2,1,0,0],
[0,2,0,0,2,0],[0,0,2,0,2,0],[0,2,0,2,0,0],[2,0,0,2,0,0],[2,0,2,0,0,0],[0,1,1,1,1,0],[1,0,1,1,1,0],[1,1,0,1,1,0],[1,1,1,0,1,0],[1,1,1,1,0,0],
[3,1,0,0,1,0],[0,1,3,1,0,0],[1,3,1,0,0,0],[1,0,0,1,3,0],[0,0,1,3,1,0],[0,2,2,0,1,0],[1,0,2,2,0,0],[0,1,0,2,2,0],[2,0,1,0,2,0],[2,2,0,1,0,0],
[0,1,2,1,1,0],[1,0,1,2,1,0],[1,1,0,1,2,0],[2,1,1,0,1,0],[1,2,1,1,0,0],[0,0,4,0,0,1],[0,0,0,4,0,1],[0,0,0,0,4,1],[4,0,0,0,0,1],[0,4,0,0,0,1],
[0,0,3,2,2,1],[0,2,2,3,0,1],[2,3,0,0,2,1],[2,0,0,2,3,1],[3,2,2,0,0,1],[2,3,0,3,0,1],[0,2,3,0,3,1],[3,0,2,3,0,1],[0,3,0,2,3,1],[3,0,3,0,2,1],
[0,0,0,5,0,2],[0,5,0,0,0,2],[0,0,5,0,0,2],[0,0,0,0,5,2],[5,0,0,0,0,2],[0,0,1,4,2,2],[2,0,0,1,4,2],[4,2,0,0,1,2],[1,4,2,0,0,2],[0,1,4,2,0,2],
[0,0,0,5,3,2],[5,3,0,0,0,2],[0,5,3,0,0,2],[3,0,0,0,5,2],[0,0,5,3,0,2],[6,0,0,0,0,3],[0,6,0,0,0,3],[0,0,6,0,0,3],[0,0,0,6,0,3],[0,0,0,0,6,3],
[0,3,3,5,3,3],[3,0,3,3,5,3],[5,3,0,3,3,3],[3,5,3,0,3,3],[3,3,5,3,0,3],[0,0,0,0,7,4],[7,0,0,0,0,4],[0,7,0,0,0,4],[0,0,7,0,0,4],[0,0,0,7,0,4],
[3,0,0,3,6,4],[6,3,0,0,3,4],[3,6,3,0,0,4],[0,3,6,3,0,4],[0,0,3,6,3,4],[3,0,0,0,7,5],[7,3,0,0,0,5],[0,7,3,0,0,5],[0,0,7,3,0,5],[0,0,0,7,3,5]];
const CARDS=CK.map((r,i)=>({l:i<40?0:i<70?1:2,c:i%5,p:r[5],k:r.slice(0,5)}));
const cardFile=i=>'cards/L'+(i<40?1:i<70?2:3)+'-'+String(i+1).padStart(2,'0')+'.webp';
const NOB=[];
for(let c=0;c<5;c++){const q=[0,0,0,0,0];q[c]=4;q[(c+1)%5]=4;NOB.push({q})}
for(let c=0;c<5;c++){const q=[0,0,0,0,0];q[c]=3;q[(c+1)%5]=3;q[(c+2)%5]=3;NOB.push({q})}
const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dr=(g,l)=>g.D[l].length?g.D[l].pop():-1;
const sum=a=>a.reduce((x,y)=>x+y,0);
function lg(g,s){g.log.push(s);if(g.log.length>5)g.log.shift()}
function makeGame(seats){
  const n=seats.length,tk=[0,0,4,5,7][n];
  const D=[0,1,2].map(l=>shuf(CARDS.map((c,i)=>i).filter(i=>CARDS[i].l===l)));
  const g={D,gid:Math.random().toString(36).slice(2,10),ph:'play',seats,b:[tk,tk,tk,tk,tk,5],bd:[],nb:shuf([...Array(10).keys()]).slice(0,n+1),
    pl:seats.map(()=>({t:[0,0,0,0,0,0],bo:[0,0,0,0,0],pt:0,cc:0,r:[],nb:[]})),tu:0,fin:0,need:null,log:['게임 시작'],dk:[0,0,0],win:null,v:1};
  g.bd=[0,1,2].map(l=>[0,0,0,0].map(()=>dr(g,l)));g.dk=D.map(d=>d.length);return g}
function findB(g,id){for(let l=0;l<3;l++){const i=g.bd[l].indexOf(id);if(i>=0)return[l,i]}return null}
function goldNeed(P,C,t){let n=0;for(let c=0;c<5;c++)n+=Math.max(0,C.k[c]-P.bo[c]-(t||P.t)[c]);return n}
const afford=(P,C)=>goldNeed(P,C)<=P.t[5];
function pay(g,P,C){let gold=0;for(let c=0;c<5;c++){const req=Math.max(0,C.k[c]-P.bo[c]),u=Math.min(req,P.t[c]);P.t[c]-=u;g.b[c]+=u;gold+=req-u}P.t[5]-=gold;g.b[5]+=gold}
function apply(g,s,m){
  if(!g||g.ph!=='play')return'게임 중이 아니에요';
  if(!m||typeof m!=='object')return'잘못된 행동';
  const P=g.pl[s],nm=g.seats[s].n;
  if(g.need){
    if(g.need.s!==s||m.t!=='disc')return'토큰 반납을 기다리는 중이에요';
    const r=Array.isArray(m.g)?m.g:[];if(r.length!==g.need.k)return g.need.k+'개를 골라야 해요';
    const t=P.t.slice();for(const c of r){if(!(c>=0&&c<6)||t[c]<=0)return'가지고 있지 않은 토큰';t[c]--}
    r.forEach(c=>g.b[c]++);P.t=t;g.need=null;lg(g,nm+' · 토큰 '+r.length+'개 반납');return endT(g,s)}
  if(s!==g.tu)return'아직 차례가 아니에요';
  if(m.t==='take'){
    const raw=Array.isArray(m.g)?m.g:[],G=[...new Set(raw)],av=[0,1,2,3,4].filter(c=>g.b[c]>0).length;
    if(!G.length||G.length!==raw.length||G.length!==Math.min(3,av)||G.some(c=>!(c>=0&&c<5)||g.b[c]<1))return'서로 다른 보석 '+Math.min(3,av)+'개를 골라야 해요';
    G.forEach(c=>{g.b[c]--;P.t[c]++});lg(g,nm+' · '+G.map(c=>GEM[c].n).join('·')+' 가져감')}
  else if(m.t==='two'){const c=m.g;if(!(c>=0&&c<5)||g.b[c]<4)return'4개 이상 남은 색만 2개 가져올 수 있어요';g.b[c]-=2;P.t[c]+=2;lg(g,nm+' · '+GEM[c].n+' 2개 가져감')}
  else if(m.t==='res'){if(P.r.length>=3)return'예약은 3장까지';const pos=typeof m.id==='number'&&m.id>=0?findB(g,m.id):null;if(!pos)return'없는 카드';
    g.bd[pos[0]][pos[1]]=dr(g,pos[0]);P.r.push(m.id);if(g.b[5]>0){g.b[5]--;P.t[5]++}lg(g,nm+' · 카드 예약')}
  else if(m.t==='resd'){const l=m.l;if(P.r.length>=3)return'예약은 3장까지';if(!(l>=0&&l<3)||!g.D[l].length)return'덱이 비었어요';
    P.r.push(dr(g,l)+100);if(g.b[5]>0){g.b[5]--;P.t[5]++}lg(g,nm+' · '+(l+1)+'단계 덱에서 비공개 예약')}
  else if(m.t==='buy'){
    const id=m.id;if(typeof id!=='number'||!(id>=0&&id<CARDS.length))return'없는 카드';
    const pos=findB(g,id);let ri=-1;if(!pos){ri=P.r.findIndex(x=>x%100===id);if(ri<0)return'없는 카드'}
    const C=CARDS[id];if(!afford(P,C))return'보석이 부족해요';
    pay(g,P,C);if(pos)g.bd[pos[0]][pos[1]]=dr(g,pos[0]);else P.r.splice(ri,1);
    P.bo[C.c]++;P.pt+=C.p;P.cc++;lg(g,nm+' · '+GEM[C.c].n+' 카드 구매'+(C.p?' +'+C.p:''));
    const ni=g.nb.findIndex(i=>NOB[i].q.every((q,c)=>P.bo[c]>=q));
    if(ni>=0){P.nb.push(g.nb[ni]);P.pt+=3;g.nb.splice(ni,1);lg(g,nm+' · 귀족 방문 +3')}}
  else if(m.t==='pass'){lg(g,nm+' · 패스')}
  else return'알 수 없는 행동';
  g.dk=g.D.map(d=>d.length);
  const tot=sum(P.t);if(tot>10){g.need={s,k:tot-10};g.v++;return''}
  return endT(g,s)}
function endT(g,s){
  if(g.pl[s].pt>=15&&!g.fin){g.fin=1;lg(g,g.seats[s].n+' 15점 도달 — 이번 라운드가 마지막')}
  g.tu=(g.tu+1)%g.pl.length;
  if(g.fin&&g.tu===0){g.ph='end';const best=Math.max(...g.pl.map(p=>p.pt));const cand=g.pl.map((p,i)=>i).filter(i=>g.pl[i].pt===best);const mc=Math.min(...cand.map(i=>g.pl[i].cc));g.win=cand.filter(i=>g.pl[i].cc===mc)}
  g.v++;return''}
/* ---- AI ---- */
function targets(g,P){return[...g.bd.flat().filter(i=>i>=0),...P.r.map(x=>x%100)]}
function cval(g,P,C){const nh=g.nb.reduce((a,i)=>a+(NOB[i].q[C.c]>P.bo[C.c]?1:0),0);const early=Math.max(.25,1.4-P.pt/10);return C.p*2.2+early*(1+.7*nh)}
function deficit(P,C,t){let d=0;for(let c=0;c<5;c++)d+=Math.max(0,C.k[c]-P.bo[c]-t[c]);return Math.max(0,d-t[5])}
function potential(g,P,t){const a=targets(g,P).map(i=>{const C=CARDS[i];return cval(g,P,C)/Math.pow(1+deficit(P,C,t),1.25)}).sort((x,y)=>y-x);return(a[0]||0)+.5*(a[1]||0)+.25*(a[2]||0)}
function legal(g,s){
  const P=g.pl[s],ms=[];
  for(const id of targets(g,P))if(afford(P,CARDS[id]))ms.push({t:'buy',id});
  const av=[0,1,2,3,4].filter(c=>g.b[c]>0);
  if(av.length>=3){for(let a=0;a<av.length;a++)for(let b=a+1;b<av.length;b++)for(let c=b+1;c<av.length;c++)ms.push({t:'take',g:[av[a],av[b],av[c]]})}
  else if(av.length)ms.push({t:'take',g:av.slice()});
  for(let c=0;c<5;c++)if(g.b[c]>=4)ms.push({t:'two',g:c});
  if(P.r.length<3){for(const id of g.bd.flat())if(id>=0)ms.push({t:'res',id});for(let l=0;l<3;l++)if(g.dk[l]>0)ms.push({t:'resd',l})}
  if(!ms.length)ms.push({t:'pass'});return ms}
function score(g,s,m,lvl){
  const P=g.pl[s],base=potential(g,P,P.t);
  if(m.t==='buy'){const C=CARDS[m.id];const bo=P.bo.slice();bo[C.c]++;const nob=g.nb.some(i=>NOB[i].q.every((q,c)=>bo[c]>=q))?3:0;
    if(P.pt+C.p+nob>=15)return 1e4+P.pt+C.p+nob;return 40+C.p*12+nob*12+cval(g,P,C)*6-goldNeed(P,C)*2}
  if(m.t==='take'||m.t==='two'){const t=P.t.slice();if(m.t==='take')m.g.forEach(c=>t[c]++);else t[m.g]+=2;const over=Math.max(0,sum(t)-10);
    return (potential(g,P,t)-base)*25+(m.t==='take'?m.g.length:2)*.5-over*6}
  if(m.t==='res'){const C=CARDS[m.id];let v=cval(g,P,C)*4/(1+deficit(P,C,P.t))+(g.b[5]>0?4:0)-7;
    if(lvl>=3){g.pl.forEach((o,i)=>{if(i===s)return;if(afford(o,C)){if(o.pt+C.p>=15)v+=300;else if(C.p>=3)v+=8*C.p}})}
    if(sum(P.t)>=10)v-=6;return v}
  if(m.t==='resd')return(g.b[5]>0?3:0)-6-(sum(P.t)>=10?6:0);
  return-100}
function aiMove(g,s){
  const lvl=g.seats[s].ai||2,P=g.pl[s];
  if(g.need&&g.need.s===s){const t=P.t.slice(),dem=[0,0,0,0,0];for(const id of targets(g,P)){const C=CARDS[id],w=cval(g,P,C);for(let c=0;c<5;c++)dem[c]+=Math.max(0,C.k[c]-P.bo[c])*w}
    const out=[];for(let k=0;k<g.need.k;k++){let bc=-1,bv=-1e9;for(let c=0;c<5;c++)if(t[c]>0){const v=t[c]*3-dem[c]/4;if(v>bv){bv=v;bc=c}}if(bc<0)bc=5;t[bc]--;out.push(bc)}return{t:'disc',g:out}}
  const ms=legal(g,s);
  if(lvl===1&&Math.random()<.35)return ms[Math.floor(Math.random()*ms.length)];
  const noise=lvl===1?30:lvl===2?3:.2;let best=ms[0],bv=-1e9;
  for(const m of ms){const v=score(g,s,m,lvl)+Math.random()*noise;if(v>bv){bv=v;best=m}}return best}
export {GEM,CARDS,NOB,cardFile,makeGame,apply,aiMove,legal,afford,goldNeed,findB,sum,lg};
