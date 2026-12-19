// Payload envelope. Plain text is stored as raw UTF-8 (backwards compatible).
// Files are stored as: FILE_MAGIC | nameLen(1) | name(utf-8) | data
const FILE_MAGIC = [0x00, 0x46, 0x49, 0x4c, 0x45] // NUL "FILE"

// Each byte costs one (or two, for VS17+) UTF-16 chars, so keep files small.
export const MAX_FILE_BYTES = 32 * 1024

export interface PackedFile {
    name: string
    data: Uint8Array
}

export function packFile(name: string, data: Uint8Array): Uint8Array {
    let nameBytes = new TextEncoder().encode(name)
    if (nameBytes.length > 255) nameBytes = nameBytes.slice(0, 255)
    const out = new Uint8Array(FILE_MAGIC.length + 1 + nameBytes.length + data.length)
    out.set(FILE_MAGIC, 0)
    out[FILE_MAGIC.length] = nameBytes.length
    out.set(nameBytes, FILE_MAGIC.length + 1)
    out.set(data, FILE_MAGIC.length + 1 + nameBytes.length)
    return out
}

export function unpackFile(bytes: Uint8Array): PackedFile | null {
    if (bytes.length < FILE_MAGIC.length + 1) return null
    if (!FILE_MAGIC.every((b, i) => bytes[i] === b)) return null
    const nameLen = bytes[FILE_MAGIC.length]
    const start = FILE_MAGIC.length + 1
    if (bytes.length < start + nameLen) return null
    const name = new TextDecoder().decode(bytes.slice(start, start + nameLen))
    return { name, data: bytes.slice(start + nameLen) }
}
