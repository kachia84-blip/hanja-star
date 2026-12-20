/* 한자별탐험대 — 한국어문회 6급 300자. 하루 5단계, 망각곡선 복습, 단계 중간에 꺼도 그 자리에서 이어 하기 */
'use strict';
const $=s=>document.querySelector(s);
const APP=$('#app');
const KEY='hjb1';
const MIN=60e3,DAY=864e5;
const IV=[0,0,1,2,4,7,15,30];           // 단계별 다음 복습: 1단계=10분, 2단계부터 날짜(일)
const CH={};HJ.chars.forEach((o,i)=>{CH[o.c]=o;o.i=i;});
const ORDER=HJ.order;
const SAFE_ORD='一二三十人大日月山木土口中川小水火女子文上下'; // 한·중 필순이 같은 글자만 필순 문제로
const LOOK={};HJ.rel.look.forEach(g=>{for(const c of g)LOOK[c]=(LOOK[c]||'')+g.replace(c,'');});
const SOUND={};HJ.chars.forEach(o=>o.h.forEach(h=>{(SOUND[h[1]]=SOUND[h[1]]||[]).push(o.c);}));
const ANT={};HJ.rel['反'].forEach(p=>{const[a,b]=[...p];(ANT[a]=ANT[a]||new Set()).add(b);(ANT[b]=ANT[b]||new Set()).add(a);});
const SYN={};HJ.rel['同'].forEach(g=>{const cs=[...g];cs.forEach(c=>{SYN[c]=SYN[c]||new Set();cs.forEach(d=>{if(d!==c)SYN[c].add(d);});});});
const RD={};HJ.words.forEach(w=>{RD[w[0]]=w[1];});
const WSET=new Set(HJ.words.map(w=>w[0]));
const MEANS=HJ.words.filter(w=>w[2]).concat(HJ.idioms);
const NAME={rev:'복습',new:'새 글자',quiz:'시험 훈련',re10:'10분 뒤 다시 보기',write:'쓰기 노트',mini:'주간 점검'};
const DESC={rev:'잊어버리기 직전의 글자를 다시 봐요',new:'새 글자를 보고, 획순을 보고, 따라 써요',quiz:'진짜 시험처럼 여러 문제를 풀어요',re10:'아까 배운 글자, 아직 기억나나요?',write:'보지 않고 손으로 써 봐요',mini:'이번 주 배운 글자로 작은 시험!'};
const TNAME={hun:'훈음',rev:'한자 찾기',rd:'독음',wd:'한자어',ant:'반의어',syn:'유의어',idm:'완성형',hom:'동음이의어',mean:'뜻풀이',ord:'필순',wr:'한자 쓰기'};
const QUIZ=[['rd',4],['hun',3],['wd',2],['rev',2],['ant',1],['idm',1],['syn',1],['mean',1]];
const MINI=[['rd',11],['hun',7],['wr',3],['wd',4],['ant',1],['idm',1],['syn',1],['hom',1],['mean',1]];
const MOCK=[['rd',33],['hun',22],['wr',10],['wd',10],['ant',3],['idm',3],['syn',2],['hom',2],['mean',2],['ord',3]];
const BONUS_W=[15,60,20,5];const BONUS=[10,15,20,25],CAP=300; /* 보너스 시간(분)·하루 최대 점수 고정(12-20 탐험 3번이라 200→300) */
const RMAX=20; /* 탐험 한 번에 복습 최대 글자 수(나머지는 다음 탐험·남은 복습으로) */
function rmax(){return S.rmax||RMAX;} /* 복습 정답률 따라 10~40자 사이로 늘고 줆(rAdj) */
function rAdj(st){const n=st.f||0;if(n<5)return;const r=(st.fo||0)/n;if(r>=0.9){S.rmax=Math.min(40,rmax()+5);st.rb=addPts(20); /* 정답률 90% 이상 상 +20점 */}else if(r<0.7)S.rmax=Math.max(10,rmax()-5);}
const DMAX=35; /* 하루 보너스 시간 최대(분), 12-20 25→35 */
const MOCK_MIN=50,PASS=63;

/* ---------- 저장 ---------- */
function fresh(){return{v:1,name:'탐험대원',cards:{},next:0,day:0,pts:0,pday:'',ptoday:0,streak:0,sdate:'',done:'',dnd:'',dn:0,bank:0,bday:'',btoday:0,ses:null,mock:null,mh:[],coupons:[],log:{},
  set:{pin:'0000',bonus:[10,20,30],cap:300,newPer:11},ui:{tab:'home',mode:null},mute:false};}
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.v){const f=fresh();return Object.assign(f,s,{set:Object.assign(f.set,s.set||{}),ui:Object.assign(f.ui,s.ui||{})});}}catch(e){}return fresh();}
let S=load();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}}
(function prune(){const keep=dayKey(Date.now()-200*DAY);for(const k in S.log)if(k<keep)delete S.log[k];})();
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});

