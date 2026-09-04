import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ExtractedDocxContent, extractPatientDataFromText } from './docxProcessor'

/**
 * Configure worker URL safely for both local dev and production builds.
 * Vite resolves ?url as the bundled static asset path or base64 data-url.
 * As a fallback for environments where relative worker URLs may not resolve,
 * we also configure a robust absolute URL resolver and handle fake worker fallback.
 */
function ensureWorkerConfigured() {
  if (typeof window === 'undefined' || !pdfjsLib.GlobalWorkerOptions) {
    return
  }

  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    try {
      // If pdfWorkerUrl is already a full URL or blob/data URL, use it directly.
      // Otherwise convert to an absolute URL based on window.location.href.
      if (
        pdfWorkerUrl.startsWith('http://') ||
        pdfWorkerUrl.startsWith('https://') ||
        pdfWorkerUrl.startsWith('data:') ||
        pdfWorkerUrl.startsWith('blob:')
      ) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
      } else {
        pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
          pdfWorkerUrl,
          window.location.href,
        ).toString()
      }
    } catch {
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
    }
  }
}

// Initial setup
ensureWorkerConfigured()

interface TextItemWithLayout {
  str: string
  x: number
  y: number
  height: number
  hasEOL?: boolean
}

/**
 * Extracts text and paragraphs from a PDF file using pdfjs-dist.
 * Converts into the unified ExtractedDocxContent structure so that
 * all downstream steps (preview, editing, Word generation) work identically.
 */
export async function parsePdfFile(file: File): Promise<ExtractedDocxContent> {
  ensureWorkerConfigured()

  const arrayBuffer = await file.arrayBuffer()
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('O arquivo PDF selecionado está vazio (0 bytes).')
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(arrayBuffer),
    useSystemFonts: true,
    isEvalSupported: false,
  })

  const pdf = await loadingTask.promise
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
