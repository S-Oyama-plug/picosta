/* ボス戦の途中の「試練」。勉強とは関係のない、学級全員の協力ゲーム。1人の点は、本人の端末にだけ出す */
const SHI={
 /* 短期記憶 */
 hikari:{n:'光の順番をおぼえろ！',s:'光の順番',d:'光ったパネルを、光った順におす。できるたびに、おぼえる数がふえる。'},
 kieta:{n:'消えたのはだれだ！',s:'消えたのはだれ',d:'なかまをおぼえよう。1人いなくなるので、だれが消えたかをえらぶ。'},
 fuda:{n:'うらのマークを当てろ！',s:'カード当て',d:'カードの絵をおぼえよう。うら返って、場所が入れかわることもある。さされたカードの絵を4つからえらぶ。'},
 masu:{n:'マークの場所をおぼえろ！',s:'場所おぼえ',d:'マス目のマークをおぼえよう。消えたら、同じ場所に同じマークを置く。'},
 /* 視覚統合：ばらばらの形を、頭の中で1つにまとめる */
 kasane:{n:'2枚の図を重ねろ！',s:'重ね図',d:'左と右の図をぴったり重ねると、どんな形になる？ 4つからえらぶ。'},
 kakera:{n:'かけらから見ぬけ！',s:'かけらの絵',d:'かけらだけの絵が、だんだん見えてくる。何の絵か、早く見ぬくほど点が高い。'},
 /* 見つける */
 machi:{n:'ちがう所を見つけろ！',s:'間違い探し',d:'左と右の絵で、ちがう所が1つある。見つけたらタップ。'},
 moji:{n:'ちがう字を見つけろ！',s:'ちがう字さがし',d:'同じ字がたくさんならんだ中に、にているけどちがう字が1つある。見つけたらタップ。'}};