function dayKey(t){const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function dkey(){return dayKey(Date.now());}
function dayStart(t,add){const d=new Date(t);d.setHours(0,0,0,0);d.setDate(d.getDate()+(add||0));return d.getTime();}
function L(){const k=dkey();return S.log[k]||(S.log[k]={sec:0,r:0,w:0,n:0});}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function shuf(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const hun=c=>CH[c].h[0][0]+' '+CH[c].h[0][1];
const hunAll=c=>CH[c].h.map(x=>x[0]+' '+x[1]).join(' · ');
const gname=g=>g.replace('II','급Ⅱ').replace(/^(\d)$/,'$1급');

/* ---------- 점수 ---------- */
function addPts(n){const k=dkey();if(S.pday!==k){S.pday=k;S.ptoday=0;}const g=Math.max(0,Math.min(n,CAP-S.ptoday));S.ptoday+=g;S.pts+=g;return g;}
function doneCnt(){const t=dkey();return S.dnd===t?S.dn:S.done===t?1:0;} /* 오늘 끝낸 탐험 수(하루 3번까지) */
/* 보너스 시간: 실제 공부한 시간(S.bank 초)의 절반쯤이 가운데, 짧은 쪽이 더 잘 나오고 긴 쪽은 드묾. 하루 합계 최대 35분, 한 번 뽑기는 25분까지 */
function bLeft(){return S.bday===dkey()?Math.max(0,DMAX-S.btoday):DMAX;}
function bonusOpts(){const k=Math.max(1,Math.floor(S.pts/100)),min=S.bank/k/60,h=Math.min(20,Math.max(5,Math.round(min/2/5)*5)),cap=Math.min(DMAX,Math.floor(bLeft()/5)*5),o={};
  [[h-10,8],[h-5,25],[h,50],[h+5,12],[h+10,3]].forEach(([m,w])=>{if(m<5||m>25)return; /* 한 번 뽑기 최대 25분은 그대로 */m=Math.min(m,cap);o[m]=(o[m]||0)+w;});
  const sum=Object.values(o).reduce((a,b)=>a+b,0);return Object.keys(o).map(Number).sort((a,b)=>a-b).map(m=>[m,o[m]/sum]);}

/* ---------- 망각곡선(간격 반복) ---------- */
function schedule(lv,now){if(lv<=1)return now+10*MIN;if(lv>=8)return dayStart(now,60);return dayStart(now,IV[lv]);}
function grade(c,ok,slow){const k=S.cards[c];if(!k)return;const now=Date.now();
  if(ok){k.r=(k.r||0)+1;if(k.due>now)return;if(!(slow&&k.lv>=2))k.lv=Math.min(8,k.lv+1);k.due=schedule(k.lv,now);}
  else{k.w=(k.w||0)+1;if(k.lv>=2)k.l=(k.l||0)+1;k.lv=k.lv<=1?1:2;k.due=schedule(k.lv,now);}
  k.last=now;}
function bright(c){const k=S.cards[c];if(!k)return 0;const lv=k.lv;return lv>=8?6:lv>=7?5:lv>=5?4:lv>=4?3:lv>=3?2:1;}
function learned(){return ORDER.filter(c=>S.cards[c]);}
function poolOf(){const l=learned();return l.length>=4?l:ORDER.slice(0,Math.max(40,l.length));}
function dueList(){const now=Date.now();return learned().filter(c=>S.cards[c].due<=now)
  .sort((a,b)=>((S.cards[b].l||0)>=3)-((S.cards[a].l||0)>=3)||S.cards[a].due-S.cards[b].due).slice(0,80);}
function learnChar(c){const now=Date.now();if(!S.cards[c])S.cards[c]={lv:1,due:now+10*MIN,at:now,r:0,w:0,l:0};
  S.next=Math.max(S.next,ORDER.indexOf(c)+1);L().n++;}

/* ---------- 문제 만들기 ---------- */
function dChars(c,pool,n,soundFirst){const out=[],seen=new Set([c]),ans=hun(c);
  const add=x=>{if(out.length<n&&CH[x]&&!seen.has(x)&&hun(x)!==ans){seen.add(x);out.push(x);}};
  const look=shuf([...(LOOK[c]||'')]),snd=shuf(SOUND[CH[c].h[0][1]]||[]);
  (soundFirst?[snd,look]:[look,snd]).forEach(l=>l.slice(0,2).forEach(x=>{if(pool.includes(x))add(x);})); /* 배운 글자만 보기로 */
  shuf(pool).forEach(add);if(out.length<3)for(const x of shuf(ORDER)){if(out.length>=3)break;add(x);} /* 배운 글자로 모자랄 때만 3개까지 채움 */return out;}
function wordOf(c,tgs){const ws=CH[c].ws.map(i=>HJ.words[i]).filter(w=>w[0].length===w[1].length);if(!ws.length)return null;
  const full=tgs?ws.filter(w=>[...w[0]].every(x=>tgs.has(x))):[];if(tgs)return full.length?rnd(full):null; /* 안 배운 글자 든 낱말은 내지 않음 */return rnd(ws);}
function qHun(c,pool){const a=hun(c);return{t:'hun',c,a,ch:shuf([a,...dChars(c,pool,3).map(hun)])};}
function qRev(c,pool){return{t:'rev',c,a:c,ch:shuf([c,...dChars(c,pool,3)])};}
function qWr(c){return{t:'wr',c,a:c,ch:[]};}
function dueum(ch){const o=ch.charCodeAt(0)-0xAC00;if(o<0||o>11171)return ch;const L=Math.floor(o/588),V=Math.floor(o%588/28),T=o%28;
  const iy=[2,3,6,7,12,17,20].includes(V);let nl=L;if(L===5)nl=iy?11:2;else if(L===2&&iy)nl=11;return String.fromCharCode(0xAC00+nl*588+V*28+T);} // 첫소리 ㄹ·ㄴ → 두음법칙
const swapRd=(rd,j,x)=>rd.slice(0,j)+(j===0?dueum(x):x)+rd.slice(j+1);
function qRd(c,pool,tgs){const w=wordOf(c,tgs);if(!w)return qHun(c,pool);const[hz,rd]=w,idx=hz.indexOf(c),set=new Set([rd]),ch=[rd];
  for(const x of dChars(c,pool,6)){if(ch.length>=4)break;const v=swapRd(rd,idx,CH[x].h[0][1]);if(!set.has(v)){set.add(v);ch.push(v);}}
  for(let g=0;ch.length<4&&g<40;g++){const j=Math.floor(Math.random()*hz.length),v=swapRd(rd,j,CH[rnd(pool)].h[0][1]);if(!set.has(v)){set.add(v);ch.push(v);}}
  return{t:'rd',c,k:hz,a:rd,m:w[2],ch:shuf(ch)};}
function qWd(c,pool,tgs){const w=wordOf(c,tgs);if(!w)return qRev(c,pool);const[hz,rd]=w,idx=hz.indexOf(c),set=new Set([hz]),ch=[hz];
  for(const x of dChars(c,pool,8,true)){if(ch.length>=4)break;const v=hz.slice(0,idx)+x+hz.slice(idx+1);if(!set.has(v)&&!WSET.has(v)){set.add(v);ch.push(v);}}
  if(ch.length<4)return qRev(c,pool);return{t:'wd',c,k:hz,a:hz,rd,m:w[2],ch:shuf(ch)};}
function qAnt(tg,tgs,pool){const cs=tg.filter(c=>ANT[c]&&[...ANT[c]].some(x=>tgs.has(x)));if(!cs.length)return null;const k=rnd(cs),a=rnd([...ANT[k]].filter(x=>tgs.has(x)));
  const ex=new Set([k,...ANT[k]]);const d=shuf(pool.filter(x=>!ex.has(x))).slice(0,3);if(d.length<3)return null;return{t:'ant',c:a,k,a,ch:shuf([a,...d])};}
function qSyn(tg,tgs,pool){const cs=tg.filter(c=>SYN[c]&&[...SYN[c]].some(x=>tgs.has(x)));if(!cs.length)return null;const k=rnd(cs),a=rnd([...SYN[k]].filter(x=>tgs.has(x)));
  const ex=new Set([k,...SYN[k]]);const d=shuf(pool.filter(x=>!ex.has(x))).slice(0,3);if(d.length<3)return null;return{t:'syn',c:a,k,a,ch:shuf([a,...d])};}
function qIdm(tg,tgs,pool){const is=HJ.idioms.filter(x=>[...x[0]].every(c=>tgs.has(c)));if(!is.length)return null;const[hz,rd,m]=rnd(is),j=Math.floor(Math.random()*hz.length),a=hz[j];
  return{t:'idm',c:a,k:hz,j,rd,m,a,ch:shuf([a,...dChars(a,pool,3).filter(x=>!hz.includes(x)).concat(dChars(a,ORDER,6).filter(x=>!hz.includes(x))).slice(0,3)])};}
function qHom(tg,tgs,pool){const ok=w=>[...w].every(c=>tgs.has(c));const ps=HJ.rel['音'].filter(p=>ok(p[0])&&ok(p[1]));if(!ps.length)return null;
  const[k,a]=shuf(rnd(ps)),rd=RD[k]||RD[a];const d=shuf(HJ.words.filter(w=>w[0].length===2&&w[1]!==rd&&w[0]!==a&&w[0]!==k&&ok(w[0]))).slice(0,3).map(w=>w[0]);
  if(d.length<3)return null;return{t:'hom',c:a[0],k,rd,a,ch:shuf([a,...d])};}
function qMean(tg,tgs,pool){const ok=w=>[...w].every(c=>tgs.has(c));const its=MEANS.filter(x=>ok(x[0]));if(!its.length)return null;const it=rnd(its);
  const d=shuf(MEANS.filter(x=>x[2]!==it[2])).slice(0,3).map(x=>x[2]);return{t:'mean',c:it[0][0],k:it[0],rd:it[1],a:it[2],ch:shuf([it[2],...d])};}
function qOrd(tg,tgs){const cs=[...SAFE_ORD].filter(c=>tgs.has(c)&&CH[c].n>=3);if(!cs.length)return null;const c=rnd(cs),n=CH[c].n,k=1+Math.floor(Math.random()*n);
  const nums=[];for(let i=1;i<=Math.max(n,4);i++)if(i!==k)nums.push(i);const ch=[k,...shuf(nums).slice(0,3)].sort((x,y)=>x-y).map(x=>x+'번째');return{t:'ord',c,s:k,a:k+'번째',ch};}
function make(t,tg,tgs,pool){const pick=f=>{const a=tg.filter(f);return a.length?rnd(a):null;};let c;
  switch(t){
    case'hun':return qHun(rnd(tg),pool);
    case'rev':return qRev(rnd(tg),pool);
    case'rd':c=pick(x=>CH[x].ws.length);return c?qRd(c,pool,tgs):null;
    case'wd':c=pick(x=>CH[x].w&&CH[x].ws.length);return c?qWd(c,pool,tgs):null;
    case'wr':c=pick(x=>CH[x].w);return c?qWr(c):null;
    case'ant':return qAnt(tg,tgs,pool);
    case'syn':return qSyn(tg,tgs,pool);
    case'idm':return qIdm(tg,tgs,pool);
    case'hom':return qHom(tg,tgs,pool);
    case'mean':return qMean(tg,tgs,pool);
    case'ord':return qOrd(tg,tgs);}
  return null;}
function genSet(spec,tg,pool){const tgs=new Set(tg),used=new Set(),out=[];
  for(const[t,n]of spec)for(let i=0;i<n;i++){let q=null;
    const key=q=>q.t+(q.t==='ord'?q.c:q.a);
    for(let k=0;k<25&&!q;k++){q=make(t,tg,tgs,pool);if(q&&used.has(key(q)))q=null;}
    if(!q)q=qHun(rnd(tg),pool);used.add(key(q));out.push(q);}
  return out;}
function revQ(c,pool,tgs){const k=S.cards[c],o=CH[c],r=Math.random();
  if(k.lv<=2)return r<.6?qHun(c,pool):qRev(c,pool);
  if(k.lv<=4)return r<.5&&o.ws.length?qRd(c,pool,tgs):r<.75?qRev(c,pool):qHun(c,pool);
  return r<.5&&o.ws.length?qRd(c,pool,tgs):r<.8&&o.w&&o.ws.length?qWd(c,pool,tgs):qHun(c,pool);}
function genWrite(ses){const nst=ses.steps.find(s=>s.k==='new');const today=(nst?nst.list:[]).filter(c=>CH[c].w&&S.cards[c]).slice(0,6);const now=Date.now();
  const ws=c=>{const k=S.cards[c];return(k.wb||0)*3-(k.wg||0)+(now-(k.wt||k.at||0))/DAY*.3;};
  const old=learned().filter(c=>CH[c].w&&!today.includes(c)).sort((a,b)=>ws(b)-ws(a)).slice(0,8-today.length);
  return shuf(today.concat(old)).map(qWr);}
function genStep(ses,k){const tg=learned(),pool=poolOf();
  if(k==='quiz')return tg.length?shuf(genSet(tg.length<15?QUIZ.map(([t,n])=>[t,Math.ceil(n*.7)]):QUIZ,tg,pool)):[];
  if(k==='mini')return tg.length?shuf(genSet(MINI,tg,pool)):[];
  if(k==='write')return genWrite(ses);
  if(k==='re10'){const nst=ses.steps.find(s=>s.k==='new');return shuf((nst?nst.list:[]).filter(c=>S.cards[c]).map((c,i)=>i%2?qRev(c,pool):qHun(c,pool)));}
  return[];}

/* ---------- 소리 ---------- */
function say(t){if(S.mute||!('speechSynthesis'in window))return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='ko-KR';u.rate=.9;speechSynthesis.speak(u);}catch(e){}}
const sayC=c=>say(CH[c].h.map(h=>h[0]+' '+h[1]).join(', '));
let AC;
function beep(ok){if(S.mute)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime;
  (ok?[660,880]:[220]).forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);o.type=ok?'sine':'triangle';o.frequency.value=f;
    g.gain.setValueAtTime(.0001,t+i*.09);g.gain.exponentialRampToValueAtTime(.12,t+i*.09+.02);g.gain.exponentialRampToValueAtTime(.0001,t+i*.09+.25);o.start(t+i*.09);o.stop(t+i*.09+.3);});}catch(e){}}

