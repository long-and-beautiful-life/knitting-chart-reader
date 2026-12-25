// Только для тестов: PNG (data URL из импорта «?inline») → пиксели RGBA, как ImageData. 8 бит, без чересстрочности.
// Без node-модулей: atob и DecompressionStream есть и в Node, и в браузере.
import type { Pixels } from './grid.ts'

export async function readPng(dataUrl: string): Promise<Pixels> {
  const bin = atob(dataUrl.slice(dataUrl.indexOf(',') + 1))
  const buf = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  const view = new DataView(buf.buffer)
  let pos = 8
  let width = 0
  let height = 0
  let channels = 0
  const idat: Uint8Array[] = []
  while (pos < buf.length) {
    const len = view.getUint32(pos)
    const type = String.fromCharCode(...buf.subarray(pos + 4, pos + 8))
    const body = buf.subarray(pos + 8, pos + 8 + len)
    if (type === 'IHDR') {
      width = view.getUint32(pos + 8)
      height = view.getUint32(pos + 12)
      if (body[8] !== 8 || body[12] !== 0) throw new Error('only 8-bit non-interlaced PNG')
      channels = ({ 0: 1, 2: 3, 4: 2, 6: 4 } as Record<number, number>)[body[9]] ?? 0
      if (!channels) throw new Error('unsupported PNG colour type')
    } else if (type === 'IDAT') idat.push(body)
    pos += 12 + len
  }
  const raw = new Uint8Array(await new Response(new Blob(idat as BlobPart[]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())
  const stride = width * channels
  const out = new Uint8ClampedArray(width * height * 4)
  let prev = new Uint8Array(stride)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? line[i - channels] : 0
      const b = prev[i]
      const c = i >= channels ? prev[i - channels] : 0
      const p = a + b - c
      const paeth = Math.abs(p - a) <= Math.abs(p - b) && Math.abs(p - a) <= Math.abs(p - c) ? a : Math.abs(p - b) <= Math.abs(p - c) ? b : c
      line[i] = (line[i] + [0, a, b, (a + b) >> 1, paeth][filter]) & 255
    }
    for (let x = 0; x < width; x++) {
      const s = x * channels
      const o = (y * width + x) * 4
      const gray = channels < 3
      out[o] = line[s]
      out[o + 1] = gray ? line[s] : line[s + 1]
      out[o + 2] = gray ? line[s] : line[s + 2]
      out[o + 3] = channels === 4 ? line[s + 3] : channels === 2 ? line[s + 1] : 255
    }
    prev = line
  }
  return { data: out, width, height }
}
