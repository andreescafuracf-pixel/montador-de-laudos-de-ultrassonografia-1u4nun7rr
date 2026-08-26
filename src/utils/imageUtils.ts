export interface ExamImage {
  id: string
  file: File
  name: string
  url: string // Object URL for display
  dataUrl?: string // Base64 data URL for document generation
  rotation: number // 0, 90, 180, 270
  isBiometry: boolean
  suggestedBiometry: boolean
  width?: number
  height?: number
  sizeBytes: number
}

/**
 * Regex terms indicating biometry fetal images
 */
const BIOMETRY_KEYWORDS = [
  'dbp',
  'cc',
  'ca',
  'cf',
  'biometria',
  'biometric',
  'medida',
  'medidas',
  'fetal',
  'bebe',
  'bebê',
  'crescimento',
  'peso',
  'tabela',
  'grafico',
  'curva',
  'percentil',
  'hadlock',
  'ig',
  'dum',
]

/**
 * Check if image filename or metadata suggests a biometry image
 */
export function isSuggestedBiometry(filename: string): boolean {
  const normalized = filename.toLowerCase().replace(/[^a-z0-9]/g, ' ')
  const words = normalized.split(/\s+/)
  return BIOMETRY_KEYWORDS.some((kw) => words.includes(kw) || normalized.includes(kw))
}

/**
 * Read image file into display URL and detect dimensions
 */
export async function processImageFile(file: File): Promise<ExamImage> {
  const id = `img-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
  const objectUrl = URL.createObjectURL(file)
  const isBiometrySuggested = isSuggestedBiometry(file.name)

  // Detect natural dimensions
  const dims = await getImageDimensions(objectUrl)

  return {
    id,
    file,
    name: file.name,
    url: objectUrl,
    rotation: 0,
    isBiometry: false,
    suggestedBiometry: isBiometrySuggested,
    width: dims.width,
    height: dims.height,
    sizeBytes: file.size,
  }
}

function getImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new window.Image()
    img.onload = () => {
      resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 })
    }
    img.onerror = () => {
      resolve({ width: 800, height: 600 })
    }
    img.src = url
  })
}

/**
 * Create a rotated/cropped canvas and return as data URL or ArrayBuffer for Word/PDF
 */
export async function getRotatedImageDataUrl(
  image: ExamImage,
  targetWidth?: number,
  targetHeight?: number,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        return resolve(image.url)
      }

      const rot = ((image.rotation % 360) + 360) % 360
      const is90or270 = rot === 90 || rot === 270

      const origW = img.naturalWidth || 800
      const origH = img.naturalHeight || 600

      const srcW = is90or270 ? origH : origW
      const srcH = is90or270 ? origW : origH

      canvas.width = targetWidth || srcW
      canvas.height = targetHeight || srcH

      ctx.save()
      ctx.translate(canvas.width / 2, canvas.height / 2)
      ctx.rotate((rot * Math.PI) / 180)

      const drawW = is90or270 ? canvas.height : canvas.width
      const drawH = is90or270 ? canvas.width : canvas.height

      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH)
      ctx.restore()

      const dataUrl = canvas.toDataURL('image/jpeg', 0.92)
      resolve(dataUrl)
    }
    img.onerror = () => {
      reject(new Error(`Falha ao carregar a imagem ${image.name}`))
    }
    img.src = image.url
  })
}

/**
 * Convert dataURL to Uint8Array/ArrayBuffer for embedding in Docx
 */
export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const parts = dataUrl.split(',')
  const byteString = atob(parts[1])
  const u8arr = new Uint8Array(byteString.length)
  for (let i = 0; i < byteString.length; i++) {
    u8arr[i] = byteString.charCodeAt(i)
  }
  return u8arr
}

/**
 * Sanitize filename for download
 */
export function sanitizeFilename(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .replace(/[^a-zA-Z0-9\s-_]/g, '')
    .trim()
    .replace(/\s+/g, ' ')
}