/* ---------- 획순(Hanzi Writer) ---------- */
const hex=c=>c.codePointAt(0).toString(16).toUpperCase();
const sData={};
function getS(c){return sData[c]||(sData[c]=fetch('data/s/'+hex(c)+'.json').then(r=>r.json()));}
const loader=(c,ok,err)=>{getS(c).then(ok).catch(err);};
function mkW(el,c,o){return HanziWriter.create(el,c,Object.assign({width:234,height:234,padding:16,strokeColor:'#2b2420',outlineColor:'#d9cfbf',highlightColor:'#c8392b',
  drawingColor:'#2b2420',drawingWidth:24,showCharacter:false,showOutline:true,strokeAnimationSpeed:1,delayBetweenStrokes:300,charDataLoader:loader},o||{}));}
let animRun=0;
function playStrokes(w,c,cnt,done){const run=++animRun,n=CH[c].n;let i=0;
  const step=()=>{if(run!==animRun)return;if(i>=n){if(cnt)cnt.textContent='획순 '+n+'획 끝!';if(done)done();return;}
    if(cnt)cnt.textContent='획순 '+(i+1)+' / '+n;w.animateStroke(i,{onComplete:()=>{i++;setTimeout(step,350);}});};
  Promise.resolve(w.hideCharacter({duration:0})).then(()=>setTimeout(step,450));}
function strokeSvg(el,c,hi){getS(c).then(d=>{el.innerHTML='<svg viewBox="0 0 1024 1024" width="190" height="190"><g transform="translate(0,900) scale(1,-1)">'+
  d.strokes.map((p,i)=>'<path d="'+p+'" fill="'+(i===hi-1?'#c8392b':'#2b2420')+'"/>').join('')+'</g></svg>';});}

/* ---------- 모달 ---------- */
function openM(h){$('#mbox').innerHTML=h;$('#modal').classList.remove('hidden');}
let mRun=0; /* 도감 카드 획순 재생 번호: 카드를 닫으면 그 재생만 멈춤 */
function closeM(){$('#modal').classList.add('hidden');if(mRun&&mRun===animRun)animRun++;mRun=0;}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeM();});
function toast(t){openM('<h2>'+t+'</h2><button class="btn" onclick="closeM()">확인</button>');}
let pinOk=false;
function askPin(cb){openM('<h2>🔑 부모 비밀번호</h2>'+(S.set.pin==='0000'?'<div class="sub">처음 비밀번호는 0000이에요. 부모 화면에서 꼭 바꿔 주세요.</div>':'')+
  '<input class="pin" id="pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off"><div class="fb no" id="pinfb"></div><div class="row"><button class="btn ghost" onclick="closeM()">취소</button><button class="btn" id="pinok">확인</button></div>');
  const go=()=>{if($('#pin').value===S.set.pin){pinOk=true;closeM();cb();}else{$('#pinfb').textContent='비밀번호가 달라요';$('#pin').value='';}};
  $('#pinok').onclick=go;$('#pin').onkeydown=e=>{if(e.key==='Enter')go();};setTimeout(()=>$('#pin').focus(),50);}

/* ---------- 화면 공통 ---------- */
let tick=null;
function render(){animRun++;if(tick){clearInterval(tick);tick=null;}if(window.speechSynthesis)try{speechSynthesis.cancel();}catch(e){}
  const m=S.ui.mode;
  if(m==='ses'&&S.ses){navShow(false);vSes();}
  else if(m==='mock'&&S.mock){navShow(false);vMock();}
  else{S.ui.mode=null;navShow(true);({home:vHome,coll:vColl,exam:vExam,reward:vReward,parent:vParent}[S.ui.tab]||vHome)();}
  window.scrollTo(0,0);}
