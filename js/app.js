// 보석상 길드 — 화면, 로그인(Firebase Auth), 실시간 방(Firestore)
import {GEM,CARDS,NOB,cardFile,makeGame,apply,aiMove,legal,afford,goldNeed,findB,sum,lg} from './engine.js';
import {firebaseConfig} from './firebase-config.js';

const FB='https://www.gstatic.com/firebasejs/10.12.2/';
let fa=null,ff=null,auth=null,db=null,fbReady=false;
const configured=firebaseConfig&&firebaseConfig.apiKey&&!String(firebaseConfig.apiKey).includes('여기에');

/* ---------- 공통 도우미 ---------- */
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const BADC=new RegExp('['+[[0,31],[127,159],[8203,8207],[8232,8238],[8288,8303]].map(([a,b])=>String.fromCharCode(a)+'-'+String.fromCharCode(b)).join('')+']','g');
const clean=s=>String(s||'').replace(BADC,'').trim().slice(0,12);
const LVN=['','쉬움','보통','어려움'];
const AIN=['베네치아','피렌체','제노바','밀라노','나폴리'];
const TOKF=['white','blue','green','red','black','gold'].map(n=>'tokens/token_'+n+'.webp');
const lt=c=>GEM[c].lt?' lt':'';
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)}
function show(v){for(const k of ['auth','start','wait','game'])$(k).style.display=k===v?(k==='game'||k==='start'?'grid':'block'):'none'}

/* ---------- 상태 ---------- */
let user=null,profile=null;          // 로그인한 사용자와 users/{uid} 문서
let mode='none';                     // 'local' 혼자 하기 | 'online' 방
let S=null,code='',hostUid='',roomRef=null,unsubRoom=null,unsubPres=null,presTimer=0,driveTimer=0;
let pres={},enteredAt=0,aiPendingV=-1,reclaimV=-1,staleV=-1,recorded={};
let sel=[],dsel=[],localAiT=0,busy=false;
const me=()=>mode==='online'?(user&&user.uid):'me';
const seatMe=()=>S&&S.seats?S.seats.findIndex(x=>x.p===me()):-1;
const isHost=()=>mode==='local'||(user&&hostUid===user.uid);

/* ---------- Firebase 시작 ---------- */
async function initFirebase(){
  if(!configured){$('authMsg').textContent='아직 Firebase 설정이 비어 있어요. js/firebase-config.js를 채우면 로그인과 온라인 대전이 켜져요. 지금은 AI 연습만 가능해요.';$('authForm').style.display='none';return}
  try{
    const [appM,authM,fsM]=await Promise.all([import(FB+'firebase-app.js'),import(FB+'firebase-auth.js'),import(FB+'firebase-firestore.js')]);
    fa=authM;ff=fsM;const app=appM.initializeApp(firebaseConfig);auth=authM.getAuth(app);db=fsM.getFirestore(app);fbReady=true;
    authM.onAuthStateChanged(auth,async u=>{user=u;if(u){await loadProfile();if(mode==='none')goStart()}else{profile=null;if(mode!=='local')show('auth')}renderAcct()});
  }catch(e){console.error(e);$('authMsg').textContent='Firebase를 불러오지 못했어요. 인터넷 연결을 확인하세요.'}
}
async function loadProfile(){
  const ref=ff.doc(db,'users',user.uid);
  try{const sn=await ff.getDoc(ref);
    if(sn.exists())profile=sn.data();
    else{profile={name:clean(user.displayName)||'상인'+Math.floor(Math.random()*90+10),games:0,wins:0};await ff.setDoc(ref,{...profile,createdAt:ff.serverTimestamp()})}
  }catch(e){console.error(e);profile={name:clean(user.displayName)||'상인',games:0,wins:0}}
  $('nm').value=profile.name}

