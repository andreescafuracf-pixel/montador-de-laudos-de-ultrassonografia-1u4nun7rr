// Utility for parsing and manipulating docx and zip files directly in the browser
// using standard browser APIs (JSZip / XML parsing / canvas / standard encoders)

/**
 * Interface representing extracted report content from .docx
 */
export interface PdfRenderedPage {
  pageNumber: number
  dataUrl: string
  width: number
  height: number
  aspectRatio: number
}

export interface ExtractedDocxContent {
  rawText: string
  htmlContent: string
  paragraphs: string[]
  tables: Array<string[][]>
  patientData: ExtractedPatientData
  originalFileName: string
  originalFileArrayBuffer?: ArrayBuffer
  hasHeader: boolean
  hasFooter: boolean
  isPdfSource?: boolean
  pdfPages?: PdfRenderedPage[]
  margins?: {
    top: number
    bottom: number
    left: number
    right: number
  }
}

export interface ExtractedPatientData {
  patientName: string
  examDate: string
  examType: string
  doctorName: string
  crm: string
  gestationalAge: string
  indication?: string
  clinicalNotes?: string
}

/**
 * Simple ZIP reader in pure JS using DecompressionStream / typed arrays or JSZip standard logic
 * Word .docx is a standard ZIP archive containing 'word/document.xml', 'word/header1.xml', etc.
 */
import JSZip from 'jszip'

export async function parseDocxFile(file: File): Promise<ExtractedDocxContent> {
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)

  // Read document.xml
  const docXmlFile = zip.file('word/document.xml')
  if (!docXmlFile) {
    throw new Error('O arquivo selecionado não é um documento Word (.docx) válido.')
  }

  const docXmlStr = await docXmlFile.async('string')
  const parser = new DOMParser()
  const xmlDoc = parser.parseFromString(docXmlStr, 'text/xml')

  // Check headers / footers presence in zip
  let hasHeader = false
  let hasFooter = false
  zip.forEach((relativePath) => {
    if (relativePath.startsWith('word/header')) hasHeader = true
    if (relativePath.startsWith('word/footer')) hasFooter = true
  })

  // Extract paragraphs and tables
  const paragraphs: string[] = []
  const tables: Array<string[][]> = []
  const htmlParts: string[] = []

  // Parse body elements
  const body = xmlDoc.getElementsByTagName('w:body')[0] || xmlDoc.documentElement
  const childNodes = Array.from(body.childNodes)

  for (const node of childNodes) {
    if (node.nodeType !== 1) continue
    const elem = node as Element
    const nodeName = elem.nodeName.toLowerCase()

    if (nodeName === 'w:p') {
      const pText = extractTextFromXmlNode(elem)
      if (pText.trim()) {
        paragraphs.push(pText.trim())
      }

      // Check formatting (bold, center, etc.)
      const isBold = elem.querySelector('w\\:b, b') !== null
      const isCenter = elem.querySelector('w\\:jc[w\\:val="center"], jc[val="center"]') !== null
      const isRight = elem.querySelector('w\\:jc[w\\:val="right"], jc[val="right"]') !== null

      let alignClass = 'text-left'
      if (isCenter) alignClass = 'text-center'
      if (isRight) alignClass = 'text-right'

      if (pText.trim()) {
        htmlParts.push(
          `<p class="my-1.5 ${alignClass} ${isBold ? 'font-bold text-gray-900' : 'text-gray-800 leading-relaxed'}">${escapeHtml(pText)}</p>`,
        )
      } else {
        htmlParts.push(`<div class="h-2"></div>`)
      }
    } else if (nodeName === 'w:tbl') {
      const tableRows: string[][] = []
      const trs = elem.getElementsByTagName('w:tr')
      let tableHtml =
        '<div class="my-3 overflow-x-auto"><table class="min-w-full border-collapse border border-gray-300 text-sm">'

      for (let i = 0; i < trs.length; i++) {
        const tr = trs[i]
        const rowData: string[] = []
        const tcs = tr.getElementsByTagName('w:tc')
        tableHtml += '<tr class="border-b border-gray-200">'

        for (let j = 0; j < tcs.length; j++) {
          const tc = tcs[j]
          const cellText = extractTextFromXmlNode(tc)
          rowData.push(cellText)
          const isHeader = i === 0
          tableHtml += `<td class="p-2 border border-gray-300 ${isHeader ? 'bg-gray-100 font-semibold' : ''}">${escapeHtml(cellText)}</td>`
        }
        tableRows.push(rowData)
        tableHtml += '</tr>'
      }

      tableHtml += '</table></div>'
      tables.push(tableRows)
      htmlParts.push(tableHtml)
    }
  }

  const rawText = paragraphs.join('\n')
  const patientData = extractPatientDataFromText(rawText)

  return {
    rawText,
    htmlContent: htmlParts.join(''),
    paragraphs,
    tables,
    patientData,
    originalFileName: file.name,
    originalFileArrayBuffer: arrayBuffer,
    hasHeader,
    hasFooter,
  }
}