function navShow(on){$('#nav').classList.toggle('hidden',!on);document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===S.ui.tab));}
$('#nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;S.ui.tab=b.dataset.t;save();render();};
function quit(){S.ui.mode=null;save();render();toast('저장했어요 💾<br><small style="font-weight:500">다음에 「이어서 하기」를 누르면 지금 자리부터 시작해요.</small>');}

/* ---------- 홈 ---------- */
function planOf(){const ses=S.ses;if(ses)return ses.steps;const day=S.day+1,weekly=day%7===0;
  const nNew=Math.min(day<=6?6:S.set.newPer,ORDER.length-S.next),due=Math.min(rmax(),dueList().length);
  const st=[{k:'rev',n:due}];if(weekly)st.push({k:'mini',n:30});else st.push({k:'new',n:nNew},{k:'quiz',n:15});st.push({k:'write',n:8});return st;}
function estMin(st){const n=st.n!=null?st.n:st.k==='new'?st.list.length:st.q?st.q.length:st.k==='quiz'?15:st.k==='mini'?30:st.k==='write'?8:(S.ses&&(S.ses.steps.find(s=>s.k==='new')||{list:[]}).list.length)||0;
  const per={rev:8,new:150,quiz:15,re10:8,write:40,mini:15}[st.k];return{n,m:Math.max(1,Math.round(n*per/60))};}
function stepSub(st){const e=estMin(st);return st.k==='new'?e.n+'자':st.k==='rev'?e.n+'자':e.n+(st.k==='write'?'자':'문제');}
function vHome(){const ses=S.ses,today=dkey(),doneToday=!ses&&doneCnt()>=3,more=!ses&&doneCnt()>=1&&doneCnt()<3,day=ses?ses.day:doneToday?S.day:S.day+1,weekly=ses?ses.weekly:day%7===0;
  const plan=planOf(),L0=learned(),grad=L0.filter(c=>S.cards[c].lv>=8).length,cnt=[0,0,0,0,0,0,0];L0.forEach(c=>cnt[bright(c)]++);
  const dueNow=dueList().length;
  let steps='',no=0;plan.forEach((st,i)=>{const cur=ses&&!ses.extra&&i===ses.cur,done=ses?st.done:doneToday,e=estMin(st);if(doneToday)return; /* 오늘 3번 다 끝나면 목록 대신 완료 도장만 */if(!ses&&!doneToday&&e.n===0&&st.k!=='write')return;
    const m=done?(st.q||st.k==='new'?'✔':'✔'):cur?(st.k==='new'?(st.i)+'/'+st.list.length:st.q?Math.min(st.i,st.q.length)+'/'+st.q.length:'진행 중'):'약 '+e.m+'분';
    steps+=`<div class="step${done?' done':cur?' now':''}"><div class="no">${++no}</div><div class="t"><b>${NAME[st.k]}</b><span>${stepSub(st)}</span></div><div class="m">${m}</div></div>`;});
  let btn;
  if(ses&&!ses.extra){const st=ses.steps[ses.cur];btn=`<button class="btn red" id="go">이어서 하기 ▶ ${st?(ses.cur+1)+'단계 '+NAME[st.k]:''}</button>`;}
  else if(ses&&ses.extra)btn=`<button class="btn red" id="go">남은 복습 이어서 하기 ▶</button>`;
  else if(doneToday)btn=`<div class="box center"><span class="stamp">오늘 탐험 완료</span><div class="sub" style="margin-top:8px">내일 또 만나요! 매일 하는 게 제일 중요해요.</div></div>`+(dueNow?`<button class="btn ghost" id="extra">남은 복습 ${Math.min(rmax(),dueNow)}자 더 하기</button>`:'');
  else if(more)btn=`<div class="box center"><span class="stamp">오늘 탐험 ${doneCnt()}번 완료</span><div class="sub" style="margin-top:8px">더 하고 싶으면 내일 분량을 미리 할 수 있어요 (하루 3번까지)</div></div><button class="btn red" id="go">한 번 더 탐험 ▶ ${day}일차</button>`;
  else btn=`<button class="btn red" id="go">${day}일차 탐험 시작 ▶</button>`;
  const recent=L0.slice(-33);
  APP.innerHTML=`<div class="top"><div class="who">${esc(S.name)}<small>탐험 ${day}일차 · 🔥 ${S.streak}일 연속 · 오늘 ${Math.round(L().sec/60)}분</small></div><div class="seal">${day}<br>일차</div></div>
  ${weekly&&!doneToday?'<div class="tip">🗓️ 7일마다 돌아오는 주간 점검 날! 새 글자 없이 실력을 확인해요.</div>':''}
  <div class="sec">오늘의 탐험 ${ses&&!ses.extra?'· 중간에 꺼도 그 자리에서 이어져요':''}</div><div>${steps}</div>${btn}
  <div class="sec">기억 상태 · 배운 글자 ${L0.length} / 300 · 졸업 ${grad}</div>
  <div class="bar"><i style="width:${L0.length/3}%"></i></div>
  <div class="small">흐림 ${cnt[1]} · 조금 ${cnt[2]} · 보통 ${cnt[3]} · 또렷 ${cnt[4]} · 아주 또렷 ${cnt[5]} · 🏅 졸업 ${cnt[6]}</div>
  <div class="mem">${recent.map(c=>{const b=bright(c);return`<span class="hz ${b>=6?'g':b<=3?'l'+b:''}">${c}</span>`;}).join('')||'<span class="small" style="border:0;width:auto;background:none">아직 배운 글자가 없어요</span>'}</div>
  <div class="sec">뽑기까지 · ⭐ ${S.pts}점</div><div class="bar"><i style="width:${Math.min(100,S.pts)}%"></i></div>
  <div class="small">${S.pts>=100?'뽑기를 할 수 있어요! 🎁 뽑기 탭으로 가요':'100점이 되면 폰 보너스 시간을 뽑아요 ('+(100-S.pts)+'점 남음)'}</div>
  <div class="row"><button class="btn ghost sm" id="mute">${S.mute?'🔇 소리 꺼짐':'🔊 소리 켜짐'}</button>${isApp()?'':'<button class="btn red sm" id="inst">📲 앱으로 설치</button>'}</div>`;
  const g=$('#go');if(g)g.onclick=()=>{if(S.ses){S.ui.mode='ses';save();render();}else startSes(false);};
  const x=$('#extra');if(x)x.onclick=()=>startSes(true);
  $('#mute').onclick=()=>{S.mute=!S.mute;save();render();};
  const ib=$('#inst');if(ib)ib.onclick=()=>{if(instEv){instEv.prompt();instEv.userChoice.then(()=>{instEv=null;render();});}
    else openM('<h2>📲 앱으로 설치</h2><div class="sub">크롬 오른쪽 위 ⋮ 메뉴 → "앱 설치"(또는 "홈 화면에 추가" → "설치")를 눌러 주세요. 설치하면 홈 화면에 앱으로 생겨요.</div><button class="btn" onclick="closeM()">확인</button>');};}
/* 앱 설치(WebAPK) */
let instEv=null;const isApp=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true||/HanjaStarApp/.test(navigator.userAgent); /* HanjaStarApp: 안드로이드 APK(WebView) */
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;});
addEventListener('appinstalled',()=>{instEv=null;if(S.ui.tab==='home'&&!S.ui.mode)render();});

function startSes(extra){const day=S.day+1,weekly=!extra&&day%7===0,pool=poolOf(),tgs=new Set(learned());
  const steps=[{k:'rev',q:dueList().slice(0,rmax()).map(c=>revQ(c,pool,tgs)),i:0}];
  if(!extra){if(weekly)steps.push({k:'mini',q:null,i:0});
    else steps.push({k:'new',list:ORDER.slice(S.next,S.next+(day<=6?6:S.set.newPer)),i:0,sub:0},{k:'quiz',q:null,i:0});
    steps.push({k:'write',q:null,i:0});}
  S.ses={id:Date.now(),date:dkey(),day,weekly,extra:!!extra,cur:0,steps};S.ui.mode='ses';save();render();}
function finishSes(){const ses=S.ses;let b=0;
  if(!ses.extra){b=addPts(30);S.day=Math.max(S.day,ses.day);const t0=dkey();if(S.dnd!==t0){S.dn=S.done===t0?1:0;S.dnd=t0;}S.dn++;S.done=ses.date;const t=dkey(),y=dayKey(Date.now()-DAY);
    if(S.sdate!==t){S.streak=S.sdate===y?S.streak+1:1;S.sdate=t;}}
  S.ses=null;S.ui.mode=null;S.ui.tab='home';save();render();
  openM(`<div class="center"><span class="stamp pop">${ses.extra?'복습 완료':ses.day+'일차 탐험 완료'}</span></div><h2>정말 잘했어요! 👏</h2>`+(b?`<div class="big">+${b}</div><div class="sub">완주 보너스 점수</div>`:'')+(ses.extra&&ses.steps[0].rb?`<div class="big">+${ses.steps[0].rb}</div><div class="sub">복습 정답률 90% 넘어 받은 점수</div>`:'')+
    `<div class="sub">🔥 ${S.streak}일 연속 탐험 중</div><button class="btn" onclick="closeM()">확인</button>`);}

/* ---------- 오늘의 탐험(세션) ---------- */
function phead(ses,st,i,n){const pct=n?Math.round(i/n*100):0;
  return`<div class="phead"><button class="x" id="quit">× 그만</button><div class="bar"><i style="width:${pct}%"></i></div><div class="cnt">${Math.min(i+1,n)}/${n}</div></div>
  <div class="stitle">${ses.extra?'남은 복습':(ses.cur+1)+'/'+ses.steps.length+'단계 · '+NAME[st.k]}</div>`;}
function bindQuit(){const q=$('#quit');if(q)q.onclick=quit;}
function vSes(){const ses=S.ses;let st=ses.steps[ses.cur];
  while(st){if(st.k!=='new'&&st.q==null){st.q=genStep(ses,st.k);st.i=0;save();}
    const empty=st.k==='re10'||(st.k==='new'?st.i>=st.list.length&&!st.go:st.q.length===0); /* re10(10분 뒤 재확인)은 12-13부터 건너뜀 */if(!empty)break;st.done=true;ses.cur++;save();st=ses.steps[ses.cur];}
  if(!st)return finishSes();
  if(!st.go)return vIntro(ses,st);
  if(st.k==='new')return vNew(ses,st);
  vQueue(ses,st);}