/* ---------- 로그인 화면 ---------- */
let signup=false;
function setTab(sg){signup=sg;$('tabIn').setAttribute('aria-selected',!sg);$('tabUp').setAttribute('aria-selected',sg);$('nickRow').style.display=sg?'block':'none';$('authGo').textContent=sg?'회원가입':'로그인';$('pw').autocomplete=sg?'new-password':'current-password';$('authMsg').textContent=''}
$('tabIn').onclick=()=>setTab(false);$('tabUp').onclick=()=>setTab(true);
const AUTHERR={'auth/invalid-email':'이메일 형식이 올바르지 않아요.','auth/email-already-in-use':'이미 가입된 이메일이에요. 로그인해 주세요.','auth/weak-password':'비밀번호는 6자 이상이어야 해요.','auth/invalid-credential':'이메일 또는 비밀번호가 맞지 않아요.','auth/wrong-password':'이메일 또는 비밀번호가 맞지 않아요.','auth/user-not-found':'가입되지 않은 이메일이에요.','auth/too-many-requests':'시도가 너무 많아요. 잠시 후 다시 해 주세요.','auth/network-request-failed':'인터넷 연결을 확인해 주세요.','auth/operation-not-allowed':'Firebase 콘솔에서 이메일/비밀번호 로그인이 꺼져 있어요.'};
const authErr=e=>AUTHERR[e&&e.code]||('문제가 생겼어요 ('+(e&&e.code||'알 수 없음')+')');
$('authForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!fbReady)return;const em=$('em').value.trim(),pw=$('pw').value;$('authMsg').textContent='';$('authGo').disabled=true;
  try{
    if(signup){const nick=clean($('nick').value);if(!nick)throw{code:'x',msg:'닉네임을 입력하세요.'};
      const c=await fa.createUserWithEmailAndPassword(auth,em,pw);await fa.updateProfile(c.user,{displayName:nick});
      profile={name:nick,games:0,wins:0};await ff.setDoc(ff.doc(db,'users',c.user.uid),{...profile,createdAt:ff.serverTimestamp()});$('nm').value=nick}
    else await fa.signInWithEmailAndPassword(auth,em,pw);
    $('pw').value='';
  }catch(err){$('authMsg').textContent=err.msg||authErr(err)}
  $('authGo').disabled=false});
$('resetBtn').onclick=async()=>{if(!fbReady)return;const em=$('em').value.trim();if(!em){$('authMsg').textContent='위에 이메일을 먼저 입력하세요.';return}
  try{await fa.sendPasswordResetEmail(auth,em);$('authMsg').textContent='비밀번호 재설정 메일을 보냈어요. 메일함(스팸함 포함)을 확인하세요.'}catch(err){$('authMsg').textContent=authErr(err)}};
$('guestBtn').onclick=()=>goStart();
function renderAcct(){
  const a=$('acct');
  if(user&&profile)a.innerHTML=`<span><b>${esc(profile.name)}</b>님 · 전적 <b class="num">${profile.wins||0}</b>승 / <b class="num">${profile.games||0}</b>판</span><button class="btn sm" id="outBtn">로그아웃</button>`;
  else a.innerHTML=`<span>로그인하지 않았어요 — AI 연습만 가능해요</span><button class="btn sm" id="inBtn">로그인</button>`;
  const o=$('outBtn');if(o)o.onclick=async()=>{await leaveRoom();await fa.signOut(auth);show('auth')};
  const i=$('inBtn');if(i)i.onclick=()=>show('auth');
  const on=!!(user&&fbReady);$('hostBtn').disabled=!on;$('joinBtn').disabled=!on;
  $('netNote').textContent=on?'방을 만들면 4자리 코드가 생겨요. 친구도 로그인한 뒤 코드를 입력하면 같은 테이블에 앉아요.':'친구와 하려면 로그인이 필요해요.'}
function goStart(){mode='none';show('start');renderAcct();$('status').textContent='게임을 준비하세요'}
function myName(){let n=clean($('nm').value);if(!n){n=(profile&&profile.name)||'상인'+Math.floor(Math.random()*90+10);$('nm').value=n}
  if(user&&profile&&n!==profile.name){profile.name=n;ff.updateDoc(ff.doc(db,'users',user.uid),{name:n}).catch(()=>{});renderAcct()}return n}

/* ---------- 혼자 하기 ---------- */
$('soloBtn').onclick=()=>{const n=myName(),k=+$('aiN').value,lv=+$('aiL').value;mode='local';code='';hostUid='';
  const seats=[{p:'me',n}];for(let i=0;i<k;i++)seats.push({p:'ai'+i,n:'AI '+AIN[i],ai:lv});S=makeGame(seats);afterLocal()};
