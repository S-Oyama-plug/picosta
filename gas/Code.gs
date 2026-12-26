/**
 * ピコスタ　受け取り口（Google Apps Script）
 *
 * スプレッドシートの「拡張機能 → Apps Script」に、このファイルの中身を全部貼りつけて使います。
 * はじめて使うときと、貼り直したときは、関数「setup」を実行してください。
 *
 * シート（列をならべかえたり、行を消したりしないでください。見るだけなら自由です）
 *   設定 … 管理者コード（B1）。管理者は、ほかの先生のコードを作れます
 *   先生 … 先生コードと名前
 *   学級 … 学級コード、学年、漢字を習ったところ、人数、担当
 *   セット … 先生が作った問題セット
 *   授業 … 行った授業と結果
 *   記録 … 1問ごとの答え
 *   問題 … 記録に出てくる問題の中身
 *   児童 … 出席番号ごとの、使っている端末・引換券・苦手な問題のまとめ
 * 児童の名前は集めません。出席番号だけで区別します。
 */

/* ===== core.js（画面と共通の決まり） ===== */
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

/* ===== 受け取り口 ===== */
const VERSION = 1, C = CORE;
const HEAD = {
  '設定': ['管理者コード', ''], '先生': ['先生コード', '名前', '作成日'], '学級': ['id', '学級コード', '学級', '学年', '漢字の単元', '人数', '先生コード'],
  'セット': ['id', '名前', '先生コード', '校内に公開', '更新', '中身'], '授業': ['id', '学級id', '日時', '問題セット', '遊び方', '分', '状態', '中身'],
  '記録': ['日時', '学級id', '番号', '授業id', '問題id', '結果', 'しるし', 'まちがえた答え', '秒'], '問題': ['id', '中身'], '児童': ['学級id-番号', '端末', '引換券', '記録のまとめ', '引きかえ']
};
const HOUR6 = 21600, GRACE = 7000, LATE = 60000, MAXCELL = 49000;

function setup() {
  Object.keys(HEAD).forEach(sh_);
  const s = sh_('設定');
  if (!String(s.getRange(1, 2).getValue()).trim()) s.getRange(1, 2).setValue(code_(10));
  s.getRange(2, 1).setValue('ピコスタの「先生」の画面で入れるコードです。児童には教えないでください。変えるときはB1を書きかえます。');
  cache_().removeAll(['TEA', 'CLS']);
  Logger.log('準備ができました。「設定」シートのB1が管理者コードです。');
}
function sh_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); const h = HEAD[name]; s.getRange(1, 1, s.getMaxRows(), h.length).setNumberFormat('@'); s.getRange(1, 1, 1, h.length).setValues([h]); if (name !== '設定') s.setFrozenRows(1); }
  return s;
}
/** 書く場所。行が足りなければ増やす（前の行と同じ「文字」の形になる） */
function rg_(s, row, n, w) { const m = s.getMaxRows(), e = row + n - 1; if (e > m) { s.insertRowsAfter(m, e - m + 500); s.getRange(m + 1, 1, e - m + 500, w).setNumberFormat('@'); } return s.getRange(row, 1, n, w); }
function doGet() { return out_({ ok: true, app: 'picosta', v: VERSION }); }
function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, err: 'bad' }); }
  try {
    const a = String(q && q.a), f = Object.prototype.hasOwnProperty.call(KID, a) ? kid_(q, a, KID[a]) : Object.prototype.hasOwnProperty.call(TEA, a) ? tea_(q, TEA[a]) : { err: 'bad' };
    return out_(f && f.err ? { ok: false, err: f.err, now: Date.now() } : { ok: true, r: f === undefined ? null : f, now: Date.now() });
  } catch (err) { console.error(err && err.stack || err); return out_({ ok: false, err: 'server', now: Date.now() }); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cache_() { return CacheService.getScriptCache(); }
function cget_(k) { const v = cache_().get(k); return v ? JSON.parse(v) : null; }
function cput_(k, v, s) { const t = JSON.stringify(v); if (t.length < 33000 || Utilities.newBlob(t).getBytes().length < 1e5) cache_().put(k, t, s || HOUR6); else cache_().remove(k); }
/** ロックの中で、もう一度入っても待たない */
let HELD = false;
function locked_(f) {
  if (HELD) return f();
  const l = LockService.getScriptLock(); l.waitLock(25000); HELD = true;
  try { return f(); } finally { SpreadsheetApp.flush(); HELD = false; l.releaseLock(); }
}
const AB = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function code_(n) { let s = ''; for (let i = 0; i < n; i++) s += AB[Math.floor(Math.random() * AB.length)]; return s; }
function id_() { return Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36); }
function rows_(name) { const s = sh_(name), n = s.getLastRow() - 1; return n > 0 ? s.getRange(2, 1, n, HEAD[name].length).getValues() : []; }
/** 式として計算されないように、文字だけにして入れる */
function str_(v, n) { return String(v == null ? '' : v).slice(0, n || 200).replace(/^[=+@-]/, function (c) { return '’' + c; }); }
function tooMany_(k) { return Number(cache_().get('miss_' + k) || 0) >= (k === 't' ? 15 : 300); }
function miss_(k) { cache_().put('miss_' + k, String(Number(cache_().get('miss_' + k) || 0) + 1), 600); }
function find_(name, key) { const s = sh_(name), n = s.getLastRow() - 1; if (n < 1) return 0; const i = s.getRange(2, 1, n, 1).getValues().findIndex(function (r) { return String(r[0]) === key; }); return i < 0 ? 0 : i + 2; }

