# OS Pulse Avatarの使い方と開発ガイド

[日本語README](../README.ja.md) · [English](guide.md)

**OS Pulse Avatarでは、端末の負荷をリアルタイムで見たり、計測結果を別のPCで開いたりできます。自作のアプリから計測値を読み取ることもできます。** ブラウザでアバターを表示する基本の手順は[READMEの起動方法](../README.ja.md#まず動かす)をご覧ください。

| 目的 | 手順 |
| --- | --- |
| Macでウィンドウを開きっぱなしにせずに使う | [メニューバー版](#macのメニューバーで使う) |
| サーバーを起動せずに数値を確認する | [コマンドで計測する](#コマンドで計測する) |
| 計測した端末とは別のPCで結果を見る | [記録を開く](#単体表示用のhtmlを持ち出す)・[最新の値を共有する](sharing.ja.md) |
| アバターが出ない、値が変わらない | [トラブル対処](#トラブル対処) |
| 別のアプリで値を使う、モデル形式を追加する | [ローカルAPI](#ローカルapi)・[開発とテスト](#開発とテスト) |

## Macのメニューバーで使う

メニューバーのアイコンは、パネルを閉じている間も負荷に応じて表情を変えます。アイコンをクリックすると、アバターとCPU使用率、メモリ使用率、通信量が表示されます。[ソースからの起動方法と必要な環境](../README.ja.md#macのメニューバーで使う)を確認してください。

| 操作 | 結果 |
| --- | --- |
| 「設定」を開く | 動きの強さ、イベントへの反応、アイコンの表情を調整できます。 |
| 「設定」で `.mavatar` を開く | 64 MiBまでのモデルを選べます。読み込みに失敗すると直前のモデルに戻ります。選択はアプリを終了するまで有効です。 |
| 「一覧」を押す | [複数の端末のダッシュボード](sharing.ja.md)が専用ウィンドウで開きます。⌘W で閉じても計測は続きます。 |
| パネルの電源ボタンを押す | アプリが終了し、計測と共有が止まります。アイコンの右クリックメニューからも終了できます。 |

アプリの起動やスリープからの復帰に反応するほか、取得できる場合はディスクへの書き込み、受信量、発熱、バッテリー残量、外部電源の接続も動きに反映します。操作が1分以上なく、負荷も低いと眠そうにします。

パネル単独ではHTTPサーバーを起動しません。「一覧」を開くと、アプリを終了するまで `127.0.0.1:8715` で画面用のサーバーが動きます。使用中なら別の空きポートを使います。

## コマンドで計測する

実行ファイルがあるフォルダで次のどちらかを実行します。Windowsでは `./os-pulse-avatar` を `.\os-pulse-avatar.exe` に置き換えます。ソースから実行ファイルを作る場合は[ビルド手順](#開発とテスト)を参照してください。

| コマンド | 出力と終了方法 |
| --- | --- |
| `./os-pulse-avatar -check` | JSONを2行出力して終了します。2行目の `timeMs` が増えていれば、計測値を更新できています。 |
| `./os-pulse-avatar -stream` | 約0.5秒ごとにJSONを1行出力します。Ctrl+C で停止します。 |

どちらも画面用のポートを開きません。`cpu` と `memory` は0〜1の割合です。たとえば `memory` が `0.65` ならメモリ使用率は65%です。Linuxのコンテナでは[計測範囲の選び方](muse.ja.md#コンテナの割り当て上限に対する使用率を見る)も確認してください。

## 単体表示用のHTMLを持ち出す

**過去の計測値を別のPCで見るには、表示用のHTMLと計測記録の2つが必要です。** HTMLにはミコと描画コードが含まれます。開くだけならデモを再生できます。

計測する端末で、まだ使っていないファイル名を指定します。次の例はmacOS・Linux用です。HTMLはデバイス一覧の「単体表示用のHTMLを保存」からも入手できます。

```sh
./os-pulse-avatar -export-html os-pulse-avatar.html
./os-pulse-avatar -check > sample.jsonl
```

WindowsのPowerShellでは、記録をUTF-8で保存します。

```powershell
.\os-pulse-avatar.exe -export-html os-pulse-avatar.html
.\os-pulse-avatar.exe -check | Set-Content -Encoding utf8 sample.jsonl
```

2ファイルを手元に移し、WebGL 2対応のブラウザでHTMLを開きます。「計測ファイルを開く」で `sample.jsonl` を選びます。読み込めるのは64 KiB以内のUTF-8のJSON Linesファイルです。

| 表示 | 数値の出所 |
| --- | --- |
| デモ | 16秒周期の模擬データです。 |
| 記録 | ファイルの最後の計測値と時刻です。アバターが動いていても数値は固定です。 |
| 実測 | [連携先のアプリ](muse.ja.md#ライブデータの連携)が渡した値です。HTML単独ではOSを計測できません。 |

## トラブル対処

| 症状 | 確認すること |
| --- | --- |
| Macで `missing LC_UUID load command` が出る | Goを最新の安定版に更新し、実行ファイルをビルドし直してください。 |
| `local only` と表示される | 起動した端末で、ターミナルに表示されたURLを開き直します。同じページ内のリクエストではホスト名とポートを統一し、`localhost` と `127.0.0.1` を混ぜないでください。 |
| ポートが使用中で起動できない | `./os-pulse-avatar -port 8718` で起動し、[8718番の画面](http://127.0.0.1:8718/)を開きます。 |
| 数値は変わるがアバターが出ない | ブラウザでWebGL 2が使えるかを確認し、モデルを「ミコ」に戻します。Museでは[Spaceの表示トラブルへの対処](muse.ja.md#ビューアが起動しない場合)もご覧ください。 |
| 実測値が出ない | 同じ端末で `./os-pulse-avatar -check` を実行します。2行出力されるなら、ブラウザの接続先と選択中のモードを確認します。 |
| 通信量が0のまま | `networkUnavailable` が `true` なら取得できていません。VMの外で発生した通信は数値に現れないこともあります。 |
| 共有した端末の値が届かない | [カードの状態別の確認手順](sharing.ja.md#端末の見分け方と更新状態)で、送信側の計測と接続を切り分けます。 |

## ローカルAPI

別のアプリから最新の数値を一度だけ読むには `/state`、継続的に受け取るには `/events` を使います。[ブラウザ版を起動](../README.ja.md#まず動かす)し、同じ端末の別のターミナルで実行してください。

```sh
curl -sS http://127.0.0.1:8714/state
curl -N http://127.0.0.1:8714/events
```

1つ目のコマンドはJSONを1件返します。2つ目のコマンドを実行すると、 `data:` で始まる行が届き続けます。Ctrl+C で受信を終了できます。以下は画面用ポートに対するGETです。同じ端末のほかのプロセスも読めるため、画面用ポートは外部に公開しないでください。

| パス | 返す内容 |
| --- | --- |
| `/state` | この端末の最新の実測値をJSONで返します。新しい値がなければHTTP 503になります。 |
| `/events` | 通常500ミリ秒ごとのServer-Sent Events（SSE）。計測に失敗すると `fault` が届きます。 |
| `/events?demo=1` | この接続だけで使う模擬データのSSE |
| `/devices` | 一覧用のSSE。各端末のID、名前、状態、受信時刻、取得できた場合は計測値を含みます。 |
| `/offline` | 単体表示用HTMLのダウンロード |

### 計測値の読み方

| フィールド | 内容 |
| --- | --- |
| `version`, `timeMs`, `source`, `scope` | バージョン1、Unixミリ秒、`host` または `demo`、実測時のCPU・メモリの範囲（`os` または `cgroup`） |
| `cpu`, `memory` | 0〜1の使用率。OS全体ではCPUは全コアの平均、メモリはgopsutilの使用率です。macOSのメモリプレッシャーとは異なります。 |
| `bytesPerSec`, `receivedPerSec`, `sentPerSec`, `writtenPerSec` | 通信量の合計、受信量、送信量、ディスクへの書き込み量をバイト毎秒で表します。`networkUnavailable` がtrueなら通信合計は無効です。 |
| `busy`, `fatigue`, `traffic`, `receiving`, `writing` | 忙しさ、疲労、通信・受信・書き込みの活発さ。いずれも0〜1です。 |
| `sleepy`, `lowBattery`, `hot`, `event` | 必要なときに付くフラグと `rush`、`relief`、`launch`、`wake`、`power` などの反応。`/devices` ではセッションとイベントの連番を組み合わせて重複を判定します。 |

`/devices` の `devices` 配列では、各端末の `status` が `waiting`、`live`、`stale`、`fault` のいずれかになります。`live` のときだけ `frame` を現在値として扱います。`last` は母艦での受信時刻、`frame.timeMs` は送信側での計測時刻です。

## 開発とテスト

Go 1.23以上を用意し、ソースのルートで実行します。macOS・Linuxでは `go build -trimpath -o os-pulse-avatar .`、Windowsでは `go build -trimpath -o os-pulse-avatar.exe .` で上記の実行ファイルを作成できます。

Goの依存関係は `go.mod` と `go.sum` で管理します。ビルド前にライブラリをまとめて取得するには `go mod download` を実行します。依存関係を変更したら `go mod tidy` を実行し、両ファイルの差分を確認してください。

### アバター形式を追加する

Go側の `pulse.go` と `activity.go` がモデルに依存しない状態を計算し、`server.go` が配信します。`web/motion.js` はカードごとに姿勢を補間します。現在同梱している形式はMesh Avatarです。Live2DやVRMのSDKは含みません。

一覧に同梱のミコが複数いる場合、モデルは一度だけ展開し、描画と動作の状態はカードごとに保持します。画面内で同梱モデルを使うカードがなくなると、展開したデータを解放します。各カードで選んだファイルは個別に読み込みます。

1. `web/mesh-adapter.js` を参考に、Canvasとモデルを受け取り、`draw(pose, dt)` と `destroy()` を持つオブジェクトを返す読み込み関数を作ります。一覧では描画のタイミングをカード側が制御します。
2. `web/avatar.js` に拡張子と読み込み関数を登録します。複数ファイルを参照する形式には、追加の読み込み処理が必要です。
3. 必要なファイルを `server.go` の埋め込み対象と `macos/build.sh` に追加します。モデル固有の変換はアダプター内で行います。

### 変更を確認する

```sh
go test ./...
go vet ./...
# macOS
go test -tags menubar ./...
# 任意のモデル管理テスト。Node.js 22.3以上を使用
node --experimental-test-module-mocks --test scripts/avatar-sharing.test.mjs
# 任意のブラウザテスト。ChromeをインストールしたmacOSまたはLinuxで実行
npm install --prefix build/browser-tests --no-save playwright@1.62.0
NODE_PATH=build/browser-tests/node_modules node --test scripts/viewer-csp.test.cjs
```

### 配布用ZIPとライセンス表記を確認する

Go、Bash、zipを使って、Windows・Linuxのamd64版とarm64版を `build/packages` に作成します。MacではそのMac向けのコマンドライン版も作成します。最後の検査にはPython 3を使います。

```sh
bash scripts/package.sh
# Apple Silicon Mac
bash macos/build.sh
python3 scripts/check-packages.py
```

Linuxでは `bash macos/build.sh` を省略してください。各ビルドで `scripts/notices.sh` が対象OSとCPUに合わせてGoのモジュールキャッシュからライセンスを読み取り、`THIRD_PARTY.txt` を作成します。

検査では、各ZIPとMacメニューバー版の実行ファイルから依存ライブラリの名前とバージョンを読み取り、配布物に対応するライセンス本文があるかを確認します。本体のMITライセンス、Mesh Avatar、fflate、ミコの利用条件も照合します。GitHub Actionsでも同じ検査を実行します。

### リリースを作成する

公開前に配布物を確認するには、GitHubで **Actions → Release → Run workflow** を選びます。実行結果の `release-assets` から配布物をダウンロードできます。手動実行ではリリースを公開しません。

公開するには、対象のコミットに `v1.2.3` 形式のタグを付けてpushします。LinuxとmacOSの両方で検査に合格すると、コマンドライン版5種類、Appleシリコン向けメニューバー版、ビューア版の計7個のZIPと `SHA256SUMS` がGitHub Releasesに公開されます。`-rc.1` などの接尾辞が付いたタグは対象外です。

Appleシリコン搭載のMacで配布物を作る場合は、上記のビルドとライセンス検査を済ませ、Node.jsとnpmを用意します。プロジェクト直下で次のコマンドを実行すると、`build/release/` にZIPとチェックサムが出力されます。

```sh
npm install --prefix build/viewer-tools --no-save --ignore-scripts --no-audit --no-fund esbuild@0.28.2
NODE_PATH=build/viewer-tools/node_modules node scripts/bundle-viewer.cjs
python3 scripts/package-release.py
(cd build/release && shasum -a 256 -c SHA256SUMS)
```