function afterLocal(){render();clearTimeout(localAiT);if(!S||S.ph!=='play')return;const s=S.need?S.need.s:S.tu;if(!S.seats[s].ai)return;
  localAiT=setTimeout(()=>{if(mode!=='local'||!S||S.ph!=='play')return;runAI(S);afterLocal()},850)}
function runAI(g){const s=g.need?g.need.s:g.tu;let e=apply(g,s,aiMove(g,s));
  if(e){if(g.need){const t=g.pl[s].t.slice(),o=[];while(o.length<g.need.k){const c=t.indexOf(Math.max(...t));t[c]--;o.push(c)}apply(g,s,{t:'disc',g:o})}else apply(g,s,{t:'pass'})}}

/* ---------- 온라인: Firestore 트랜잭션 ---------- */
// fn(g, data)가 false를 돌려주면 취소, {g,host,del}을 돌려주면 그 내용으로 교체
async function mutate(fn,expectV){
  return ff.runTransaction(db,async tx=>{
    const sn=await tx.get(roomRef);if(!sn.exists())throw new Error('방이 사라졌어요');
    const d=sn.data();let g=JSON.parse(d.s);
    if(expectV!=null&&g.v!==expectV)return false;
    const r=fn(g,d);if(r===false)return false;
    if(r&&r.del){tx.delete(roomRef);return true}
    if(r&&r.g)g=r.g;
    g.v=(g.v||0)+1;
    const upd={s:JSON.stringify(g),v:g.v,ph:g.ph,updatedAt:ff.serverTimestamp()};
    if(r&&r.host)upd.host=r.host;
    if(r&&r.addMember)upd.members=ff.arrayUnion(r.addMember);
    tx.update(roomRef,upd);return true})}
function newCode(){const a='abcdefghjkmnpqrstuvwxyz23456789';let s='';for(let i=0;i<4;i++)s+=a[Math.floor(Math.random()*a.length)];return s}
$('hostBtn').onclick=async()=>{if(!user)return;const n=myName();$('hostBtn').disabled=true;
  try{for(let i=0;i<6;i++){const c=newCode(),ref=ff.doc(db,'rooms',c);
      const ok=await ff.runTransaction(db,async tx=>{const sn=await tx.get(ref);if(sn.exists())return false;
        const g={ph:'lobby',seats:[{p:user.uid,n}],log:[],v:1};
        tx.set(ref,{host:user.uid,members:[user.uid],s:JSON.stringify(g),v:1,ph:'lobby',createdAt:ff.serverTimestamp(),updatedAt:ff.serverTimestamp()});return true});
      if(ok){await enterRoom(c);return}}
    toast('방 코드를 만들지 못했어요. 다시 시도하세요.')}
  catch(e){console.error(e);toast('방을 만들지 못했어요: '+(e.code||e.message))}
  finally{renderAcct()}};
$('joinBtn').onclick=async()=>{if(!user)return;const c=$('codeIn').value.trim().toLowerCase();if(!/^[a-z0-9]{4}$/.test(c)){toast('4자리 방 코드를 입력하세요');return}
  const n=myName();roomRef=ff.doc(db,'rooms',c);$('joinBtn').disabled=true;
  try{let spect=false;
    await mutate(g=>{const st=g.seats.find(x=>x.p===user.uid);
      if(g.ph==='lobby'){if(st)st.n=n;else{if(g.seats.length>=4)throw new Error('자리가 꽉 찼어요');g.seats.push({p:user.uid,n})}}
      else if(!st)spect=true;
      return{addMember:user.uid}});
    if(spect)toast('이미 시작된 게임이라 관전으로 들어가요');
    await enterRoom(c)}
  catch(e){roomRef=null;toast(e.message==='방이 사라졌어요'?'이 코드의 방이 없어요':(e.message||'참가하지 못했어요'))}
  finally{renderAcct()}};
$('codeIn').addEventListener('keydown',e=>{if(e.key==='Enter')$('joinBtn').click()});

