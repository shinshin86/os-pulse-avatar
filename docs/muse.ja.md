# MuseなどのLinux仮想マシンで負荷を確認する

[日本語README](../README.ja.md) · [English](muse.md)

Museに一度の依頼で非公開のSpaceを作ってもらうには、[READMEの一文](../README.ja.md#museで使う)をコピーしてください。[セットアップ手順](muse-setup.ja.md)では、インストールから実測値の連携、計測元の確認までを説明しています。

**OS Pulse Avatarを仮想マシン（VM）で動かすと、CPUやメモリの使用率をアバターの動きと一緒に確認できます。** Museでエージェントがコードをビルドしている間も、VMの負荷がどう変わるかを見られます。標準ではVMから見えるOS全体を計測します。外部のAI推論サーバーの負荷や、個々のタスクの完了は判定できません。

| やりたいこと | 方法 | 表示される値 |
| --- | --- | --- |
| VMで何が計測できるか知りたい | [ターミナルで計測する](#vmで計測する) | 2回分の実測値 |
| 作業中の負荷を見たい | [VM内のブラウザで開く](#vm内で負荷の変化を見る) | 約0.5秒ごとに更新される実測値 |
| 手元のPCで結果を見たい | [記録を持ち出す](#手元のpcで記録を見る) | ファイルに残した最後の実測値 |
| ほかの端末と一緒に見たい | [ダッシュボードに追加する](#別の端末に共有する) | VMから届く最新の実測値 |
| MuseのSpaceにミコを表示したい | [Spaceにビューアを組み込む](#museのspaceにミコを表示する) | デモ、保存した記録、または連携先の最新の計測値 |

## VMで計測する

ブラウザを開けない環境でも、`-check` でCPUとメモリの使用率を確認できます。Webサーバーは起動せず、共有の設定も不要です。

### VMに合うZIPを選ぶ

手元のPCとVMでCPUの種類が違うことがあります。**計測するVMの中**で次のコマンドを実行します。Museを使う場合は、エージェントに実行を依頼できます。

```sh
uname -s
uname -m
```

| OSとCPU | VMに渡すファイル |
| --- | --- |
| `Linux` と `x86_64` | `os-pulse-avatar-linux-amd64.zip` |
| `Linux` と `aarch64` または `arm64` | `os-pulse-avatar-linux-arm64.zip` |

[配布用ZIP](../README.ja.md#配布用zipから起動する)のうち、該当するものだけをVMに転送します。共有用の `.local` ファイルは不要です。

### 計測して結果を読む

ZIPを新しいフォルダに展開し、そのフォルダで実行します。

```sh
chmod +x os-pulse-avatar
./os-pulse-avatar -check
```

`-check` は約0.5秒間隔で2回計測し、結果をJSONで1行ずつ出力して終了します。各行の `timeMs` は計測時刻です。Linux VMの標準設定では `os` は `linux`、`source` は `host`、`scope` は `os` です。

- `cpu` と `memory` は0〜1の割合です。たとえば `cpu` が `0.25` ならCPU使用率は25%です。
- `bytesPerSec` はVMから見える通信量です。`0` でも別の経路で通信している可能性があります。`networkUnavailable` が `true` なら通信量は取得できていません。

<details>
<summary>Museに計測を依頼する場合の文例</summary>

> 添付したOS Pulse AvatarのZIPがLinux VMのCPUに合うことを確認し、新しい非公開フォルダに展開してください。実行が許可されていれば、展開先で `chmod +x os-pulse-avatar` と `./os-pulse-avatar -check` を実行してください。終了コード、2件の計測時刻、OSとCPUの種類、計測範囲、CPUとメモリの使用率、通信量の取得可否を教えてください。失敗した場合は個人のパスや認証情報を伏せてエラーを報告してください。サーバーの起動、共有の設定、追加の権限変更、常駐登録は不要です。

</details>

### 計測できない場合

| 症状 | 確認すること |
| --- | --- |
| `Exec format error` | `uname -m` とZIPのCPUの種類を照合します。 |
| `Permission denied` | ファイルの実行権限と、VMで持ち込んだプログラムを実行できるかを確認します。 |
| 統計を読めない | VMから利用できるOS統計を確認します。確認のために管理者権限を付与する必要はありません。 |

### コンテナの割り当て上限に対する使用率を見る

既定の `-scope os` はプロセスから見えるOSの統計を使います。コンテナではホスト全体の値が含まれることがあります。現在のグループに割り当てられたCPUとメモリを基準にする場合は、次のコマンドで利用可否を確認します。

```sh
./os-pulse-avatar -scope cgroup -check
```

標準配置のcgroup v2で、`cpu.stat` と `memory.current` を読み取れ、`cpu.max` と `memory.max` の両方に有限の上限がある場合に使えます。CPU時間とメモリ使用量をそれぞれの上限で割ります。親グループの制約は計算に含めません。`io.stat` が読めれば書き込み量も取得します。通信量はどちらの範囲でも見えているインターフェースの合計で、VPNなどで重複することがあります。

割り当て上限を基準にするには、起動時に毎回 `-scope cgroup` を指定します。上限を取得できない場合は、このオプションを外すとOS全体の使用率を表示できます。

## VM内で負荷の変化を見る

VM内のブラウザを使える場合は、展開先でサーバーを起動します。

```sh
./os-pulse-avatar
```

**VM内のブラウザ**で[単体表示](http://127.0.0.1:8714/)を開きます。`LIVE` の間はCPUとメモリの使用率が約0.5秒ごとに更新されます。終了するときはターミナルで Ctrl+C を押します。

ミコが表示されないときは、サーバーを動かしたまま、VM内の別のターミナルで `curl -sS http://127.0.0.1:8714/state` を1秒ほど間隔を空けて2回実行します。`timeMs` が増えていれば計測は続いています。ブラウザでWebGL 2が使えるか確認してください。

## 手元のPCで記録を見る

手元のブラウザで `localhost` を開いても、接続先は手元のPCです。VMのポートを公開せずに結果を見たい場合は、VMで次の2ファイルを作ります。どちらも未使用のファイル名を選んでください。

```sh
./os-pulse-avatar -check > sample.jsonl
./os-pulse-avatar -export-html os-pulse-avatar.html
```

1. 2ファイルを非公開のまま手元に移します。記録には時刻、実行環境、負荷の情報が含まれます。
2. WebGL 2対応ブラウザでHTMLを開きます。最初に表示される「デモ」は模擬データです。
3. 「計測ファイルを開く」で `sample.jsonl` を選びます。「記録」に切り替わり、最後の計測時刻と数値が表示されます。ミコは動き続けますが、数値は自動更新されません。

## 別の端末に共有する

手元のダッシュボードでVMの最新の負荷を見たい場合は、[別の端末から母艦に送る手順](sharing.ja.md#別の端末から母艦に送る)に従います。VMに渡すのは、そのVM専用の送信設定だけです。

[Museの実行環境](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)では外部通信に制限があります。[Tailscale連携](https://tailscale.com/blog/meta-muse-ai-agent-tailscale)を使う場合も、VMから受信先に継続して接続できるかを確認してください。計測値が約5秒間届かないと「更新停止」に変わります。受信を再開すると最新の数値が表示されます。表示だけではVMの休止、通信断、プロセス終了の区別はつきません。

## MuseのSpaceにミコを表示する

Spaceにビューアを組み込むと、ミコと一緒にCPU使用率、メモリ使用率、通信量を表示できます。

| モード | 用意するもの | 表示内容 |
| --- | --- | --- |
| デモ | ビューアのみ | 16秒周期で待機と作業を繰り返す模擬データです。 |
| 記録 | ビューアと[計測ファイル](#手元のpcで記録を見る) | ファイル内の最後の計測値と時刻を表示します。 |
| 実測 | ビューアと[最新の計測値を返す関数](#ライブデータの連携) | 新しい計測値が届くたびに更新します。 |

**エージェントのVMの負荷を表示するには、そのVMで計測した値をSpaceに渡す必要があります。** OS Pulse AvatarにはVMからSpaceへ自動送信する機能はありません。SpaceのサーバーアクションでLinuxの `/proc` を読む場合、表示されるのはSpaceの実行環境から見える負荷です。

### ビューアを組み込む

1. [単体表示用のHTMLを書き出す](#手元のpcで記録を見る)か、[GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases) から `os-pulse-avatar-viewer.zip` をダウンロードします。デモだけなら計測ファイルは不要です。
2. Museに非公開のSpaceを作成し、ページにビューアを直接組み込むよう依頼します。OS Pulse Avatarのローカル画面はiframeに埋め込めません。
3. Spaceを開くと、初期状態ではデモが始まります。保存した値を見るには「計測ファイルを開く」で `sample.jsonl` を選びます。ライブ表示を使う場合は、ビューアの起動前に [`window.readPulse()`](#ライブデータの連携) を定義します。

<details>
<summary>Museに組み込みを依頼する文例</summary>

> 添付したOS Pulse Avatarのビューアを、本人だけが閲覧できるSpaceのページに直接組み込んでください。ZIPの場合は `index.html` の画面と `viewer.css` を読み込み、モデルと描画コードを含む `viewer.js` を一度だけ実行してください。単体HTMLの場合は、埋め込みモジュールを取り出し、`data:` URLと動的インポートを静的インポートに置き換えて、Spaceのビルド機能でまとめてください。モデルと描画処理はそのまま使い、CSSはビューア内だけに適用してください。外部への公開やセキュリティ設定の変更は不要です。

</details>

### ビューアが起動しない場合

| 症状 | 対処 |
| --- | --- |
| 「準備中」のまま動かない | インラインスクリプトや `data:` URLの読み込みが制限されている場合は、ZIPに含まれるJavaScriptとCSSをページに直接組み込みます。 |
| `TypeError: Failed to fetch` が出る | 古いHTMLにはBlob URLからJSONを読み込めない[既知の問題](https://github.com/shinshin86/mesh-avatar-studio/issues/121)があります。`mesh-avatar` 0.11.1を同梱した実行ファイルでHTMLを書き出し直します。 |
| プレビューでは動くのにSpaceでミコが出ない | 同じ端末のブラウザで単体HTMLを直接開き、WebGL 2が使えるか確認します。Spaceのセキュリティ設定は変更せず、スクリプトの読み込み方を見直します。 |

<details>
<summary>ソースからビューアを作る方法と描画に必要な条件</summary>

macOSまたはLinuxでNode.jsとnpmを用意し、ソースのルートで実行します。`build/viewer/` に `index.html`、`viewer.css`、`viewer.js` が出力されます。

```sh
npm install --prefix build/browser-tests --no-save esbuild@0.28.2 playwright@1.62.0
NODE_PATH=build/browser-tests/node_modules node scripts/bundle-viewer.cjs
```

単体HTMLは `connect-src 'none'` で通信を禁止し、モデルをメモリ上で展開します。WebGL 2と `createImageBitmap` が使えれば `img-src 'none'` でも描画できます。代替の画像読み込み処理には `data:` 形式の画像を使います。

</details>

## ライブデータの連携

Spaceや自作アプリで実測値を表示するには、ビューアの起動前にページ側で `window.readPulse()` を定義します。関数は最新の[計測データ](guide.ja.md#計測値の読み方)をオブジェクトで返します。非同期で取得する場合は、このオブジェクトを返すPromiseも使えます。

VMの負荷を表示する場合は、VMで次のコマンドを実行します。画面用のポートを開かずに、約0.5秒ごとにJSONを1行出力します。Ctrl+C で終了します。

```sh
./os-pulse-avatar -stream
```

1. 疲労やイベントの履歴を保つため、同じプロセスの出力を読み続けます。
2. 連携先のアプリで各行のJSONを解析し、最新の1件を `window.readPulse()` から取得できるようにします。VMとSpaceの間でデータを受け渡す処理は、利用できる通信手段に合わせて用意してください。

ビューアは約1秒ごとに関数を呼びます。新しい `timeMs` を受け取ると「実測」と表示し、5秒間更新がなければ「更新停止」に切り替わります。