const SGRP={kioku:'短期記憶',katati:'形をまとめて見る（視覚統合）',sagasu:'見つける'};
const CAN=[['赤','#ef5a3c','M50 14A36 36 0 1 0 50 86A36 36 0 1 0 50 14Z'],['青','#3c8ee0','M50 12L90 84H10Z'],['緑','#43b26b','M16 16H84V84H16Z'],['黄','#ffd23e','M50 8L62 38L94 40L69 60L78 91L50 74L22 91L31 60L6 40L38 38Z']];
const canMark=(i,s=40)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><path d="${CAN[i][2]}" fill="${CAN[i][1]}" stroke="#1c2430" stroke-width="8" stroke-linejoin="round"/></svg>`;
/* 学級のたまりぐあい。大画面と児童の端末で同じものを使う */
const gauge=(T,add=0)=>{const p=Math.min(100,100*(T.sum+add)/T.goal);return`<div class="tg1"><i><b style="width:${p}%"></b></i><strong>${Math.floor(p)}％</strong></div>`};
const triEnd=T=>T.ok?`<h1>試練クリア！</h1><p class="big">ボスに大ダメージ　−${T.hit.toLocaleString()}</p>`:`<h1>${CORE.pct(T.sum,T.goal)}％までたまった！</h1><p class="big">ボスにダメージ　−${T.hit.toLocaleString()}</p>`;
let G=null;
/* L：授業（T の一覧は L.tr）、i：何番目の試練、t：今の時刻 */
function shiren(L,i,t,send){const T=L.tr[i],R=CORE.RULE.tri,e=t-L.start-T.at,ph=e<R.intro?'in':e<R.intro+R.play?'go':'end',B=$('tri');
 if(!G||G.id!==L.id+'-'+i){shiOff();G={id:L.id+'-'+i,ph:'',my:0,sent:0,k:T.k,at:performance.now()};document.activeElement?.blur()}G.T=T;G.send=send;B.hidden=false;
 if(ph!==G.ph){G.ph=ph;if(ph==='in')B.innerHTML=`<div class="tin"><p class="big">試練</p><div class="tb">${bossSvg(bNo(L,L.boss.k))}</div><h1>${SHI[T.k].n}</h1><p class="big">${SHI[T.k].d}</p></div>`;
  if(ph==='go'){B.innerHTML=`<header><h2>${SHI[T.k].s}</h2><span class="tm2" id="tt1"></span></header><div id="tga"></div><div id="tfd" class="f-${T.k}"></div><p class="tme" id="tme"></p>`;({hikari:gHikari,kieta:gKieta,kasane:gKasane,kakera:gKakera,fuda:gFuda,masu:gMasu,machi:gMachi,moji:gMoji})[T.k]($('tfd'))}
  if(ph==='end'){cancelAnimationFrame(G.raf);if(send)send(G.my);G.sent=1;B.innerHTML='<div class="tin"><h1>そこまで！</h1><p class="big">みんなの力を集めているよ</p></div>'}}
 if(ph==='go'){$('tt1').textContent=Math.max(0,Math.ceil((R.intro+R.play-e)/1000));if(send&&t-(G.ls||0)>400){G.ls=t;send(G.my)}const m=T.mine||0;$('tga').innerHTML=gauge(T,Math.max(0,G.my-m));$('tme').textContent=`あなたの分 ${G.my}`}
 if(ph==='end'&&T.done&&!G.fin){G.fin=1;B.innerHTML=`<div class="tin ${T.ok?'win':''}"><div class="tb">${bossSvg(bNo(L,L.boss.k),'hit')}</div>${triEnd(T)}<p>問題のつづきにもどるよ</p></div>`;if(T.ok){beep(660);beep(880,.15,.1);beep(1175,.3,.2)}}}
function shiOff(){if(G){cancelAnimationFrame(G.raf);G=null}$('tri').hidden=true;$('tri').innerHTML=''}
const pop=(box,x,y,s,c='')=>{const p=document.createElement('span');p.className='pp '+c;p.textContent=s;p.style.left=x+'px';p.style.top=y+'px';box.append(p);setTimeout(()=>p.remove(),700)};
const add=n=>{G.my=Math.max(0,G.my+n)};
/* ---------- 短期記憶・視覚統合 ----------
 * どれも、できると少しむずかしくなり、まちがえると少しやさしくなる。でたらめにおしても、平均では点がふえない */
const pick=(a,n)=>shuf(a).slice(0,n),later=(g,f,ms)=>setTimeout(()=>{if(G===g&&g.ph==='go')f()},ms);
/* 点を足して、○か×を出す */
const mark=(F,n,ok)=>{add(n);const b=F.getBoundingClientRect();pop(F,b.width/2,b.height*.45,ok?`＋${n}`:'ざんねん',ok?'':'ng');beep(ok?880:180,.12)};
/* 4つからえらぶボタン。1回だけおせて、正しい答えを見せてから次へ */
const four=(F,B,l,good,done)=>{const g=G;let used=0;B.innerHTML=l.map((h,i)=>`<button data-c4="${i}">${h}</button>`).join('');B.querySelectorAll('button').forEach((b,i)=>{b.onclick=()=>{if(used||g.ph!=='go'||G!==g)return;used=1;const ok=i===good;b.classList.add(ok?'ok':'ng');B.children[good].classList.add('ok');done(ok);}})};
/* 1：光った順におす */
function gHikari(F){const g=G;let len=3;F.innerHTML='<p class="gs" id="gs"></p><div class="g9">'+Array.from({length:9},(_,i)=>`<button data-h9="${i}" aria-label="${i+1}番のパネル"></button>`).join('')+'</div>';const bs=[...F.querySelectorAll('button')];
 const round=()=>{const seq=[];while(seq.length<len){const n=Math.floor(Math.random()*9);if(n!==seq.at(-1))seq.push(n)}let at=-1;$('gs').textContent='おぼえて';F.classList.add('wt');bs.forEach(b=>b.className='');
  seq.forEach((n,i)=>{later(g,()=>{bs[n].classList.add('on');beep(400+n*60,.12)},350+i*480);later(g,()=>bs[n].classList.remove('on'),350+i*480+330)});later(g,()=>{at=0;F.classList.remove('wt');$('gs').textContent=`同じ順におそう（${len}つ）`},350+len*480);
  bs.forEach((b,i)=>b.onpointerdown=e=>{e.preventDefault();if(at<0||g.ph!=='go')return;if(i===seq[at]){b.classList.add('on');beep(400+i*60,.1);setTimeout(()=>b.classList.remove('on'),160);if(++at===seq.length){at=-1;mark(F,len,1);len=Math.min(7,len+1);later(g,round,600)}}else{at=-1;b.classList.add('ng');mark(F,0,0);len=Math.max(3,len-1);later(g,round,900)}})};round()}
/* 2：いなくなった1人をあてる。色と形の組み合わせでおぼえる */
const NCOL=['#ef5a3c','#3c8ee0','#43b26b','#ffd23e','#b06ad8'],nakama=(s,c)=>`<svg viewBox="0 0 100 100" aria-label="${['丸','三角','四角','星'][s]}のなかま"><path d="${CAN[s][2]}" fill="${NCOL[c]}" stroke="#1c2430" stroke-width="5" stroke-linejoin="round"/><circle cx="41" cy="55" r="6" fill="#1c2430"/><circle cx="59" cy="55" r="6" fill="#1c2430"/><path d="M42 68Q50 74 58 68" fill="none" stroke="#1c2430" stroke-width="4" stroke-linecap="round"/></svg>`,NALL=[0,1,2,3].flatMap(s=>NCOL.map((_,c)=>[s,c]));
function gKieta(F){const g=G;let n=4;F.innerHTML='<p class="gs" id="gs"></p><div class="nk" id="nk"></div><div class="c4" id="c4"></div>';
 const round=()=>{const all=pick(NALL,n+3),on=all.slice(0,n),gone=on[0];$('gs').textContent='おぼえて';$('c4').innerHTML='';$('nk').innerHTML=shuf(on).map(x=>nakama(...x)).join('');
  later(g,()=>{$('nk').innerHTML='<b>？</b>';$('gs').textContent=''},700+n*330);later(g,()=>{$('nk').innerHTML=shuf(on.slice(1)).map(x=>nakama(...x)).join('');$('gs').textContent='消えたのはだれ？';const l=shuf([gone,...all.slice(n)]);four(F,$('c4'),l.map(x=>nakama(...x)),l.indexOf(gone),ok=>{mark(F,ok?3:-1,ok);n=ok?Math.min(8,n+1):Math.max(3,n-1);later(g,round,ok?500:1100)})},1050+n*330)};round()}
/* 3：線の図を2枚に分けて見せ、重ねた形をえらぶ */
const SEG=(()=>{const o=[];for(let y=0;y<3;y++)for(let x=0;x<3;x++)for(const[a,b]of[[1,0],[0,1],[1,1],[-1,1]])if(x+a>=0&&x+a<3&&y+b<3)o.push([x,y,x+a,y+b]);return o})();
const zu=l=>`<svg viewBox="0 0 100 100" aria-hidden="true">${[0,1,2].flatMap(y=>[0,1,2].map(x=>`<circle cx="${15+x*35}" cy="${15+y*35}" r="4" fill="#9aa4ab"/>`)).join('')}${l.map(i=>{const[a,b,c,d]=SEG[i];return`<path d="M${15+a*35} ${15+b*35}L${15+c*35} ${15+d*35}" stroke="#1c2430" stroke-width="9" stroke-linecap="round"/>`}).join('')}</svg>`;
function gKasane(F){const g=G;let n=4;F.innerHTML='<div class="ab"><div id="za"></div><b>＋</b><div id="zb"></div></div><div class="c4" id="c4"></div>';const key=l=>[...l].sort((a,b)=>a-b).join();
 const round=()=>{const idx=shuf(SEG.map((_,i)=>i)),on=idx.slice(0,n),off=idx.slice(n),h=Math.ceil(n/2);$('za').innerHTML=zu(on.slice(0,h));$('zb').innerHTML=zu(on.slice(h));const l=[on],ks=new Set([key(on)]);while(l.length<4){const m=[...on];m[Math.floor(Math.random()*n)]=off[Math.floor(Math.random()*off.length)];if(!ks.has(key(m))){ks.add(key(m));l.push(m)}}const s=shuf(l);four(F,$('c4'),s.map(zu),s.indexOf(on),ok=>{mark(F,ok?3:-1,ok);n=ok?Math.min(8,n+1):Math.max(3,n-1);later(g,round,ok?450:1200)})};round()}
/* 4：かけらだけの絵を見ぬく。時間がたつと、かけらがふえる */
const EZU={家:'M50 10L92 46H80V90H58V62H42V90H20V46H8Z',魚:'M8 50Q34 16 68 44L92 24V76L68 56Q34 84 8 50Z',木:'M50 6L80 42H64L86 68H57V94H43V68H14L36 42H20Z',かさ:'M50 8Q92 12 94 54H55V80Q54 94 40 94Q28 93 28 80H36Q37 86 41 86Q46 86 46 79V54H6Q8 12 50 8Z',車:'M6 54L22 50L32 28H68L82 50L94 56V74H84A11 11 0 0 1 62 74H38A11 11 0 0 1 16 74H6Z',ハート:'M50 90L14 54Q0 36 14 20Q32 6 50 28Q68 6 86 20Q100 36 86 54Z',ヨット:'M46 6V64H12ZM54 18V64H86ZM6 70H94L80 92H20Z',かぎ:'M28 28A22 22 0 1 0 48 58H64V70H74V58H82V74H94V44H48A22 22 0 0 0 28 28ZM28 42A9 9 0 1 1 27.9 42Z',コップ:'M14 16H72V30H86Q96 32 95 48Q92 66 70 68L66 90H20ZM72 40V58Q84 56 85 46Q85 40 80 40Z',月:'M64 6Q22 12 20 50Q22 90 66 94Q88 92 94 78Q56 82 50 50Q48 22 64 6Z',きのこ:'M50 8Q94 12 94 50H64Q62 74 70 92H30Q38 74 36 50H6Q6 12 50 8Z',やじるし:'M52 8L94 50L52 92V68H8V32H52Z'};
const ezu=k=>`<svg viewBox="0 0 100 100" aria-label="${k}"><path d="${EZU[k]}" fill="#1c2430" fill-rule="evenodd"/></svg>`;
function gKakera(F){const g=G;let lv=0;F.innerHTML='<div class="kk" id="kk"></div><div class="c4" id="c4"></div>';
 const round=()=>{const l=pick(Object.keys(EZU),4),a=l[Math.floor(Math.random()*4)],cs=shuf(Array.from({length:100},(_,i)=>i)),me=g.rd=(g.rd||0)+1;let k=26-lv*3,t0=performance.now(),end=0;const draw=()=>{$('kk').innerHTML=`<svg viewBox="0 0 100 100" aria-label="かけらの絵"><clipPath id="kc">${cs.slice(0,end?100:k).map(i=>`<rect x="${i%10*10}" y="${Math.floor(i/10)*10}" width="10.2" height="10.2"/>`).join('')}</clipPath><path d="${EZU[a]}" fill="#1c2430" fill-rule="evenodd" clip-path="url(#kc)"/></svg>`};draw();
  const more=()=>later(g,()=>{if(end||g.rd!==me)return;k+=6;draw();if(k<80)more()},450);more();four(F,$('c4'),l.map(ezu),l.indexOf(a),ok=>{end=1;draw();const s=performance.now()-t0;mark(F,ok?s<1800?4:s<3200?3:2:-2,ok);lv=ok?Math.min(5,lv+1):Math.max(0,lv-1);later(g,round,ok?500:1200)})};round()}
/* 5：うら返したカードの絵を当てる。できるようになると、枚数と入れかえがふえる */
const ECOL=['#d6402b','#2b6fc0','#2f9a5b','#8a4fd0','#c77800'],ecut=(k,c)=>`<svg viewBox="0 0 100 100" aria-label="${k}"><path d="${EZU[k]}" fill="${c}" fill-rule="evenodd"/></svg>`;
function gFuda(F){const g=G;let lv=0;F.innerHTML='<p class="gs" id="gs"></p><div class="fd" id="fd"></div><div class="c4" id="c4"></div>';
 const round=()=>{const n=Math.min(5,3+Math.floor(lv/2)),sw=Math.min(3,Math.ceil(lv/2)),ks=pick(Object.keys(EZU),n+3),on=ks.slice(0,n),B=$('fd');let pos=on.map((_,i)=>i);$('c4').innerHTML='';$('gs').textContent='おぼえて';B.style.setProperty('--n',n);B.innerHTML=on.map((k,i)=>`<div class="cd" style="--p:${i}"><div class="in"><i>${ecut(k,ECOL[i%5])}</i><u></u></div></div>`).join('');const cs=[...B.children];
  let t=700+n*350;later(g,()=>{cs.forEach(c=>c.classList.add('ura'));$('gs').textContent=sw?'場所が入れかわるよ':''},t);t+=450;
  for(let i=0;i<sw;i++){later(g,()=>{const[a,b]=pick(cs.map((_,i)=>i),2);[pos[a],pos[b]]=[pos[b],pos[a]];cs.forEach((c,i)=>c.style.setProperty('--p',pos[i]))},t);t+=520}
  later(g,()=>{const a=Math.floor(Math.random()*n);cs[a].classList.add('aim');$('gs').textContent='このカードの絵は？';const l=shuf([on[a],...pick(ks.filter(k=>k!==on[a]),3)]);four(F,$('c4'),l.map(k=>ecut(k,'#1c2430')),l.indexOf(on[a]),ok=>{cs[a].classList.remove('ura');mark(F,ok?3:-1,ok);lv=ok?lv+1:Math.max(0,lv-1);later(g,round,ok?600:1200)})},t)};round()}
/* 6：消えたマークを、同じ場所に置く。マークは上から順にえらばれるが、自分でえらび直してもよい */
function gMasu(F){const g=G;let m=2;F.innerHTML='<p class="gs" id="gs"></p><div class="g9 ms">'+Array.from({length:9},(_,i)=>`<button data-h9="${i}" aria-label="${i+1}番のマス"></button>`).join('')+'</div><div class="pl9" id="pl9"></div>';const bs=[...F.querySelectorAll('[data-h9]')];
 const round=()=>{const mk=pick([0,1,2,3,4],m),at=pick([0,1,2,3,4,5,6,7,8],m),pu=Array(9).fill(-1);let cur=0,play=0;const sv=k=>k<4?canMark(k,60):`<svg width="60" height="60" viewBox="0 0 100 100"><path d="M50 90L14 54Q0 36 14 20Q32 6 50 28Q68 6 86 20Q100 36 86 54Z" fill="#e86aa6" stroke="#1c2430" stroke-width="8" stroke-linejoin="round"/></svg>`;
  const pal=()=>{$('pl9').innerHTML=play?mk.map((k,i)=>`<button data-pk="${i}" aria-pressed="${i===cur}" class="${pu.includes(i)?'done':''}">${sv(k)}</button>`).join(''):'';$('pl9').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(play){cur=+b.dataset.pk;pal()}})};
  $('gs').textContent='おぼえて';bs.forEach((b,i)=>{b.className='';const j=at.indexOf(i);b.innerHTML=j<0?'':sv(mk[j])});pal();
  later(g,()=>{bs.forEach(b=>b.innerHTML='');$('gs').textContent='同じ場所に、同じマークを置こう';play=1;pal()},900+m*500);
  bs.forEach((b,i)=>b.onclick=()=>{if(!play||g.ph!=='go')return;const o=pu.indexOf(cur);if(o>=0)bs[o].innerHTML='';pu.forEach((v,j)=>{if(j===i)pu[j]=-1});if(o>=0)pu[o]=-1;pu[i]=cur;b.innerHTML=sv(mk[cur]);const nx=mk.findIndex((_,j)=>!pu.includes(j));if(nx>=0){cur=nx;return pal()}
   play=0;pal();const ok=at.filter((a,j)=>pu[a]===j).length,all=ok===m;bs.forEach((b,i)=>{const j=at.indexOf(i);if(pu[i]>=0)b.classList.add(j>=0&&pu[i]===j?'good':'ng');if(j>=0&&pu[i]!==j)b.innerHTML=sv(mk[j])});mark(F,all?m+1:ok>1?ok-1:0,all||ok>1);m=all?Math.min(5,m+1):Math.max(2,m-1);later(g,round,all?600:1300)})};round()}
/* 7：2枚の絵で、1つだけちがう所をさがす */
function gMachi(F){const g=G;let n=5;F.innerHTML='<div class="ab" id="ma"></div>';
 const draw=l=>`<svg viewBox="0 0 120 120">${l.map((o,i)=>o?`<path d="${EZU[o.k]}" fill="${ECOL[o.c]}" fill-rule="evenodd" transform="translate(${o.x} ${o.y}) rotate(${o.r} ${16*o.s/.32} ${16*o.s/.32}) scale(${o.s})"/>`:'').join('')}${l.map((_,i)=>`<rect data-m9="${i}" x="${i%3*40}" y="${Math.floor(i/3)*40}" width="40" height="40" fill="transparent"/>`).join('')}</svg>`;
 const round=()=>{const cell=pick([0,1,2,3,4,5,6,7,8],n),A=Array.from({length:9},(_,i)=>cell.includes(i)?{k:pick(Object.keys(EZU),1)[0],c:Math.floor(Math.random()*5),r:0,s:.32,x:i%3*40+2+Math.random()*4,y:Math.floor(i/3)*40+2+Math.random()*4}:null),d=cell[Math.floor(Math.random()*n)],B=A.map(o=>o&&{...o}),o=B[d],h=Math.floor(Math.random()*4);
  if(h===0)o.c=(o.c+1+Math.floor(Math.random()*4))%5;else if(h===1){const k=Object.keys(EZU).filter(k=>k!==o.k);o.k=k[Math.floor(Math.random()*k.length)]}else if(h===2)o.r=90;else B[d]=null;let used=0;const M=$('ma');M.innerHTML=`<div>${draw(A)}</div><div>${draw(B)}</div>`;M.dataset.good=d;
  M.querySelectorAll('rect').forEach(e=>e.onpointerdown=x=>{x.preventDefault();if(used||g.ph!=='go'||G!==g)return;const ok=+e.dataset.m9===d;used=1;M.querySelectorAll(`[data-m9="${d}"]`).forEach(r=>{r.setAttribute('stroke',ok?'#2f9a5b':'#d6402b');r.setAttribute('stroke-width',4);r.setAttribute('rx',8)});mark(F,ok?3:-1,ok);n=ok?Math.min(9,n+1):Math.max(4,n-1);later(g,round,ok?550:1300)})};round()}
/* 8：同じ字の中から、にている別の字をさがす */
const NITE='大犬 木本 目日 人入 右石 土士 未末 王玉 白百 水氷 牛午 刀力 千干 鳥島 名各 休体 待持 間問 開閉 老考 ぬめ われ ねれ るろ はほ さち シツ ソン クワ ウワ'.split(' ');
function gMoji(F){const g=G;let lv=0,last='';F.innerHTML='<div class="mz" id="mz"></div>';
 const round=()=>{const c=Math.min(8,5+Math.floor(lv/2)),rw=Math.min(6,4+Math.floor((lv+1)/2));let w;do w=NITE[Math.floor(Math.random()*NITE.length)];while(w===last);last=w;const[a,b]=Math.random()<.5?[w[0],w[1]]:[w[1],w[0]],d=Math.floor(Math.random()*c*rw);let used=0;const M=$('mz');M.style.setProperty('--c',c);M.style.setProperty('--r',rw);M.dataset.good=d;M.innerHTML=Array.from({length:c*rw},(_,i)=>`<button>${i===d?b:a}</button>`).join('');
  [...M.children].forEach((e,i)=>e.onpointerdown=x=>{x.preventDefault();if(used||g.ph!=='go'||G!==g)return;used=1;const ok=i===d;M.children[d].className='ok';if(!ok)e.className='ng';mark(F,ok?3:-1,ok);lv=ok?lv+1:Math.max(0,lv-1);later(g,round,ok?450:1300)})};round()}
/* 授業を始めずに、試練だけをためす。n：人数（1なら自分だけ、30なら29人は架空のうごき）、diff：強さ、end(結果, 自分の点) */
function tryShi(k,{n=30,diff=2,end}={}){const R=CORE.RULE.tri,L={id:'try'+Date.now(),start:Date.now(),hp:20000,diff,boss:{k:0},tr:[{k,at:0,n,p:{}}]},T=L.tr[0];let my=0,v=null;
 const fin=ok=>{clearInterval(iv);removeEventListener('hashchange',quit);$('tq').remove();shiOff();if(ok&&end)end(v,my)},quit=()=>fin(0),q=document.createElement('button');q.id='tq';q.className='pl';q.textContent='やめる';q.onclick=quit;document.body.append(q);addEventListener('hashchange',quit);
 const step=()=>{const t=Date.now(),e=t-L.start;if(e>R.intro+R.play+R.end)return fin(1);for(let i=2;i<=n;i++)T.p[i]=CORE.triBot(k,i,(e-R.intro)/R.play);T.p[1]=my;v=CORE.triView(T,L,1);if(e>R.intro+R.play+1200)Object.assign(v,CORE.triDone(T,L));shiren({...L,tr:[v]},0,t,m=>{my=structuredClone(m)})},iv=setInterval(step,250);step()}
/* 種類ごとの絵 */
const SPIC={hikari:()=>`<svg viewBox="0 0 100 100">${Array.from({length:9},(_,i)=>`<rect x="${4+i%3*32}" y="${4+Math.floor(i/3)*32}" width="28" height="28" rx="7" fill="${[1,3,8].includes(i)?'#ffd23e':'#fff'}" stroke="#1c2430" stroke-width="4"/>`).join('')}</svg>`,kieta:()=>nakama(0,0)+nakama(2,1),fuda:()=>`<svg viewBox="0 0 100 100"><rect x="6" y="14" width="42" height="62" rx="8" fill="#3c8ee0" stroke="#1c2430" stroke-width="5"/><rect x="44" y="26" width="48" height="66" rx="8" fill="#fff" stroke="#1c2430" stroke-width="5"/><path transform="translate(52 42) scale(.32)" d="${EZU['ハート']}" fill="#ef5a3c"/></svg>`,masu:()=>`<svg viewBox="0 0 100 100"><path d="M5 5H95V95H5ZM35 5V95M65 5V95M5 35H95M5 65H95" fill="#fff" stroke="#1c2430" stroke-width="5"/><path transform="translate(8 8) scale(.24)" d="${CAN[0][2]}" fill="${CAN[0][1]}"/><path transform="translate(68 38) scale(.24)" d="${CAN[3][2]}" fill="${CAN[3][1]}"/></svg>`,machi:()=>ezu('木')+`<svg viewBox="0 0 100 100"><path d="${EZU['木']}" fill="#2f9a5b"/></svg>`,moji:()=>'<b class="mj">大大<br>犬大</b>',kasane:()=>zu([0,5,9])+zu([3,12,16]),kakera:()=>ezu('家')+ezu('魚')};
/* 試作用：試練のテストプレイの画面 */
const TP={n:1,diff:2,log:{}};
function shirenTest(){stopPoll();const seg=(k,l)=>l.map(([v,t])=>`<button data-tp="${k}" data-v="${v}" aria-pressed="${TP[k]===v}">${t}</button>`).join('');
 V(`<header class="top"><h1>試練のテストプレイ</h1></header><main class="wrap"><div class="opts"><fieldset><legend>人数</legend>${seg('n',[[1,'自分だけ'],[30,'30人（29人は自動）']])}</fieldset><fieldset><legend>目標の高さ（ボスの強さ）</legend>${seg('diff',[[1,'弱め'],[2,'ふつう'],[3,'強め']])}</fieldset></div>
 ${Object.entries(CORE.RULE.tri.kinds).map(([gk,ks])=>`<h2>${SGRP[gk]}</h2><div class="modes tpm">${ks.map(k=>{const x=SHI[k],g=CORE.triView({k,at:0,n:TP.n,p:{}},{diff:TP.diff}).goal,r=TP.log[k],u='点';return`<section><div class="tpp">${SPIC[k]()}</div><h3>${x.s}</h3><p>${x.d}</p><p><b>${TP.n===1?`目標 ${g}${u}`:`目標 全員で${g}${u}`}</b></p><button class="go lg" data-go="${k}">遊ぶ</button>${r?`<p class="tpr" role="status">${r}</p>`:''}</section>`}).join('')}</div>`).join('')}<p class="note">1回は約${Math.round(CORE.TL/1000)}秒です（説明${CORE.RULE.tri.intro/1000}秒、ゲーム${CORE.RULE.tri.play/1000}秒、結果${CORE.RULE.tri.end/1000}秒）。ここで遊んでも記録や引換券は変わりません。</p></main>`);
 on('[data-tp]',e=>{TP[e.dataset.tp]=+e.dataset.v;TP.log={};shirenTest()});on('[data-go]',e=>{const k=e.dataset.go;tryShi(k,{n:TP.n,diff:TP.diff,end:(v,my)=>{TP.log[k]=`${v.ok?'クリア':'失敗'}　${CORE.pct(v.sum,v.goal)}％<br>あなたの分 ${my}点`;const y=scrollY;shirenTest();scrollTo(0,y)}})})}
