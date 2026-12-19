import { collectBytes, fromVariationSelector } from "./encoding"

export type PlatformId = "none" | "x" | "mastodon" | "discord" | "slack"

// Post length limits. The way each service counts characters is approximate.
export const PLATFORMS: { id: PlatformId; limit: number | null }[] = [
    { id: "none", limit: null },
    { id: "x", limit: 280 },
    { id: "mastodon", limit: 500 },
    { id: "discord", limit: 2000 },
    { id: "slack", limit: 40000 },
]

// X counts most characters as 1 and everything outside these ranges as 2.
function xWeight(cp: number): number {
    const light =
        cp <= 4351 || (cp >= 8192 && cp <= 8205) || (cp >= 8208 && cp <= 8223) || (cp >= 8242 && cp <= 8247)
    return light ? 1 : 2
}

function isHidden(cp: number): boolean {
    return fromVariationSelector(cp) !== null || cp === 0x200b || cp === 0x200c
}

export interface Capacity {
    /** hidden characters in total / in UTF-16 units */
    hiddenCount: number
    hiddenUnits: number
    /** bytes of data they carry */
    bytes: number
    /** the largest run of hidden characters sitting on a single visible character */
    maxRun: number
    maxRunUnits: number
    /** length as the platform counts it */
    length: number
}

export function measure(text: string, platform: PlatformId): Capacity {
    let hiddenCount = 0
    let hiddenUnits = 0
    let maxRun = 0
    let maxRunUnits = 0
    let run = 0
    let runUnits = 0
    let length = 0

    for (const ch of text) {
        const cp = ch.codePointAt(0)!
        length += platform === "x" ? xWeight(cp) : 1
        if (isHidden(cp)) {
            hiddenCount++
            hiddenUnits += ch.length
            run++
            runUnits += ch.length
            maxRun = Math.max(maxRun, run)
            maxRunUnits = Math.max(maxRunUnits, runUnits)
        } else {
            run = 0
            runUnits = 0
        }
    }
    return { hiddenCount, hiddenUnits, bytes: collectBytes(text).length, maxRun, maxRunUnits, length }
}
