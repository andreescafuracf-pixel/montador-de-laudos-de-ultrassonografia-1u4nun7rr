import * as pdfjsLib from 'pdfjs-dist'
import PdfWorkerConstructor from 'pdfjs-dist/build/pdf.worker.min.mjs?worker'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ExtractedDocxContent, extractPatientDataFromText } from './docxProcessor'

const PDFJS_VERSION = pdfjsLib.version || '4.10.38'
const CDN_WORKER_FALLBACK_URL = `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`

/**
 * Configure worker URL safely for both local dev and production builds.
 * Sets workerSrc to a reliable worker script (bundled asset or CDN mirror).
 */
function configurePdfWorker(): void {
  if (typeof window === 'undefined' || !pdfjsLib.GlobalWorkerOptions) {
    return
  }

  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    try {
      let resolvedUrl = pdfWorkerUrl
      if (
        typeof resolvedUrl === 'string' &&
        !resolvedUrl.startsWith('http://') &&
        !resolvedUrl.startsWith('https://') &&
        !resolvedUrl.startsWith('data:') &&
        !resolvedUrl.startsWith('blob:')
      ) {
        resolvedUrl = new URL(pdfWorkerUrl, window.location.href).toString()
      }
      pdfjsLib.GlobalWorkerOptions.workerSrc = resolvedUrl || CDN_WORKER_FALLBACK_URL
      console.info(
        '[pdfProcessor] PDF.js workerSrc configurado para:',
        pdfjsLib.GlobalWorkerOptions.workerSrc,
      )
    } catch {
      pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_WORKER_FALLBACK_URL
      console.info(
        '[pdfProcessor] PDF.js workerSrc configurado com fallback CDN:',
        CDN_WORKER_FALLBACK_URL,
      )
    }
  }
}

// Initial setup
configurePdfWorker()

interface TextItemWithLayout {
  str: string
  x: number
  y: number
  height: number
  hasEOL?: boolean
}

/**
 * Creates and loads a PDF document with progressive fallbacks:
 * 1. Primary: configured worker (workerPort or local workerSrc)
 * 2. Fallback: CDN workerSrc
 * 3. Fallback: fake worker / in-main-thread execution
 */
async function loadPdfDocumentWithFallbacks(
  uint8Array: Uint8Array,
): Promise<pdfjsLib.PDFDocumentProxy> {
  configurePdfWorker()

  // Attempt 1: primary configuration using workerPort with Vite ?worker constructor
  try {
    if (typeof Worker !== 'undefined' && typeof PdfWorkerConstructor === 'function') {
      try {
        const dedicatedWorker = new PdfWorkerConstructor()
        const taskDedicated = pdfjsLib.getDocument({
          data: uint8Array.slice(),
          worker: new pdfjsLib.PDFWorker({ port: dedicatedWorker as any }),
          useSystemFonts: true,
          isEvalSupported: false,
        })
        return await taskDedicated.promise
      } catch (errWorkerCons) {
        console.warn(
          '[pdfProcessor] Tentativa com worker dedicado falhou, tentando workerSrc:',
          errWorkerCons,
        )
      }
    }

    const task = pdfjsLib.getDocument({
      data: uint8Array.slice(),
      useSystemFonts: true,
      isEvalSupported: false,
    })
    return await task.promise
  } catch (errFirst: any) {
    console.warn(
      '[pdfProcessor] Falha na 1ª tentativa de carregar PDF:',
      errFirst?.message || errFirst,
    )

    // Attempt 2: Reset worker and try CDN worker
    try {
      if (pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerPort = null as any
        pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_WORKER_FALLBACK_URL
      }
      console.info(
        '[pdfProcessor] Tentando 2ª tentativa com CDN workerSrc:',
        CDN_WORKER_FALLBACK_URL,
      )

      const taskCdn = pdfjsLib.getDocument({
        data: uint8Array.slice(),
        useSystemFonts: true,
        isEvalSupported: false,
      })
      return await taskCdn.promise
    } catch (errSecond: any) {
      console.warn('[pdfProcessor] Falha na 2ª tentativa com CDN:', errSecond?.message || errSecond)

      // Attempt 3: In-main-thread fake worker
      try {
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerPort = null as any
          pdfjsLib.GlobalWorkerOptions.workerSrc = ''
        }
        const taskFallback = pdfjsLib.getDocument({
          data: uint8Array.slice(),
          useSystemFonts: true,
          isEvalSupported: false,
          disableAutoFetch: true,
          disableStream: true,
        })
        return await taskFallback.promise
      } catch (errFinal: any) {
        console.error('[pdfProcessor] Todas as estratégias para abrir o PDF falharam:', errFinal)
        throw new Error(
          errFinal?.message ||
            'Não foi possível inicializar o leitor de PDF no navegador. Verifique o arquivo e tente novamente.',
        )
      }
    }
  }
}