async function enterRoom(c){
  await leaveRoom(true);
  mode='online';code=c;roomRef=ff.doc(db,'rooms',c);pres={};enteredAt=Date.now();aiPendingV=-1;reclaimV=-1;staleV=-1;S=null;
  show('wait');$('wCode').textContent=c;$('wSeats').innerHTML='';$('wNote').textContent='불러오는 중…';
  unsubRoom=ff.onSnapshot(roomRef,sn=>{
    if(!sn.exists()){toast('방이 닫혔어요');leaveRoom();return}
    const d=sn.data();hostUid=d.host;try{S=JSON.parse(d.s)}catch(e){return}
    render();drive();reclaim();record()},
    err=>{console.error(err);toast('방에 연결할 수 없어요 ('+err.code+')');leaveRoom()});
  const pc=ff.collection(db,'rooms',c,'presence');
  unsubPres=ff.onSnapshot(pc,qs=>{pres={};qs.forEach(x=>{const t=x.data().t;pres[x.id]=t&&t.toMillis?t.toMillis():Date.now()});drive()},()=>{});
  const beat=()=>ff.setDoc(ff.doc(db,'rooms',c,'presence',user.uid),{t:ff.serverTimestamp(),n:myName()}).catch(()=>{});
  beat();presTimer=setInterval(beat,15000);driveTimer=setInterval(drive,2500)}
async function leaveRoom(silent){
  clearTimeout(localAiT);clearInterval(presTimer);clearInterval(driveTimer);
  if(unsubRoom)unsubRoom();if(unsubPres)unsubPres();unsubRoom=unsubPres=null;
  const wasOnline=mode==='online'&&roomRef&&S;
  if(wasOnline){
    const uid=user.uid;
    ff.deleteDoc(ff.doc(db,'rooms',code,'presence',uid)).catch(()=>{});
    if(S.ph==='lobby')await mutate((g,d)=>{if(g.ph!=='lobby')return false;g.seats=g.seats.filter(x=>x.p!==uid);
      if(d.host!==uid)return;const h=g.seats.find(x=>!x.ai);if(!h)return{del:true};
      g.seats=[h,...g.seats.filter(x=>x!==h)];return{host:h.p}}).catch(()=>{})}
  roomRef=null;S=null;code='';hostUid='';sel=[];dsel=[];closeM();
  if(!silent)goStart()}

// 접속 중인 사람 판정: 15초마다 신호를 보내므로 45초 넘게 조용하면 끊긴 것으로 봄
const fresh=uid=>uid===user.uid||(pres[uid]&&Date.now()-pres[uid]<45000);
// 지금 접속해 있는 사람 중 자리 번호가 가장 앞선 사람이 AI 진행과 연결 끊김 처리를 맡음
function drive(){
  if(mode!=='online'||!S||S.ph!=='play')return;
  const humans=S.seats.map((x,i)=>({x,i})).filter(o=>!o.x.ai&&fresh(o.x.p));
  if(!humans.length||humans[0].x.p!==user.uid)return;
  const stale=Date.now()-enteredAt>30000?S.seats.filter(x=>!x.ai&&!fresh(x.p)):[];
  if(stale.length&&staleV!==S.v){staleV=S.v;
    mutate(g=>{let ch=false;g.seats.forEach(x=>{if(!x.ai&&!fresh(x.p)){x.ai=2;x.away=1;lg(g,x.n+' 연결 끊김 — AI가 대신');ch=true}});return ch?undefined:false},S.v).catch(()=>{staleV=-1});return}
  const s=S.need?S.need.s:S.tu;
  if(S.seats[s].ai&&aiPendingV!==S.v){const v=S.v;aiPendingV=v;
    setTimeout(()=>{mutate(g=>{const a=g.need?g.need.s:g.tu;if(!g.seats[a].ai)return false;runAI(g)},v).catch(()=>{aiPendingV=-1})},850)}}
function reclaim(){
  if(mode!=='online'||!S||S.ph!=='play')return;const st=S.seats.find(x=>x.p===user.uid);
  if(!st||!st.away||reclaimV===S.v)return;reclaimV=S.v;
  mutate(g=>{const x=g.seats.find(y=>y.p===user.uid);if(!x||!x.away)return false;x.ai=0;x.away=0;lg(g,x.n+' 복귀')}).catch(()=>{reclaimV=-1})}
