/* ピコスタで決めた学年を、同じ端末のほかのゲームに伝える（同じサイトのページどうしは、保存場所を共有できる）。
 * ピコスタが書き、各ゲームは読むだけ。gr：学年1〜6、u：漢字を習ったところ（単元の番号。0は全部）、calc：初級・中級・上級の計算の単元 */
const HIROBA=(()=>{const KEY='hiroba-gr',CALC={
1:['a1:2,a2:2','a1:1,a2:1,a3:2,a4:2','a3:2,a4:2,a5:2'],
2:['a1:1,a2:1,a3:2,a4:2,a5:1','a3:1,a4:1,b1:2,b2:2','b2:2,b3:2,b4:3'],
3:['a3:1,a4:1,b1:1,b2:2,b3:1,b4:2','b3:1,b4:2,c1:3,c3:2','c1:1,c2:2,c4:2,c5:2,c6:1'],
4:['b2:1,b3:2,b4:2,c1:2,c3:1','b4:1,c1:2,c2:2,c4:2,c5:1,d1:2,d8:2','c4:1,d1:1,d2:2,d3:2,d4:2,d5:2,d6:2,d7:1'],
5:null, /* 5年は、各ゲームの今の設定をそのまま使う */
6:['b2:1,b3:2,b4:2,c1:2,c2:2,c3:2,c4:2','c2:2,c4:2,d1:2,d2:2,d3:2,d4:1,e1:1,c6:1','d6:1,d7:1,e1:2,e2:2,e3:2,e4:1,e5:1,e6:1,f1:2,f2:2,f3:2,f4:1,f5:1']};
const get=()=>{try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&/^[1-6]$/.test(o.gr))return{gr:String(o.gr),u:Math.max(0,Math.floor(+o.u||0)),calc:CALC[o.gr]}}catch(e){}return null};
const set=(gr,u)=>{try{localStorage.setItem(KEY,JSON.stringify({gr:String(gr),u:+u||0,t:Date.now()}))}catch(e){}};
return{get,set,CALC}})();
