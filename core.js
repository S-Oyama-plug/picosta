/* 授業のしくみ。採点の集計・ボスのHP・引換券・記録・苦手の計算をまとめたところ。
 * 画面にはさわらない。試作では同じ端末の中（mock.js）で動かし、あとで受け取り口（Apps Script）に移す。 */
const CORE=(()=>{
/* ===== 決まりの数字。変えるときは、ここだけを直す ===== */
const RULE={
 ticket:{3:5,5:7,7:10},   // 授業の分数：満額の引換券（1枚＝ガチャ1回分）
 needPerMin:1.5,          // 満額に必要な「確かな正解」の数（1分あたり）。順位では変わらない
 point:100,half:.5,       // 1回目で正解の点。2回目・4択・手本を使ったときの割合
 choMiss:1/3,             // 4択のまちがい1つで減る「確かな正解」。でたらめに選ぶと、平均でちょうど0になる
 choPen:20,               // 4択のまちがい1つで減る点（自分の点だけ。学級のこうげきは減らない）
 spam:{see:5,hit:3,ch:3000,inp:4000,lock:1500,stop:[15,30,60],ban:5}, // 連打：最近see問のうちhit問が「早すぎるまちがい」なら1回。chは4択、inpは入力で早すぎると見なす時間。lockは4択が押せるまで、stopは止まる秒数、banは4択が使えない問題数
 runUp:10,runMax:50,      // 連続正解で足す点と、その上限
 wWeight:1.5,             // 書きの問題の点の割合（時間がかかるため）
 perMin:420,              // ボスのHPの元。1人が1分でかせぐ点の見積もり
 diff:{1:.6,2:.85,3:1.05},bosses:{3:1,5:2,7:3}, // 難しさ、時間ごとのボスの数
 /* 試練：時間ごとの回数、説明・本番・結果の長さ、1人あたりの目標、成功したときのダメージ（ボス1体のHPに対する割合）。失敗でも、たまった分の半分は入る */
 tri:{times:{3:1,5:1,7:2},intro:5000,play:20000,end:6000,kinds:{kioku:['hikari','kieta','fuda','masu'],katati:['kasane','kakera'],sagasu:['machi','moji']},per:{hikari:9,kieta:6,fuda:6,masu:8,kasane:12,kakera:9,machi:9,moji:10},max:{hikari:60,kieta:60,fuda:60,masu:60,kasane:60,kakera:60,machi:60,moji:60},hard:{1:.8,2:1,3:1.15},dmg:.15},
 charge:{need:5,dmg:300}, // 巨大ボスの必殺こうげき：正解いくつでたまるか（2回目・4択・手本は半分）、1回のダメージ
 conquer:2                // 前にまちがえた問題を、続けて何回正解したら「できるようになった」にするか
};
const TITLE=[['はじめの一歩','こつこつ探検家','じっくり名人'],['チャレンジャー','のびざかり','正確な達人'],['スピードスター','実力者','伝説の賢者']];
const RATE=[.7,.9],PACE=[1.5,3]; // 称号の境目：正答率と、1分あたりの確かな正解
const pct=(a,b)=>b?Math.round(100*a/b):0;
/* 1問の点。ok：1＝1回目で正解、2＝2回目以降で正解、0＝まちがい。h：4択か手本を使った、p：ヒントを見た（点は減らない）、f：早すぎるまちがい、ag：まちがえてもう一度出た、ch：4択で答えた */
const pts=(a,run)=>a.ok?Math.round((a.t==='w'?RULE.wWeight:1)*(RULE.point*(a.ok===1&&!a.h?1:RULE.half)+(a.ok===1&&!a.h?Math.min(RULE.runMax,RULE.runUp*run):0))):0;
/* 早すぎるまちがいか。ms：4択が出てから、または問題が出てから答えるまで。len：問題文の長さ（読む時間を足す） */
const isFast=(a,ms,len)=>!a.ok&&a.t!=='w'&&ms<(a.ch?RULE.spam.ch+Math.min(2500,len*30):RULE.spam.inp);
/* 称号。連打2回以上や、ほとんど正解がないときは出ない（null）。でたらめに多く答えても上がらない */
const titleOf=(j,min)=>{const c=Math.max(0,j.cr)/Math.max(.5,min),r=j.n?j.ok/j.n:0;if(j.sp>=2||c<.5)return null;if(r<.5)return TITLE[0][0];return TITLE[c>=PACE[1]?2:c>=PACE[0]?1:0][r>=RATE[1]?2:r>=RATE[0]?1:0]};
/* sc 自分の点、at 学級のこうげき、cr 確かな正解、sp 連打と判定された回数、fq 最近の早すぎるまちがい */
const fresh=()=>({sc:0,at:0,n:0,ok:0,cr:0,run:0,mx:0,sp:0,ch:0,z:0,fq:[]});
/* id が '!' のものは、答えではなく必殺こうげき。答えと同じ列に入れて送るので、とちゅうで消えても数え直せる。ch チャージ、z 必殺こうげきの回数 */
const add=(j,a)=>{if(a.id==='!'){if(j.ch<RULE.charge.need)return{p:0,hit:0};j.ch=0;j.z++;j.at+=RULE.charge.dmg;j.sc+=RULE.charge.dmg;return{p:RULE.charge.dmg,hit:0,z:1}}
 j.n++;if(a.ok)j.ch=Math.min(RULE.charge.need,j.ch+(a.ok===1&&!a.h&&!a.ag?1:.5));if(a.ok===1){j.ok++;if(!a.h){j.run++;j.mx=Math.max(j.mx,j.run)}}else j.run=0;if(a.ok)j.cr+=a.ag?.5:1;else if(a.ch)j.cr-=RULE.choMiss;const p=pts(a,Math.max(0,j.run-1));j.sc+=p;j.at+=p;if(!a.ok&&a.ch)j.sc=Math.max(0,j.sc-RULE.choPen);
 j.fq.push(a.f?1:0);if(j.fq.length>RULE.spam.see)j.fq.shift();let hit=0;if(j.fq.filter(Boolean).length>=RULE.spam.hit){j.sp++;j.fq=[];j.run=0;j.ch=0;hit=j.sp}return{p,hit}};
/* 送るときの短い形 [問題id, ok, 印, 秒×10, まちがえた答え] */
const BIT=['h','p','f','ag','ch'],pack=a=>[a.id,a.ok,BIT.reduce((s,k,i)=>s+(a[k]?1<<i:0),0),Math.min(9999,Math.round((a.ms||0)/100)),String(a.a||'').slice(0,20)];
const unpack=(v,x)=>{const o={id:v[0],t:x?x.t:'m',ok:v[1]===1?1:v[1]===2?2:0,ms:v[3]*100,a:String(v[4]||'').slice(0,20)};BIT.forEach((k,i)=>{if(v[2]>>i&1)o[k]=1});return o};
const total=(as,find)=>{const j=fresh();for(const v of as)add(j,unpack(v,find(v[0])));return j};
const hpOf=(L,n)=>Math.max(300,Math.round(n*L.min*RULE.perMin*RULE.diff[L.diff||2]/RULE.bosses[L.min]/100)*100);
const bossOf=L=>{const sum=Object.values(L.j).reduce((s,j)=>s+j.at,0)+(L.tr||[]).reduce((s,T)=>s+(T.hit||0),0),hp=L.hp||1,k=Math.floor(sum/hp);return{sum,hp,k,left:hp-sum%hp,goal:RULE.bosses[L.min]}};
/* ===== 試練。問題をとく時間はへらさず、授業をその分だけ長くする ===== */
const TL=RULE.tri.intro+RULE.tri.play+RULE.tri.end;
const plan=(min,ks)=>{const n=RULE.tri.times[min],f=n===1?[.5]:[.35,.7];return f.map((x,i)=>({k:ks[i%ks.length],at:Math.round(min*6e4*x)+i*TL,p:{}}))};
/* a から b までのうち、問題をとく時間（試練の時間をのぞく） */
const span=(L,a,b)=>Math.max(0,b-a-(L.tr||[]).reduce((s,T)=>s+Math.max(0,Math.min(b,L.start+T.at+TL)-Math.max(a,L.start+T.at)),0));
const triAt=(L,t)=>(L.tr||[]).findIndex(T=>t>=L.start+T.at&&t<L.start+T.at+TL);
const clampP=(k,v)=>{const c=x=>Math.max(0,Math.min(RULE.tri.max[k],Math.floor(+x||0)));return c(v)};
const triView=(T,L,no)=>{const goal=Math.max(4,Math.round((T.n||1)*RULE.tri.per[T.k]*RULE.tri.hard[L.diff||2])),v=Object.values(T.p),sum=Math.round(v.reduce((s,x)=>s+x,0));return{k:T.k,at:T.at,goal,sum,...(T.done?{done:1,ok:T.ok,hit:T.hit}:{}),...(no?{mine:T.p[no]||0}:{})}};
const triDone=(T,L)=>{const v=triView(T,L),ok=v.sum>=v.goal,hit=Math.round(L.hp*RULE.tri.dmg*(ok?1:.5*Math.min(1,v.sum/v.goal))/10)*10;return{done:1,ok,hit}};
/* 試作の架空の子のうごき。x：本番の進みぐあい0〜1 */
const triBot=(k,no,x)=>{const r=((no*7919)%97)/97,v=RULE.tri.per[k]*Math.max(0,Math.min(1,x))*(.65+r*.75);return Math.floor(v)};
/* 授業を始める。at：始まる時刻。人数はこのとき集まっている数 */
const begin=(L,at)=>{L.st='play';L.start=at;L.hp=hpOf(L,Math.max(1,Object.keys(L.j).length));delete L.tr;if(L.shi&&L.shi!=='no'){const K=RULE.tri.kinds,ks=L.shi==='mix'?Object.values(K).flat():[L.shi];for(let i=ks.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ks[i],ks[j]]=[ks[j],ks[i]]}L.tr=plan(L.min,ks)}L.end=at+L.min*6e4+(L.tr||[]).length*TL};
const rankOf=L=>Object.entries(L.j).filter(([,j])=>j.n).map(([no,j])=>({no:+no,...j})).sort((a,b)=>b.sc-a.sc||a.no-b.no);
/* 引換券の枚数。予定より早く終わったときは、すぎた時間で決める。連打は、2回で半分、3回で0枚 */
const needOf=L=>Math.max(1,Math.ceil(Math.min(L.min,L.end?span(L,L.start,L.end)/6e4:L.min)*RULE.needPerMin));
const ticketOf=(L,j)=>{if(!j||!j.n||j.sp>=3)return 0;const full=RULE.ticket[L.min],n=Math.max(0,Math.min(full,Math.floor(full*(j.cr+1e-6)/needOf(L))));return j.sp===2?Math.floor(n/2):n};
/* 画面に渡す、授業のようす。L.j は全員分。no があれば本人の分も */
const view=(L,now,no)=>{if(!L)return null;const rk=rankOf(L),pl=Object.keys(L.j),o={};for(const k of['id','cls','sn','mode','min','diff','st','start','end','hp','shi'])o[k]=L[k];
 return{...o,now,qn:(L.items||[]).length,people:pl.length,joined:pl.map(Number),boss:bossOf(L),top:rk.slice(0,5).map(({no,sc,n,ok})=>({no,sc,n,ok})),sum:rk.reduce((s,j)=>s+j.n,0),oks:rk.reduce((s,j)=>s+j.ok,0),...(L.tr?{tr:L.tr.map(T=>triView(T,L,no))}:{}),left:L.start?span(L,Math.max(now,L.start),L.end):0,...(no?{mine:L.j[no]||null,rank:rk.findIndex(j=>j.no===no)+1}:{})}};

/* ===== 1人の記録のまとめ。b：まだ苦手な問題（中身つき）、won：できるようになった数、g：内容ごと、les：授業ごと ===== */
const grpOf=x=>x.t==='m'?'m:'+(x.u||''):x.t==='k'||x.t==='w'?`${x.t}:${x.g}`:'c';
const newSum=()=>({n:0,ok:0,won:0,g:{},b:{},les:[]});
/* 記録1つを足す。できるようになったら1を返す。4択・手本・ヒントでの正解は、できるようになった数に入れない */
const addRec=(S,a,x,t)=>{S.n++;if(a.ok===1)S.ok++;const g=grpOf(x),o=S.g[g]||(S.g[g]=[0,0]);o[0]++;if(a.ok===1)o[1]++;const b=S.b[x.id];
 if(a.ok!==1){const c=b||(S.b[x.id]={x:strip(x),ng:0,st:0,a:''});c.ng++;c.st=0;c.t=t;if(a.a)c.a=a.a;const ks=Object.keys(S.b);if(ks.length>60)delete S.b[ks.sort((p,q)=>S.b[p].t-S.b[q].t)[0]]}
 else if(b&&!a.h&&!a.p&&!a.ag&&++b.st>=RULE.conquer){delete S.b[x.id];S.won++;return 1}return 0};
const strip=x=>{const{mine,ag,...o}=x;return o};
const weakOf=S=>Object.values(S.b).sort((a,b)=>(b.ng-b.st)-(a.ng-a.st)||b.t-a.t);
/* その子にまぜる苦手。同じ教科だけ */
const kind=x=>x.t==='m'?'m':x.t==='k'||x.t==='w'?'k':'c';
const weakFor=(S,items)=>{const ks=new Set(items.map(kind));return weakOf(S).map(b=>b.x).filter(x=>ks.has(kind(x)))};

/* その子に出す問題のならび。先生の問題に、その子が前にまちがえた問題を mix の割合でまぜる */
const queue=(items,weak,mix,rnd=Math.random)=>{const sh=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(rnd()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
 const base=sh(items),ids=new Set(items.map(x=>x.id)),w=weak.filter(x=>!ids.has(x.id)).slice(0,Math.ceil(items.length*mix/(1-mix)));if(!w.length)return base;
 const out=[],step=Math.max(1,Math.round(base.length/w.length));base.forEach((x,i)=>{out.push(x);if(i%step===step-1&&w.length)out.push({...w.shift(),mine:1})});return[...out,...w.map(x=>({...x,mine:1}))]};
return{RULE,TITLE,TL,pct,pts,isFast,titleOf,fresh,add,pack,unpack,total,hpOf,bossOf,rankOf,needOf,ticketOf,view,begin,plan,span,triAt,clampP,triView,triDone,triBot,grpOf,newSum,addRec,weakOf,weakFor,queue}})();
if(typeof module!=='undefined')module.exports=CORE;