function vIntro(ses,st){const e=estMin(st);let wait=0;
  if(st.k==='re10'){const at=Math.max(...st.q.map(q=>(S.cards[q.c]||{}).at||0));wait=at+10*MIN-Date.now();}
  const prev=ses.steps.slice(0,ses.cur).filter(s=>s.k!=='re10').pop()||null,pr=prev&&prev.q&&prev.q.length?` (맞음 ${prev.r||0} / ${prev.q.length}${prev.rb?` · 정답률 90% 넘어 +${prev.rb}점`:''})`:'';
  APP.innerHTML=`<div class="phead"><button class="x" id="quit">× 그만</button><div class="bar"><i style="width:${ses.cur/ses.steps.length*100}%"></i></div><div class="cnt">${ses.cur+1}/${ses.steps.length}</div></div>
  ${prev?`<div class="tip">✅ ${NAME[prev.k]} 끝!${pr} 여기서 쉬었다가 나중에 이어서 해도 돼요.</div>`:''}
  <div class="box center" style="margin-top:10px"><div class="stitle">${ses.extra?'남은 복습':(ses.cur+1)+'단계'}</div><div class="hun" style="margin:6px 0">${NAME[st.k]}</div>
  <div class="sub">${DESC[st.k]}</div><div style="margin-top:10px;font-weight:700">${stepSub(st)} · 약 ${e.m}분</div></div>
  <div id="waitbox"></div><button class="btn red" id="start">시작 ▶</button>`;
  bindQuit();
  if(wait>0){const nx=ses.steps[ses.cur+1];const canSwap=nx&&nx.k==='write'&&!nx.done;$('#start').disabled=true;
    const upd=()=>{const w=Math.max(0,(Math.max(...st.q.map(q=>(S.cards[q.c]||{}).at||0))+10*MIN)-Date.now());
      if(w<=0){render();return;}$('#start').textContent=`${Math.floor(w/60000)}분 ${String(Math.floor(w/1000)%60).padStart(2,'0')}초 뒤에 열려요`;};
    $('#waitbox').innerHTML=`<div class="tip">10분이 지나야 진짜 기억인지 알 수 있어요. 화면을 꺼도 괜찮아요.</div>`+(canSwap?`<button class="btn ghost" id="swap">기다리는 동안 쓰기 노트 먼저 하기</button>`:'');
    if(canSwap)$('#swap').onclick=()=>{ses.steps[ses.cur]=nx;ses.steps[ses.cur+1]=st;save();render();};
    upd();tick=setInterval(upd,1000);return;}
  $('#start').onclick=()=>{st.go=true;save();render();};}

/* 새 글자: 0 소개 → 1 획순 보기 → 2 따라 쓰기(쓰기 대상만) → 3 낱말 */
function vNew(ses,st){const c=st.list[st.i];if(!c){st.done=true;ses.cur++;save();return render();}
  const o=CH[c],head=phead(ses,st,st.i,st.list.length),tag=`<div class="sub">${gname(o.g)} · ${o.n}획${o.w?' · 쓰기 시험 대상':' · 읽기만 알면 돼요'}</div>`;
  const next=()=>{st.sub++;if(st.sub===2&&!o.w)st.sub=3;save();render();};
  if(st.sub===0){APP.innerHTML=head+`<div class="grid"><div class="bigc hz">${c}</div></div>${tag}<div class="emo e">${o.e||''}</div><div class="hun">${hunAll(c)}</div>
    ${o.t?`<div class="tip">${esc(o.t)}</div>`:''}<div class="row"><button class="btn ghost" id="say">🔊 듣기</button><button class="btn" id="nx">획순 보기 ▶</button></div>`;
    sayC(c);$('#say').onclick=()=>sayC(c);}
  else if(st.sub===1){APP.innerHTML=head+`<div class="grid"><div class="w" id="wg"></div></div><div class="hun" id="cnt" style="font-size:20px">획순</div><div class="sub">${hunAll(c)} — 회색 글자 위에 한 획씩 써져요</div>
    <div class="row"><button class="btn ghost" id="again">↻ 다시 보기</button><button class="btn" id="nx">${o.w?'따라 쓰기 ▶':'낱말 보기 ▶'}</button></div>`;
    const w=mkW($('#wg'),c),lock=()=>{$('#nx').disabled=true;playStrokes(w,c,$('#cnt'),()=>{$('#nx').disabled=false;});};lock();$('#again').onclick=lock;}
  else if(st.sub===2){APP.innerHTML=head+`<div class="grid"><div class="w" id="wg"></div></div><div class="hun" style="font-size:20px" id="msg">회색 글자를 따라 순서대로 써 보세요</div><div class="sub">${hunAll(c)} · ${o.n}획</div>
    <div class="row"><button class="btn ghost" id="again">↻ 처음부터</button><button class="btn" id="nx">낱말 보기 ▶</button></div>`;
    const w=mkW($('#wg'),c);const run=()=>w.quiz({showHintAfterMisses:2,leniency:1.8,onComplete:s=>{beep(true);$('#msg').textContent=s.totalMistakes?'잘했어요! 한 번 더 써 볼까요?':'완벽해요! 👍';}});
    run();$('#again').onclick=()=>{w.cancelQuiz();run();};}
  else{const ws=o.ws.map(i=>HJ.words[i]);
    APP.innerHTML=head+`<div class="row" style="align-items:center"><div class="qc hz" style="flex:0 0 110px">${c}</div><div><div class="hun" style="text-align:left;font-size:22px">${hunAll(c)}</div><div class="small">${esc(o.t||'')}</div></div></div>
    <div class="sec">이 글자가 들어간 낱말 · 누르면 읽어 줘요</div>
    ${ws.length?`<div class="words">${ws.map((w,i)=>`<div data-i="${i}"><b class="hz">${[...w[0]].map(x=>x===c?`<span style="color:var(--red);display:inline;font-size:inherit">${x}</span>`:x).join('')}</b><span>${w[1]}${w[2]?' · '+esc(w[2]):''}</span></div>`).join('')}</div>`
      :`<div class="tip">주로 성씨로 쓰여요. (예: 박씨)</div>`}
    <button class="btn red" id="nx">외웠어요! ${st.i+1<st.list.length?'다음 글자 ▶':'새 글자 끝 ▶'}</button>`;
    document.querySelectorAll('.words div').forEach(d=>d.onclick=()=>say(ws[+d.dataset.i][1]));}
  bindQuit();
  $('#nx').onclick=st.sub<3?next:()=>{learnChar(c);addPts(5);st.i++;st.sub=0;save();render();};}

/* 문제 풀이(복습·시험 훈련·재확인·쓰기 노트·주간 점검 공통) */
function vQueue(ses,st){const q=st.q[st.i];if(!q){if(st.k==='rev')rAdj(st);st.done=true;ses.cur++;save();return render();}
  vQ(q,phead(ses,st,st.i,st.q.length),{onAns:ok=>ansSes(ses,st,q,ok),next:render});}
function again(q){return Object.assign({},q,{ch:shuf(q.ch),again:true});}
/* 복습에서 틀린 글자: 몇 문제 뒤에 다른 문제로 다시 냄(gaps = 사이에 낄 문제 수) */
function reAsk(st,q,gaps){const pool=poolOf(),tgs=new Set(learned());let at=st.i+1;
  gaps.forEach(g=>{at=Math.min(at+g,st.q.length);st.q.splice(at,0,Object.assign(revQ(q.c,pool,tgs),{again:true,rp:(q.rp||0)+1}));at++;});}
function ansSes(ses,st,q,ok){const slow=Date.now()-qT0>8000,lg=L();st.r=(st.r||0)+(ok?1:0);ok?lg.r++:lg.w++;let p=0;
  switch(st.k){
    case're10':if(!q.again){grade(q.c,ok,slow);if(ok)p=addPts(2);else st.q.push(again(q));}break;
    case'rev':if(!q.again){if(ok||Date.now()-qT0>=2000){st.f=(st.f||0)+1;if(ok)st.fo=(st.fo||0)+1;} /* 2초 안에 고른 오답은 정답률에 안 셈 */grade(q.c,ok,slow);if(ok)p=addPts(2);else reAsk(st,q,[2,4]);}else if(!ok&&(q.rp||0)<4)reAsk(st,q,[3]);break;
    case'quiz':grade(q.c,ok,slow);if(ok)p=addPts(3);break;
    case'mini':grade(q.c,ok,slow);if(ok)p=addPts(2);break;
    case'write':{const k=S.cards[q.c];if(k){k.wt=Date.now();ok?k.wg=(k.wg||0)+1:k.wb=(k.wb||0)+1;}if(ok)p=addPts(3);break;}}
  st.i++;save();return p;}

