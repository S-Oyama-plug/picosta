/* 問題をとく画面。答え方とヒントは、まなびタウン・まなびたまごと同じ部品を使う（pad.js kana.js qkey.js） */
let Z=null;const full=()=>!!Z&&!$('play').hidden;
/* 自作の入力問題は、答えの形で入力のしかたを決める：数ならテンキー、ひらがななら五十音、ほかは文字入力 */
function toPlay(x){if(x.t!=='i')return{...x,src:x};const a=parseA(x.a);if(a)return{...x,t:'m',a,w:[],cu:1,src:x};if(/^[ぁ-んー]+$/.test(x.a))return{...x,t:'k',s:x.q,y:x.a,w:'',cu:1,src:x};return{...x,t:'x',src:x}}
function shown(z){return z.t==='k'?Z.s||'<em>　</em>':Z.s?esc(Z.s):'<em>　</em>'}
const wSen=z=>ruby(z.s).replace(/【(.+?)】/,()=>`<ruby class="wd">${esc(z.w).split(z.k).join(Z.done?`<u>${z.k}</u>`:'<s></s>')}<rt>${esc(z.y)}</rt></ruby>`);
function kChoice(z){const same=(a,b)=>{let n=0;while(n<a.length&&n<b.length&&a[a.length-1-n]===b[b.length-1-n])n++;return n},oku=(z.w.match(/[ぁ-ん]+$/)||[''])[0],R=MONDAI[z.g];
 const c=[...new Set(shuf(R).map(r=>r[3]))].filter(y=>y!==z.y&&!R.some(r=>r[2]===z.w&&r[3]===y)).map(y=>[y,(oku&&y.endsWith(oku)?6:0)+(oku?0:same(y,z.y))-Math.abs(y.length-z.y.length)*2]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);return shuf([z.y,...c])}
/* o：{items, loop くり返す, sec(秒) , ans(a) 1問ごと, end(l,quit), exam ためし} */
async function startQ(o){const it=o.items;if(it.some(x=>x.t==='w'))await loadW(it);for(const g of new Set(it.map(x=>x.g)))if(g&&!MONDAI[g])await loadGr(g);
 Z={o,l:it.map(toPlay),i:0,log:[],s:'',done:0,ban:0};$('play').hidden=false;document.body.classList.add('playing');$('full').scrollTop=0;ask()}
function ask(){if(!Z)return;if(Z.i>=Z.l.length){if(!Z.o.loop)return endQ(0);/* ひととおり終わったら、まちがえた問題を先にして、もう一度出す */const ng=new Set(Z.log.filter(a=>a.ok!==1).map(a=>a.x.id)),s=shuf(Z.o.items).sort((a,b)=>ng.has(b.id)-ng.has(a.id));Z.l.push(...s.map(toPlay))}
 const z=Z.l[Z.i];if(Z.ban>0)Z.ban--;Object.assign(Z,{hs:0,ht:'',cut:-1,s:'',try:0,ch:z.t==='c'?1:0,op:null,done:0,msg:'',tip:'',te:0,ink:[],bad:[],fp:0,fk:'',h:0,t0:Date.now(),t4:Date.now(),bada:''});rom='';drawQ()}
function endQ(quit){if(!Z)return;const o=Z.o,l=Z.log;Z=null;$('play').hidden=true;document.body.classList.remove('playing');o.end&&o.end(l,quit)}
/* ヒント。何度見ても点は減らない。2つめまである */
const canHint=z=>z.t==='m'?!Z.hs:z.t==='c'?!Z.hs&&z.x.length>1:Z.hs<2;
function hint(z){Z.hs++;const mean=z.m?`意味：${ruby(z.m)}`:'';
 if(z.t==='m'){let h='';if(z.u)try{h=KEI.HINT[z.u](z)}catch(e){}Z.ht=h?KEI.html(h):`答えの形は「${esc(KEI.txt(z.a).replace(/\d/g,'○'))}」`}
 else if(z.t==='c'){const ng=Z.op.map((x,i)=>i).filter(i=>Z.op[i]!==z.a);Z.cut=ng[Math.floor(Math.random()*ng.length)];Z.ht='まちがいを1つ消したよ'}
 else if(z.t==='w')Z.ht=Z.hs<2?`${JIKEI[z.k].length}画の漢字。${mean}`:`${mean}<br>はじめの半分だけ、手本を出したよ`;
 else{const a=z.t==='k'?z.y:String(z.a).split(/[／|]/)[0],n=Z.hs<2?1:Math.max(1,Math.floor(a.length/2));Z.ht=`${a.length}文字で、はじめは「${esc(a.slice(0,n))}」${mean?`<br>${mean}`:''}`}}