/* ---------- 学級と先生 ---------- */
function classes_() {
  const c = cget_('CLS'); if (c) return c;
  const v = rows_('学級').map(function (r) { return { id: String(r[0]), code: String(r[1]), n: String(r[2]), gr: +r[3], u: +r[4] || 0, num: +r[5], tc: String(r[6]) }; });
  cput_('CLS', v, 600); return v;
}
function teachers_() {
  const c = cget_('TEA'); if (c) return c;
  const v = rows_('先生').map(function (r) { return { code: String(r[0]), name: String(r[1]) }; });
  v.unshift({ code: String(sh_('設定').getRange(1, 2).getValue()).trim(), name: '管理者', admin: 1 });
  cput_('TEA', v, 600); return v;
}
function tea_(q, f) {
  if (tooMany_('t')) return { err: 'locked' };
  const k = String(q.t || '').trim(), t = k.length > 5 && teachers_().find(function (x) { return x.code === k; });
  if (!t) { miss_('t'); Utilities.sleep(700); return { err: 'key' }; }
  return f(q, t);
}
/** 自分の学級だけをさわれる（管理者は全部） */
function own_(id, t) { const c = classes_().find(function (x) { return x.id === String(id); }); return c && (t.admin || c.tc === t.code) ? c : null; }
function nameOf_(code) { const t = teachers_().find(function (x) { return x.code === code; }); return t ? t.name : ''; }

