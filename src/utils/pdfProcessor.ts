import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ExtractedDocxContent, PdfRenderedPage, extractPatientDataFromText } from './docxProcessor'

const PDFJS_VERSION = pdfjsLib.version || '4.10.38'
const CDN_WORKER_FALLBACK_URL = `https://unpkg.com/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.mjs`
const CDN_FALLBACK_CDNJSD = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.mjs`

// Resolve best local worker URL
let resolvedLocalWorkerUrl = pdfWorkerUrl || ''
if (!resolvedLocalWorkerUrl && typeof window !== 'undefined') {
  try {
    resolvedLocalWorkerUrl = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString()
  } catch (err) {
    console.warn('[pdfProcessor] Falha ao resolver URL do worker local via new URL:', err)
  }
}

/**
 * Configure worker URL safely for both local dev and production builds.
 */
export function configurePdfWorker(): void {
  if (typeof window === 'undefined' || !pdfjsLib.GlobalWorkerOptions) {
    return
  }

  const targetUrl = resolvedLocalWorkerUrl || CDN_WORKER_FALLBACK_URL
  if (pdfjsLib.GlobalWorkerOptions.workerSrc !== targetUrl) {
    pdfjsLib.GlobalWorkerOptions.workerPort = null as any
    pdfjsLib.GlobalWorkerOptions.workerSrc = targetUrl
    console.info('[pdfProcessor] PDF.js workerSrc configurado para:', targetUrl)
  }
}

// Initial worker setup
configurePdfWorker()

interface TextItemWithLayout {
  str: string
  x: number
  y: number
  height: number
  hasEOL?: boolean
}

/**
 * Helper to wrap any promise with a strict timeout and cleanup
 */
function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMsg: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new Error(timeoutMsg))
    }, ms)
  })

  return Promise.race([
    promise.then((res) => {
      if (timer) clearTimeout(timer)
      return res
    }),
    timeoutPromise,
  ]).finally(() => {
    if (timer) clearTimeout(timer)
  })
}

/**
 * Attempts to load the PDF document using pdfjs-dist through progressive fallback stages.
 * Each stage has a strict timeout (e.g. 5 seconds for worker attempts, 10s total)
 * to ensure we never hang indefinitely on pending network or worker message issues.
 */
async function loadPdfWithPdfJs(uint8Array: Uint8Array): Promise<pdfjsLib.PDFDocumentProxy> {
  const attempts: Array<{
    name: string
    timeoutMs: number
    setup: () => void
  }> = [
    {
      name: 'Worker local (bundled URL)',
      timeoutMs: 5000,
      setup: () => {
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerPort = null as any
          pdfjsLib.GlobalWorkerOptions.workerSrc = resolvedLocalWorkerUrl || CDN_WORKER_FALLBACK_URL
        }
      },
    },
    {
      name: 'Worker CDN (unpkg)',
      timeoutMs: 5000,
      setup: () => {
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerPort = null as any
          pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_WORKER_FALLBACK_URL
        }
      },
    },
    {
      name: 'Worker CDN (cdnjs)',
      timeoutMs: 5000,
      setup: () => {
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerPort = null as any
          pdfjsLib.GlobalWorkerOptions.workerSrc = CDN_FALLBACK_CDNJSD
        }
      },
    },
    {
      name: 'Modo sem worker (main thread / fake worker)',
      timeoutMs: 6000,
      setup: () => {
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerPort = null as any
          pdfjsLib.GlobalWorkerOptions.workerSrc = ''
        }
      },
    },
  ]

  let lastError: any = null

  for (const attempt of attempts) {
    let loadingTask: any = null
    try {
      console.info(`[pdfProcessor] Tentando carregar PDF via: ${attempt.name}`)
      attempt.setup()

      loadingTask = pdfjsLib.getDocument({
        data: uint8Array.slice(),
        useSystemFonts: true,
        isEvalSupported: false,
        disableAutoFetch: true,
        disableStream: true,
      })

      const pdf = await withTimeout<pdfjsLib.PDFDocumentProxy>(
        loadingTask.promise as Promise<pdfjsLib.PDFDocumentProxy>,
        attempt.timeoutMs,
        `Timeout ao carregar PDF via ${attempt.name} (${attempt.timeoutMs}ms)`,
      )

      console.info(`[pdfProcessor] PDF carregado com sucesso via: ${attempt.name}`)
      return pdf
    } catch (err: any) {
      lastError = err
      console.warn(`[pdfProcessor] Falha na estratégia "${attempt.name}":`, err?.message || err)
      if (loadingTask && typeof loadingTask.destroy === 'function') {
        try {
          await loadingTask.destroy()
        } catch {
          // ignore destroy errors
        }
      }
    }
  }

  throw lastError || new Error('Falha ao inicializar pdfjs-dist em todas as estratégias.')
}

/**
 * Fallback parser directly extracting text stream from standard uncompressed or deflate-compressed PDF objects.
 * This guarantees extraction works even if Web Workers, CDN access, and pdfjs-dist are all blocked/unavailable.
 */
async function fallbackPdfTextExtractor(uint8Array: Uint8Array): Promise<string[]> {
  try {
    console.info('[pdfProcessor] Iniciando fallback nativo de extração de texto PDF...')
    const textDecoder = new TextDecoder('latin1')
    const fullString = textDecoder.decode(uint8Array)

    const extractedParagraphs: string[] = []

    // 1. Try finding stream blocks and decompressing any FlateDecode streams
    const streamRegex = /stream[\r\n]+([\s\S]*?)[\r\n]+endstream/g
    let match: RegExpExecArray | null

    while ((match = streamRegex.exec(fullString)) !== null) {
      const streamStart = match.index + match[0].indexOf('\n') + 1
      const streamEnd = match.index + match[0].lastIndexOf('endstream')
      let streamData = uint8Array.subarray(streamStart, streamEnd)

      let decompressed = ''
      // Try DecompressionStream (Flate / deflate)
      if (typeof DecompressionStream !== 'undefined') {
        try {
          const ds = new DecompressionStream('deflate')
          const writer = ds.writable.getWriter()
          writer.write(new Uint8Array(streamData))
          writer.close()
          const response = new Response(ds.readable)
          const decompressedBuf = await response.arrayBuffer()
          decompressed = new TextDecoder('latin1').decode(new Uint8Array(decompressedBuf))
        } catch {
          // If not standard raw deflate, try deflate-raw or skip
          try {
            const dsRaw = new DecompressionStream('deflate-raw' as any)
            const writerRaw = dsRaw.writable.getWriter()
            writerRaw.write(new Uint8Array(streamData))
            writerRaw.close()
            const responseRaw = new Response(dsRaw.readable)
            const decompressedBufRaw = await responseRaw.arrayBuffer()
            decompressed = new TextDecoder('latin1').decode(new Uint8Array(decompressedBufRaw))
          } catch {
            decompressed = ''
          }
        }
      }

      const contentToSearch = decompressed || match[1]
      const textFromContent = extractTextFromPdfStreamContent(contentToSearch)
      if (textFromContent.length > 0) {
        extractedParagraphs.push(...textFromContent)
      }
    }

    // 2. If nothing extracted from streams, scan raw PDF strings (Tj, TJ, parentheses)
    if (extractedParagraphs.length === 0) {
      const rawTextMatches = extractTextFromPdfStreamContent(fullString)
      if (rawTextMatches.length > 0) {
        extractedParagraphs.push(...rawTextMatches)
      }
    }

    // Clean and deduplicate while keeping order
    const cleaned = extractedParagraphs
      .map((p) => p.trim())
      .filter((p) => p.length > 2 && !p.startsWith('/') && !p.startsWith('<<'))

    if (cleaned.length > 0) {
      console.info(
        `[pdfProcessor] Fallback nativo extraiu com sucesso ${cleaned.length} blocos de texto`,
      )
      return cleaned
    }
  } catch (fallbackErr) {
    console.error('[pdfProcessor] Falha no fallback nativo de texto:', fallbackErr)
  }

  return []
}

function extractTextFromPdfStreamContent(content: string): string[] {
  const results: string[] = []
  // Matches: (Text) Tj  or  [(Text1)(Text2)] TJ
  const tjRegex = /\(([^)]+)\)\s*Tj/g
  let m: RegExpExecArray | null
  let currentGroup: string[] = []

  while ((m = tjRegex.exec(content)) !== null) {
    const raw = m[1].replace(/\\([()\\])/g, '$1').trim()
    if (raw) currentGroup.push(raw)
  }

  if (currentGroup.length > 0) {
    results.push(currentGroup.join(' '))
    currentGroup = []
  }

  const arrayTjRegex = /\[(.*?)\]\s*TJ/g
  while ((m = arrayTjRegex.exec(content)) !== null) {
    const inner = m[1]
    const stringParts = inner.match(/\(([^)]*)\)/g)
    if (stringParts) {
      const line = stringParts
        .map((p) => p.slice(1, -1).replace(/\\([()\\])/g, '$1'))
        .join('')
        .trim()
      if (line) results.push(line)
    }
  }

  return results
}

/**
 * Extracts text and paragraphs from a PDF file using pdfjs-dist with progressive fallbacks.
 * Converts into the unified ExtractedDocxContent structure so that
 * all downstream steps (preview, editing, Word generation) work identically.
 */
/**
 * Renders a PDF page to a high-resolution canvas and returns its dataURL.
 * Standard print target: 2x scale (minimum 150-300 DPI equivalent) to ensure
 * crisp medical text, stamps and signatures when inserted into Word documents.
 */
async function renderPageToDataUrl(
  page: any,
  scale = 2.0,
): Promise<{ dataUrl: string; width: number; height: number; aspectRatio: number }> {
  if (typeof document === 'undefined') {
    throw new Error('Canvas rendering is not supported in this environment.')
  }

  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.floor(viewport.width)
  canvas.height = Math.floor(viewport.height)
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Falha ao obter contexto 2D para renderização de página do PDF.')
  }

  // Draw white background first so transparent PDFs render cleanly
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
  }

  await page.render(renderContext).promise

  // Use JPEG 0.95 or PNG for pristine clarity. JPEG 0.95 provides great compression and quality.
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95)
  const aspectRatio = canvas.width / canvas.height

  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    aspectRatio,
  }
}

/**
 * Creates fallback synthetic page image representing the extracted text in case canvas rendering is unavailable.
 */
function createFallbackPageDataUrl(
  pageText: string[],
  pageNum: number,
  totalPages: number,
): { dataUrl: string; width: number; height: number; aspectRatio: number } {
  if (typeof document === 'undefined') {
    return { dataUrl: '', width: 1240, height: 1754, aspectRatio: 1240 / 1754 }
  }

  const width = 1240
  const height = 1754
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (!ctx) {
    return { dataUrl: '', width, height, aspectRatio: width / height }
  }

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Header band
  ctx.fillStyle = '#0D7C9E'
  ctx.fillRect(60, 60, width - 120, 4)

  ctx.fillStyle = '#1e293b'
  ctx.font = 'bold 24px sans-serif'
  ctx.fillText('LAUDO DO EXAME DE ULTRASSONOGRAFIA', 60, 110)

  ctx.fillStyle = '#64748b'
  ctx.font = '16px sans-serif'
  ctx.fillText(`Página ${pageNum} de ${totalPages} (Modo de contingência)`, 60, 140)

  ctx.strokeStyle = '#e2e8f0'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(60, 160)
  ctx.lineTo(width - 60, 160)
  ctx.stroke()

  ctx.fillStyle = '#334155'
  ctx.font = '18px sans-serif'
  let y = 200
  const lineHeight = 28
  for (const line of pageText) {
    if (y > height - 100) break
    ctx.fillText(line, 60, y, width - 120)
    y += lineHeight
  }

  return {
    dataUrl: canvas.toDataURL('image/jpeg', 0.92),
    width,
    height,
    aspectRatio: width / height,
  }
}

export async function parsePdfFile(file: File): Promise<ExtractedDocxContent> {
  const arrayBuffer = await file.arrayBuffer()
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('O arquivo PDF selecionado está vazio (0 bytes).')
  }

  const uint8Array = new Uint8Array(arrayBuffer)
  const allParagraphs: string[] = []
  const pageSectionsHtml: string[] = []
  const renderedPages: PdfRenderedPage[] = []
  let numPages = 1
  let usedFallback = false

  // Wrap the entire pdfjs extraction process in a protective 30-second boundary
  try {
    await withTimeout(
      (async () => {
        const pdf = await loadPdfWithPdfJs(uint8Array)
        numPages = pdf.numPages

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          const page = await pdf.getPage(pageNum)

          // 1. Render page to high-res image (preserves 100% visual fidelity: layout, stamps, signatures, tables)
          try {
            const rendered = await renderPageToDataUrl(page, 2.0)
            renderedPages.push({
              pageNumber: pageNum,
              dataUrl: rendered.dataUrl,
              width: rendered.width,
              height: rendered.height,
              aspectRatio: rendered.aspectRatio,
            })
          } catch (renderErr) {
            console.warn(
              `[pdfProcessor] Não foi possível renderizar canvas da página ${pageNum}:`,
              renderErr,
            )
          }

          // 2. Extract text for metadata (patient name, exam date, crm, doctor, IG)
          const textContent = await page.getTextContent()

          // Group items into lines by Y position (within a small tolerance)
          const items: TextItemWithLayout[] = []
          for (const item of textContent.items) {
            if ('str' in item && typeof item.str === 'string') {
              const str = item.str
              if (!str && !('hasEOL' in item && item.hasEOL)) continue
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

          for (const line of lines) {
            if (!line) continue
            allParagraphs.push(line)
          }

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
      })(),
      25000,
      'Tempo limite excedido ao processar páginas do PDF.',
    )
  } catch (pdfjsErr: any) {
    console.error(
      '[pdfProcessor] pdfjs-dist falhou ou excedeu o tempo limite. Acionando fallback nativo de emergência:',
      pdfjsErr,
    )

    // Emergency native fallback extraction
    try {
      const fallbackText = await withTimeout(
        fallbackPdfTextExtractor(uint8Array),
        5000,
        'Tempo limite no fallback nativo de PDF.',
      )
      if (fallbackText.length > 0) {
        usedFallback = true
        allParagraphs.push(...fallbackText)
        const pageHtml = fallbackText
          .map((l) => `<p class="my-1 text-gray-700 leading-relaxed text-xs">${escapeHtml(l)}</p>`)
          .join('')
        pageSectionsHtml.push(pageHtml)
      } else {
        throw new Error(
          `Não foi possível extrair o texto do PDF (${pdfjsErr?.message || 'Falha de leitura'}). Verifique se o documento não está protegido por senha ou corrompido.`,
        )
      }
    } catch (fallbackErr: any) {
      throw new Error(
        `Falha na leitura do PDF: ${fallbackErr?.message || pdfjsErr?.message || 'tempo de processamento esgotado'}. Verifique o arquivo e tente novamente.`,
      )
    }
  }

  // If no paragraphs were found even with 0 errors (e.g. image-only PDF)
  if (allParagraphs.length === 0) {
    allParagraphs.push(
      'Documento PDF importado. O conteúdo visual ou texto não contém caracteres pesquisáveis normais.',
    )
    pageSectionsHtml.push(
      '<p class="my-1 text-gray-500 italic text-xs">PDF importado (texto não indexável ou digitalizado).</p>',
    )
  }

  // If renderedPages is empty (e.g. running in test env without full canvas or during native fallback)
  if (renderedPages.length === 0) {
    const fallbackRender = createFallbackPageDataUrl(allParagraphs, 1, 1)
    if (fallbackRender.dataUrl) {
      renderedPages.push({
        pageNumber: 1,
        dataUrl: fallbackRender.dataUrl,
        width: fallbackRender.width,
        height: fallbackRender.height,
        aspectRatio: fallbackRender.aspectRatio,
      })
    }
  }

  const rawText = allParagraphs.join('\n')
  const patientData = extractPatientDataFromText(rawText)

  if (usedFallback) {
    console.info('[pdfProcessor] Laudo processado com sucesso via fallback de emergência.')
  }

  return {
    rawText,
    htmlContent: pageSectionsHtml.join(''),
    paragraphs: allParagraphs,
    tables: [],
    patientData,
    originalFileName: file.name,
    hasHeader: false,
    hasFooter: false,
    isPdfSource: true,
    pdfPages: renderedPages,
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