let qT0=0,qTok=0;
function prompt(q){const big=t=>`<div class="qc hz">${t}</div>`;
  switch(q.t){
    case'hun':return{l:'이 한자의 훈(뜻)과 음(소리)은?',b:big(q.c)};
    case'rev':return{l:'훈과 음에 맞는 한자는?',b:`<div class="hun" style="font-size:34px;margin:14px 0">${hun(q.c)} <button class="btn ghost sm" id="sayq">🔊</button></div>`,hz:1};
    case'rd':return{l:'다음 낱말은 어떻게 읽나요?',b:`<div class="qw hz" style="margin:14px 0">${q.k}</div>`};
    case'wd':return{l:'다음 낱말을 한자로 바르게 쓴 것은?',b:`<div class="hun" style="font-size:34px;margin:10px 0">${q.rd}</div>${q.m?`<div class="sub">뜻: ${esc(q.m)}</div>`:''}`,hz:1,sm:1};
    case'ant':return{l:'뜻이 반대(또는 상대)되는 한자는?',b:`<div class="qw hz" style="margin:14px 0">${q.k} ↔ ?</div>`,hz:1};
    case'syn':return{l:'뜻이 비슷한 한자는?',b:`<div class="qw hz" style="margin:14px 0">${q.k} ≒ ?</div>`,hz:1};
    case'idm':return{l:'빈칸에 들어갈 한자는?',b:`<div class="qw hz" style="margin:10px 0">${[...q.k].map((x,i)=>i===q.j?'<u>□</u>':x).join('')}</div><div class="sub">${q.rd} · ${esc(q.m)}</div>`,hz:1};
    case'hom':return{l:'소리는 같지만 뜻이 다른 낱말은?',b:`<div class="qw hz" style="margin:10px 0">${q.k}</div><div class="sub">읽기: ${q.rd}</div>`,hz:1,sm:1};
    case'mean':return{l:'이 낱말의 뜻은?',b:`<div class="qw hz" style="margin:10px 0">${q.k}</div><div class="sub">읽기: ${q.rd}</div>`,sm2:1};
    case'ord':return{l:'빨간 획은 몇 번째로 쓰나요?',b:`<div class="center" id="ordv" style="min-height:190px"></div>`};
    case'wr':return{l:'훈과 음에 맞는 한자를 써 보세요',b:`<div class="hun" style="font-size:30px">${hun(q.c)} <button class="btn ghost sm" id="sayq">🔊</button></div>`};}
  return{l:'',b:''};}
function expl(q){const cs=[...new Set([...(q.t==='hun'||q.t==='rev'||q.t==='wr'||q.t==='ord'?q.c:q.t==='ant'||q.t==='syn'?q.k+q.a:q.t==='hom'?q.k+q.a:q.k||q.c)].filter(x=>CH[x]))];
  return'<div class="box" style="padding:10px">'+cs.map(x=>`<div class="kv"><span class="hz" style="font-size:22px">${x}</span><span>${hunAll(x)}</span></div>`).join('')+'</div>';}
function vQ(q,head,o){qT0=Date.now();const tok=++qTok;let done=false;const P=prompt(q);
  APP.innerHTML=head+(o.mock?`<div class="small">[${TNAME[q.t]}]</div>`:'')+`<div class="qt">${P.l}</div>${P.b}`+
    (q.t==='wr'?`<div class="grid"><div class="w" id="wg"></div></div><div class="row"><button class="btn ghost" id="redo">↻ 다시 쓰기</button><button class="btn ghost" id="idk">모르겠어요</button></div>`
      :`<div class="ch${P.hz?' hzc':''}" id="ch">${q.ch.map((x,i)=>`<button data-i="${i}"${P.sm?' style="font-size:28px"':P.sm2?' style="font-size:15px"':''}>${esc(x)}</button>`).join('')}</div>`)+
    `<div class="fb" id="fb"></div><div id="ex"></div><div id="nxw"></div>`;
  bindQuit();
  const sq=$('#sayq');if(sq)sq.onclick=()=>sayC(q.c);
  if(q.t==='rev'||q.t==='wr')sayC(q.c);
  if(q.t==='ord')strokeSvg($('#ordv'),q.c,q.s);
  const fin=(ok,btn)=>{if(done)return;done=true;const p=o.onAns(ok);
    if(o.mock){if(btn)btn.style.outline='3px solid var(--red)';setTimeout(()=>{if(tok===qTok)o.next();},250);return;}
    beep(ok);
    document.querySelectorAll('#ch button').forEach(b=>{const v=q.ch[+b.dataset.i];if(v===q.a)b.classList.add('ok');else if(b===btn)b.classList.add('no');});
    $('#fb').className='fb '+(ok?'ok':'no');$('#fb').textContent=ok?'정답! '+(p?'+'+p+'점':''):'정답은 「'+q.a+'」';if(!ok&&/[\u3400-\u9fff]/.test(q.a))$('#fb').innerHTML='정답은 「<span class="hz">'+esc(q.a)+'</span>」';
    $('#ex').innerHTML=expl(q);if(!ok)sayC(q.c);
    $('#nxw').innerHTML=`<button class="btn" id="nx">다음 ▶</button>`;$('#nx').onclick=()=>{qTok++;o.next();};
    if(q.t==='wr'&&!ok){const el=$('#wg');el.innerHTML='';const w=mkW(el,q.c);$('#nx').disabled=true;playStrokes(w,q.c,null,()=>{const b=$('#nx');if(b)b.disabled=false;});}
    if(ok)setTimeout(()=>{if(tok===qTok)o.next();},q.t==='wr'?1400:1000);};
  if(q.t==='wr'){const n=CH[q.c].n;const w=mkW($('#wg'),q.c,{showOutline:false});
    const run=()=>w.quiz({showHintAfterMisses:o.mock?false:3,leniency:1.6,onComplete:s=>fin(s.totalMistakes<=n/2)});run();
    $('#redo').onclick=()=>{if(done)return;w.cancelQuiz();run();};$('#idk').onclick=()=>{if(done)return;w.cancelQuiz();fin(false);};}
  else $('#ch').onclick=e=>{const b=e.target.closest('button');if(!b)return;fin(q.ch[+b.dataset.i]===q.a,b);};}

/* ---------- 모의시험 ---------- */
function startMock(){S.mock={q:genSet(MOCK,ORDER,ORDER),i:0,res:[],st:Date.now()};S.ui.mode='mock';save();render();}
function vMock(){const m=S.mock;if(m.fin)return vMockRes();const q=m.q[m.i];
  if(!q){m.fin=true;const sc=m.res.filter(Boolean).length;S.mh.unshift({d:dkey(),s:sc,min:Math.round((Date.now()-m.st)/60000)});S.mh=S.mh.slice(0,30);save();return render();}
  const left=Math.max(0,MOCK_MIN*60000-(Date.now()-m.st));
  const head=`<div class="phead"><button class="x" id="quit">× 그만</button><div class="bar"><i style="width:${m.i/m.q.length*100}%"></i></div><div class="cnt">${m.i+1}/${m.q.length}</div></div><div class="stitle">모의시험 · 남은 시간 <span id="tm">${Math.floor(left/60000)}분</span> (참고용)</div>`;
  vQ(q,head,{mock:true,onAns:ok=>{m.res[m.i]=ok;m.i++;save();return 0;},next:render});
  tick=setInterval(()=>{const l=Math.max(0,MOCK_MIN*60000-(Date.now()-m.st));const t=$('#tm');if(t)t.textContent=l?Math.floor(l/60000)+'분':'시간 끝(계속 풀어도 돼요)';},5000);}
