"use client"

import { createContext, useContext, useEffect, useState } from "react"

export type Lang = "en" | "ja"

const en = {
  tagline1: "Hide a message in an emoji,",
  tagline2: "where nobody will look.",
  intro:
    "Encode a hidden message into an emoji or letter, then paste it anywhere. Paste it back here to read it, or use Detect to find messages hidden in text you received.",
  github: "Source on GitHub",
  langLabel: "Language: English / Japanese",
  mode: "Mode",
  normal: "Normal",
  distribute: "Distribute",
  detect: "Detect",
  decode: "Decode",
  addPassword: "Add a password",
  secretMessage: "Hidden message",
  secretPlaceholder: "Text to hide",
  coverText: "Visible text",
  coverPlaceholder: "Text that will be shown",
  distributedOutput: "Output",
  needPassword: "This message is password-protected. Enter the password.",
  method: "Method",
  methodVs: "Variation selector",
  methodZw: "Zero-width",
  methodHint: "Variation selectors are compact. Zero-width characters are longer, but may survive where selectors are stripped.",
  capacity: "Capacity",
  capTotal: (chars: number, bytes: number) => `${chars} hidden character(s) carrying ${bytes} byte(s)`,
  capLargest: (chars: number, units: number) => `Largest single character: ${chars} hidden character(s) (${units} UTF-16 units)`,
  platform: "Post limit",
  platformNone: "No limit",
  platformX: "X (280)",
  platformMastodon: "Mastodon (500)",
  platformDiscord: "Discord (2000)",
  platformSlack: "Slack (40000)",
  platformUsage: (used: number, limit: number) => `${used} / ${limit}`,
  platformOver: "Over the limit",
  platformNote: "Counts are approximate. Whether a service keeps hidden characters is not checked here.",
  combined: "Decoded as one message",
  combinedEncrypted: "Looks password-protected",
  combinedFile: (name: string, size: number) => `File: ${name || "hidden file"} (${size} bytes)`,
  combinedNone: "Could not be read as a message",
  openInDecode: "Open in Decode",
  message: "Message",
  encodedText: "Encoded text",
  emoji: "Emoji",
  plainLetter: "Or a plain letter",
  encodedOutput: "Encoded output",
  decodedOutput: "Decoded output",
  result: "Result",
  passwordPlaceholder: "Password",
  encodePlaceholder: "Enter text to encode",
  decodePlaceholder: "Paste an emoji to decode",
  detectPlaceholder: "Paste text to check for hidden messages",
  hideFile: (kb: number) => `Or hide a file (max ${kb} KB)`,
  remove: "Remove",
  bytes: "bytes",
  noHidden: "No hidden characters found",
  hiddenSummary: (chars: number, places: number) => `${chars} hidden character(s) in ${places} place(s)`,
  hiddenBadge: (n: number) => `${n} hidden`,
  chars: "chars",
  looksProtected: "looks password-protected",
  containsFile: "contains a file",
  download: "Download",
  clean: "Clean",
  cleaned: (n: number) => `Removed ${n} hidden character(s)`,
  copyCleaned: "Copy cleaned text",
  hiddenFile: "hidden file",
  copyOutput: "Copy output",
  copyLink: "Copy settings link",
  copied: "Copied",
  linkCopied: "Link copied",
  copyFailed: "Copy failed",
  tooLarge: (kb: number) => `File is too large (max ${kb} KB).`,
  errEncoding: "Error encoding",
  errDecoding: "Error decoding",
  errInvalid: "Invalid input",
  errPassword: "Wrong password or corrupted message",
  errNotEncrypted: "Not an encrypted message",
}

