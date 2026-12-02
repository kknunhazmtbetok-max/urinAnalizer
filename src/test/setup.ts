import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'

/**
 * Polyfill ImageData.
 *
 * jsdom belum mengimplementasikan ImageData, padahal modul capture
 * memakainya untuk menyusun frame rata-rata. Polyfill ini cukup untuk
 * unit test (struktur data, bukan operasi piksel nyata).
 */
if (typeof globalThis.ImageData === 'undefined') {
  class ImageDataPolyfill {
    readonly data: Uint8ClampedArray<ArrayBuffer>
    readonly width: number
    readonly height: number
    readonly colorSpace: PredefinedColorSpace = 'srgb'

    constructor(
      dataOrWidth: Uint8ClampedArray<ArrayBuffer> | number,
      widthOrHeight: number,
      height?: number,
    ) {
      if (typeof dataOrWidth === 'number') {
        this.width = dataOrWidth
        this.height = widthOrHeight
        this.data = new Uint8ClampedArray(this.width * this.height * 4)
      } else {
        this.data = dataOrWidth
        this.width = widthOrHeight
        this.height = height ?? dataOrWidth.length / 4 / widthOrHeight
      }
    }
  }

  globalThis.ImageData = ImageDataPolyfill as unknown as typeof ImageData
}