function record(){
  if(mode!=='online'||!S||S.ph!=='end'||!S.gid)return;const i=S.seats.findIndex(x=>x.p===user.uid);if(i<0)return;
  const key=S.gid+'_'+user.uid;if(recorded[key])return;recorded[key]=1;const win=S.win.includes(i);
  const b=ff.writeBatch(db);
  b.set(ff.doc(db,'rooms',code,'results',key),{uid:user.uid,win,pt:S.pl[i].pt,at:ff.serverTimestamp()});
  b.update(ff.doc(db,'users',user.uid),{games:ff.increment(1),wins:ff.increment(win?1:0)});
  b.commit().then(()=>{if(profile){profile.games=(profile.games||0)+1;profile.wins=(profile.wins||0)+(win?1:0)}}).catch(()=>{})}

/* ---------- 행동 보내기 ---------- */
async function act(m){
  if(!S)return;const i=seatMe();if(i<0)return;
  if(mode==='local'){const e=apply(S,i,m);if(e){toast(e);return}sel=[];dsel=[];closeM();afterLocal();return}
  if(busy)return;busy=true;
  try{await mutate(g=>{const s=g.seats.findIndex(x=>x.p===user.uid&&!x.ai);if(s<0)throw new Error('지금은 내 자리가 AI로 진행 중이에요');const e=apply(g,s,m);if(e)throw new Error(e)});sel=[];dsel=[];closeM()}
  catch(e){toast(e.message||'보내지 못했어요')}
  busy=false}

/* ---------- 그리기 ---------- */
function cardHTML(id,cls){const C=CARDS[id];return`<button class="card${cls||''}" data-id="${id}" style="background-image:url(${cardFile(id)})" aria-label="${GEM[C.c].n} 카드 ${C.p}점, 비용 ${C.k.map((n,c)=>n?GEM[c].n+' '+n:'').filter(Boolean).join(', ')}"></button>`}
const backHTML=(l,extra)=>`<div class="deck l${l}">${extra||''}</div>`;
function render(){
  if(!S)return;
  if(S.ph==='lobby'){show('wait');renderWait();return}
  show('game');
  try{renderBoard();renderSide();renderStatus();
    const k=$('modal').dataset.k;
    if(S.ph==='end')renderEnd();
    else if(S.need&&S.need.s===seatMe())renderDisc();
    else if(k==='disc'||k==='end')closeM();
    else if(k==='card'||k==='deck'){const id=+$('modal').dataset.id;if(k==='card'&&!findB(S,id)&&!(S.pl[seatMe()]||{r:[]}).r.some(x=>x%100===id))closeM()}
  }catch(e){console.error(e)}}
function renderStatus(){const i=seatMe();let t;
  if(S.ph==='end')t='게임 종료';
  else{const s=S.need?S.need.s:S.tu,nm=esc(S.seats[s].n);
    t=i<0?'관전 중 · '+nm+'의 차례':s===i?(S.need?'<b>보석 '+S.need.k+'개를 반납하세요</b>':'<b>내 차례예요</b>'):nm+(S.need?' 반납 중':'의 차례')+(S.seats[s].ai?' (AI 생각 중…)':'')}
  $('status').innerHTML=(code?'방 <b class="num">'+esc(code)+'</b> · ':'')+t+(S.fin&&S.ph==='play'?' · 마지막 라운드':'')}
const myTurn=()=>{const i=seatMe();return i>=0&&S.ph==='play'&&!S.need&&S.tu===i&&!S.seats[i].ai};
function renderBoard(){
  const i=seatMe(),P=i>=0?S.pl[i]:null,my=myTurn();
  let h=`<div class="nobles">${S.nb.map(n=>`<img class="noble" src="nobles/N${String(n+1).padStart(2,'0')}.webp" alt="귀족 3점: ${NOB[n].q.map((q,c)=>q?GEM[c].n+' '+q:'').filter(Boolean).join(', ')}">`).join('')}</div>`;
  for(let l=2;l>=0;l--){h+=`<div class="lvrow"><button class="deck l${l}" data-deck="${l}" aria-label="${l+1}단계 덱 ${S.dk[l]}장"><span><span class="num">${S.dk[l]}</span>${['Ⅰ','Ⅱ','Ⅲ'][l]}</span></button>`;
    for(const id of S.bd[l])h+=id>=0?cardHTML(id,my&&afford(P,CARDS[id])?' can':''):'<div class="slot"></div>';h+='</div>'}
  h+=`<div class="log">${S.log.map(x=>'<div>'+esc(x)+'</div>').join('')}</div>`;
  $('board').innerHTML=h}
