import jsQR from 'jsqr'

// jsQR fallback: decode one frame of pixels. Returns the QR text or null.
export function decodeQrImageData(imageData) {
  return jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'dontInvert' })?.data ?? null
}

// Native BarcodeDetector when the browser supports QR codes, else null so the
// caller falls back to jsQR.
export async function createBarcodeDetector() {
  try {
    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) return null
    const formats = await window.BarcodeDetector.getSupportedFormats()
    if (!formats.includes('qr_code')) return null
    return new window.BarcodeDetector({ formats: ['qr_code'] })
  } catch {
    return null
  }
}