/* ---------- 児童1人分のまとめ ---------- */
function kkey_(c, no) { return c.id + '-' + no; }
function row2kid_(r, row) { return { row: row, k: String(r[0]), dev: String(r[1]), tk: +r[2] || 0, sum: r[3] ? JSON.parse(r[3]) : C.newSum(), ex: r[4] ? JSON.parse(r[4]) : [] }; }
function loadKid_(c, no) {
  const k = kkey_(c, no), v = cget_('K:' + k); if (v) return v;
  const row = find_('児童', k); if (!row) return null;
  const o = row2kid_(sh_('児童').getRange(row, 1, 1, 5).getValues()[0], row); cput_('K:' + k, o); return o;
}
function kidCells_(o) { let s = JSON.stringify(o.sum); while (s.length > MAXCELL && Object.keys(o.sum.b).length) { const w = Object.keys(o.sum.b).sort(function (a, b) { return o.sum.b[a].t - o.sum.b[b].t; })[0]; delete o.sum.b[w]; s = JSON.stringify(o.sum); } o.ex = o.ex.slice(-60); return [o.k, o.dev, o.tk, s, JSON.stringify(o.ex)]; }
function saveKid_(o) {
  const s = sh_('児童'); if (String(s.getRange(o.row, 1).getValue()) !== o.k) o.row = find_('児童', o.k);
  s.getRange(o.row, 1, 1, 5).setValues([kidCells_(o)]); cput_('K:' + o.k, o);
}
/** ロックの中で、最新のものを読んでから変える */
function editKid_(c, no, f) { return locked_(function () { const o = loadKid_(c, no), r = f(o); saveKid_(o); return r; }); }

function kid_(q, a, f) {
  if (tooMany_('c')) return { err: 'locked' };
  const no = Math.floor(+q.n), c = /^\d{5}$/.test(q.c) && classes_().find(function (x) { return x.code === q.c; });
  if (!c || !(no >= 1 && no <= c.num)) { miss_('c'); return { err: 'code' }; }
  if (!/^[a-z0-9]{20}$/.test(q.d)) return { err: 'bad' };
  let k = loadKid_(c, no); if (!k) return { err: 'code' };
  if (!k.dev && a === 'enter') k = editKid_(c, no, function (o) { if (!o.dev) o.dev = q.d; return o; });
  if (k.dev !== q.d) return { err: 'dev' };
  return f(q, c, no, k);
}

/* ---------- 授業 ----------
 * 授業中のようすはキャッシュに置く。L:学級 … 授業、J:授業:番号 … その子の点、A:授業:番号 … その子の答え。
 * 答えはいつも「ここまでの全部」が届くので、とちゅうで消えても次の送信でもどる。終わったときに、まとめてシートに書く */
function lesson_(c) {
  const v = cache_().get('L:' + c.id); if (v) return v === '0' ? null : JSON.parse(v);
  const rs = rows_('授業'); let L = null;
  for (let i = rs.length - 1; i >= 0; i--) if (String(rs[i][1]) === c.id) { if (rs[i][6] !== '終了' && Date.now() - JSON.parse(rs[i][7]).t < 6 * 36e5) L = JSON.parse(rs[i][7]); break; }
  if (L) saveL_(L); else cache_().put('L:' + c.id, '0', 900);
  return L;
}
function saveL_(L) { cache_().put('L:' + L.cls, JSON.stringify(L), HOUR6); }
function rowL_(L) { const s = sh_('授業'), row = find_('授業', L.id) || s.getLastRow() + 1; let j = JSON.stringify(L); if (j.length > MAXCELL) { const o = Object.assign({}, L); delete o.items; j = JSON.stringify(o); }
  rg_(s, row, 1, 8).setValues([[L.id, L.cls, Utilities.formatDate(new Date(L.start || L.t), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), str_(L.sn), { boss: '巨大ボス', race: 'ポイントレース', title: '称号チャレンジ' }[L.mode], L.min, { wait: '受付中', play: '授業中', end: '終了' }[L.st], j]]); }