const ja: typeof en = {
  tagline1: "絵文字にメッセージを隠して、",
  tagline2: "誰も見ない場所に置く。",
  intro:
    "メッセージを絵文字や文字に隠して、どこにでも貼り付けられます。ここに貼り戻せば読み取れます。受け取った文章に隠れたメッセージは「検出」で探せます。",
  github: "GitHub でソースを見る",
  langLabel: "言語: 英語 / 日本語",
  mode: "モード",
  normal: "通常",
  distribute: "分散",
  detect: "検出",
  decode: "デコード",
  addPassword: "パスワードを追加",
  secretMessage: "隠すメッセージ",
  secretPlaceholder: "隠したいテキスト",
  coverText: "表示する文字",
  coverPlaceholder: "見せたいテキスト",
  distributedOutput: "出力",
  needPassword: "パスワードで保護されています。パスワードを入力してください。",
  method: "方式",
  methodVs: "異体字セレクタ",
  methodZw: "ゼロ幅文字",
  methodHint: "異体字セレクタは短く収まります。ゼロ幅文字は長くなりますが、異体字セレクタが削られる場所でも残る場合があります。",
  capacity: "容量",
  capTotal: (chars: number, bytes: number) => `隠し文字 ${chars} 個（${bytes} バイト分）`,
  capLargest: (chars: number, units: number) => `最も大きい1文字: 隠し文字 ${chars} 個（UTF-16 で ${units}）`,
  platform: "投稿の上限",
  platformNone: "上限なし",
  platformX: "X (280)",
  platformMastodon: "Mastodon (500)",
  platformDiscord: "Discord (2000)",
  platformSlack: "Slack (40000)",
  platformUsage: (used: number, limit: number) => `${used} / ${limit}`,
  platformOver: "上限を超えています",
  platformNote: "文字数は目安です。サービス側が隠し文字を残すかどうかは、ここでは確認していません。",
  combined: "全体を1つのメッセージとしてデコード",
  combinedEncrypted: "パスワード保護されているようです",
  combinedFile: (name: string, size: number) => `ファイル: ${name || "隠しファイル"}（${size} バイト）`,
  combinedNone: "メッセージとして読み取れませんでした",
  openInDecode: "デコードで開く",
  message: "メッセージ",
  encodedText: "エンコード済みテキスト",
  emoji: "絵文字",
  plainLetter: "またはふつうの文字",
  encodedOutput: "エンコード結果",
  decodedOutput: "デコード結果",
  result: "結果",
  passwordPlaceholder: "パスワード",
  encodePlaceholder: "エンコードするテキストを入力",
  decodePlaceholder: "デコードする絵文字を貼り付け",
  detectPlaceholder: "隠しメッセージを調べたいテキストを貼り付け",
  hideFile: (kb: number) => `ファイルを隠す（最大 ${kb} KB）`,
  remove: "削除",
  bytes: "バイト",
  noHidden: "隠し文字は見つかりませんでした",
  hiddenSummary: (chars: number, places: number) => `${places} か所に ${chars} 文字の隠し文字`,
  hiddenBadge: (n: number) => `隠し ${n}`,
  chars: "文字",
  looksProtected: "パスワード保護されているようです",
  containsFile: "ファイルを含みます",
  download: "ダウンロード",
  clean: "クリーン",
  cleaned: (n: number) => `${n} 文字の隠し文字を取り除きました`,
  copyCleaned: "きれいにした文章をコピー",
  hiddenFile: "隠しファイル",
  copyOutput: "出力をコピー",
  copyLink: "設定リンクをコピー",
  copied: "コピーしました",
  linkCopied: "リンクをコピーしました",
  copyFailed: "コピーに失敗しました",
  tooLarge: (kb: number) => `ファイルが大きすぎます（最大 ${kb} KB）。`,
  errEncoding: "エンコードエラー",
  errDecoding: "デコードエラー",
  errInvalid: "入力が正しくありません",
  errPassword: "パスワードが違うか、データが壊れています",
  errNotEncrypted: "暗号化されたメッセージではありません",
}

export const dictionaries = { en, ja }
export type Dict = typeof en

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: Dict }>({
  lang: "en",
  setLang: () => {},
  t: en,
})

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLang] = useState<Lang>("en")

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  return <LangContext.Provider value={{ lang, setLang, t: dictionaries[lang] }}>{children}</LangContext.Provider>
}

export function useLang() {
  return useContext(LangContext)
}

// Same pill switch as infinc.net: 84x32, white knob slides between En / Ja.
export function LanguageSwitch() {
  const { lang, setLang, t } = useLang()
  const isJa = lang === "ja"
  const option = (active: boolean) =>
    `relative z-10 w-[38px] py-1 text-center text-[13.6px] leading-[18px] transition-colors duration-200 ${
      active ? "text-[#111]" : "text-[#f2f2f2]"
    }`

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isJa}
      aria-label={`${t.langLabel} — 言語切り替え`}
      onClick={() => setLang(isJa ? "en" : "ja")}
      className="relative inline-flex shrink-0 cursor-pointer rounded-full border border-white/30 bg-white/[0.08] p-[3px]"
    >
      <span className={option(!isJa)}>En</span>
      <span className={option(isJa)}>Ja</span>
      <span
        aria-hidden="true"
        className={`absolute bottom-[3px] left-[3px] top-[3px] w-[38px] rounded-full bg-[#f2f2f2] transition-transform duration-200 ${
          isJa ? "translate-x-[38px]" : ""
        }`}
      />
    </button>
  )
}