const LBL={k:'赤い言葉の読みは？',w:'□に入る漢字は？',c:'答えをえらぼう',x:'答えを入れよう'};
/* 画面のならび。計算・4択・自作は、上に問題、下にヒント・キー・必殺。漢字の読みと書きは、キーが大きいので、左に問題、右に入力 */
function drawQ(){const z=Z.l[Z.i],F=$('full'),side=z.t==='w'||z.t==='k'&&!Z.ch,num=z.t==='m'&&!Z.ch,eq=z.t==='m'&&!z.cu&&!/[ぁ-んァ-ヶ一-龠=＝□]/.test(z.q);
 const txt=z.t==='w'?`<p class="sen wsen">${wSen(z)}</p><span class="hint">${LBL.w}</span>`:z.t==='k'&&!z.cu?`<p class="sen">${ruby(z.s).replace(/【(.+?)】/,'<b>$1</b>')}</p><span class="hint">${LBL.k}</span>`:z.t==='m'&&!z.cu?`<span class="lb">${z.a.t==='r'?'商とあまりは？':z.a.t==='f'?'分数で答えよう':'問題'}</span><p class="cal ${z.q.length>9?'s':''}">${KEI.html(z.q)}${eq?'<i>＝</i>':''}</p>`:`<p class="sen">${esc(z.q)}</p><span class="hint">${z.t==='k'?'ひらがなで答えよう':LBL[z.t]||'答えは？'}</span>`;
 let pad='';if(!Z.done){if(z.t==='w')pad=`<div class="wp"><div class="pd">${Z.te?glyph(z.k,'te'):Z.hs>1?glyph(z.k,'te',Math.ceil(JIKEI[z.k].length/2)):''}<canvas id="pc" aria-label="漢字を書くところ"></canvas></div><div class="kf"><button data-w="un">1画もどす</button><button data-w="cl">全部けす</button><button class="ok" data-w="ok">答える</button></div></div>`;
  else if(Z.ch){if(!Z.op)Z.op=z.t==='c'?shuf([z.a,...z.x]):z.t==='k'?kChoice(z):KEI.choicesFor(z);pad=`<div class="four lock">${Z.op.map((x,i)=>i===Z.cut?'':`<button data-o="${i}">${z.t==='m'?KEI.html(x):esc(x)}</button>`).join('')}</div>`}
  else if(z.t==='x')pad=`<div class="tx"><input id="tx" autocomplete="off" aria-label="答え" value="${esc(Z.s)}"><button class="nx" data-f="ok">答える</button></div>`;
  else pad=z.t==='k'?kPad():`<div class="keys">${[7,8,9,4,5,6,1,2,3,0].map(n=>`<button data-c="${n}">${n}</button>`).join('')}${two(z)?'<span></span>':'<button data-c=".">．</button>'}<button data-f="del">けす</button></div>`}
 const can4=!Z.done&&!Z.ch&&!Z.ban&&(z.t==='m'||z.t==='k'&&!z.cu),exp=z.m&&z.t!=='m'?`<small>${z.w?esc(z.w)+'：':''}${ruby(z.m)}</small>`:'',inp=Z.ch||z.t==='w'||z.t==='x'?'':`<div class="inp${two(z)&&!Z.done?' fin':''}" aria-live="polite">${shown(z)}</div>`;
 const box=Z.done?`<div class="ans ${Z.done===1?'good':''}">${Z.done===1?'正解！':'答えは'} ${z.t==='w'?glyph(z.k,'gl'):`<b>${z.t==='k'?esc(z.y):z.t==='m'?KEI.html(KEI.txt(z.a)):esc(z.a)}</b>`}${exp}</div>`:num?`<span class="lb">答え${two(z)?'<em class="hint" id="fh"></em>':''}</span><div class="keys abx">${inp}<button class="ok" data-f="ok">答える</button></div>`:inp;
 F.innerHTML=`<div class="qz ${side?'lay-s'+(z.t==='w'?' lw':''):'lay-w'}${Z.o.hz?'':' nohz'}"><section class="q${num||Z.done?' two':''}">${z.mine?'<span class="tag">前にまちがえた問題</span>':z.ag?'<span class="tag">もう一度</span>':''}<div class="qa">${txt}</div>${box?`<div class="qb">${box}</div>`:''}<div id="qm" role="status"${Z.msg?'':' class="inf"'}>${Z.msg||(z.t==='w'?Z.te?'手本をなぞって書こう':'書けたら「答える」をおそう':'')}</div></section>
 <section class="help">${!Z.done&&canHint(z)?`<button class="hb" id="hn">${hPic('bulb')}<span>${Z.hs?'もう1つヒント':'ヒントを見る'}<small>点はへらない</small></span></button>`:''}${Z.ht&&!Z.done?`<div class="hbox">${Z.ht}</div>`:''}${z.t==='w'&&!Z.done&&!Z.te?'<button class="h4" id="tb"><span>手本を見る<small>点は半分</small></span></button>':''}${can4?'<button class="h4" id="tc"><i class="i4"><u></u><u></u><u></u><u></u></i><span>4択にする<small>点は半分</small></span></button>':''}${Z.done?`<p class="hdn">${Z.done===1?'その調子！':'答えを見て、確かめよう'}</p>`:''}</section>
 <section class="p">${pad}${Z.done===2?'<button class="nx" id="nx" disabled>つぎへ</button>':''}${Z.done===1?'<div class="maru" aria-hidden="true"></div>':''}</section>${Z.o.hz?'<section class="hzp" id="hzp"></section>':''}</div>`;Z.o.draw&&Z.o.draw();
 on('[data-o]',e=>choose(+e.dataset.o),F);on('[data-f=ok]',()=>answer(),F);if(F.querySelector('.kp'))kOn();if(F.querySelector('.keys'))nOn();if($('pc'))padOn();
 on('[data-w]',e=>({un:()=>key('del'),cl:()=>{Z.ink=[];Z.bad=[];ink()},ok:()=>answer()}[e.dataset.w])(),F);
 if($('tx')){$('tx').oninput=e=>{Z.s=e.target.value};$('tx').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)answer()};$('tx').focus()}
 if($('tb'))$('tb').onclick=()=>{Z.te=1;Z.h=1;Z.ink=[];Z.bad=[];Z.msg='';drawQ()};if($('tc'))$('tc').onclick=()=>{Z.ch=1;Z.h=1;Z.op=null;Z.msg='';Z.t4=Date.now();drawQ()};
 /* 4択は、出てすぐには押せない */const fr=F.querySelector('.four');if(fr){const w=CORE.RULE.spam.lock-(Date.now()-Z.t4),me=Z,at=Z.i;if(w>0)setTimeout(()=>{if(Z===me&&Z.i===at)F.querySelector('.four')?.classList.remove('lock')},w);else fr.classList.remove('lock')}
 if($('hn'))$('hn').onclick=()=>{hint(z);const s=Z.s;Z.msg='';drawQ();Z.s=s};
 if($('nx')){const b=$('nx');b.onclick=next;/* 連打で答えをとばせないように、少し待ってから押せる。早すぎるまちがいのあとは長く待つ */setTimeout(()=>{if(b.isConnected){b.disabled=false;b.focus()}},Z.log.at(-1)?.f?6000:2500)}}
