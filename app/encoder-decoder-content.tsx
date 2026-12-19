"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { collectBytes, distributeBytes, encodeHidden, type Method } from "./encoding"
import { decryptBytes, encryptBytes, looksEncrypted } from "./crypto"
import { measure, PLATFORMS, type PlatformId } from "./capacity"
import { MAX_FILE_BYTES, packFile, unpackFile, type PackedFile } from "./payload"
import { clean, detect } from "./detect"
import { EmojiSelector } from "@/components/emoji-selector"
import { ALPHABET_LIST, EMOJI_LIST } from "./emoji"
import { useLang } from "./i18n"

const field =
  "rounded-2xl border-white/15 bg-white/[0.04] text-[#f2f2f2] placeholder:text-[#6f6f6f] focus-visible:ring-1 focus-visible:ring-white/40 focus-visible:ring-offset-0"
const pillButton =
  "rounded-full border-white/30 bg-white/[0.08] text-[#f2f2f2] hover:bg-white/15 hover:text-[#f2f2f2] disabled:opacity-40"

function Label({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-[14.4px] font-normal text-[#8a8a8a]">{children}</h2>
}

// Pill switch in the style of the language toggle on infinc.net
function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-full border border-white/30 bg-white/[0.08] p-[3px]"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
            o.value === value ? "bg-[#f2f2f2] text-[#1c1c1c]" : "text-[#cfcfcf] hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

type ErrorState = { action: "encode" | "decode"; reason: "invalid" | "password" | "notEncrypted" } | null
type NoticeKey = "copied" | "linkCopied" | "copyFailed" | "tooLarge" | null

type Mode = "normal" | "distribute" | "decode" | "detect"
const MODES: Mode[] = ["normal", "distribute", "decode", "detect"]

function parseMode(value: string | null): Mode {
  return MODES.includes(value as Mode) ? (value as Mode) : "normal"
}


function download(file: PackedFile) {
  const url = URL.createObjectURL(new Blob([file.data]))
  const a = document.createElement("a")
  a.href = url
  a.download = file.name || "hidden-file"
  a.click()
  URL.revokeObjectURL(url)
}

export function Base64EncoderDecoderContent() {
  const { t } = useLang()
  const router = useRouter()
  const searchParams = useSearchParams()

  // Read mode from the URL, other state stored locally
  const mode = parseMode(searchParams.get("mode"))
  const [inputText, setInputText] = useState("")
  const method: Method = searchParams.get("method") === "zw" ? "zw" : "vs"
  const [platform, setPlatform] = useState<PlatformId>("none")
  const [coverText, setCoverText] = useState("")
  const [usePassword, setUsePassword] = useState(false)
  const [password, setPassword] = useState("")
  const [file, setFile] = useState<PackedFile | null>(null)
  const [selectedEmoji, setSelectedEmoji] = useState("😀")
  const [outputText, setOutputText] = useState("")
  const [outputFile, setOutputFile] = useState<PackedFile | null>(null)
  const [error, setError] = useState<ErrorState>(null)
  const [notice, setNotice] = useState<NoticeKey>(null)
  const [cleanedCount, setCleanedCount] = useState<number | null>(null)

  const isDecoding = mode === "decode"
  const isDetect = mode === "detect"
  const isDistribute = mode === "distribute"
  const isEncoding = mode === "normal" || isDistribute
  const canUsePassword = isEncoding
  const passwordOn = canUsePassword && usePassword

  // Decode mode asks for a password only when the pasted data is encrypted
  const needsPassword = useMemo(
    () => isDecoding && looksEncrypted(collectBytes(inputText)),
    [isDecoding, inputText],
  )
  const showPassword = passwordOn || needsPassword

  const updateParams = (updates: Record<string, string>) => {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) params.set(key, value)
    router.replace(`?${params.toString()}`)
  }

  // Convert input whenever it changes
  useEffect(() => {
    if (isDetect) return
    let cancelled = false
    const none = { text: "", file: null, error: null as ErrorState }

    const run = async () => {
      try {
        if (isEncoding) {
          let payload = file ? packFile(file.name, file.data) : new TextEncoder().encode(inputText)
          if (passwordOn) {
            if (password === "") return none
            payload = await encryptBytes(payload, password)
          }
          const text = isDistribute
            ? distributeBytes(coverText, payload, method)
            : encodeHidden(selectedEmoji, payload, method)
          return { ...none, text }
        }

        // Decode: normal messages are one run of hidden characters, distributed ones are spread out
        let bytes = collectBytes(inputText)
        if (looksEncrypted(bytes)) {
          if (password === "") return none
          bytes = await decryptBytes(bytes, password)
        }
        const packed = unpackFile(bytes)
        if (packed) return { ...none, file: packed }
        return { ...none, text: new TextDecoder().decode(bytes) }
      } catch (e) {
        const message = e instanceof Error ? e.message : ""
        const reason: NonNullable<ErrorState>["reason"] =
          message === "Not an encrypted message"
            ? "notEncrypted"
            : message === "Wrong password or corrupted message"
              ? "password"
              : "invalid"
        return {
          text: "",
          file: null,
          error: { action: isEncoding ? "encode" : "decode", reason } as ErrorState,
        }
      }
    }

    run().then((result) => {
      if (cancelled) return
      setOutputText(result.text)
      setOutputFile(result.file)
      setError(result.error)
    })
    return () => {
      cancelled = true
    }
  }, [isEncoding, isDistribute, isDetect, passwordOn, method, selectedEmoji, inputText, coverText, password, file])

  const handleModeChange = (value: string) => {
    if (!value) return // keep one option selected
    updateParams({ mode: value })
    setInputText("")
    setCoverText("")
    setFile(null)
    setNotice(null)
    setCleanedCount(null)
    setOutputText("")
    setOutputFile(null)
    setError(null)
  }

  const handleFile = async (selected: File | undefined) => {
    setNotice(null)
    if (!selected) return
    if (selected.size > MAX_FILE_BYTES) {
      setNotice("tooLarge")
      return
    }
    setFile({ name: selected.name, data: new Uint8Array(await selected.arrayBuffer()) })
  }

  // Handle initial URL state and the shared emoji (#e=...)
  useEffect(() => {
    if (!searchParams.has("mode")) updateParams({ mode: "normal" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])

  useEffect(() => {
    const emoji = new URLSearchParams(window.location.hash.slice(1)).get("e")
    if (emoji) setSelectedEmoji(emoji)
  }, [])

  const copy = async (text: string, message: NoticeKey) => {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(message)
    } catch {
      setNotice("copyFailed")
    }
  }

  const copyShareLink = () => {
    // Only settings are shared, never the message itself.
    const params = new URLSearchParams({ mode, method })
    const url = `${window.location.origin}${window.location.pathname}?${params}#e=${encodeURIComponent(selectedEmoji)}`
    copy(url, "linkCopied")
  }

  const detection = useMemo(() => (isDetect ? detect(inputText) : null), [isDetect, inputText])

  const capacity = useMemo(
    () => (isEncoding && outputText ? measure(outputText, platform) : null),
    [isEncoding, outputText, platform],
  )
  const platformLimit = PLATFORMS.find((p) => p.id === platform)?.limit ?? null

  const openInDecode = () => {
    updateParams({ mode: "decode" })
    setCleanedCount(null)
    setNotice(null)
  }

  const handleClean = () => {
    if (!detection) return
    setInputText(clean(inputText, detection.segments))
    setCleanedCount(detection.hiddenCount)
  }

  return (
    <div className="mt-14 space-y-10">
      <section>
        <p className="mb-5 max-w-[560px] text-[15px] leading-relaxed text-[#8a8a8a]">
          {t.intro}
        </p>
        <Segmented
          label={t.mode}
          value={mode}
          onChange={handleModeChange}
          options={[
            { value: "normal", label: t.normal },
            { value: "distribute", label: t.distribute },
            { value: "decode", label: t.decode },
            { value: "detect", label: t.detect },
          ]}
        />
        {isEncoding && (
          <div className="mt-4 space-y-2">
            <Segmented
              label={t.method}
              value={method}
              onChange={(v) => updateParams({ method: v })}
              options={[
                { value: "vs", label: t.methodVs },
                { value: "zw", label: t.methodZw },
              ]}
            />
            <p className="max-w-[560px] text-[13px] text-[#8a8a8a]">{t.methodHint}</p>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <Label>
          {isDetect ? t.detect : isDistribute ? t.secretMessage : isEncoding ? t.message : t.encodedText}
        </Label>

        <Textarea
          placeholder={
            isDetect
              ? t.detectPlaceholder
              : isDistribute
                ? t.secretPlaceholder
                : isEncoding
                  ? t.encodePlaceholder
                  : t.decodePlaceholder
          }
          value={inputText}
          onChange={(e) => {
            setInputText(e.target.value)
            setCleanedCount(null)
          }}
          disabled={isEncoding && file !== null}
          className={`min-h-[120px] ${field}`}
        />

        {isDistribute && (
          <div className="space-y-4 pt-2">
            <Label>{t.coverText}</Label>
            <Textarea
              placeholder={t.coverPlaceholder}
              value={coverText}
              onChange={(e) => setCoverText(e.target.value)}
              className={`min-h-[120px] ${field}`}
            />
          </div>
        )}

        {isEncoding && (
          <div className="space-y-2">
            <div className="text-[13px] text-[#8a8a8a]">{t.hideFile(MAX_FILE_BYTES / 1024)}</div>
            {file ? (
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate">{file.name} ({file.data.length} {t.bytes})</span>
                <Button variant="outline" size="sm" className={pillButton} onClick={() => setFile(null)}>
                  {t.remove}
                </Button>
              </div>
            ) : (
              <Input
                type="file"
                className={`${field} cursor-pointer text-[#8a8a8a]`}
                onChange={(e) => {
                  handleFile(e.target.files?.[0])
                  e.target.value = ""
                }}
              />
            )}
          </div>
        )}

        {canUsePassword && (
          <label className="flex cursor-pointer items-center gap-2 text-sm text-[#cfcfcf]">
            <input
              type="checkbox"
              checked={usePassword}
              onChange={(e) => setUsePassword(e.target.checked)}
              className="size-4 accent-[#f2f2f2]"
            />
            {t.addPassword}
          </label>
        )}

        {showPassword && (
          <>
            {needsPassword && <div className="text-[13px] text-[#8a8a8a]">{t.needPassword}</div>}
            <Input
              type="password"
              placeholder={t.passwordPlaceholder}
              autoComplete="off"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
            />
          </>
        )}
      </section>

      {isDetect && detection ? (
        <section className="space-y-4 text-sm">
          <Label>{t.result}</Label>
          <div className="text-[18px]">
            {detection.segments.length === 0
              ? t.noHidden
              : t.hiddenSummary(detection.hiddenCount, detection.segments.length)}
          </div>
          {detection.segments.length > 0 && (
            <Button variant="outline" className={pillButton} onClick={handleClean}>
              {t.clean}
            </Button>
          )}
          {cleanedCount !== null && detection.segments.length === 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[#8a8a8a]">{t.cleaned(cleanedCount)}</span>
              <Button variant="outline" className={pillButton} onClick={() => copy(inputText, "copied")}>
                {t.copyCleaned}
              </Button>
            </div>
          )}
          {detection.segments.length > 0 && (
            <>
              <div className="whitespace-pre-wrap break-all rounded-2xl border border-white/15 bg-white/[0.04] p-4 leading-relaxed">
                {(() => {
                  const parts: React.ReactNode[] = []
                  let last = 0
                  detection.segments.forEach((s, i) => {
                    parts.push(inputText.slice(last, s.start))
                    parts.push(
                      <mark key={i} className="mx-0.5 rounded-full bg-[#f2f2f2] px-2 py-0.5 text-xs text-[#1c1c1c]">
                        {t.hiddenBadge(s.count)}
                      </mark>,
                    )
                    last = s.end
                  })
                  parts.push(inputText.slice(last))
                  return parts
                })()}
              </div>
              <ul className="space-y-1.5 text-[#8a8a8a]">
                {detection.segments.map((s, i) => (
                  <li key={i}>
                    <span className="text-[#f2f2f2]">#{i + 1}</span> {s.count} {t.chars} ({s.kinds.join(", ")}){" "}
                    {s.encrypted
                      ? `- ${t.looksProtected}`
                      : s.file
                        ? `- ${t.containsFile}`
                        : s.preview && detection.segments.length === 1
                          ? `- "${s.preview}"`
                          : ""}
                  </li>
                ))}
              </ul>
              {detection.segments.length > 1 && (
                <div className="space-y-2 rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                  <div className="text-[#8a8a8a]">{t.combined}</div>
                  <div className="whitespace-pre-wrap break-all">
                    {detection.combined.type === "text"
                      ? detection.combined.text
                      : detection.combined.type === "encrypted"
                        ? t.combinedEncrypted
                        : detection.combined.type === "file"
                          ? t.combinedFile(detection.combined.name, detection.combined.size)
                          : t.combinedNone}
                  </div>
                  {detection.combined.type !== "none" && (
                    <Button variant="outline" className={pillButton} onClick={openInDecode}>
                      {t.openInDecode}
                    </Button>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      ) : (
        <>
          {mode === "normal" && (
            <section className="space-y-8">
              <div>
                <Label>{t.emoji}</Label>
                <EmojiSelector
                  onEmojiSelect={setSelectedEmoji}
                  selectedEmoji={selectedEmoji}
                  emojiList={EMOJI_LIST}
                  disabled={!isEncoding}
                />
              </div>
              <div>
                <Label>{t.plainLetter}</Label>
                <EmojiSelector
                  onEmojiSelect={setSelectedEmoji}
                  selectedEmoji={selectedEmoji}
                  emojiList={ALPHABET_LIST}
                  disabled={!isEncoding}
                />
              </div>
            </section>
          )}

          <section className="space-y-4">
            <Label>{isDistribute ? t.distributedOutput : isEncoding ? t.encodedOutput : t.decodedOutput}</Label>
            <Textarea
              placeholder={isDistribute ? t.distributedOutput : isEncoding ? t.encodedOutput : t.decodedOutput}
              value={outputText}
              readOnly
              className={`min-h-[120px] ${field}`}
            />

            {outputFile && (
              <Button variant="outline" className={`w-full ${pillButton}`} onClick={() => download(outputFile)}>
                {t.download} {outputFile.name || t.hiddenFile} ({outputFile.data.length} {t.bytes})
              </Button>
            )}

            {isEncoding && (
              <div className="space-y-3 rounded-2xl border border-white/15 bg-white/[0.04] p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[#8a8a8a]">{t.capacity}</span>
                  <label className="flex items-center gap-2 text-[#8a8a8a]">
                    {t.platform}
                    <select
                      value={platform}
                      onChange={(e) => setPlatform(e.target.value as PlatformId)}
                      className="rounded-full border border-white/30 bg-[#1c1c1c] px-3 py-1 text-[#f2f2f2]"
                    >
                      {PLATFORMS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {t[`platform${p.id === "none" ? "None" : p.id[0].toUpperCase() + p.id.slice(1)}` as keyof typeof t] as string}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {capacity ? (
                  <>
                    <div>{t.capTotal(capacity.hiddenCount, capacity.bytes)}</div>
                    {isDistribute && (
                      <div className="text-[#8a8a8a]">{t.capLargest(capacity.maxRun, capacity.maxRunUnits)}</div>
                    )}
                    {platformLimit !== null && (
                      <div className="space-y-1.5">
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className={`h-full rounded-full ${capacity.length > platformLimit ? "bg-red-400" : "bg-[#f2f2f2]"}`}
                            style={{ width: `${Math.min(100, (capacity.length / platformLimit) * 100)}%` }}
                          />
                        </div>
                        <div className={capacity.length > platformLimit ? "text-red-400" : "text-[#8a8a8a]"}>
                          {t.platformUsage(capacity.length, platformLimit)}
                          {capacity.length > platformLimit && ` - ${t.platformOver}`}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-[#8a8a8a]">{t.capTotal(0, 0)}</div>
                )}
                {platformLimit !== null && <div className="text-[12px] text-[#6f6f6f]">{t.platformNote}</div>}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button variant="outline" className={pillButton} disabled={!outputText} onClick={() => copy(outputText, "copied")}>
                {t.copyOutput}
              </Button>
              <Button variant="outline" className={pillButton} onClick={copyShareLink}>
                {t.copyLink}
              </Button>
            </div>
          </section>
        </>
      )}

      {notice && (
        <div className="text-sm text-[#8a8a8a]">
          {notice === "tooLarge" ? t.tooLarge(MAX_FILE_BYTES / 1024) : t[notice]}
        </div>
      )}
      {error && (
        <div className="text-sm text-red-400">
          {error.action === "encode" ? t.errEncoding : t.errDecoding}:{" "}
          {error.reason === "password" ? t.errPassword : error.reason === "notEncrypted" ? t.errNotEncrypted : t.errInvalid}
        </div>
      )}
    </div>
  )
}