function vMockRes(){const m=S.mock,sc=m.res.filter(Boolean).length,by={};m.q.forEach((q,i)=>{const b=by[q.t]=by[q.t]||[0,0];b[1]++;if(m.res[i])b[0]++;});
  const wrong=m.q.map((q,i)=>m.res[i]?null:q).filter(Boolean);
  APP.innerHTML=`<div class="top"><div class="who">모의시험 결과<small>${MOCK.reduce((a,x)=>a+x[1],0)}문항 · ${PASS}문항 이상 합격</small></div><div class="seal">${sc>=PASS?'합격':'연습'}</div></div>
  <div class="box center"><div class="big">${sc} / ${m.q.length}</div><div class="sub">${sc>=PASS?'합격 점수예요! 🎉':'합격까지 '+(PASS-sc)+'문항 더!'}</div></div>
  <table><tr><th>유형</th><th>맞음</th></tr>${Object.keys(by).map(t=>`<tr><td>${TNAME[t]}</td><td>${by[t][0]} / ${by[t][1]}</td></tr>`).join('')}</table>
  <div class="sec">틀린 문제</div><table>${wrong.map(q=>`<tr><td>[${TNAME[q.t]}] <span class="hz">${esc(q.k||q.c)}</span></td><td>정답 <b class="hz">${esc(q.a)}</b></td></tr>`).join('')||'<tr><td>없어요!</td></tr>'}</table>
  <button class="btn" id="cl">닫기</button>`;
  $('#cl').onclick=()=>{S.mock=null;S.ui.mode=null;S.ui.tab='exam';save();render();};}

/* ---------- 도감 ---------- */
function vColl(){const L0=learned();const tier=c=>{const k=S.cards[c];return!k?0:k.lv>=8?3:k.lv>=5?2:1;};const n=[0,0,0,0];ORDER.forEach(c=>n[tier(c)]++);
  APP.innerHTML=`<div class="top"><div class="who">한자 도감<small>모은 카드 ${L0.length} / 300</small></div><div class="seal">${Math.round(L0.length/3)}%</div></div>
  <div class="small">일반 ${n[1]} · ✨ 반짝(기억 또렷) ${n[2]} · 🏅 황금(30일 기억 졸업) ${n[3]}</div>
  <div class="coll">${ORDER.map(c=>`<span class="hz c${tier(c)}" data-c="${c}">${c}</span>`).join('')}</div>`;
  document.querySelector('.coll').onclick=e=>{const s=e.target.closest('span');if(!s)return;const c=s.dataset.c;if(!S.cards[c])return toast('아직 못 만난 글자예요 🔒');cardM(c);};}
function cardM(c){const o=CH[c],k=S.cards[c],ws=o.ws.map(i=>HJ.words[i]);
  openM(`<div class="grid"><div class="w" id="mw"></div></div><div class="hun">${hunAll(c)}</div><div class="sub">${gname(o.g)} · ${o.n}획 · 기억 밝기 ${bright(c)>=6?'🏅 졸업':bright(c)+'/5'} · 다음 복습 ${k.lv>=8?'60일 뒤 가볍게':dayKey(k.due).slice(5)}</div>
  ${ws.length?`<div class="words">${ws.map(w=>`<div><b class="hz">${w[0]}</b><span>${w[1]}</span></div>`).join('')}</div>`:''}
  <div class="row"><button class="btn ghost" id="ms">🔊 듣기</button><button class="btn ghost" id="ma">↻ 획순</button></div><button class="btn" onclick="closeM()">닫기</button>`);
  const w=mkW($('#mw'),c),pl=()=>{playStrokes(w,c,null);mRun=animRun;};pl();$('#ma').onclick=pl;$('#ms').onclick=()=>sayC(c);sayC(c);}

/* ---------- 시험 ---------- */
function vExam(){const m=S.mock;
  APP.innerHTML=`<div class="top"><div class="who">모의시험<small>한국어문회 6급 연습</small></div><div class="seal">6급</div></div>
  <div class="box"><b>실제 시험처럼 ${MOCK.reduce((a,x)=>a+x[1],0)}문항</b><div class="small" style="margin-top:6px">독음 33 · 훈음 22 · 쓰기 20 · 반의어 3 · 완성형 3 · 유의어 2 · 동음이의어 2 · 뜻풀이 2 · 필순 3<br>${PASS}문항 이상 맞으면 합격 · 시간 ${MOCK_MIN}분(참고)<br>쓰기 20문항 중 10문항은 직접 손으로 써요. 아직 안 배운 글자도 나와요.</div></div>
  ${m&&!m.fin?`<button class="btn red" id="mres">이어서 풀기 ▶ (${m.i}/${m.q.length})</button><button class="btn ghost" id="mnew">새로 시작</button>`:`<button class="btn red" id="mnew">모의시험 시작 ▶</button>`}
  <div class="sec">지난 기록</div><table>${S.mh.map(h=>`<tr><td>${h.d}</td><td>${h.s} / 90</td><td>${h.s>=PASS?'합격':''}</td></tr>`).join('')||'<tr><td>아직 없어요</td></tr>'}</table>
  <div class="sec">예상 점수(기억 상태로 계산)</div><div class="box center"><div class="big" style="font-size:40px">${predict()}</div><div class="sub">90점 만점 · 합격선 ${PASS}</div></div>`;
  const r=$('#mres');if(r)r.onclick=()=>{S.ui.mode='mock';save();render();};
  $('#mnew').onclick=()=>{if(m&&!m.fin)openM('<h2>풀던 시험을 지우고 새로 시작할까요?</h2><div class="row"><button class="btn ghost" onclick="closeM()">아니요</button><button class="btn" id="yy">새로 시작</button></div>'),$('#yy').onclick=()=>{closeM();startMock();};else startMock();};}
function predict(){const p=c=>{const k=S.cards[c];return!k?.05:[0,.3,.5,.65,.8,.88,.92,.95,.97][k.lv];};
  const rd=ORDER.reduce((a,c)=>a+p(c),0)/ORDER.length*70;const ws=ORDER.filter(c=>CH[c].w);
  const wr=ws.reduce((a,c)=>{const k=S.cards[c];return a+p(c)*(k&&(k.wg||0)>(k.wb||0)?1:.6);},0)/ws.length*20;return Math.round(rd+wr);}

/* ---------- 뽑기 ---------- */
function pickBonus(b){let x=Math.random()*100;for(let i=0;i<b.length;i++){x-=BONUS_W[i]||0;if(x<0)return b[i];}return b[0];}
function vReward(){const left=bLeft(),can=S.pts>=100&&left>=5;
  APP.innerHTML=`<div class="top"><div class="who">보물 뽑기<small>⭐ 100점 = 폰 보너스 시간 뽑기 1번</small></div><div class="seal">⭐<br>${S.pts}</div></div>
  <div class="bar"><i style="width:${Math.min(100,S.pts)}%"></i></div>
  <button class="btn red" id="draw" ${can?'':'disabled'}>${left<5?'오늘 뽑기는 끝났어요 · 내일 또 뽑아요':S.pts<100?'100점을 모아요 ('+(100-S.pts)+'점 남음)':'🎁 보너스 시간 뽑기'}</button>
  <div class="box small">점수 얻는 법 — 복습 정답 +2 · 새 글자 +5 · 시험 훈련 정답 +3 · 쓰기 성공 +3 · 하루 탐험 완주 +30</div>
  <div class="sec">받은 쿠폰</div><table>${S.coupons.map((c,i)=>`<tr><td>⏰ ${c.m}분</td><td class="small">${c.d}</td><td>${c.used?'사용함':`<button class="btn ghost sm" data-i="${i}">쓰기</button>`}</td></tr>`).join('')||'<tr><td>아직 없어요</td></tr>'}</table>`;
  $('#draw').onclick=()=>{if(!can)return;openM('<h2>100점을 써서 뽑을까요?</h2><div class="row"><button class="btn ghost" onclick="closeM()">다음에</button><button class="btn red" id="dd">뽑기!</button></div>');$('#dd').onclick=doDraw;};
  document.querySelectorAll('table [data-i]').forEach(x=>x.onclick=()=>{const c=S.coupons[+x.dataset.i];openM(`<h2>⏰ ${c.m}분 쿠폰을 쓸까요?</h2><div class="sub">쓰고 나서 엄마·아빠에게 문자로 알려 주세요.</div><div class="row"><button class="btn ghost" onclick="closeM()">다음에</button><button class="btn red" id="cu">쓰기</button></div>`);$('#cu').onclick=()=>{c.used=true;save();closeM();render();};});}
