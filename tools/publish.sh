#!/bin/bash
# 使い方：tools/publish.sh "変えた内容"
set -euo pipefail; cd "$(dirname "$0")/.."; msg="${1:?変えた内容を書いてください}"
for f in *.js; do node --check "$f"; done; tools/build-gas.sh
# 前のファイルが使われないように、版番号を付けかえる
v=$(TZ=Asia/Tokyo date +%m%d%H%M); sed -i -E "s#(src|href)=\"([a-z0-9-]+\.(js|css))(\?v=[0-9]+)?\"#\1=\"\2?v=$v\"#g" index.html
git add -A; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "$msg"; git push -q origin HEAD:main
echo "公開した：$(git log -1 --format='%h %s')"
