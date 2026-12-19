// Password protection: PBKDF2(SHA-256) -> AES-GCM.
// Layout: [VERSION(1) | salt(16) | iv(12) | ciphertext+tag]
const VERSION = 1
const SALT_LEN = 16
const IV_LEN = 12
const PBKDF2_ITERATIONS = 200_000
export const MIN_ENCRYPTED_LEN = 1 + SALT_LEN + IV_LEN + 16

// Copy into a fresh ArrayBuffer-backed array so it is a valid BufferSource.
function buf(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
    return new Uint8Array(bytes)
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
    const material = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveKey"],
    )
    return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt: buf(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
        material,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"],
    )
}

export async function encryptBytes(data: Uint8Array, password: string): Promise<Uint8Array> {
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LEN))
    const iv = crypto.getRandomValues(new Uint8Array(IV_LEN))
    const key = await deriveKey(password, salt)
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, buf(data)))

    const out = new Uint8Array(1 + SALT_LEN + IV_LEN + ct.length)
    out[0] = VERSION
    out.set(salt, 1)
    out.set(iv, 1 + SALT_LEN)
    out.set(ct, 1 + SALT_LEN + IV_LEN)
    return out
}

export async function decryptBytes(data: Uint8Array, password: string): Promise<Uint8Array> {
    if (data.length < MIN_ENCRYPTED_LEN || data[0] !== VERSION) {
        throw new Error("Not an encrypted message")
    }
    const salt = data.slice(1, 1 + SALT_LEN)
    const iv = data.slice(1 + SALT_LEN, 1 + SALT_LEN + IV_LEN)
    const ct = data.slice(1 + SALT_LEN + IV_LEN)
    const key = await deriveKey(password, salt)
    try {
        return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: buf(iv) }, key, buf(ct)))
    } catch {
        throw new Error("Wrong password or corrupted message")
    }
}

/** Cheap check for "this looks like one of our encrypted messages" before trying to decrypt. */
export function looksEncrypted(bytes: Uint8Array): boolean {
    return bytes.length >= MIN_ENCRYPTED_LEN && bytes[0] === VERSION
}
