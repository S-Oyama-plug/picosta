/* 問題の倉庫。計算は keisan.js、漢字は学年ごとのファイルから作る。
 * 問題の形 {id,t,g,u,…}  t：m計算 k読み w書き c自作の4択 i自作の入力 */
const $=i=>document.getElementById(i),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const shuf=a=>{a=[...a];for(let i=a.length;i>1;){const j=Math.floor(Math.random()*i--);[a[i],a[j]]=[a[j],a[i]]}return a};
const on=(sel,f,root=document)=>root.querySelectorAll(sel).forEach(e=>e.onclick=x=>f(e,x));
const addJs=f=>new Promise((ok,ng)=>{const e=document.createElement('script');e.src=f;e.onload=ok;e.onerror=()=>{e.remove();ng(Error(f))};document.body.append(e)});
const TN={m:'計算',k:'読み',w:'書き',c:'4択',i:'入力'};
let jk=0,wk=0;
async function loadGr(g){if(MONDAI[g])return;if(!jk){await addJs('jikei5.js');jk=1}await addJs(g+'.js')}
/* 書きの判定に使う大きいデータ。書きの問題があるときだけ読む */
async function loadW(items){if(!wk){if(!jk){await addJs('jikei5.js');jk=1}await addJs('kanji.js');await addJs('yomi.js');wk=1}for(const g of new Set(items.map(x=>x.g)))if(g)await loadGr(g)}
const kItem=(t,g,r)=>({id:`${t}:${g}:${r[0]}:${r[2]}`,t,g:+g,u:r[1],k:r[0],w:r[2],y:r[3],s:r[4],m:r[5],...(r[6]?{alt:r[6]}:{})});
const kUnit=(t,g,u)=>MONDAI[g].filter(r=>r[1]===u).map(r=>kItem(t,g,r));
const calcU=Object.fromEntries(KEI.U.map(u=>[u.id,u]));
function mItem(uid){const u=calcU[uid],q=u.f();return{id:'m:'+uid+':'+q.q,t:'m',g:u.g,u:uid,q:q.q,a:q.a,w:q.w||[]}}
function mMake(uid,n){const o=[];let c=0;while(o.length<n&&c++<300){const x=mItem(uid);if(!o.some(y=>y.id===x.id))o.push(x)}return o}
/* 記録の表で使う、まとまりの名前 */
const grpOf=CORE.grpOf;
const grpName=k=>{const[t,u]=k.split(':');return t==='m'?calcU[u]?.n||'計算':t==='c'?'先生の問題':`${u}年 漢字の${TN[t]}`};
const unitName=x=>x.t==='m'?`${x.g}年 ${calcU[x.u]?.n||''}`:x.t==='k'||x.t==='w'?`${x.g}年 ${TANGEN[x.g]?.[x.u-1]||'漢字'}`:'先生の問題';
/* 文字で書いた答え ⇔ 答えの形 */
function parseA(s){s=String(s).normalize('NFKC').replace(/\s/g,'');let m;if(m=s.match(/^(\d+)あまり(\d+)$/))return{t:'r',q:+m[1],r:+m[2]};if((m=s.match(/^(\d+)\/(\d+)$/))&&+m[2])return{t:'f',n:+m[1],d:+m[2],raw:1};if(/^\d+$/.test(s))return{t:'i',v:+s};if(/^\d+\.\d+$/.test(s))return{t:'d',v:+s};return null}
const ruby=s=>esc(s).replace(/\{(.+?)\|(.+?)\}/g,'<ruby>$1<rt>$2</rt></ruby>'),plain=s=>String(s).replace(/\{(.+?)\|(.+?)\}/g,'$1');
/* 一覧に出す1行。問題文と答え */
const qText=x=>x.t==='m'?KEI.html(x.q):x.t==='k'?esc(plain(x.s)).replace(/【(.+?)】/,'<b>$1</b>'):x.t==='w'?esc(plain(x.s)).replace(/【(.+?)】/,`<b>${esc(x.w.split(x.k).join('□'))}（${esc(x.y)}）</b>`):esc(x.q);
const aText=x=>x.t==='m'?KEI.html(KEI.txt(x.a)):x.t==='k'?esc(x.y):x.t==='w'?esc(x.w):esc(x.a);
const aPlain=x=>x.t==='m'?KEI.txt(x.a):x.t==='k'?x.y:x.t==='w'?x.k:x.a;
