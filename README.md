# ピコスタ（PICOSTA）

自作の学習ゲームの入口と、授業で使う復習ゲーム（巨大ボス・ポイントレース・称号チャレンジ）。ビルドなしの HTML と JS。
このリポジトリはだれでも読める。先生コード、児童のことは書かない。

- 決まりの数字（券・称号・連打・試練）：`core.js` の RULE
- 児童と大画面：`jido.js`　先生：`sensei.js`　問題の画面：`qz.js`　試練：`shiren.js`　問題の倉庫：`bank.js`
- 通信：`net.js`（受け取り口は `config.js`）。URLが空なら `mock.js` で端末の中だけで動く
- 受け取り口：`gas/server.js` か `core.js` を変えたら `tools/build-gas.sh` で `gas/Code.gs` を作り、先生が Apps Script に貼り直す
- 学年の受け渡し：`hiroba-gr.js`（各ゲームに同じファイルを置く）
