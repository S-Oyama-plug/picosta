/* 試作用の受け取り口。この端末の中だけで動き、外へは何も送らない。通信版（net.js）と同じ名前・同じ形で返す。
 * 2〜30番は、うごきを見るための架空の記録 */
const MOCK=(()=>{
const KEY='hiroba-proto3',C=CORE,now=()=>Date.now(),rid=()=>now().toString(36)+Math.random().toString(36).slice(2,6);
let D=null,mem=null;
const load=()=>{try{const s=localStorage.getItem(KEY);if(s)return JSON.parse(s)}catch(e){}return mem},save=()=>{mem=D;try{localStorage.setItem(KEY,JSON.stringify(D))}catch(e){}};
const rng=n=>()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const skill=(no,x)=>{const r=rng(no*97)(),k=grpOf(x);let h=no*31;for(const c of k)h=h*33+c.charCodeAt(0)|0;return Math.min(.98,.62+r*.36-(rng(h)()<.22?.38:0)-(x.t==='w'?.06:0))};
const wrongA=(x,r)=>x.t==='m'?(x.w&&x.w.length?String(x.w[Math.floor(r()*x.w.length)]):'')||'':x.t==='c'?x.x[0]:x.t==='k'?x.y.slice(0,-1)+'く':'';
/* 9番は、連打する子の見本 */
function bot(no,x,r){const p=skill(no,x),v=r(),o={id:x.id,t:x.t,ms:9000};if(no===9&&r()<.6)return{...o,ok:0,ch:1,h:1,f:1,ms:1800,a:wrongA(x,r)};return v<p?{...o,ok:1,...(r()<.15?{p:1}:{})}:v<p+(1-p)*.45?{...o,ok:2}:{...o,ok:0,a:wrongA(x,r)}}
const sumOf=k=>D.sum[k]=D.sum[k]||C.newSum();
const put=(L,no,x,a,t)=>{D.q[x.id]=D.q[x.id]||x;D.rec.push({t,no,cls:L.cls,les:L.id,q:x.id,ok:a.ok,...(a.h?{h:1}:{}),...(a.p?{p:1}:{}),...(a.a?{a:a.a}:{})});L.won[no]=(L.won[no]||0)+C.addRec(sumOf(L.cls+'-'+no),a,x,t);C.add(L.j[no]=L.j[no]||C.fresh(),a)};
function close(L,only){L.st='end';for(const no of only?[only]:Object.keys(L.j)){const j=L.j[no],k=L.cls+'-'+no,n=C.ticketOf(L,j);D.tk[k]=(D.tk[k]||0)+n-(j.tk||0);j.tk=n;j.ti=C.titleOf(j,C.span(L,L.start,L.end)/6e4);j.won=L.won[no]||0;if(!j.n)continue;const S=sumOf(k),e={id:L.id,t:L.start,sn:L.sn,mode:L.mode,min:L.min,n:j.n,ok:j.ok,sc:j.sc,ti:j.ti,tk:n,won:j.won,sp:j.sp,rf:j.rf||''},i=S.les.findIndex(x=>x.id===L.id);if(i<0)S.les.push(e);else S.les[i]={...e,rf:S.les[i].rf};S.les=S.les.slice(-30)}}
function seed(){const it=mMake,K=(t,u,n)=>kUnit(t,5,u).slice(0,n);
 D={v:2,cls:{k1:{id:'k1',code:'52024',n:'5年2組',gr:5,u:0,num:30,tea:'2組担任'},k2:{id:'k2',code:'31017',n:'3年1組',gr:3,u:0,num:28,tea:'3年担任'}},sets:{},cur:{},les:{},rec:[],q:{},tk:{},ex:{},sum:{}};
 const mk=(n,tea,items,share)=>{const id=rid()+Object.keys(D.sets).length;D.sets[id]={id,n,tea,items,share,t:now()-Object.keys(D.sets).length*1000};return D.sets[id]};
 const s1=mk('小数のかけ算・わり算','2組担任',[...it('e1',8),...it('e2',6),...it('d4',4)],1),s2=mk('分数と公倍数のまとめ','2組担任',[...it('e3',6),...it('e4',5),...it('e5',5)],0),
 s3=mk('漢字「銀色の裏地」読みと書き','2組担任',[...K('k',2,8),...K('w',2,6)],1);
 mk('社会：日本の国土（4択の見本）','2組担任',[{t:'c',q:'日本でいちばん長い川は？',a:'信濃川',x:['利根川','石狩川','天塩川'],m:'長野県と新潟県を流れる。長野県では千曲川とよばれる。'},{t:'c',q:'日本の本州・北海道・九州・四国のうち、いちばん面積が小さいのは？',a:'四国',x:['九州','北海道','本州'],m:'大きい順に、本州、北海道、九州、四国。'},{t:'i',q:'日本でいちばん高い山は？（ひらがなで）',a:'ふじさん',m:'高さは3776m。'}].map((x,i)=>({id:'c:mihon'+i,g:0,u:'',...x})),1);
 mk('3年　わり算とかけ算','3年担任',[...it('c1',8),...it('c2',5),...it('c4',5)],1);
 const base=new Date();base.setHours(10,40,0,0);[[s1,'boss',5,12],[s3,'title',5,10],[s2,'race',7,8],[s1,'race',3,5],[s3,'boss',5,3],[s2,'boss',5,1]].forEach(([s,mode,min,ago],k)=>{const t0=+base-ago*864e5,L={id:'p'+k,cls:'k1',sn:s.n,mode,min,diff:2,start:t0,end:t0+min*6e4,j:{},won:{},st:'play'},r=rng(k*7+3);
  for(let no=1;no<=30;no++){if(r()<.05)continue;const q=C.queue(s.items,[],0,r),n=Math.round(min*(2+r()*2.2));for(let i=0;i<n;i++){const x=q[i%q.length],a=bot(no,x,r);if(a.ok!==1&&!a.f&&r()<k*.07)a.ok=1,delete a.a;put(L,no,x,a,t0+i*6e4*min/n);if(mode==='boss'&&L.j[no].ch>=C.RULE.charge.need)C.add(L.j[no],{id:'!'})}}
  L.hp=C.hpOf(L,Object.keys(L.j).length);for(const no in L.j)L.j[no].rf=['計算のまちがいをへらす','見直しをする','苦手な問題をもう一度やる','次はもっと速くとく'][Math.floor(r()*4)];close(L);D.les[L.id]=L});
 D.tk={'k1-1':3};D.rec.sort((a,b)=>a.t-b.t);save()}
function step(L){if(!L||L.st==='end')return;const t=now(),c=D.cls[L.cls];if(L.st==='wait'){for(let no=2;no<=c.num;no++)if(no!==L.me&&!L.j[no]&&t-L.t>500+no*rng(no)()*260)L.j[no]=C.fresh();return}
 const R=C.RULE.tri;if(L.tr)L.tr=L.tr.filter(T=>T.done||R.per[T.k]);/* なくした種類が途中の授業に残っていたら外す */for(const T of L.tr||[]){const s=L.start+T.at+R.intro;if(t<s||T.done||s+R.play>L.end)continue;T.n=T.n||Math.max(1,Object.values(L.j).filter(j=>j.n).length);if(!T.b){for(const no in L.bot)if(L.j[no].n)T.p[no]=C.triBot(T.k,+no,(t-s)/R.play);if(t>s+R.play)T.b=1}if(t>=s+R.play+2000)Object.assign(T,C.triDone(T,L))}
 const to=Math.min(t,L.end);for(const no in L.bot)while(L.bot[no]<=to){const ti=C.triAt(L,L.bot[no]);if(ti>=0){L.bot[no]=L.start+L.tr[ti].at+C.TL+Math.random()*8000;continue}const r=Math.random,x=L.items[Math.floor(r()*L.items.length)];put(L,+no,x,bot(+no,x,r),L.bot[no]);if(L.mode==='boss'&&L.j[no].ch>=C.RULE.charge.need&&r()<.7)C.add(L.j[no],{id:'!'});L.bot[no]+=(9+r()*13)*1e3*(x.t==='w'?1.4:1)}
 if(t>=L.end+4000)close(L)}
const clone=x=>x===undefined?null:JSON.parse(JSON.stringify(x));
/* 同じ端末で、先生・児童・大画面のタブを同時に開いても保存がぶつからないように、順番に読み書きする。
 * localStorage は、ほかのタブに変更が届くのがおくれるので、IndexedDB に置く（使えないときは localStorage） */
const idb=new Promise(ok=>{try{const q=indexedDB.open(KEY,1);q.onupgradeneeded=()=>q.result.createObjectStore('d');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>ok(null)}catch(e){ok(null)}});
const dbx=async(m,v)=>{const db=await idb;if(!db)return;return new Promise(ok=>{const t=db.transaction('d',m?'readwrite':'readonly'),o=t.objectStore('d'),q=m===2?o.delete('D'):m?o.put(v,'D'):o.get('D');t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>ok()})};
const turn=f=>navigator.locks?navigator.locks.request(KEY,f):f();
const get=f=>(...a)=>turn(async()=>{const db=await idb;D=db&&await dbx(0)||load();if(!D||!D.v)seed();for(const k in D.cur)step(D.les[D.cur[k]]);const r=clone(f(...a));if(db){mem=D;await dbx(1,clone(D))}else save();return r});
const byCode=c=>Object.values(D.cls).find(x=>x.code===c),cur=c=>D.les[D.cur[c.id]],key=(c,no)=>c.id+'-'+no;
const home=(c,no)=>({cls:{n:c.n,gr:c.gr,u:c.u},les:C.view(cur(c),now(),no),tk:D.tk[key(c,no)]||0,ex:(D.ex[key(c,no)]||[]).slice(-6).reverse(),weak:C.weakOf(sumOf(key(c,no))).length});
const log=(id,from)=>{const rs=D.rec.filter(r=>r.cls===id&&(!from||r.t>=from));return{rs,q:Object.fromEntries(rs.map(r=>[r.q,D.q[r.q]])),les:Object.values(D.les).filter(L=>L.cls===id&&L.st==='end'&&(!from||L.start>=from)).sort((a,b)=>b.start-a.start).map(({items,bot,won,sent,...L})=>L)}};
return{
 reset(){mem=null;try{localStorage.removeItem(KEY)}catch(e){}return turn(()=>dbx(2))},
 /* 児童 */
 enter:get((code,no)=>{const c=byCode(code);return c&&no>=1&&no<=c.num?home(c,no):{err:'code'}}),
 join:get((code,no)=>{const c=byCode(code),L=cur(c);if(!L||L.st==='end')return{err:'none'};L.me=no;if(L.bot)delete L.bot[no];L.j[no]=L.j[no]||C.fresh();return{les:C.view(L,now(),no),q:C.queue(L.items,C.weakFor(sumOf(key(c,no)),L.items),L.mix),as:(L.sent||{})[no]||[]}}),
 /* 答えは、ここまでの全部を送る。試練の点も合計なので、2回届いても増えない */
 sync:get((code,no,id,as,tri)=>{const c=byCode(code),L=D.les[id];if(!L||L.cls!==c.id)return null;if(L.st==='wait')return C.view(L,now(),no);if(now()<L.end+6e4){L.sent=L.sent||{};const had=(L.sent[no]||[]).length;for(const v of as.slice(had)){if(v[0]==='!'){if(L.mode==='boss')C.add(L.j[no]=L.j[no]||C.fresh(),{id:'!'});continue}const x=L.items.find(x=>x.id===v[0])||D.q[v[0]];if(x)put(L,no,x,C.unpack(v,x),now())}if(as.length>had){L.sent[no]=as;if(L.st==='end')close(L,no)}(tri||[]).forEach((v,i)=>{const T=L.tr&&L.tr[i];if(T&&!T.done&&v!==null)T.p[no]=C.clampP(T.k,v)})}return C.view(L,now(),no)}),
 practice:get((code,no,as,xs)=>{const c=byCode(code);for(const v of as){const x=xs[v[0]];D.q[x.id]=D.q[x.id]||x;const a=C.unpack(v,x);D.rec.push({t:now(),cls:c.id,no,les:'',q:x.id,ok:a.ok,...(a.a?{a:a.a}:{})});C.addRec(sumOf(key(c,no)),a,x,now())}}),
 reflect:get((code,no,id,t)=>{const c=byCode(code),L=D.les[id],e=sumOf(key(c,no)).les.find(x=>x.id===id);if(L&&L.j[no])L.j[no].rf=t;if(e)e.rf=t}),
 exchange:get((code,no,game,item,n,label)=>{const k=key(byCode(code),no);if(!(n>0)||(D.tk[k]||0)<n)return{err:'tk'};D.tk[k]-=n;(D.ex[k]=D.ex[k]||[]).push({t:now(),game,item,n,label});return{tk:D.tk[k]}}),
 mine:get((code,no)=>sumOf(key(byCode(code),no))),
 /* 先生 */
 login:get(()=>({ok:1,name:'試作',admin:1})),
 classes:get(()=>Object.values(D.cls)),saveClass:get(o=>{if(!o.id){o.id='k'+rid();do o.code=String(10000+Math.floor(Math.random()*90000));while(byCode(o.code))}D.cls[o.id]={...D.cls[o.id],...o};return D.cls[o.id]}),
 newCode:get(id=>{const c=D.cls[id];do c.code=String(10000+Math.floor(Math.random()*90000));while(Object.values(D.cls).filter(x=>x.code===c.code).length>1);return c}),
 release:get(()=>1),teachers:get(()=>[...new Set(Object.values(D.cls).map(c=>c.tea))].map(n=>({name:n,code:'（本番で発行）'}))),addTeacher:get(()=>({err:'demo'})),
 sets:get(tea=>Object.values(D.sets).filter(s=>s.tea===tea||s.share).sort((a,b)=>b.t-a.t)),
 saveSet:get(s=>{s.id=s.id||rid();s.t=now();D.sets[s.id]=s;return s}),delSet:get(id=>{delete D.sets[id]}),
 open:get(o=>{const s=D.sets[o.set],id=rid(),old=cur({id:o.cls});if(old&&old.st!=='end')return{err:'busy'};D.les[id]={id,cls:o.cls,sn:s.n,items:s.items,mode:o.mode,min:o.min,diff:o.diff,mix:o.mix,shi:o.mode==='boss'?o.shi:'no',j:{},won:{},st:'wait',t:now()};D.cur[o.cls]=id}),
 start:get(id=>{const L=cur({id});if(!L||L.st!=='wait')return;const t=now()+4000;C.begin(L,t);L.bot={};for(const no in L.j)if(+no!==L.me)L.bot[no]=t+3000+Math.random()*9000}),
 stop:get(id=>{const L=cur({id});if(!L||L.st==='end')return;if(L.st==='wait'){delete D.les[L.id];delete D.cur[id];return}L.end=Math.min(L.end,Math.max(now(),L.start+1000))}),
 clear:get(id=>{delete D.cur[id]}),
 live:get(id=>{const L=cur({id});return L?{...C.view(L,now()),all:C.rankOf(L)}:null}),
 log:get(log),kid:get((id,no)=>sumOf(id+'-'+no))
}})();
