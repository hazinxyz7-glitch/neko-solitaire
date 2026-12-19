# 案件023 ねこのソリティア

猫の絵札のクロンダイク（日本語・広告なし）。ビルド不要の静的Webアプリで、GitHub Pagesで配信する。

- 公開URL：https://hazinxyz7-glitch.github.io/neko-solitaire/
- 配信：`main` に入れると `.github/workflows/pages.yml` が `dist/` をそのまま配信する
- 記録の正本：Obsidian保管庫「鉄工所」の案件023の記録

## ファイル
| ファイル | 役割 |
|---|---|
| `dist/index.html` | 画面とCSS |
| `dist/game.js` | ルール・配り・ヒント・描画・保存（保存キー `neko023.v1`）・音 |
| `dist/sw.js` | Service Worker（オフライン用。静的ファイルを変えたらキャッシュ名を更新する） |
| `dist/app.webmanifest` | ホーム画面に追加したときの設定 |
| `test*.cjs` | Nodeとブラウザーの回帰試験（配信対象外）。`test_meows.cjs` は鳴き声10種類のランダム選択を確かめる |
| `test_ipad_v12.cjs` | iPad向けのダブルタップ試験（Playwright・Chromiumのタッチ操作）。Aが組札へ移ること、描き直しで外れた札でも画面拡大を止めることを確かめる |
| `test_tap_v12.cjs` | タップの反応の試験。選んだ札を置けない札をタップしたときは待たずに選び直すこと |
| `tests/check_pips.py` | A〜10の中央マークの数・重なりの確認（Playwright） |

## 確認
```
node test.cjs && node test_offline.cjs && node test_features.cjs && node test_ios_v3.cjs && node test_lifecycle.cjs
node test_browser_stock.cjs <chromeのパス>
node test_ipad_v12.cjs [chromeのパス] && node test_tap_v12.cjs
python -m http.server 8000 --directory dist   # http://localhost:8000/
```

第8版（2026-12-04）からの移行。以前の配信先（ChatGPT Sites）とはURLが違うため、端末に保存された途中経過と勝利記録は引き継がれない。