function doDraw(){if(S.pts<100||bLeft()<5)return closeM();const op=bonusOpts(),k=Math.floor(S.pts/100);let x=Math.random(),m=op[0][0];for(const[v,w]of op){x-=w;if(x<0){m=v;break;}}
  S.bank-=S.bank/k;S.pts-=100;const t=dkey();if(S.bday!==t){S.bday=t;S.btoday=0;}S.btoday+=m;const d=new Date();
  S.coupons.unshift({m,d:dkey().slice(5)+' '+d.toTimeString().slice(0,5),used:false});S.coupons=S.coupons.slice(0,30);save();render();
  openM('<div class="sub">폰 보너스 시간</div><div class="big pop">'+m+'분</div><div class="sub">엄마·아빠에게 이 화면을 보여주세요!</div><button class="btn" onclick="closeM()">확인</button>');beep(true);}

/* ---------- 설정 ---------- */
function vParent(){
  const days=[];for(let i=6;i>=0;i--){const k=dayKey(Date.now()-i*DAY),g=S.log[k]||{sec:0,r:0,w:0,n:0};days.push([k,g]);}
  const L0=learned(),tot=days.reduce((a,[,g])=>[a[0]+g.r,a[1]+g.w],[0,0]);
  const weak=L0.slice().sort((a,b)=>{const s=c=>{const k=S.cards[c];return(k.l||0)*3+(k.w||0)-(k.r||0)*.3;};return s(b)-s(a);}).filter(c=>(S.cards[c].w||0)>0).slice(0,10);
  const st=S.set;
  APP.innerHTML=`<div class="top"><div class="who">설정<small>${esc(S.name)} · ${S.day}일 탐험</small></div><div class="seal">⚙️</div></div>
  <div class="sec">최근 7일</div><table><tr><th>날짜</th><th>공부</th><th>정답률</th><th>새 글자</th></tr>${days.map(([k,g])=>`<tr><td>${k.slice(5)}</td><td>${Math.round(g.sec/60)}분</td><td>${g.r+g.w?Math.round(g.r/(g.r+g.w)*100)+'%':'-'}</td><td>${g.n||0}</td></tr>`).join('')}</table>
  <div class="kv"><span>7일 정답률</span><b>${tot[0]+tot[1]?Math.round(tot[0]/(tot[0]+tot[1])*100)+'%':'-'}</b></div>
  <div class="kv"><span>배운 글자 / 졸업</span><b>${L0.length} / ${L0.filter(c=>S.cards[c].lv>=8).length}</b></div>
  <div class="kv"><span>오답노트(3번 이상 잊음)</span><b>${L0.filter(c=>(S.cards[c].l||0)>=3).length}자</b></div>
  <div class="kv"><span>오늘 복습할 글자</span><b>${dueList().length}자</b></div>
  <div class="kv"><span>예상 점수 / 최근 모의시험</span><b>${predict()} / ${S.mh[0]?S.mh[0].s:'-'}</b></div>
  <div class="sec">가장 약한 글자</div><div class="mem">${weak.map(c=>`<span class="hz" title="${hunAll(c)}">${c}</span>`).join('')||'<span class="small" style="border:0;width:auto;background:none">아직 없어요</span>'}</div>
  <div class="small">${weak.map(c=>c+' '+hun(c)+'(틀림 '+S.cards[c].w+')').join(' · ')}</div>
  <div class="sec">설정</div>
  <div class="kv"><span>이름</span><input id="sname" value="${esc(S.name)}" style="width:140px"></div>
  <div class="kv"><span>하루 새 글자(7일째부터)</span><select id="snew">${[6,8,11,14].map(n=>`<option${n===st.newPer?' selected':''}>${n}</option>`).join('')}</select></div>
  <button class="btn" id="ssave">설정 저장</button>
  <div class="sec">쿠폰</div><table>${S.coupons.slice(0,8).map((c,i)=>`<tr><td>⏰ ${c.m}분</td><td class="small">${c.d}</td><td>${c.used?'사용함':`<button class="btn ghost sm" data-u="${i}">사용 처리</button>`}</td></tr>`).join('')||'<tr><td>없음</td></tr>'}</table>
  <div class="sec">백업(폰을 바꿀 때)</div>
  <div class="row"><button class="btn ghost" id="bout">백업 코드 만들기</button><button class="btn ghost" id="bin">백업 코드 넣기</button></div>
  <div class="sec">처음부터 다시</div>
  <button class="btn ghost" id="reset" style="color:var(--red);border-color:var(--red)">기록 모두 초기화</button>
  <div class="small center">획순 그림: Hanzi Writer(MIT) · 글꼴: Pretendard, Noto Serif KR(OFL) · 아이콘: Tossface</div>`;
  $('#ssave').onclick=()=>{
    S.name=$('#sname').value.trim().slice(0,12)||'탐험대원';st.newPer=+$('#snew').value;save();render();toast('저장했어요');};
  $('#reset').onclick=()=>{openM(`<h2>⚠️ 기록을 모두 지울까요?</h2><div class="sub">배운 글자·점수·쿠폰·시험 기록이 전부 사라지고 되돌릴 수 없어요. 필요하면 먼저 백업 코드를 만들어 두세요.<br>지우려면 아래 칸에 <b>초기화</b>라고 써 주세요.</div><input id="rsq" style="width:100%;text-align:center" placeholder="초기화"><div class="row"><button class="btn ghost" onclick="closeM()">취소</button><button class="btn red" id="rgo">지우기</button></div>`);
    $('#rgo').onclick=()=>{const q=$('#rsq');if(q.value.trim()!=='초기화'){q.value='';q.placeholder='"초기화"라고 정확히 써 주세요';q.style.borderColor='var(--red)';return;}localStorage.removeItem(KEY);S=load();closeM();render();toast('처음 상태로 돌아갔어요');};};
  document.querySelectorAll('[data-u]').forEach(x=>x.onclick=()=>{S.coupons[+x.dataset.u].used=true;save();render();});
  $('#bout').onclick=()=>{const code=btoa(unescape(encodeURIComponent(JSON.stringify(S))));openM(`<h2>백업 코드</h2><div class="sub">전부 복사해서 메모장 등에 보관하세요.</div><textarea id="bc" readonly>${code}</textarea><button class="btn" id="bcp">복사</button><button class="btn ghost" onclick="closeM()">닫기</button>`);
    $('#bcp').onclick=()=>{$('#bc').select();(navigator.clipboard?navigator.clipboard.writeText(code):Promise.reject()).then(()=>{$('#bcp').textContent='복사했어요';}).catch(()=>{document.execCommand('copy');$('#bcp').textContent='복사했어요';});};};
  $('#bin').onclick=()=>{openM(`<h2>백업 코드 넣기</h2><div class="sub">지금 기록은 백업 내용으로 바뀌어요.</div><textarea id="bc"></textarea><button class="btn" id="bgo">불러오기</button><button class="btn ghost" onclick="closeM()">취소</button>`);
    $('#bgo').onclick=()=>{try{const s=JSON.parse(decodeURIComponent(escape(atob($('#bc').value.trim()))));if(!s||!s.v||!s.cards)throw 0;localStorage.setItem(KEY,JSON.stringify(s));S=load();closeM();render();toast('불러왔어요');}catch(e){toast('코드가 올바르지 않아요');}};};}

/* ---------- 공부 시간: 화면이 켜져 있고 공부 중이며 1분 안에 화면을 누른 적이 있을 때만 5초씩(켜 두고 방치한 시간은 빼기) ---------- */
let lastAct=Date.now();['pointerdown','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{lastAct=Date.now();},{passive:true,capture:true}));
setInterval(()=>{if(document.visibilityState==='visible'&&S.ui.mode&&Date.now()-lastAct<60000){L().sec+=5;S.bank=(S.bank||0)+5;save();}},5000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')save();});
if('serviceWorker'in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
/* 새 버전 바로 적용: 새 sw가 자리 잡으면 문제 푸는 중이 아닐 때 새로 고침, 앱으로 돌아올 때마다 새 버전 확인 */
if('serviceWorker'in navigator&&location.protocol!=='file:'){const had=!!navigator.serviceWorker.controller;let upd=false;
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had)return;if(!S.ui.mode)location.reload();else upd=true;});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(upd&&!S.ui.mode)return location.reload();navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{});});}
render();
