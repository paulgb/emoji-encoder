// Variation selectors block https://unicode.org/charts/nameslist/n_FE00.html
// VS1..=VS16
const VARIATION_SELECTOR_START = 0xfe00;
const VARIATION_SELECTOR_END = 0xfe0f;

// Variation selectors supplement https://unicode.org/charts/nameslist/n_E0100.html
// VS17..=VS256
const VARIATION_SELECTOR_SUPPLEMENT_START = 0xe0100;
const VARIATION_SELECTOR_SUPPLEMENT_END = 0xe01ef;

export function toVariationSelector(byte: number): string | null {
    if (byte >= 0 && byte < 16) {
        return String.fromCodePoint(VARIATION_SELECTOR_START + byte)
    } else if (byte >= 16 && byte < 256) {
        return String.fromCodePoint(VARIATION_SELECTOR_SUPPLEMENT_START + byte - 16)
    } else {
        return null
    }
}

export function fromVariationSelector(codePoint: number): number | null {
    if (codePoint >= VARIATION_SELECTOR_START && codePoint <= VARIATION_SELECTOR_END) {
        return codePoint - VARIATION_SELECTOR_START
    } else if (codePoint >= VARIATION_SELECTOR_SUPPLEMENT_START && codePoint <= VARIATION_SELECTOR_SUPPLEMENT_END) {
        return codePoint - VARIATION_SELECTOR_SUPPLEMENT_START + 16
    } else {
        return null
    }
}

export function encodeBytes(emoji: string, bytes: Uint8Array): string {
    let encoded = emoji

    for (const byte of bytes) {
        encoded += toVariationSelector(byte)
    }

    return encoded
}

export function decodeBytes(text: string): Uint8Array {
    const decoded: number[] = []

    for (const char of Array.from(text)) {
        const byte = fromVariationSelector(char.codePointAt(0)!)

        if (byte === null && decoded.length > 0) {
            break
        } else if (byte === null) {
            continue
        }

        decoded.push(byte)
    }

    return new Uint8Array(decoded)
}

export function encode(emoji: string, text: string): string {
    // convert the string to utf-8 bytes
    return encodeBytes(emoji, new TextEncoder().encode(text))
}

export function decode(text: string): string {
    return new TextDecoder().decode(decodeBytes(text))
}

// Hidden data can be carried by variation selectors ("vs", 1 char per byte) or by
// zero-width characters ("zw", 8 chars per byte, but they survive where selectors are stripped).
export type Method = "vs" | "zw"

const ZW_ZERO = 0x200b // zero width space
const ZW_ONE = 0x200c // zero width non-joiner

function isZeroWidthBit(cp: number): boolean {
    return cp === ZW_ZERO || cp === ZW_ONE
}

export function toZeroWidth(bytes: Uint8Array): string {
    let out = ""
    for (const byte of bytes) {
        for (let bit = 7; bit >= 0; bit--) {
            out += String.fromCodePoint(((byte >> bit) & 1) === 1 ? ZW_ONE : ZW_ZERO)
        }
    }
    return out
}

function collectZeroWidth(text: string): Uint8Array {
    const bits: number[] = []
    for (const char of text) {
        const cp = char.codePointAt(0)!
        if (isZeroWidthBit(cp)) bits.push(cp === ZW_ONE ? 1 : 0)
    }
    const bytes = new Uint8Array(Math.floor(bits.length / 8))
    for (let i = 0; i < bytes.length; i++) {
        for (let b = 0; b < 8; b++) bytes[i] = (bytes[i] << 1) | bits[i * 8 + b]
    }
    return bytes
}

function collectSelectors(text: string): Uint8Array {
    const bytes: number[] = []
    for (const char of text) {
        const byte = fromVariationSelector(char.codePointAt(0)!)
        if (byte !== null) bytes.push(byte)
    }
    return new Uint8Array(bytes)
}

function hiddenChunk(bytes: Uint8Array, method: Method): string {
    return method === "zw" ? toZeroWidth(bytes) : encodeBytes("", bytes)
}

// Distribute: spread the bytes of a hidden message across the characters of a visible text.
function graphemes(text: string): string[] {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
        return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment)
    }
    return Array.from(text)
}

function stripHidden(text: string, method: Method): string {
    return Array.from(text)
        .filter((c) => {
            const cp = c.codePointAt(0)!
            return method === "zw" ? !isZeroWidthBit(cp) : fromVariationSelector(cp) === null
        })
        .join("")
}

/** Emoji (or any text) followed by all the hidden bytes. */
export function encodeHidden(emoji: string, bytes: Uint8Array, method: Method = "vs"): string {
    return emoji + hiddenChunk(bytes, method)
}

/**
 * Appends the bytes as invisible characters after the characters of `cover`, split as evenly
 * as possible. Existing hidden characters of the same kind in `cover` are dropped so they can't
 * be mistaken for data.
 */
export function distributeBytes(cover: string, bytes: Uint8Array, method: Method = "vs"): string {
    const chars = graphemes(stripHidden(cover, method))
    if (chars.length === 0) return hiddenChunk(bytes, method)

    let out = ""
    for (let i = 0; i < chars.length; i++) {
        const from = Math.floor((i * bytes.length) / chars.length)
        const to = Math.floor(((i + 1) * bytes.length) / chars.length)
        out += chars[i] + hiddenChunk(bytes.subarray(from, to), method)
    }
    return out
}

/**
 * Collects every hidden character in the text, wherever it is, and returns the bytes they carry.
 * Both methods are tried; the one that carries more data wins (an emoji's own VS16 is not a message).
 */
export function collectBytes(text: string): Uint8Array {
    const selectors = collectSelectors(text)
    const zeroWidth = collectZeroWidth(text)
    return zeroWidth.length > selectors.length ? zeroWidth : selectors
}

export function distribute(cover: string, secret: string, method: Method = "vs"): string {
    return distributeBytes(cover, new TextEncoder().encode(secret), method)
}
