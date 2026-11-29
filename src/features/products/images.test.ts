import { afterEach, describe, expect, it, vi } from 'vitest'
import { optimizeProductImage } from './images'

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

describe('optimizeProductImage', () => {
  it('converts a source image to WebP and caps its longest side at 800 pixels', async () => {
    const close = vi.fn()
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 3200, height: 1800, close })))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: vi.fn() } as unknown as CanvasRenderingContext2D)
    let dimensions = { width: 0, height: 0 }
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (this: HTMLCanvasElement, callback: BlobCallback) {
      dimensions = { width: this.width, height: this.height }
      callback(new Blob(['compressed'], { type: 'image/webp' }))
    })

    const original = new File([new Uint8Array([1, 2, 3])], 'photo.png', { type: 'image/png' })
    const optimized = await optimizeProductImage(original)

    expect(optimized.type).toBe('image/webp')
    expect(optimized.name).toBe('produto.webp')
    expect(optimized.size).toBeLessThanOrEqual(153_600)
    expect(dimensions).toEqual({ width: 800, height: 450 })
    expect(close).toHaveBeenCalledOnce()
  })

  it('rejects unsupported formats and source files over the input limit', async () => {
    const unsupported = new File(['svg'], 'image.svg', { type: 'image/svg+xml' })
    await expect(optimizeProductImage(unsupported)).rejects.toThrow('JPG, PNG ou WebP')

    const oversized = new File([new Uint8Array(12 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })
    await expect(optimizeProductImage(oversized)).rejects.toThrow('12 MB')
  })
})
