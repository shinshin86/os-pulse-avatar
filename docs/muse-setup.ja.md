# MuseでOS Pulse Avatarをセットアップする

[日本語README](../README.ja.md#museで使う) · [English](muse-setup.md)

Museでセットアップを依頼すると、Linux版のインストールから、ミコと実測値を表示する**非公開のSpace**の作成までを行います。依頼した人に、Spaceのリンク、計測元、計測を止める方法を依頼時の言語で伝えてください。

## 計測用のアプリとビューアを用意する

エージェントが作業するLinux VM内に、本人だけが使える新しいフォルダを作ります。既存のSpaceやファイルはそのまま残します。[公式リリース](https://github.com/shinshin86/os-pulse-avatar/releases/latest)から必要なファイルを取得するには、作成したフォルダで次のコマンドを実行します。Bash、curl、awk、sha256sum、unzipが必要です。ダウンロードやチェックサムの照合に失敗した場合は実行を中止します。ダウンロードできない場合は、対応するZIPと `SHA256SUMS` の添付を依頼してください。

```sh
set -eu
umask 077
case "$(uname -s)/$(uname -m)" in
  Linux/x86_64) arch=amd64 ;;
  Linux/aarch64|Linux/arm64) arch=arm64 ;;
  *) echo "Unsupported VM" >&2; exit 1 ;;
esac
base=https://github.com/shinshin86/os-pulse-avatar/releases/latest/download
cli=os-pulse-avatar-linux-$arch.zip
viewer=os-pulse-avatar-viewer.zip
for file in SHA256SUMS "$cli" "$viewer"; do
  curl -fLsS --proto '=https' --proto-redir '=https' "$base/$file" -o "$file"
done
for file in "$cli" "$viewer"; do
  awk -v name="$file" '$2 == name {print $1 "  " name}' SHA256SUMS | sha256sum -c -
done
unzip -q "$cli" -d monitor
unzip -q "$viewer" -d viewer
chmod u+x monitor/os-pulse-avatar
./monitor/os-pulse-avatar -check
```

出力された2行の `source` がどちらも `"host"` で、2行目の `timeMs` が大きいことを確認します。CPUとメモリの使用率は0〜1の割合です。標準ではVMから見えるOS全体を計測します。

## 実測値をSpaceに渡す

1. 本人だけが閲覧できる「OS Pulse Avatar」というSpaceを作り、Spaceで利用できる非公開の通信手段を使います。ネットワークの設定は変更しません。ポートの外部公開、外部の中継サービス、Tailscale、管理者権限、自動起動の登録は不要です。
2. 作業VMで取得した `-check` の出力を、Spaceの非公開サーバーアクションから読み取れるか確認します。読み取れる場合だけ、VMで `./monitor/os-pulse-avatar -stream` を1つ起動します。最後まで読み取れた最新のJSONをメモリに保持し、サーバーアクションからそのJSONを解析したオブジェクトを返します。両方の環境から読める非公開ファイルがあれば、最新の1件だけを一時ファイルに書き、ファイル名を変更して差し替える方法も使えます。計測時刻は元の値を保ちます。
3. VMの計測値を読めない場合は、**Spaceの実行環境**で取得できる実測値を使い、画面と返信に計測元を明記します。今回のセットアップで起動したVMの `-stream` や専用の書き出し処理があれば、それらだけを停止し、終了を確認します。Linuxでは `/proc/stat` と `/proc/net/dev` の前回との差分、`/proc/meminfo` のメモリ情報を使えます。[計測データの仕様](guide.ja.md#計測値の読み方)に沿って、動きに使う値も実測値から計算します。両方とも取得できない場合は、制約を伝えます。デモや記録を実測として表示しません。
4. `viewer/index.html` の本文と `viewer/viewer.css` をSpaceに直接組み込みます。ミコのモデル、描画処理、ライセンス表記は維持します。先に `window.readPulse` を定義し、その後で `viewer/viewer.js` を一度だけ読み込みます。この関数から非公開のサーバーアクションを呼び、最新の計測値か、それを返すPromiseを渡します。必要に応じてSpaceのビルド機能を使います。VMのローカル画面はiframeに埋め込めません。

## Spaceを開く

保存したSpaceを開き、再読み込み後も「実測」と表示され、計測時刻と数値が更新され、ミコが動くことを確認します。計測時刻とCPU使用率を取得元の値と照合してください。新しい計測値が5秒間届かないと「更新停止」に変わります。

依頼した人だけにリンクを渡し、計測の停止と再開の方法を伝えます。VMの休止や権限の制限で更新できない場合は、どこまで使えるのかも説明します。[Spaceでの表示とトラブル対処](muse.ja.md#museのspaceにミコを表示する)も参照してください。