/**
 * Extracts text and paragraphs from a PDF file using pdfjs-dist.
 * Converts into the unified ExtractedDocxContent structure so that
 * all downstream steps (preview, editing, Word generation) work identically.
 */
export async function parsePdfFile(file: File): Promise<ExtractedDocxContent> {
  const arrayBuffer = await file.arrayBuffer()
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('O arquivo PDF selecionado está vazio (0 bytes).')
  }

  const pdf = await loadPdfDocumentWithFallbacks(new Uint8Array(arrayBuffer))
  const numPages = pdf.numPages
  const allParagraphs: string[] = []
  const pageSectionsHtml: string[] = []

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const textContent = await page.getTextContent()

    // Group items into lines by Y position (within a small tolerance)
    const items: TextItemWithLayout[] = []
    for (const item of textContent.items) {
      if ('str' in item && typeof item.str === 'string') {
        const str = item.str
        if (!str && !('hasEOL' in item && item.hasEOL)) continue
        // transform is [scaleX, skewY, skewX, scaleY, transX, transY]
        const tx = (item as any).transform || [1, 0, 0, 1, 0, 0]
        const x = tx[4] || 0
        const y = tx[5] || 0
        const height = (item as any).height || Math.abs(tx[3]) || 12
        items.push({
          str,
          x,
          y,
          height,
          hasEOL: (item as any).hasEOL,
        })
      }
    }

    // Sort items by Y descending (top to bottom), then by X ascending (left to right)
    items.sort((a, b) => {
      const yDiff = b.y - a.y
      if (Math.abs(yDiff) > 4) {
        return yDiff
      }
      return a.x - b.x
    })

    // Group items into lines
    const lines: string[] = []
    let currentLine: string[] = []
    let currentY: number | null = null

    for (const item of items) {
      if (currentY === null) {
        currentY = item.y
        currentLine.push(item.str)
      } else if (Math.abs(item.y - currentY) > 4) {
        // New line
        const lineText = currentLine.join(' ').replace(/\s+/g, ' ').trim()
        if (lineText) lines.push(lineText)
        currentLine = [item.str]
        currentY = item.y
      } else {
        currentLine.push(item.str)
      }
    }

    if (currentLine.length > 0) {
      const lineText = currentLine.join(' ').replace(/\s+/g, ' ').trim()
      if (lineText) lines.push(lineText)
    }

    // Merge lines into logical paragraphs
    // Lines that look like section titles or are short stay separate; regular sentences can be merged
    for (const line of lines) {
      if (!line) continue
      allParagraphs.push(line)
    }

    // HTML representation for preview
    const pageHtml = lines
      .map((l) => {
        const isHeading =
          /^(indica[çc][ãa]o|biometria|estudo|conclus[ãa]o|relat[óo]rio|exame|diagn[óo]stico|laudo|paciente|m[ée]dico)/i.test(
            l,
          ) ||
          (l === l.toUpperCase() && l.length > 5 && l.length < 50)
        if (isHeading) {
          return `<p class="my-2 font-bold text-gray-900 text-xs sm:text-sm">${escapeHtml(l)}</p>`
        }
        return `<p class="my-1 text-gray-700 leading-relaxed text-xs">${escapeHtml(l)}</p>`
      })
      .join('')

    if (numPages > 1) {
      pageSectionsHtml.push(
        `<div class="mb-4 pb-2 border-b border-gray-100"><span class="text-[10px] font-bold text-[#0D7C9E] uppercase tracking-wider block mb-1">Página PDF ${pageNum} de ${numPages}</span>${pageHtml}</div>`,
      )
    } else {
      pageSectionsHtml.push(pageHtml)
    }
  }

  const rawText = allParagraphs.join('\n')
  const patientData = extractPatientDataFromText(rawText)

  return {
    rawText,
    htmlContent: pageSectionsHtml.join(''),
    paragraphs: allParagraphs,
    tables: [],
    patientData,
    originalFileName: file.name,
    // Note: originalFileArrayBuffer is left undefined so docxGenerator knows to create a clean DOCX base
    hasHeader: false,
    hasFooter: false,
  }
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}
