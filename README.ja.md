# OS Pulse Avatar

[English](README.md) · 日本語

**OS Pulse Avatarは、PCや仮想マシンの負荷をアバターの動きや表情で伝えるシステムモニターです。** macOS（Apple Silicon）、Windows、Linux向けにビルドできます。

ビルドや動画の書き出しでPCが忙しくなると、アバターがあわてて動き、負荷が下がるとほっとひと息つきます。別の作業をしていても、アバターをちらっと見るだけで負荷の変化に気づけます。

- **手元のPC**では、アバターの下にCPU使用率、メモリ使用率、通信量が並びます。Macのメニューバー版ではパネルを閉じてもメニューバーのアイコンが表情を変えます。
- **複数の端末**を使うなら、PCやサーバーごとに好きなアバターを割り当てて、どの端末が忙しいかをひとつの画面で見比べられます。
- **MetaのMuse**では、非公開のSpaceで、CPU使用率や通信量に合わせて動くミコを見られます。

[まず動かす](#まず動かす) · [OS別のZIPを選ぶ](#配布用zipから起動する) · [Macのメニューバー](#macのメニューバーで使う) · [複数の端末を見る](#複数の端末を見る) · [Muse](#museで使う)

## Museで使う

[Muse](https://muse.ai/) のチャットに次の一文を貼り付けてください。

> https://github.com/shinshin86/os-pulse-avatar をセットアップして

Museが[セットアップ手順](docs/muse-setup.ja.md)に沿ってLinux版をインストールし、**非公開のSpace**にミコと計測値を表示します。届いたリンクを開き、「実測」と計測元が表示され、時刻が更新されることを確認してください。起動直後に「更新停止」と出たら、最初の計測値が届くまで数秒お待ちください。

エージェントが作業する仮想マシン（VM）から計測値を受け取れない場合は、Spaceの実行環境を計測します。この場合、表示される負荷は作業VMの負荷と異なることがあります。詳しくは[VMとSpaceでの使い方](docs/muse.ja.md)をご覧ください。

![Macのメニューバーから開いたパネルで、CPU使用率が3%から88%に上がり、再び下がるとミコがひと息つく様子](docs/demo.gif)

*Macのメニューバー版に模擬データを表示した例です。*

初期状態ではこの端末だけで動作します。カメラやマイク、アカウント登録は不要です。ほかの端末との共有は必要なときだけ有効にできます。

## まず動かす

ブラウザ版は、計測したい端末で次のいずれかの方法で起動します。Macでメニューバーにアイコンを表示したい場合は、[メニューバー版](#macのメニューバーで使う)をご覧ください。

| やりたいこと | 起動方法 | 必要なもの |
| --- | --- | --- |
| ビルドせずに使いたい | [配布用ZIPを展開する](#配布用zipから起動する) | OSとCPUに合うZIP |
| コマンドとしてインストールしたい | [Goでインストールする](#goでインストールする) | Go 1.23以上 |
| ソースを読んだり変更したりしたい | [リポジトリをクローンする](#ソースから起動する) | GitとGo 1.23以上 |

### 配布用ZIPから起動する

GoやNode.jsは不要です。[GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases) でお使いのOSとCPUに合うZIPを選び、ダウンロードして展開します。`Source code (zip)` には実行ファイルが含まれていません。

| OS | CPU | ZIPファイル |
| --- | --- | --- |
| macOS | Apple Silicon | `os-pulse-avatar-darwin-arm64.zip` |
| Linux | x86_64 | `os-pulse-avatar-linux-amd64.zip` |
| Linux | aarch64 / arm64 | `os-pulse-avatar-linux-arm64.zip` |
| Windows | x64 | `os-pulse-avatar-windows-amd64.zip` |
| Windows | ARM64 | `os-pulse-avatar-windows-arm64.zip` |

ダウンロードしたZIPを確認するには、ファイルのSHA-256ハッシュを同じリリースの `SHA256SUMS` にある値と照合します。該当するZIPがない場合は、[Goでインストール](#goでインストールする)するか、[ソースから起動](#ソースから起動する)してください。

**Macをお使いの方へ**　Mac用の配布版はAppleの公証を受けていません。初回起動時にmacOSが警告を表示し、起動をブロックすることがあります。警告が出た場合は[Appleの案内](https://support.apple.com/ja-jp/102445)をご確認ください。

展開したフォルダでターミナルを開き、OSに合うコマンドを実行します。

**macOS・Linux**

```sh
chmod +x os-pulse-avatar
./os-pulse-avatar
```

**WindowsのPowerShell**

```powershell
.\os-pulse-avatar.exe
```

ターミナルは開いたままにしておきます。

### ブラウザで確認する

起動した端末で [127.0.0.1:8714](http://127.0.0.1:8714/) または [localhost:8714](http://localhost:8714/) を開きます。**LIVE** と表示されていれば、画面の数値はその端末の実測値です。アバターの描画にはWebGL 2対応のブラウザが必要です。

| ボタン | できること |
| --- | --- |
| デモ / 実測 | 16秒周期の模擬データで動きを試し、実測に戻せます。切り替わるのはこの画面だけです。 |
| ＋ モデルを開く / ミコ | Mesh Avatar Studioの `.mavatar` ファイルを開くか、同梱のミコに戻します。信頼できるファイルを選んでください。再読み込みするとミコに戻ります。 |
| デバイス一覧 / 単体表示 | 一覧とこの端末のアバターを切り替えます。 |

終了するにはターミナルで **Ctrl+C** を押します。ブラウザを閉じても計測と設定済みの共有は続きます。

## Goでインストールする

[Go](https://go.dev/doc/install) 1.23以上があれば、リポジトリをクローンせずにブラウザ版をインストールできます。macOSでは最新の安定版のGoをおすすめします。

```sh
go install github.com/shinshin86/os-pulse-avatar@latest
os-pulse-avatar
```

次回からは `os-pulse-avatar` だけで起動できます。コマンドが見つからない場合は、`go env GOBIN` で表示されるフォルダを `PATH` に追加します。出力が空なら、`go env GOPATH` で表示されるフォルダ内の `bin` を追加してください。

ターミナルにURLが表示されたら、[ブラウザで開きます](#ブラウザで確認する)。

## ソースから起動する

[Go](https://go.dev/doc/install) 1.23以上を用意します。ソースを取得するには、保存先のフォルダで次のGitコマンドを実行します。すでにソースがある場合は、`go.mod` があるフォルダに移動してこの手順を省略できます。

```sh
git clone https://github.com/shinshin86/os-pulse-avatar.git
cd os-pulse-avatar
```

次のコマンドでブラウザ版を起動します。

```sh
go run .
```

初回ビルド時にGoが `go.mod` に従って不足しているライブラリをダウンロードし、`go.sum` で検証します。アバターと描画コードはソースに含まれています。ターミナルにURLが表示されたら、[ブラウザで画面を開きます](#ブラウザで確認する)。

## Macのメニューバーで使う

パネルを閉じていても、負荷に応じてメニューバーのアイコンが変化します。アイコンをクリックするとミコと実測値が現れます。「設定」でモデルや動きを変更でき、「一覧」で専用ウィンドウが開きます。

Appleシリコン搭載のMac（macOS 13以降）では、[GitHub Releases](https://github.com/shinshin86/os-pulse-avatar/releases) から `os-pulse-avatar-menubar-darwin-arm64.zip` をダウンロードします。展開した `OS Pulse Avatar.app` を「アプリケーション」フォルダに移してから開いてください。

**初回起動時に警告が出ることがあります。** 配布版はローカル実行用の署名のみで、Appleの公証を受けていません。macOSが起動をブロックした場合は[Appleの案内](https://support.apple.com/ja-jp/102445)をご確認ください。

手元でビルドする場合は、Xcode Command Line ToolsとGoを用意し、[リポジトリをクローン](#ソースから起動する)して、`go.mod` があるフォルダで次のコマンドを実行します。

```sh
bash macos/build.sh
open "build/OS Pulse Avatar.app"
```

詳しくは[メニューバー版の操作と設定](docs/guide.ja.md#macのメニューバーで使う)をご覧ください。

## 複数の端末を見る

[デバイス一覧](http://127.0.0.1:8714/dashboard.html)では、端末ごとにアバター、表示名、背景色を選べます。カード右上の設定ボタンから並び順も変更できます。

![背景色の違う3枚のカードに、端末ごとのアバターとCPU・メモリ・通信量が並ぶデバイス一覧](docs/dashboard.png)

最初に一覧に出るのは、この端末のカードだけです。ほかの端末を追加するには、一覧を見る端末で共有設定を作り、送信する端末ごとに専用の設定ファイルを渡します。画面のないサーバーからも計測値を送れます。

[1台で試す](docs/sharing.ja.md#1台で2枚のカードを試す) · [別の端末を追加する](docs/sharing.ja.md#別の端末から母艦に送る) · [共有する情報](docs/sharing.ja.md#母艦に送る情報)

## 使い方と開発資料

| やりたいこと | ガイド |
| --- | --- |
| エージェントが作業する環境の負荷を見る | [Linuxの仮想マシンとMuse](docs/muse.ja.md) |
| 画面を開かずにCPUやメモリの使用率を調べる | [コマンドで計測する](docs/guide.ja.md#コマンドで計測する) |
| 計測結果を保存して別のPCで見る | [オフライン表示](docs/guide.ja.md#単体表示用のhtmlを持ち出す) |
| アバターが出ない、接続できない | [トラブル対処](docs/guide.ja.md#トラブル対処) |
| 自作アプリで実測値を受け取る | [ローカルAPIとイベント配信](docs/guide.ja.md#ローカルapi) |
| アバター形式を追加する、配布用ZIPを作る | [開発とテスト](docs/guide.ja.md#開発とテスト) |

## 同梱素材と利用条件

OS Pulse Avatar本体のコードは[MITライセンス](LICENSE)で公開しています。ミコの素材と外部ライブラリには、それぞれの利用条件が適用されます。

ミコはAITuber OnAirの公式キャラクターです。© Yuki Shindo (AITuber OnAir)。モデルはアプリの一部として同梱しています。素材単体の再配布はできません。[ミコの利用ガイドライン](https://miko.aituberonair.com/#terms)と、同梱の `MIKO_ASSET_TERMS.md`（ソースでは `web/` 内）をご確認ください。

[Mesh Avatar Studio](https://github.com/shinshin86/mesh-avatar-studio) の描画ランタイムのライセンスは `web/LICENSE-mesh.txt` に、fflateのライセンスは `web/mesh.js` の冒頭にあります。

[配布用のビルドスクリプト](docs/guide.ja.md#開発とテスト)は、Go本体、各OS向けのビルドで使うライブラリ、Mesh Avatar、fflateのライセンス表記を `THIRD_PARTY.txt` にまとめます。このファイルと `MIKO_ASSET_TERMS.md` は、ブラウザ版のZIPでは実行ファイルと同じフォルダに、Macメニューバー版ではアプリ内の `Contents/Resources/` にあります。
