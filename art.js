/* 絵。すべて自作のSVG */
const O='stroke="#1c2430" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"',o4=O.replace('"6"','"4"');
/* ボス10体。先生が作った絵（img/b番号.webp、倒したあとの姿は img/b番号x.webp）。n 名前、x 倒したあとの名前、g 変身したときに言う、反省のひと言 */
const BOSS=[['アトデヤルン','イマヤルチョウ','後回しにして、ごめん。すぐやるね！'],['ポイステゴン','ピカピカゴン','ポイ捨てして、ごめん。そうじするよ！'],['カリパクン','カエシパクン','借りっぱなしで、ごめん。返すね！'],['チャイムムシ','チャキーンムシ','チャイム、聞こえてたんだ。もう守るよ！'],['イイワケダヌキ','スナオダヌキ','言い訳して、ごめん。正直に話すよ！'],['ヨフカシコウモリ','アサオキコウモリ','夜ふかしは、つらいね。早くねるよ！'],['ロウカハシリュウ','アルキリュウ','走ると危ないよね。これからは歩くよ！'],['ミナオサーヌ','タシカメール','急ぎすぎてた。これからは見直すよ！'],['ケシカスチラカス','ケシカスヒーロウ','散らかして、ごめん。ごみ箱に捨てるね！'],['ラクガキング','キレイニカキング','落書きして、ごめん。きれいに書くよ！']].map(([n,x,g])=>({n,x,g}));
/* その授業の k 体目のボスの番号。授業ごとにちがうボスから始まる */
const bNo=(L,k)=>{let h=0;for(const c of String(L.id))h=(h*31+c.charCodeAt(0))>>>0;return(h+k)%10},bSrc=(n,x)=>`img/b${n%10}${x?'x':''}.webp`;
/* 最後に倒したボスの「だれが、だれになったか」 */
const bTo=L=>{const o=BOSS[bNo(L,L.boss.k-1)];return`${o.n}は、<wbr>${o.x}になった！<small>「${o.g}」</small>`};
/* x が 1 なら、倒したあとの姿 */
const bossSvg=(n,c='',x=0)=>`<img class="boss ${c}" src="${bSrc(n,x)}" alt="${BOSS[n%10][x?'x':'n']}">`;
const ticketSvg=(s=54)=>`<svg width="${s}" height="${s*.66}" viewBox="0 0 90 60" aria-hidden="true"><path d="M4 6H86V20A10 10 0 0 0 86 40V54H4V40A10 10 0 0 0 4 20Z" fill="#ffd23e" ${o4}/><path d="M62 10V50" ${o4} stroke-dasharray="5 8"/><path d="M34 14L39 25L51 26L42 34L45 46L34 39L23 46L26 34L17 26L29 25Z" fill="#ef5a3c"/></svg>`;
const flagSvg=`<svg class="boss" viewBox="-14 -6 348 304" aria-hidden="true"><g ${O}><path d="M20 280H120V200H20Z" fill="#cfd8dc"/><path d="M200 280H300V226H200Z" fill="#d99a5b"/><path d="M110 280H210V150H110Z" fill="#ffd23e"/><path d="M160 150V16" stroke-width="10"/><path d="M160 20Q200 4 246 30Q206 44 246 78Q200 60 160 82Z" fill="#ef5a3c"/></g><g font-family="sans-serif" font-weight="900" font-size="44" text-anchor="middle" fill="#1c2430"><text x="70" y="256">2</text><text x="160" y="226">1</text><text x="250" y="268">3</text></g></svg>`;
const medalSvg=`<svg class="boss" viewBox="-14 -6 348 304" aria-hidden="true"><g ${O}><path d="M86 0H140L176 110L130 134Z" fill="#3c8ee0"/><path d="M234 0H180L144 110L190 134Z" fill="#ef5a3c"/><circle cx="160" cy="196" r="88" fill="#ffd23e"/><circle cx="160" cy="196" r="64" fill="#fff0b3"/><path d="M160 144L175 180L212 182L183 206L193 242L160 222L127 242L137 206L108 182L145 180Z" fill="#ef5a3c"/></g></svg>`;
const modePic=m=>m==='boss'?bossSvg(6):m==='race'?flagSvg:medalSvg;
const MODE={boss:['巨大ボス','全員の正解がこうげきになる。力を合わせて倒す'],race:['ポイントレース','正解と連続正解でポイントをかせぐ。上位5人を発表'],title:['称号チャレンジ','といた問題数と正答率で、9つの称号が決まる']};
/* ゲームと、引換券1枚でもらえるもの。量はガチャ1回分を目安にした */
const GAMES=[
{k:'kb',n:'漢字ビーム',u:'kanji-beam',c:'#3d63d8',i:'<path d="M50 10L70 50L50 42L30 50Z" fill="#fff"/><path d="M50 54V90M34 60V78M66 60V78" stroke="#ffd23e" stroke-width="7"/>',x:[['medal','メダル',20,'まい','なかまガチャかコスチュームガチャ1回分']]},
{k:'kp',n:'漢字パンチ',u:'kanji-punch',c:'#e2572f',i:'<path d="M24 44Q24 26 42 26H66Q80 26 80 44V58Q78 76 60 76H42Q24 74 24 58Z" fill="#fff"/><path d="M42 28V48M55 28V48M68 30V48M24 54H52" stroke="#1c2430" stroke-width="5"/>',x:[['medal','メダル',10,'まい','飾りガチャ1回分。なかまをむかえるのにも使える']]},
{k:'af',n:'あんざんファイターズ',u:'anzan-fighters',c:'#d9a400',i:'<path d="M56 8L22 56H46L40 92L78 42H54Z" fill="#fff" stroke="#1c2430" stroke-width="5"/>',x:[['coin','コイン',10,'まい','必殺技・キャラ・コスチュームのガチャ1回分']]},
{k:'mt',n:'まなびタウン',u:'manabi-town',c:'#2f9a5b',i:'<path d="M14 84V48L34 30L54 48V84ZM54 84V20H86V84Z" fill="#fff"/><path d="M28 84V62H40V84M64 34H76M64 50H76M64 66H76" stroke="#1c2430" stroke-width="5"/>',x:[['wood','木と葉',3,'個','建物の材料'],['stone','石とレンガ',3,'個','建物の材料'],['iron','鉄とガラス',2,'個','大きな建物の材料']]},
{k:'mg',n:'まなびたまご',u:'manabi-tamago',c:'#c9568f',i:'<path d="M50 10Q82 40 80 62Q76 90 50 90Q24 90 20 62Q18 40 50 10Z" fill="#fff"/><path d="M22 56L36 46L50 58L64 46L78 56" stroke="#1c2430" stroke-width="5" fill="none"/>',x:[['yasai','りんご',1,'個','やさい・くだもののごはん'],['niku','焼き魚',1,'ひき','肉・魚のごはん'],['coin','おこづかい',50,'円','お店やたまごに使える']]}];
const gameIcon=(g,s=64)=>`<svg width="${s}" height="${s}" viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" rx="24" fill="${g.c}"/><g stroke-linejoin="round" stroke-linecap="round">${g.i}</g></svg>`;

