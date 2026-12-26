/* 受け取り口との通信。mock.js と同じ名前・同じ形で返す。受け取り口のURLがなければ、試作用（MOCK）で動く */
let OFF=0,rtt=1e9;const T=()=>Date.now()+OFF; // 受け取り口の時計に合わせた今の時刻。全員の「始まり」と「試練」をそろえる
const NETON=!!String(window.HB_API||'').trim(),EVERY=NETON?{lobby:3000,play:5000,tri:2500,live:3000,home:8000}:{lobby:500,play:1500,tri:1000,live:1000,home:2000};
const DEV=(()=>{let d='';try{d=localStorage.getItem('hiroba-dev')||''}catch(e){}if(!/^[a-z0-9]{20}$/.test(d)){d=[...crypto.getRandomValues(new Uint8Array(20))].map(x=>(x%36).toString(36)).join('');try{localStorage.setItem('hiroba-dev',d)}catch(e){}}return d})();
const NET=(()=>{
const post=async(o,ms=40000)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),ms),a=Date.now();try{const r=await fetch(window.HB_API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(o),redirect:'follow',signal:c.signal});if(!r.ok)throw Error('net');const v=await r.json(),b=Date.now();if(v.now&&b-a<rtt*1.2){rtt=b-a;OFF=Math.round(v.now-(a+b)/2)}return v}finally{clearTimeout(t)}};
/* 失敗したら、少し待ってもう一度。書きこみは、2回届いても困らない形にしてあるものだけくり返す */
const call=async(o,again=2)=>{for(let i=0;;i++){try{const v=await post(o);if(v.ok)return v.r===undefined?null:v.r;if(v.err!=='server'&&v.err!=='wait')return{err:v.err};throw Error(v.err)}catch(e){if(i>=again)return{err:'net'};await new Promise(r=>setTimeout(r,600+Math.random()*1200*(i+1)))}}};
const kid=(a,c,n,o,x)=>call({a,c,n,d:DEV,...o},x),tea=(a,o,x)=>call({a,t:TKEY.get(),...o},x);
return{reset(){},
 enter:(c,n)=>kid('enter',c,n),join:(c,n)=>kid('join',c,n),sync:(c,n,l,as,tr)=>kid('sync',c,n,{l,as,...(tr?{tr}:{})},0),practice:(c,n,as,xs)=>kid('prac',c,n,{as,xs},0),reflect:(c,n,l,s)=>kid('refl',c,n,{l,s}),exchange:(c,n,g,i,k,label)=>kid('exch',c,n,{g,i,k,label},0),mine:(c,n)=>kid('mine',c,n),
 login:()=>tea('login'),classes:()=>tea('cls'),saveClass:o=>tea('scls',{o},0),newCode:id=>tea('ncode',{id},0),release:(id,no)=>tea('rel',{id,no}),teachers:()=>tea('teas'),addTeacher:name=>tea('atea',{name},0),
 sets:()=>tea('sets'),saveSet:s=>tea('sset',{s},s.id?1:0),delSet:id=>tea('dset',{id}),open:o=>tea('open',{o},0),start:id=>tea('start',{id}),stop:id=>tea('stop',{id}),clear:id=>tea('clear',{id}),live:id=>tea('live',{id},0),log:(id,from)=>tea('log',{id,from}),kid:(id,no)=>tea('kid',{id,no})}})();
/* 先生のコードは、この端末に12時間だけ残す */
const TKEY={get(){try{const o=JSON.parse(localStorage.getItem('hiroba-tk'));return o&&Date.now()-o.t<432e5?o.k:''}catch(e){return''}},set(k){try{localStorage.setItem('hiroba-tk',JSON.stringify({k,t:Date.now()}))}catch(e){}}};
const API=NETON?NET:MOCK;
const EM={net:'つながりませんでした。少し待って、もう一度ためしてください。',code:'コードか番号がちがいます。',dev:'この番号は、ほかの端末で使われています。先生に解除してもらってください。',key:'先生コードがちがいます。',locked:'まちがいが続いたので、10分ほど入れません。',busy:'この学級は、授業の最中です。',big:'問題が多すぎます。数をへらしてください。',none:'授業が見つかりません。',tk:'引換券が足りません。',admin:'管理者だけができます。',demo:'試作では使えません。'},em=r=>EM[r&&r.err]||'うまくいきませんでした。';