const norm=s=>String(s).normalize('NFKC').replace(/\s/g,'').toLowerCase();
function answer(){if(!Z||Z.done||Z.ch)return;const z=Z.l[Z.i];
 if(z.t==='w'){if(!Z.ink.length||pen)return;const r=Yomi.read(Z.ink,z.k);if(r.ok||r.got&&(z.alt||'').includes(r.got)){Z.tip=r.ok&&r.order>=0?`${r.order+1}画目の筆順を、手本でたしかめよう`:'';return right()}
  const d=r.count-r.need;Z.try++;Z.bada=Z.bada||r.got||'（読み取れず）';Z.bad=r.got===z.k&&d>=0?r.off:[];Z.msg=r.got&&r.got!==z.k&&!(d&&r.score<.24)?`「${r.got}」に見えるよ。ちがう字かな？`:d&&r.score<.24?`おしい！画が${Math.abs(d)}つ${d<0?'足りない':'多い'}よ`:r.got?'おしい！赤い線をたしかめよう':'読み取れなかったよ。ゆっくり、大きく書いてみよう';
  if(Z.te&&Z.try>=5)return wrong();if(!Z.te&&Z.try>=2){Z.te=1;Z.h=1;Z.ink=[];Z.bad=[];Z.msg+=' 手本を出すから、なぞってみよう'}return drawQ()}
 if(!Z.s)return;const r=z.t==='x'?[z.a,...String(z.a).split(/[／|]/)].some(a=>norm(a)===norm(Z.s))?'ok':'ng':z.t==='k'?Z.s===z.y||!z.cu&&MONDAI[z.g].some(x=>x[2]===z.w&&x[4]===z.s&&x[3]===Z.s)?'ok':'ng':KEI.judge(z.a,Z.s);
 if(r==='ok')return right();if(r.hint){Z.msg=r.hint;return drawQ()}
 Z.bada=Z.bada||Z.s;if(!Z.try){Z.try=1;Z.s='';Z.fk='';Z.msg='おしい！もう一度考えてみよう';return drawQ()}wrong()}
