#!/bin/sh
# gas/server.js と core.js から、Apps Script に貼る gas/Code.gs を作る
cd "$(dirname "$0")/.."
{ sed -n '1,/^ \*\/$/p' gas/server.js; echo; echo '/* ===== core.js（画面と共通の決まり） ===== */'; grep -v "^if(typeof module" core.js; echo; echo '/* ===== 受け取り口 ===== */'; sed '1,/^ \*\/$/d' gas/server.js; } > gas/Code.gs
