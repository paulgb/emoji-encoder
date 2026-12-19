import { expect, test, describe } from 'vitest'
import { encode, decode, encodeBytes, decodeBytes, distribute, collectBytes, distributeBytes, encodeHidden } from './encoding'
import { measure } from './capacity'
import { EMOJI_LIST } from './emoji'
import { encryptBytes, decryptBytes } from './crypto'
import { packFile, unpackFile } from './payload'
import { detect, clean } from './detect'

describe('emoji encoder/decoder', () => {
    test('should correctly encode and decode strings', () => {
        const testStrings = [
            'Hello, World!',
            'Testing 123',
            'Special chars: !@#$%^&*()',
            'Unicode: 你好，世界',
            '',  // empty string
            ' ' // space only
        ]

        for (const emoji of EMOJI_LIST) {
            for (const str of testStrings) {
                const encoded = encode(emoji, str)
                const decoded = decode(encoded)

                // Ensure decoding returns the original string
                expect(decoded).toBe(str)

                // Ensure encoded string only contains emojis (optional test)
                // expect(encoded).toMatch(/^[\p{Emoji}]+$/u)
            }
        }
    })
})

describe('password encryption', () => {
    test('round trips through the emoji encoding', async () => {
        const data = new TextEncoder().encode('secret こんにちは')
        const encoded = encodeBytes('😀', await encryptBytes(data, 'pw'))
        const plain = await decryptBytes(decodeBytes(encoded), 'pw')
        expect(new TextDecoder().decode(plain)).toBe('secret こんにちは')
    })

    test('rejects a wrong password', async () => {
        const encrypted = await encryptBytes(new TextEncoder().encode('x'), 'right')
        await expect(decryptBytes(encrypted, 'wrong')).rejects.toThrow()
    })
})

describe('file payload', () => {
    test('round trips name and data', () => {
        const data = new Uint8Array([0, 1, 2, 255])
        const out = unpackFile(packFile('a.bin', data))
        expect(out?.name).toBe('a.bin')
        expect(Array.from(out!.data)).toEqual([0, 1, 2, 255])
    })

    test('plain text is not mistaken for a file', () => {
        expect(unpackFile(new TextEncoder().encode('hello'))).toBeNull()
    })
})

describe('detect', () => {
    test('finds an encoded message', () => {
        const text = 'hi ' + encode('😀', 'secret')
        const result = detect(text)
        expect(result.segments).toHaveLength(1)
        expect(result.segments[0].preview).toBe('secret')
    })

    test('ignores ordinary emoji plumbing', () => {
        expect(detect('❤️ 👨‍👩‍👧 🏴󠁧󠁢󠁥󠁮󠁧󠁿 1️⃣').segments).toHaveLength(0)
    })

    test('clean removes hidden data but keeps normal emoji parts', () => {
        const text = 'a ❤️ b ' + encode('😀', 'secret') + ' c 👨‍👩‍👧'
        const cleaned = clean(text, detect(text).segments)
        expect(cleaned).toBe('a ❤️ b 😀 c 👨‍👩‍👧')
        expect(detect(cleaned).segments).toHaveLength(0)
    })
})

describe('distribute', () => {
    test('spreads the secret over the visible text and keeps it readable', () => {
        const out = distribute('Hello 👨‍👩‍👧!', 'secret こんにちは')
        expect(new TextDecoder().decode(collectBytes(out))).toBe('secret こんにちは')
        expect(out.replace(/[\uFE00-\uFE0F]|[\u{E0100}-\u{E01EF}]/gu, '')).toBe('Hello 👨‍👩‍👧!')
        expect(detect(out).segments.length).toBeGreaterThan(1)
    })

    test('works with an empty cover and drops the cover\'s own selectors', () => {
        expect(new TextDecoder().decode(collectBytes(distribute('', 'hi')))).toBe('hi')
        expect(new TextDecoder().decode(collectBytes(distribute('❤️a', 'hi')))).toBe('hi')
    })

    test('round trips encrypted bytes', async () => {
        const enc = await encryptBytes(new TextEncoder().encode('x'), 'pw')
        const out = (await import('./encoding')).distributeBytes('abc', enc)
        expect(new TextDecoder().decode(await decryptBytes(collectBytes(out), 'pw'))).toBe('x')
    })
})

describe('zero-width method', () => {
    test('normal and distributed messages round trip', () => {
        const normal = encodeHidden('❤️', new TextEncoder().encode('こんにちは'), 'zw')
        expect(new TextDecoder().decode(collectBytes(normal))).toBe('こんにちは')
        const spread = distribute('Hello world', 'secret', 'zw')
        expect(new TextDecoder().decode(collectBytes(spread))).toBe('secret')
        expect(spread.replace(/[\u200b\u200c]/g, '')).toBe('Hello world')
    })
})

describe('file distribute and combined detect', () => {
    test('a file spread over text is detected as one message', () => {
        const packed = packFile('a.txt', new TextEncoder().encode('data'))
        const out = distributeBytes('some visible words', packed)
        const result = detect(out)
        expect(result.segments.length).toBeGreaterThan(1)
        expect(result.combined).toEqual({ type: 'file', name: 'a.txt', size: 4 })
    })

    test('spread text is read back by detect', () => {
        expect(detect(distribute('abcdef', 'hello')).combined).toEqual({ type: 'text', text: 'hello' })
        expect(detect(distribute('abcdef', 'hello', 'zw')).combined).toEqual({ type: 'text', text: 'hello' })
    })
})

describe('capacity', () => {
    test('reports the largest chunk on a single character', () => {
        const c = measure(distribute('ab', 'abcdef'), 'none')
        expect(c.hiddenCount).toBe(6)
        expect(c.maxRun).toBe(3)
        expect(c.bytes).toBe(6)
    })

    test('X counts zero-width characters as 1 and selectors as 2', () => {
        expect(measure(distribute('a', 'z', 'zw'), 'x').length).toBe(1 + 8)
        expect(measure(distribute('a', 'z', 'vs'), 'x').length).toBe(1 + 2)
    })
})