function choose(i){if(!Z||Z.done||Date.now()-Z.t4<CORE.RULE.spam.lock)return;const z=Z.l[Z.i],o=Z.op[i];if(z.t==='m'?KEI.judge(z.a,o)==='ok':o===(z.t==='k'?z.y:z.a))right();else{Z.bada=Z.bada||o;wrong()}}
function put(ok){const z=Z.l[Z.i],a={x:z.src,id:z.src.id,t:z.src.t,ok,h:Z.h,p:Z.hs?1:0,ag:z.ag?1:0,ch:Z.ch,ms:Date.now()-Z.t0,...(ok!==1&&Z.bada?{a:Z.bada}:{})};a.f=CORE.isFast(a,Z.ch?Date.now()-Z.t4:a.ms,plain(z.t==='m'||z.cu||z.t==='c'?z.q||z.s:z.s||z.q||'').length)?1:0;Z.log.push(a);return Z.o.ans?Z.o.ans(a)||'':''}
function right(){const z=Z.l[Z.i],w=z.t==='w';Z.done=1;const t=put(Z.try||z.ag?2:1);Z.msg='正解！'+t+(Z.tip?' '+Z.tip:'');beep(660);beep(990,.18,.09);drawQ();const me=Z,at=Z.i;setTimeout(()=>{if(Z===me&&Z.i===at)next()},w?1700:1000)}
function wrong(){const z=Z.l[Z.i];Z.done=2;put(0);Z.msg='答えを確かめておこう。'+(z.ag?'':'あとでもう一度出るよ');if(!z.ag)Z.l.splice(Math.min(Z.i+4,Z.l.length),0,{...z,ag:1});drawQ()}
function next(){if(!Z)return;Z.i++;ask()}
let AC,snd=false;const beep=(f,t=.12,at=0)=>{if(!snd)return;try{AC=AC||new AudioContext();const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+at;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.12,n);g.gain.exponentialRampToValueAtTime(.001,n+t);o.connect(g).connect(AC.destination);o.start(n);o.stop(n+t)}catch(e){}};