function extractTextFromXmlNode(node: Node): string {
  let text = ''
  const walker = document.createTreeWalker(node, NodeFilter.SHOW_ELEMENT, null)
  let current = walker.currentNode as Element

  while (current) {
    if (current.nodeName.toLowerCase() === 'w:t' || current.nodeName.toLowerCase() === 't') {
      text += current.textContent || ''
    } else if (current.nodeName.toLowerCase() === 'w:tab') {
      text += '\t'
    } else if (current.nodeName.toLowerCase() === 'w:br') {
      text += '\n'
    }
    current = walker.nextNode() as Element
  }
  return text
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

export function extractPatientDataFromText(text: string): ExtractedPatientData {
  const result: ExtractedPatientData = {
    patientName: '',
    examDate: '',
    examType: '',
    doctorName: '',
    crm: '',
    gestationalAge: '',
  }

  const lines = text.split('\n')

  for (const line of lines) {
    // Paciente
    const patientMatch = line.match(
      /(?:paciente|nome(?:\s+do\s+paciente)?|cliente)\s*[:：-]\s*([^\n\r,;]+)/i,
    )
    if (patientMatch && !result.patientName) {
      result.patientName = cleanExtractedValue(patientMatch[1])
    }

    // Data
    const dateMatch = line.match(
      /(?:data(?:\s+do\s+exame)?|realizado\s+em)\s*[:：-]\s*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4})/i,
    )
    if (dateMatch && !result.examDate) {
      result.examDate = dateMatch[1].trim()
    }

    // Exame / Tipo
    const examMatch = line.match(
      /(?:exame|tipo\s+de\s+exame|procedimento|ultrassonografia|ecografia)\s*[:：-]?\s*([^\n\r,;]+)/i,
    )
    if (examMatch && !result.examType) {
      let exam = cleanExtractedValue(examMatch[1])
      if (
        !exam.toLowerCase().includes('ultrassonografia') &&
        !exam.toLowerCase().includes('ecografia')
      ) {
        exam = 'ULTRASSONOGRAFIA ' + exam
      }
      result.examType = exam
    }

    // Médico
    const doctorMatch = line.match(
      /(?:dr[a]?\.?|m[ée]dico(?:\s+respons[áa]vel)?|solicitante|examinador)\s*[:：-]?\s*([^\n\r,;]+)/i,
    )
    if (doctorMatch && !result.doctorName) {
      let doc = cleanExtractedValue(doctorMatch[1])
      if (!doc.toLowerCase().startsWith('dr')) {
        doc = 'Dr(a). ' + doc
      }
      result.doctorName = doc
    }

    // CRM
    const crmMatch = line.match(
      /CRM\s*(?:[/-]?\s*[A-Z]{2})?\s*[:：-]?\s*([0-9.\-\s]+(?:\/[A-Z]{2})?)/i,
    )
    if (crmMatch && !result.crm) {
      result.crm = crmMatch[0].trim()
    }

    // Idade Gestacional (IG)
    const igMatch = line.match(
      /(?:idade\s+gestacional|i\.?g\.?|dpp)\s*[:：-]\s*([0-9]{1,2}\s*(?:sem|semanas|s)?(?:\s*e\s*[0-9]{1,2}\s*(?:dias|d)?)?)/i,
    )
    if (igMatch && !result.gestationalAge) {
      result.gestationalAge = igMatch[1].trim()
    }
  }

  // Fallbacks if not detected by prefixes
  if (!result.patientName) {
    // Look for lines in uppercase that look like a person name
    for (const line of lines) {
      const trimmed = line.trim()
      if (
        /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ\s]{10,60}$/.test(trimmed) &&
        !trimmed.includes('ULTRASSONOGRAFIA') &&
        !trimmed.includes('LAUDO') &&
        !trimmed.includes('CLINICA')
      ) {
        result.patientName = trimmed
        break
      }
    }
  }

  if (!result.examType) {
    result.examType = 'ULTRASSONOGRAFIA OBSTÉTRICA'
  }

  if (!result.examDate) {
    const today = new Date()
    const day = String(today.getDate()).padStart(2, '0')
    const month = String(today.getMonth() + 1).padStart(2, '0')
    const year = today.getFullYear()
    result.examDate = `${day}/${month}/${year}`
  }

  return result
}

function cleanExtractedValue(val: string): string {
  return val
    .replace(/^[:：\-\s]+/, '')
    .replace(/[;|.\s]+$/, '')
    .trim()
}