function jkey_(L, no) { return 'J:' + L.id + ':' + no; }
/** みんなの点を集めて、L に入れる */
function gather_(L, c) {
  if (L.st === 'end') return L;
  const ks = []; for (let n = 1; n <= c.num; n++) ks.push(jkey_(L, n));
  const got = cache_().getAll(ks); L.j = {}; (L.tr || []).forEach(function (T) { T.p = {}; });
  for (let n = 1; n <= c.num; n++) { const v = got[ks[n - 1]]; if (!v) continue; const o = JSON.parse(v); L.j[n] = o.j; (L.tr || []).forEach(function (T, i) { if (o.tr && o.tr[i] != null) T.p[n] = o.tr[i]; T.n = 0; }); }
  const n = Object.keys(L.j).filter(function (k) { return L.j[k].n; }).length || 1; (L.tr || []).forEach(function (T) { T.n = n; });
  return L;
}
/** 時刻が来たら、試練の結果を決める・授業をしめる。だれの通信でもよい */
function advance_(L, c) {
  const now = Date.now(), R = C.RULE.tri;
  if (L.st !== 'play') return L;
  const due = (L.tr || []).some(function (T) { const e = L.start + T.at + R.intro + R.play; return !T.done && now >= e + 2500 && e <= L.end; });
  if (!due && now < L.end + GRACE) return L;
  // だれか1人が結果を決めていれば、ほかの人は待たずに今のようすを受け取る
  const lk = LockService.getScriptLock(); if (!HELD && !lk.tryLock(50)) return L;
  if (!HELD) lk.releaseLock();
  return locked_(function () {
    const M = lesson_(c); if (!M || M.id !== L.id) return L;
    if (M.st !== 'play') return gather_(M, c);
    gather_(M, c);
    (M.tr || []).forEach(function (T) { const e = M.start + T.at + R.intro + R.play; if (!T.done && now >= e + 2500 && e <= M.end) Object.assign(T, C.triDone(T, M)); });
    if (now >= M.end + GRACE) { M.st = 'end'; M.cm = {}; commit_(M, c, Object.keys(M.j)); rowL_(M); }
    saveL_(M); return M;
  });
}
/** 答えをシートに書き、券と記録のまとめを足す。前に書いた分（cm）は足さない */
function commit_(L, c, nos) {
  const got = cache_().getAll(nos.map(function (n) { return 'A:' + L.id + ':' + n; })), rec = [], add = {}, sheet = sh_('児童'), dt = Utilities.formatDate(new Date(L.start), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm');
  nos.forEach(function (n) {
    const j = L.j[n], as = JSON.parse(got['A:' + L.id + ':' + n] || '[]'), k = loadKid_(c, +n), from = L.cm[n] || 0; if (!k) return;
    const map = items_(L, k); let won = j.won || 0;
    as.slice(from).forEach(function (v) { const x = map[v[0]]; if (!x) return; const a = C.unpack(v, x); won += C.addRec(k.sum, a, x, L.start); add[x.id] = x; rec.push([dt, L.cls, +n, L.id, x.id, a.ok, v[2], str_(a.a, 20), v[3] / 10]); });
    L.cm[n] = as.length; j.won = won;
    const t = C.ticketOf(L, j); k.tk += t - (j.tk || 0); j.tk = t; j.ti = C.titleOf(j, C.span(L, L.start, L.end) / 6e4);
    if (j.n) { const e = { id: L.id, t: L.start, sn: L.sn, mode: L.mode, min: L.min, n: j.n, ok: j.ok, sc: j.sc, ti: j.ti, tk: t, won: won, sp: j.sp, rf: j.rf || '' }, i = k.sum.les.findIndex(function (x) { return x.id === L.id; }); if (i < 0) k.sum.les.push(e); else { e.rf = k.sum.les[i].rf; k.sum.les[i] = e; } k.sum.les = k.sum.les.slice(-30); }
    L.kk = L.kk || []; L.kk.push(k);
  });
  // 児童の行は、続いていれば1回で書く
  const ks = L.kk || []; delete L.kk; ks.sort(function (a, b) { return a.row - b.row; });
  if (ks.length > 1 && ks[ks.length - 1].row - ks[0].row < 60) {
    const a = ks[0].row, rg = sheet.getRange(a, 1, ks[ks.length - 1].row - a + 1, 5), v = rg.getValues(); let ok = true;
    ks.forEach(function (k) { if (String(v[k.row - a][0]) !== k.k) ok = false; });
    if (ok) { ks.forEach(function (k) { v[k.row - a] = kidCells_(k); }); rg.setValues(v); ks.forEach(function (k) { cput_('K:' + k.k, k); }); } else ks.forEach(saveKid_);
  } else ks.forEach(saveKid_);
  record_(rec, add);
}
function items_(L, k) { const m = {}; (L.items || []).forEach(function (x) { m[x.id] = x; }); Object.keys(k.sum.b).forEach(function (q) { if (!m[q]) m[q] = k.sum.b[q].x; }); (k.wk || []).forEach(function (x) { if (!m[x.id]) m[x.id] = x; }); return m; }
function record_(rec, add) {
  if (rec.length) { const s = sh_('記録'); rg_(s, s.getLastRow() + 1, rec.length, 9).setValues(rec); }
  const ids = Object.keys(add); if (!ids.length) return;
  const have = {}; rows_('問題').forEach(function (r) { have[r[0]] = 1; });
  const nw = ids.filter(function (i) { return !have[i]; }).map(function (i) { return [i, JSON.stringify(add[i])]; });
  if (nw.length) { const s = sh_('問題'); rg_(s, s.getLastRow() + 1, nw.length, 2).setValues(nw); }
}
function now_(c) { const L = lesson_(c); return L ? advance_(gather_(L, c), c) : null; }
/** 届いた答えの形をたしかめる。1分に40問より多いものは切る */
function answers_(as, L) { const max = Math.ceil((Date.now() - L.start) / 6e4 * 40) + 5; return (Array.isArray(as) ? as : []).slice(0, Math.min(600, max)).filter(function (v) { return Array.isArray(v) && typeof v[0] === 'string' && v[0].length < 90; }).map(function (v) { return [v[0], v[1] === 1 ? 1 : v[1] === 2 ? 2 : 0, v[2] & 31, Math.max(0, Math.min(9999, Math.floor(+v[3]) || 0)), String(v[4] || '').slice(0, 20)]; }); }

const KID = {
  enter: function (q, c, no, k) { const L = now_(c); if (L && L.st === 'end') k = loadKid_(c, no); return { cls: { n: c.n, gr: c.gr, u: c.u }, les: C.view(L, Date.now(), no), tk: k.tk, ex: k.ex.slice(-6).reverse(), weak: Object.keys(k.sum.b).length }; },
  join: function (q, c, no, k) {
    const L = lesson_(c); if (!L || L.st === 'end' || L.st === 'play' && Date.now() > L.end) return { err: 'none' };
    const jk = jkey_(L, no), old = cache_().get(jk); if (!old) cput_(jk, { j: C.fresh() });
    // まぜた苦手は、できるようになって消えたあとも記録できるように、控えておく
    if (!k.wk || k.wl !== L.id) { k.wk = L.mix ? C.weakFor(k.sum, L.items).slice(0, Math.ceil(L.items.length * L.mix / (1 - L.mix))) : []; k.wl = L.id; cput_('K:' + k.k, k); }
    gather_(L, c); return { les: C.view(L, Date.now(), no), q: C.queue(L.items, k.wk, L.mix), as: old ? cget_('A:' + L.id + ':' + no) || [] : [] };
  },
  sync: function (q, c, no, k) {
    let L = lesson_(c); if (!L || L.id !== q.l) return { err: 'none' };
    if (L.st === 'play' && Date.now() >= L.start) {
      const as = answers_(q.as, L), jk = jkey_(L, no), old = cget_(jk) || { j: C.fresh(), n: 0 }, tr = (old.tr || []).slice();
      (Array.isArray(q.tr) ? q.tr : []).forEach(function (v, i) { const T = L.tr && L.tr[i]; if (T && v !== null && !T.done && Date.now() >= L.start + T.at) tr[i] = C.clampP(T.k, v); });
      const more = as.length > (old.n || 0);
      if (more || JSON.stringify(tr) !== JSON.stringify(old.tr || [])) { const m = items_(L, k), ok = function (v) { return m[v[0]] || v[0] === '!' && L.mode === 'boss'; }, o = { j: more ? C.total(as.filter(ok), function (i) { return m[i]; }) : old.j, n: Math.max(as.length, old.n || 0), tr: tr }, put = {}; put[jk] = JSON.stringify(o); if (more) put['A:' + L.id + ':' + no] = JSON.stringify(as.filter(ok)); cache_().putAll(put, HOUR6); }
    } else if (L.st === 'end' && Date.now() < L.end + LATE && L.j[no] && Array.isArray(q.as) && q.as.length > (L.cm[no] || 0)) {
      L = locked_(function () { const M = lesson_(c), o = loadKid_(c, no), m = items_(M, o), as = answers_(q.as, M).filter(function (v) { return m[v[0]] || v[0] === '!' && M.mode === 'boss'; }); if (as.length <= (M.cm[no] || 0)) return M; const keep = M.j[no]; M.j[no] = Object.assign(C.total(as, function (i) { return m[i]; }), { tk: keep.tk, won: keep.won, rf: keep.rf }); cput_('A:' + M.id + ':' + no, as); commit_(M, c, [String(no)]); rowL_(M); saveL_(M); return M; });
    }
    gather_(L, c); return C.view(advance_(L, c), Date.now(), no);
  },
  mine: function (q, c, no) { now_(c); return loadKid_(c, no).sum; },
  refl: function (q, c, no) { return editKid_(c, no, function (o) { const e = o.sum.les.find(function (x) { return x.id === q.l; }); if (e) e.rf = str_(q.s, 40); return null; }); },
  prac: function (q, c, no) {
    return locked_(function () { const o = loadKid_(c, no), rec = [], dt = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), now = Date.now();
      (Array.isArray(q.as) ? q.as : []).slice(0, 60).forEach(function (v) { const x = o.sum.b[v[0]] && o.sum.b[v[0]].x || (o.pr || {})[v[0]]; if (!x) return; o.pr = o.pr || {}; o.pr[v[0]] = x; const a = C.unpack(v, x); C.addRec(o.sum, a, x, now); rec.push([dt, c.id, no, '', x.id, a.ok, v[2] & 31, str_(a.a, 20), Math.min(9999, +v[3] || 0) / 10]); });
      if (rec.length) { saveKid_(o); record_(rec, {}); } return null; });
  },
  exch: function (q, c, no) { const n = Math.floor(+q.k); if (!(n > 0 && n < 1000)) return { err: 'tk' }; return editKid_(c, no, function (o) { if (o.tk < n) return { err: 'tk' }; o.tk -= n; const e = { id: id_(), t: Date.now(), game: str_(q.g, 4), item: str_(q.i, 10), n: n, label: str_(q.label, 60) }; o.ex.push(e); return { tk: o.tk, e: e }; }); }
};

