import { collectBytes, fromVariationSelector } from "./encoding"
import { looksEncrypted } from "./crypto"
import { unpackFile } from "./payload"

export type HiddenKind = "variation-selector" | "zero-width" | "tag"

export interface HiddenSegment {
    /** UTF-16 offsets into the scanned string, end exclusive */
    start: number
    end: number
    /** number of hidden code points in the segment */
    count: number
    kinds: HiddenKind[]
    /** best-effort decode of the variation selector bytes */
    preview: string | null
    encrypted: boolean
    file: boolean
}

const WAVING_BLACK_FLAG = 0x1f3f4 // tag sequences (e.g. England flag) are legitimate

function classify(cp: number): HiddenKind | null {
    if (fromVariationSelector(cp) !== null) return "variation-selector"
    if (cp === 0x200b || cp === 0x200c || cp === 0x200d || cp === 0x2060 || cp === 0xfeff) return "zero-width"
    if (cp >= 0xe0000 && cp <= 0xe007f) return "tag"
    return null
}

/** Removes the detected hidden segments, leaving ordinary emoji plumbing (VS16, ZWJ, flags) intact. */
export function clean(text: string, segments: HiddenSegment[]): string {
    let out = ""
    let last = 0
    for (const s of segments) {
        out += text.slice(last, s.start)
        last = s.end
    }
    return out + text.slice(last)
}

/**
 * Finds runs of invisible characters that look like hidden data.
 * A single VS15/VS16/ZWJ is normal emoji plumbing and is ignored,
 * as is the tag sequence following a black flag (subdivision flags).
 */
export type Combined =
    | { type: "none" }
    | { type: "encrypted" }
    | { type: "file"; name: string; size: number }
    | { type: "text"; text: string }

/** Decodes all hidden characters of the whole text as one message (what a distributed message needs). */
export function decodeCombined(text: string): Combined {
    const bytes = collectBytes(text)
    if (bytes.length === 0) return { type: "none" }
    if (looksEncrypted(bytes)) return { type: "encrypted" }
    const file = unpackFile(bytes)
    if (file) return { type: "file", name: file.name, size: file.data.length }
    try {
        return { type: "text", text: new TextDecoder("utf-8", { fatal: true }).decode(bytes) }
    } catch {
        return { type: "none" }
    }
}

export function detect(text: string): { segments: HiddenSegment[]; hiddenCount: number; combined: Combined } {
    const segments: HiddenSegment[] = []
    let offset = 0
    let prevCp = -1
    let run: { start: number; cps: number[]; kinds: Set<HiddenKind>; chars: string; prev: number } | null = null

    const flush = (end: number) => {
        if (!run) return
        const r = run
        run = null
        const legitSingle = r.cps.length === 1 && [0xfe0e, 0xfe0f, 0x200d].includes(r.cps[0])
        const flagTag = r.prev === WAVING_BLACK_FLAG && r.kinds.size === 1 && r.kinds.has("tag")
        if (legitSingle || flagTag) return

        let preview: string | null = null
        let encrypted = false
        let file = false
        const bytes = collectBytes(r.chars)
        if (bytes.length > 0) {
            encrypted = looksEncrypted(bytes)
            file = !encrypted && unpackFile(bytes) !== null
            if (!encrypted && !file) preview = new TextDecoder().decode(bytes)
        }
        segments.push({
            start: r.start,
            end,
            count: r.cps.length,
            kinds: Array.from(r.kinds),
            preview,
            encrypted,
            file,
        })
    }

    for (const ch of text) {
        const cp = ch.codePointAt(0)!
        const kind = classify(cp)
        if (kind) {
            if (!run) run = { start: offset, cps: [], kinds: new Set(), chars: "", prev: prevCp }
            run.cps.push(cp)
            run.kinds.add(kind)
            run.chars += ch
        } else {
            flush(offset)
        }
        offset += ch.length
        prevCp = cp
    }
    flush(offset)

    return {
        segments,
        hiddenCount: segments.reduce((n, s) => n + s.count, 0),
        combined: segments.length > 1 ? decodeCombined(text) : { type: "none" },
    }
}