function takeMove(){if(!sel.length)return null;if(sel.length===2&&sel[0]===sel[1])return S.b[sel[0]]>=4?{t:'two',g:sel[0]}:null;
  const av=[0,1,2,3,4].filter(c=>S.b[c]>0).length;return new Set(sel).size===sel.length&&sel.every(c=>S.b[c]>0)&&sel.length===Math.min(3,av)?{t:'take',g:sel.slice()}:null}
function renderSide(){
  const i=seatMe(),my=myTurn(),cnt=c=>sel.filter(x=>x===c).length;
  let b=`<div class="chips">${S.b.map((n,c)=>`<button class="chip" data-chip="${c}" style="background-image:url(${TOKF[c]})" aria-pressed="${cnt(c)>0}" aria-label="${GEM[c].n} ${n}개" ${c===5||!my||(n<1&&!cnt(c))?'disabled':''}><span class="n">${n}</span>${cnt(c)?`<span class="x">+${cnt(c)}</span>`:''}</button>`).join('')}</div>`;
  const v=takeMove();
  b+=my?`<div class="row"><button class="btn pri" id="takeBtn" ${v&&!busy?'':'disabled'}>${v?(v.t==='two'?GEM[v.g].n+' 2개 가져오기':'보석 '+v.g.length+'개 가져오기'):'은행에서 보석을 고르세요'}</button>${sel.length?'<button class="btn sm" id="clrBtn" style="flex:0 0 auto">취소</button>':''}</div><p class="note">카드를 누르면 구매·예약할 수 있어요. 같은 색을 두 번 누르면 2개 가져오기.</p>`
    :`<p class="note">${S.ph==='play'?(i<0?'관전 중이에요.':'다른 상인의 차례예요.'):''}</p>`;
  if(my){const m=legal(S,i);if(m.length===1&&m[0].t==='pass')b+='<button class="btn" id="passBtn">할 수 있는 행동이 없어요 — 패스</button>'}
  b+=`<div class="row"><button class="btn sm" id="quitBtn" style="flex:0 0 auto">${mode==='online'?'방 나가기':'그만하기'}</button></div>`;
  $('bank').innerHTML=b;
  $('players').innerHTML=S.pl.map((P,k)=>{const st=S.seats[k],mine=k===i,cur=S.ph==='play'&&(S.need?S.need.s:S.tu)===k;
    const off=mode==='online'&&!st.ai&&!fresh(st.p);
    return`<div class="pl${cur?' turn':''}"><div class="hd"><b>${esc(st.n)}${mine?' (나)':''}</b>${st.ai?`<span class="tag">${st.away?'자리 비움·AI 대신':'AI '+LVN[st.ai]}</span>`:off?'<span class="tag">연결 확인 중</span>':''}<span class="score">${P.pt}</span></div>
    <div class="mini">보석 ${P.t.map((n,c)=>n?`<span class="tk" style="background-image:url(${TOKF[c]})" title="${GEM[c].n}"><b>${n}</b></span>`:'').join('')||'없음'} <span style="margin-left:auto">${sum(P.t)}/10</span></div>
    <div class="mini">할인 ${P.bo.map((n,c)=>n?`<span class="sq${lt(c)}" style="--g:${GEM[c].f}">${n}</span>`:'').join('')||'없음'} · 카드 ${P.cc} · 귀족 ${P.nb.length}</div>
    ${P.r.length?`<div class="mini">예약</div><div class="res">${P.r.map(x=>mine||x<100?cardHTML(x%100,mine&&myTurn()&&afford(P,CARDS[x%100])?' can':''):backHTML(CARDS[x%100].l,'비공개')).join('')}</div>`:''}</div>`}).join('')}