const TEA = {
  login: function (q, t) { return { name: t.name, admin: t.admin || 0 }; },
  cls: function (q, t) { return classes_().filter(function (c) { return t.admin || c.tc === t.code; }).map(function (c) { const o = Object.assign({}, c, { tea: nameOf_(c.tc) }); delete o.tc; return o; }); },
  scls: function (q, t) {
    const o = q.o || {}, gr = Math.floor(+o.gr), num = Math.floor(+o.num), n = str_(o.n, 20).trim(); if (!n || !(gr >= 1 && gr <= 6) || !(num >= 1 && num <= 45)) return { err: 'bad' };
    return locked_(function () {
      const s = sh_('学級'); let id = String(o.id || ''), row, r;
      if (id) { if (!own_(id, t)) return { err: 'key' }; row = find_('学級', id); r = s.getRange(row, 1, 1, 7).getValues()[0]; } else { id = 'k' + id_(); row = s.getLastRow() + 1; r = [id, free_(), '', '', '', 0, t.code]; }
      const had = +r[5] || 0; r[2] = n; r[3] = gr; r[4] = Math.max(0, Math.floor(+o.u) || 0); r[5] = Math.max(num, had && num); if (t.admin && o.tc !== undefined && teachers_().some(function (x) { return x.name === o.tc && !x.admin; })) r[6] = teachers_().find(function (x) { return x.name === o.tc; }).code;
      rg_(s, row, 1, 7).setValues([r]);
      const ks = sh_('児童'), seen = {}, add = []; rows_('児童').forEach(function (x) { seen[x[0]] = 1; }); for (let i = 1; i <= num; i++) if (!seen[id + '-' + i]) add.push([id + '-' + i, '', 0, '', '']);
      if (add.length) rg_(ks, ks.getLastRow() + 1, add.length, 5).setValues(add);
      cache_().remove('CLS'); return { id: id, code: String(r[1]), n: n, gr: gr, u: r[4], num: r[5], tea: nameOf_(r[6]) };
    });
  },
  ncode: function (q, t) { if (!own_(q.id, t)) return { err: 'key' }; return locked_(function () { const row = find_('学級', q.id), k = free_(); sh_('学級').getRange(row, 2).setValue(k); cache_().remove('CLS'); return { code: k }; }); },
  /** 端末の結びつきを外す。no が0なら学級全員 */
  rel: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; return locked_(function () { for (let n = 1; n <= c.num; n++) if (!+q.no || +q.no === n) { const o = loadKid_(c, n); if (o && o.dev) { o.dev = ''; saveKid_(o); } } return 1; }); },
  teas: function (q, t) { return t.admin ? teachers_().filter(function (x) { return !x.admin; }) : { err: 'admin' }; },
  atea: function (q, t) { if (!t.admin) return { err: 'admin' }; const n = str_(q.name, 20).trim(); if (!n || teachers_().some(function (x) { return x.name === n; })) return { err: 'bad' }; return locked_(function () { const k = code_(8), s = sh_('先生'); rg_(s, s.getLastRow() + 1, 1, 3).setValues([[k, n, Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd')]]); cache_().remove('TEA'); return { name: n, code: k }; }); },
  sets: function (q, t) { return rows_('セット').filter(function (r) { return String(r[2]) === t.code || r[3] === '公開'; }).map(function (r) { return { id: String(r[0]), n: String(r[1]), tea: nameOf_(String(r[2])), share: r[3] === '公開' ? 1 : 0, t: +r[4], items: JSON.parse(r[5]) }; }).sort(function (a, b) { return b.t - a.t; }); },
  sset: function (q, t) {
    const s = q.s || {}, j = JSON.stringify(s.items || []); if (!Array.isArray(s.items) || !s.items.length) return { err: 'bad' }; if (j.length > MAXCELL || s.items.length > 100) return { err: 'big' };
    return locked_(function () { const sh = sh_('セット'); let row = s.id ? find_('セット', String(s.id)) : 0; if (row && String(sh.getRange(row, 3).getValue()) !== t.code) row = 0; const id = row ? String(s.id) : id_(); rg_(sh, row || sh.getLastRow() + 1, 1, 6).setValues([[id, str_(s.n, 40), t.code, s.share ? '公開' : '', Date.now(), j]]); return { id: id }; });
  },
  dset: function (q, t) { return locked_(function () { const row = find_('セット', String(q.id)), sh = sh_('セット'); if (!row || String(sh.getRange(row, 3).getValue()) !== t.code && !t.admin) return { err: 'key' }; sh.deleteRow(row); return 1; }); },
  open: function (q, t) {
    const o = q.o || {}, c = own_(o.cls, t); if (!c) return { err: 'key' }; const s = TEA.sets(q, t).find(function (x) { return x.id === o.set; }); if (!s || !C.RULE.ticket[o.min] || ['boss', 'race', 'title'].indexOf(o.mode) < 0) return { err: 'bad' };
    now_(c);
    return locked_(function () { const old = lesson_(c); if (old && old.st !== 'end') return { err: 'busy' };
      const L = { id: id_(), cls: c.id, sn: s.n, items: s.items, mode: o.mode, min: +o.min, diff: [1, 2, 3].indexOf(+o.diff) < 0 ? 2 : +o.diff, mix: +o.mix === .2 || +o.mix === .4 ? +o.mix : 0, shi: o.mode === 'boss' && (o.shi === 'mix' || Object.prototype.hasOwnProperty.call(C.RULE.tri.per, o.shi)) ? o.shi : 'no', j: {}, st: 'wait', t: Date.now() };
      rowL_(L); saveL_(L);
      // 35人がいっぺんに入っても速いように、学級全員のまとめを先に読んでおく
      const put = {}, rs = rows_('児童'); rs.forEach(function (r, i) { if (String(r[0]).indexOf(c.id + '-') === 0) { const v = JSON.stringify(row2kid_(r, i + 2)); if (v.length < 33000) put['K:' + r[0]] = v; } }); if (Object.keys(put).length) cache_().putAll(put, HOUR6);
      return L.id; });
  },
  /** 通信のおくれがあっても全員がそろうように、8秒後を始まりにする */
  start: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; return locked_(function () { const L = lesson_(c); if (!L || L.st !== 'wait') return null; gather_(L, c); C.begin(L, Date.now() + 8000); L.j = {}; saveL_(L); rowL_(L); return 1; }); },
  stop: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; return locked_(function () { const L = lesson_(c); if (!L || L.st === 'end') return null; if (L.st === 'wait') { const row = find_('授業', L.id); if (row) sh_('授業').deleteRow(row); cache_().put('L:' + c.id, '0', 900); return 1; } L.end = Math.min(L.end, Math.max(Date.now(), L.start + 1000)); L.j = {}; saveL_(L); return 1; }); },
  clear: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; const L = now_(c); if (L && L.st !== 'end') return { err: 'busy' }; cache_().put('L:' + c.id, '0', 900); return 1; },
  live: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; const L = now_(c); return L ? Object.assign(C.view(L, Date.now()), { all: C.rankOf(L) }) : null; },
  kid: function (q, t) { const c = own_(q.id, t); if (!c) return { err: 'key' }; const o = loadKid_(c, Math.floor(+q.no)); return o ? o.sum : { err: 'code' }; },
  log: function (q, t) {
    const c = own_(q.id, t); if (!c) return { err: 'key' }; now_(c);
    const from = +q.from || 0, fs = from ? Utilities.formatDate(new Date(from), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm') : '', s = sh_('記録'), n = s.getLastRow() - 1, take = Math.min(n, 30000), need = {};
    const rs = (n > 0 ? s.getRange(2 + n - take, 1, take, 9).getValues() : []).filter(function (r) { return String(r[1]) === c.id && (!fs || String(r[0]) >= fs); }).map(function (r) { need[r[4]] = 1; return { no: +r[2], les: String(r[3]), q: String(r[4]), ok: +r[5], h: r[6] & 1, p: r[6] >> 1 & 1, a: String(r[7]) }; });
    const qd = {}; rows_('問題').forEach(function (r) { if (need[r[0]]) qd[r[0]] = JSON.parse(r[1]); });
    const les = rows_('授業').filter(function (r) { return String(r[1]) === c.id && r[6] === '終了' && (!fs || String(r[2]) >= fs); }).map(function (r) { const L = JSON.parse(r[7]); delete L.items; delete L.cm; (L.tr || []).forEach(function (T) { delete T.p; }); return L; }).reverse();
    return { rs: rs, q: qd, les: les };
  }
};
function free_() { const have = classes_().map(function (c) { return c.code; }); let k; do k = String(10000 + Math.floor(Math.random() * 90000)); while (have.indexOf(k) >= 0); return k; }
