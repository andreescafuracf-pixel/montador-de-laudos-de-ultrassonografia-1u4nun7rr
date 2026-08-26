import { renderAsync } from 'docx-preview'
import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'

/**
 * Options for generating PDF from DOCX blob
 */
export interface GeneratePdfFromDocxOptions {
  onProgress?: (msg: string) => void
}

/**
 * Converts a DOCX Blob into a high-fidelity PDF Blob by:
 * 1. Rendering the DOCX inside an isolated DOM container using docx-preview.
 * 2. Identifying individual rendered pages (.docx-wrapper > section.docx or page elements).
 * 3. Capturing each page at high resolution (scale 2x) with html2canvas.
 * 4. Compiling pages into a standard A4 PDF with jsPDF without margin distortion.
 */
export async function generatePdfFromDocx(
  docxBlob: Blob,
  options?: GeneratePdfFromDocxOptions,
): Promise<Blob> {
  const { onProgress } = options || {}

  // Create isolated container hidden from user view but attached to DOM with real layout dimensions
  const container = document.createElement('div')
  container.id = `docx-pdf-render-${Date.now()}`
  container.style.position = 'fixed'
  container.style.top = '0'
  container.style.left = '-99999px'
  container.style.width = '210mm'
  container.style.minHeight = '297mm'
  container.style.zIndex = '-9999'
  container.style.background = '#ffffff'
  container.style.opacity = '1'
  container.style.pointerEvents = 'none'

  document.body.appendChild(container)

  try {
    onProgress?.('Renderizando modelo Word com alta fidelidade...')

    // Render DOCX into container
    await renderAsync(docxBlob, container, undefined, {
      className: 'docx-preview-root',
      inWrapper: true,
      ignoreWidth: false,
      ignoreHeight: false,
      ignoreFonts: false,
      breakPages: true,
      renderHeaders: true,
      renderFooters: true,
      renderFootnotes: true,
      renderEndnotes: true,
      useBase64URL: true,
    })

    // Give browser time to layout fonts, tables and inline images
    await waitForImagesAndLayout(container)

    onProgress?.('Identificando páginas do documento...')

    // Find rendered page elements or wrapper
    // docx-preview typically creates:
    // .docx-wrapper > section.docx (one per section or page) or .docx-wrapper
    const wrapper = container.querySelector('.docx-wrapper') as HTMLElement | null
    const sections = container.querySelectorAll('.docx-wrapper > section.docx')

    let pageElements: HTMLElement[] = []
    if (sections.length > 0) {
      pageElements = Array.from(sections) as HTMLElement[]
    } else if (wrapper) {
      // Check if wrapper has children or is a single sheet
      const subSheets = wrapper.querySelectorAll('article, section, .docx')
      if (subSheets.length > 0) {
        pageElements = Array.from(subSheets) as HTMLElement[]
      } else {
        pageElements = [wrapper]
      }
    } else {
      pageElements = [container]
    }

    onProgress?.(`Capturando ${pageElements.length} página(s) para o PDF...`)

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    })

    const pdfWidth = 210
    const pdfHeight = 297

    for (let i = 0; i < pageElements.length; i++) {
      const pageEl = pageElements[i]
      onProgress?.(`Processando página ${i + 1} de ${pageElements.length}...`)

      // Ensure clean white background and clear display styling for html2canvas
      const origBg = pageEl.style.backgroundColor
      pageEl.style.backgroundColor = '#ffffff'

      const canvas = await html2canvas(pageEl, {
        scale: 2, // 2x retina clarity for crisp text and ultrasound images
        useCORS: true,
        allowTaint: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: pageEl.scrollWidth || 794, // 210mm in standard 96 DPI
      })

      pageEl.style.backgroundColor = origBg

      const imgData = canvas.toDataURL('image/jpeg', 0.95)

      if (i > 0) {
        pdf.addPage('a4', 'portrait')
      }

      // Fill exactly A4 page dimensions (210mm x 297mm)
      pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST')
    }

    onProgress?.('Finalizando documento PDF...')
    return pdf.output('blob')
  } finally {
    // Always cleanup DOM
    if (container.parentNode) {
      document.body.removeChild(container)
    }
  }
}

/**
 * Helper to ensure all images in the container are fully loaded and rendered
 */
function waitForImagesAndLayout(container: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const images = Array.from(container.querySelectorAll('img'))
    if (images.length === 0) {
      setTimeout(resolve, 300)
      return
    }

    let loadedCount = 0
    const total = images.length
    const checkDone = () => {
      loadedCount++
      if (loadedCount >= total) {
        setTimeout(resolve, 350)
      }
    }

    images.forEach((img) => {
      if (img.complete && img.naturalHeight !== 0) {
        checkDone()
      } else {
        img.addEventListener('load', checkDone, { once: true })
        img.addEventListener('error', checkDone, { once: true })
      }
    })

    // Absolute timeout in case an image hangs
    setTimeout(resolve, 3000)
  })
}