/* ---------- 창(모달) ---------- */
function openM(k,h,id){const m=$('modal');m.dataset.k=k;m.dataset.id=id==null?'':id;$('mbox').innerHTML=h;m.style.display='grid';const f=$('mbox').querySelector('button:not([disabled])');f&&f.focus()}
function closeM(){$('modal').style.display='none';$('modal').dataset.k=''}
$('modal').addEventListener('click',e=>{if(e.target.id==='modal'&&!['disc','end'].includes($('modal').dataset.k))closeM()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!['disc','end'].includes($('modal').dataset.k))closeM()});
function cardModal(id){const i=seatMe(),P=i>=0?S.pl[i]:null,my=myTurn(),onB=!!findB(S,id),C=CARDS[id],gn=P?goldNeed(P,C):0;
  openM('card',`<div class="big">${cardHTML(id)}</div><p class="note" style="text-align:center">${GEM[C.c].n} 할인 +1 · ${C.p}점${P&&gn>0?' · 황금 '+gn+'개 필요':''}</p>
  <div class="row"><button class="btn pri" data-do="buy" ${my&&afford(P,C)?'':'disabled'}>구매</button>${onB?`<button class="btn" data-do="res" ${my&&P.r.length<3?'':'disabled'}>예약 ${S.b[5]>0?'(+황금)':''}</button>`:''}<button class="btn" data-do="x">닫기</button></div>`,id);
  $('mbox').onclick=e=>{const d=e.target.closest('[data-do]');if(!d)return;if(d.dataset.do==='x')closeM();else act({t:d.dataset.do,id})}}
function deckModal(l){const i=seatMe(),P=i>=0?S.pl[i]:null,my=myTurn();
  openM('deck',`<p><b>${l+1}단계 덱</b> — 남은 카드 ${S.dk[l]}장</p><p class="note">맨 위 카드를 보지 않고 예약해요. 다른 사람에게는 뒷면으로 보여요.</p>
  <div class="row"><button class="btn pri" data-do="resd" ${my&&P.r.length<3&&S.dk[l]>0?'':'disabled'}>비공개 예약</button><button class="btn" data-do="x">닫기</button></div>`,l);
  $('mbox').onclick=e=>{const d=e.target.closest('[data-do]');if(!d)return;if(d.dataset.do==='x')closeM();else act({t:'resd',l})}}
function renderDisc(){const P=S.pl[seatMe()],k=S.need.k,left=P.t.map((n,c)=>n-dsel.filter(x=>x===c).length);
  openM('disc',`<p><b>보석이 10개를 넘었어요.</b> ${k}개를 골라 반납하세요. (${dsel.length}/${k})</p>
  <div class="chips">${left.map((n,c)=>`<button class="chip" data-dc="${c}" style="background-image:url(${TOKF[c]})" ${n>0&&dsel.length<k?'':'disabled'} aria-label="${GEM[c].n} 반납"><span class="n">${n}</span></button>`).join('')}</div>
  <div class="row"><button class="btn pri" data-do="ok" ${dsel.length===k?'':'disabled'}>반납</button><button class="btn" data-do="reset">다시 고르기</button></div>`);
  $('mbox').onclick=e=>{const c=e.target.closest('[data-dc]');if(c){dsel.push(+c.dataset.dc);renderDisc();return}const d=e.target.closest('[data-do]');if(!d)return;if(d.dataset.do==='reset'){dsel=[];renderDisc()}else act({t:'disc',g:dsel.slice()})}}
function renderEnd(){if($('modal').dataset.k==='end')return;const order=S.pl.map((p,i)=>i).sort((a,b)=>S.pl[b].pt-S.pl[a].pt||S.pl[a].cc-S.pl[b].cc);
  openM('end',`<h2 style="margin:0">${S.win.map(i=>esc(S.seats[i].n)).join(', ')} 승리!</h2>
  <div>${order.map((i,r)=>`<div class="row" style="justify-content:space-between"><span>${r+1}. ${esc(S.seats[i].n)}</span><span class="num">${S.pl[i].pt}점 · 카드 ${S.pl[i].cc}</span></div>`).join('')}</div>
  <div class="row">${isHost()?'<button class="btn pri" data-do="again">같은 자리로 다시</button>':'<p class="note">방장이 새 게임을 시작할 수 있어요.</p>'}<button class="btn" data-do="quit">나가기</button></div>`);
  $('mbox').onclick=e=>{const d=e.target.closest('[data-do]');if(!d)return;closeM();if(d.dataset.do==='again')again();else quit()}}
