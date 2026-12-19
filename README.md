# Emoji Encoder

絵文字や文字に、見えないメッセージやファイルを隠すウェブアプリです。
Hide invisible messages and files inside emoji or ordinary text.

https://emoji-encoder.infinc.net

## モード / Modes

| モード | 内容 |
| --- | --- |
| Normal（通常） | 1つの絵文字または文字に、メッセージまたはファイルを隠します。 |
| Distribute（分散） | 隠すメッセージ（またはファイル）を、表示する文字の各文字に分けて埋め込みます。入力は「隠すメッセージ」と「表示する文字」です。 |
| Decode（デコード） | 通常・分散どちらの出力も読み取ります。パスワード付きの場合だけパスワード欄が出ます。 |
| Detect（検出） | 受け取った文章から隠し文字を探し、位置を表示し、取り除けます。複数か所に分かれたデータは、全体を1つのメッセージとしてデコードします。 |

Normal と Distribute では「パスワードを追加」にチェックを入れると、AES-GCM（PBKDF2-SHA-256 で鍵を導出）で暗号化します。

## 方式 / Methods

- **異体字セレクタ（Variation selector）**: 1バイトを1文字（VS17 以降は UTF-16 で2単位）で表します。短く収まります。
- **ゼロ幅文字（Zero-width）**: U+200B / U+200C で1バイトを8文字で表します。長くなりますが、異体字セレクタが削られる場所でも残る場合があります。

デコードと検出は方式を自動判定します。

## 容量メーター / Capacity

出力の下に、隠し文字の数とバイト数を表示します。Distribute では、最も大きい1文字に集中している隠し文字の数も表示します。
投稿の上限（X 280、Mastodon 500、Discord 2000、Slack 40000）を選ぶと、使用量をバーで表示します。文字数は目安で、各サービスが隠し文字を残すかどうかは確認していません。

## 注意 / Notes

- ファイルは 32 KB までです。
- Distribute では、表示する文字に含まれる、選んだ方式と同じ種類の隠し文字は取り除きます。異体字セレクタ方式では `❤️` の VS16 も対象なので、`❤` に変わることがあります。
- デコードは、貼り付けた文章に含まれる隠し文字をすべて集めます。関係ない隠し文字が混ざると、正しく読めないことがあります。
- 隠し文字は暗号ではありません。パスワードを追加しない限り、誰でも読めます。

## 開発 / Development

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # vitest
```

Next.js（App Router）、Tailwind CSS、shadcn/ui で作られています。主なファイルは次のとおりです。

- `app/encoding.ts` — 異体字セレクタ・ゼロ幅文字の符号化、分散
- `app/crypto.ts` — パスワード暗号化
- `app/payload.ts` — ファイルの格納形式
- `app/detect.ts` — 隠し文字の検出
- `app/capacity.ts` — 容量と投稿上限の計算
- `app/encoder-decoder-content.tsx` — 画面
- `app/i18n.tsx` — 英語・日本語の文言

## ライセンス / License

MIT