const hPic=n=>`<img class="hpic" src="img/h-${n}.webp" alt="">`,LOGO='<img class="logos" src="img/logo-s.webp" width="620" height="221" alt="ピコスタ">';
/* 称号のメダル。右へ行くほど正確、下へ行くほど速い（CORE.TITLE と同じならび） */
const tiPic=n=>{for(let r=0;r<3;r++){const c=CORE.TITLE[r].indexOf(n);if(c>=0)return`<img class="tim" src="img/m${r}${c}.webp" alt="">`}return''};
/* 引きかえる品物の絵。まなびタウンは先生が作った絵、ほかは自作のSVG */
const ITEM={'mt-wood':'wood','mt-stone':'stone','mt-iron':'iron'},iS='stroke="#1b2c4a" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"',
iMd=(r,m)=>`<g ${iS}><path d="M34 6H52L70 44L56 54Z" fill="${r}"/><path d="M86 6H68L50 44L64 54Z" fill="${r}"/><circle cx="60" cy="74" r="34" fill="#fecf3f"/><circle cx="60" cy="74" r="24" fill="#ffe48a" stroke-width="3"/>${m}</g>`,
ISVG={'kb-medal':iMd('#41bdd5','<path d="M46 78Q44 62 60 60Q76 62 74 72L66 74L74 80Q66 90 54 88Z" fill="#41bdd5" stroke-width="4"/><circle cx="60" cy="69" r="1.5"/>'),'kp-medal':iMd('#f05c50','<path d="M48 70Q48 58 60 58Q74 58 74 70Q74 80 66 82V90H52V82Q46 78 48 70Z" fill="#f05c50" stroke-width="4"/>'),
'af-coin':`<g ${iS} fill="#fecf3f"><ellipse cx="60" cy="96" rx="40" ry="13"/><ellipse cx="60" cy="82" rx="40" ry="13"/><ellipse cx="60" cy="68" rx="40" ry="13"/><circle cx="62" cy="38" r="30"/><path d="M66 18L48 42H60L56 58L76 34H64Z" fill="#fff" stroke-width="4"/></g>`,
'mg-yasai':`<g ${iS}><path d="M60 36Q40 20 24 38Q10 60 30 92Q42 110 60 100Q78 110 90 92Q110 60 96 38Q80 20 60 36Z" fill="#ef4444"/><path d="M60 36Q58 20 66 10" fill="none"/><path d="M66 20Q82 4 96 14Q88 30 66 20Z" fill="#6dbc7a"/><path d="M32 50Q28 60 32 70" stroke="#fff" fill="none"/></g>`,
'mg-niku':`<g ${iS}><ellipse cx="60" cy="78" rx="54" ry="24" fill="#fff"/><ellipse cx="60" cy="74" rx="40" ry="14" fill="#dff1f7" stroke-width="3"/><path d="M16 60Q40 34 78 58L100 42Q98 62 104 80L78 70Q40 90 16 60Z" fill="#d99a5b"/><path d="M44 54L52 72M56 52L64 72" stroke-width="4"/><circle cx="30" cy="60" r="2"/></g>`,
'mg-coin':`<g ${iS}><path d="M44 34Q8 62 18 92Q24 110 60 110Q96 110 102 92Q112 62 76 34Z" fill="#c98a4b"/><path d="M42 12Q52 20 60 12Q68 20 78 12L74 34H46Z" fill="#dca469"/><path d="M42 34H78" stroke="#ef4444" stroke-width="8"/><circle cx="60" cy="76" r="18" fill="#fecf3f"/><path d="M52 66L60 76L68 66M60 76V88M53 80H67" fill="none" stroke-width="4"/></g>`},
itPic=(g,x)=>ITEM[g+'-'+x]?hPic(ITEM[g+'-'+x]):ISVG[g+'-'+x]?`<svg class="hpic" viewBox="0 0 120 116" aria-hidden="true">${ISVG[g+'-'+x]}</svg>`:hPic(g);
const rib=(t,c='')=>`<div class="rib ${c}"><span>${t}</span></div>`;