function again(){const seats=S.seats.filter(x=>!x.away).map(x=>({p:x.p,n:x.n,ai:x.ai||0}));
  if(mode==='local'){S=makeGame(seats);afterLocal();return}
  mutate((g,d)=>{if(d.host!==user.uid)throw new Error('방장만 할 수 있어요');return{g:{ph:'lobby',seats:g.seats.filter(x=>!x.away).map(x=>({p:x.p,n:x.n,ai:x.ai||0})),log:[],v:g.v}}}).catch(e=>toast(e.message))}
function quit(){if(mode==='online')leaveRoom();else{clearTimeout(localAiT);S=null;closeM();goStart()}}

/* ---------- 판 위 클릭 ---------- */
$('board').addEventListener('click',e=>{const c=e.target.closest('[data-id]');if(c){cardModal(+c.dataset.id);return}const d=e.target.closest('[data-deck]');if(d)deckModal(+d.dataset.deck)});
$('players').addEventListener('click',e=>{const c=e.target.closest('[data-id]');if(c)cardModal(+c.dataset.id)});
$('bank').addEventListener('click',e=>{
  if(e.target.closest('#quitBtn')){quit();return}
  if(e.target.closest('#takeBtn')){const m=takeMove();if(m)act(m);return}
  if(e.target.closest('#clrBtn')){sel=[];renderSide();return}
  if(e.target.closest('#passBtn')){act({t:'pass'});return}
  const ch=e.target.closest('[data-chip]');if(!ch)return;const c=+ch.dataset.chip;
  if(sel.length===1&&sel[0]===c)sel=S.b[c]>=4?[c,c]:[];
  else if(sel.length===2&&sel[0]===c&&sel[1]===c)sel=[];
  else if(sel.includes(c))sel=sel.filter(x=>x!==c);
  else{if(sel.length===2&&sel[0]===sel[1])sel=[];if(sel.length<3)sel.push(c)}
  renderSide()});

/* ---------- 대기실 ---------- */
function renderWait(){
  $('wCode').textContent=code||'----';const h=isHost();
  $('wSeats').innerHTML=S.seats.map((x,i)=>`<div class="seat"><span class="num" style="color:var(--brass)">${i+1}</span><span class="who">${esc(x.n)}${x.p===me()?' (나)':''}</span>${x.ai?`<span class="tag">AI ${LVN[x.ai]}</span>`:x.p===hostUid?'<span class="tag">방장</span>':''}${h&&(x.ai||x.p!==me())?`<button class="btn sm" data-rm="${i}">빼기</button>`:''}</div>`).join('')+
    (S.seats.length<4?`<div class="seat" style="border-style:dashed;color:var(--mute)">빈자리 ${4-S.seats.length}개 — 친구가 코드로 들어오거나 AI로 채우세요</div>`:'');
  $('wHost').style.display=h?'flex':'none';$('addAi').disabled=S.seats.length>=4;$('goBtn').disabled=S.seats.length<2;
  $('wNote').textContent=h?(S.seats.length<2?'2명 이상이어야 시작할 수 있어요.':''):'방장이 게임을 시작하기를 기다리는 중…';
  $('status').innerHTML='대기실 · 방 <b class="num">'+esc(code)+'</b>'}
$('wSeats').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b||!isHost())return;const k=+b.dataset.rm;
  mutate((g,d)=>{if(d.host!==user.uid||g.ph!=='lobby')return false;g.seats.splice(k,1)}).catch(e=>toast(e.message))});
$('addAi').onclick=()=>{const lv=+$('wAiL').value;
  mutate((g,d)=>{if(d.host!==user.uid||g.ph!=='lobby'||g.seats.length>=4)return false;const used=g.seats.map(x=>x.n);
    g.seats.push({p:'ai'+Math.random().toString(36).slice(2,7),n:'AI '+(AIN.find(a=>!used.includes('AI '+a))||'상인'),ai:lv})}).catch(e=>toast(e.message))};
$('goBtn').onclick=()=>{mutate((g,d)=>{if(d.host!==user.uid||g.ph!=='lobby'||g.seats.length<2)return false;const ng=makeGame(g.seats.map(x=>({p:x.p,n:x.n,ai:x.ai||0})));ng.v=g.v;return{g:ng}}).catch(e=>toast(e.message))};
$('wLeave').onclick=()=>leaveRoom();

/* ---------- 시작 ---------- */
show('auth');setTab(false);renderAcct();initFirebase();
