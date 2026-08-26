import { jsPDF } from 'jspdf'
import { ExtractedDocxContent } from './docxProcessor'
import { ExamImage, getRotatedImageDataUrl } from './imageUtils'

/**
 * Standard A4 Page in mm:
 * Width: 210mm
 * Height: 297mm
 * Margins: 15mm left/right, 15mm top/bottom
 * Printable width: 180mm
 * Printable height: 267mm
 *
 * Image sizes:
 * - Common: 85mm x 49.4mm (8.50 cm x 4.94 cm)
 * - Biometry: 180mm x 105mm (18.46 cm x 10.74 cm)
 */

export async function generatePdfDocument(
  template: ExtractedDocxContent,
  images: ExamImage[],
): Promise<Blob> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  const pageWidth = 210
  const pageHeight = 297
  const marginX = 15
  const marginY = 15
  const printableWidth = pageWidth - marginX * 2 // 180mm

  // PAGE 1: Medical Report Header & Content
  renderHeader(doc, template, 1)

  let currentY = 42

  // Patient Info Card Header Box
  doc.setFillColor(245, 247, 250)
  doc.setDrawColor(209, 213, 219)
  doc.roundedRect(marginX, currentY, printableWidth, 24, 2, 2, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(13, 124, 158) // #0D7C9E

  doc.text('DADOS DO PACIENTE E DO EXAME', marginX + 4, currentY + 5)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(30, 41, 59)

  const pData = template.patientData
  doc.text(`Paciente: ${pData.patientName || 'Não especificado'}`, marginX + 4, currentY + 11)
  doc.text(`Data: ${pData.examDate || ''}`, marginX + 125, currentY + 11)
  doc.text(`Exame: ${pData.examType || 'Ultrassonografia'}`, marginX + 4, currentY + 17)
  if (pData.gestationalAge) {
    doc.text(`I.G.: ${pData.gestationalAge}`, marginX + 125, currentY + 17)
  }
  doc.text(
    `Médico(a): ${pData.doctorName || ''}  ${pData.crm ? '– ' + pData.crm : ''}`,
    marginX + 4,
    currentY + 22,
  )

  currentY += 30

  // Report Title / Divider
  doc.setDrawColor(13, 124, 158)
  doc.setLineWidth(0.6)
  doc.line(marginX, currentY, marginX + printableWidth, currentY)
  currentY += 6

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.setTextColor(13, 124, 158)
  doc.text('LAUDO DO EXAME', pageWidth / 2, currentY, { align: 'center' })
  currentY += 7

  // Report paragraphs & text
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(26, 26, 46)

  const maxBodyY = pageHeight - marginY - 20

  for (let i = 0; i < template.paragraphs.length; i++) {
    const text = template.paragraphs[i]
    if (!text.trim()) {
      currentY += 2.5
      continue
    }

    const isHeading =
      text.toUpperCase() === text &&
      text.length < 50 &&
      !text.includes(':') &&
      !text.includes('DATA')

    if (isHeading) {
      currentY += 2
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9.5)
      doc.setTextColor(13, 124, 158)
    } else {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(30, 41, 59)
    }

    const lines = doc.splitTextToSize(text, printableWidth)
    const textHeight = lines.length * 4

    if (currentY + textHeight > maxBodyY) {
      renderFooter(doc, 1)
      doc.addPage()
      currentY = marginY + 15
      renderHeader(doc, template, 2)
    }

    doc.text(lines, marginX, currentY)
    currentY += textHeight + 2
  }

  // Doctor Signature area if space permits on page 1
  if (currentY < maxBodyY - 15) {
    currentY = Math.max(currentY + 10, maxBodyY - 18)
    doc.setDrawColor(180, 180, 180)
    doc.setLineWidth(0.3)
    doc.line(pageWidth / 2 - 40, currentY, pageWidth / 2 + 40, currentY)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.5)
    doc.setTextColor(30, 41, 59)
    doc.text(pData.doctorName || 'Médico(a) Responsável', pageWidth / 2, currentY + 4, {
      align: 'center',
    })
    if (pData.crm) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.text(pData.crm, pageWidth / 2, currentY + 8, { align: 'center' })
    }
  }

  renderFooter(doc, 1)

  // PAGES 2+: Exam Images
  if (images.length > 0) {
    let imagePageNumber = 2
    doc.addPage()
    renderHeader(doc, template, imagePageNumber)

    currentY = 32

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(11)
    doc.setTextColor(13, 124, 158)
    doc.text('DOCUMENTAÇÃO FOTOGRÁFICA DO EXAME', pageWidth / 2, currentY, { align: 'center' })
    currentY += 8

    let colIndex = 0 // 0 (left) or 1 (right)
    const colWidth = 85 // 8.5 cm
    const colHeight = 49.4 // 4.94 cm
    const colGap = 10 // 180 - (85*2) = 10mm gap

    for (let i = 0; i < images.length; i++) {
      const img = images[i]
      const isBiometry = img.isBiometry

      if (isBiometry) {
        // If we were mid-row, drop to next row
        if (colIndex === 1) {
          colIndex = 0
          currentY += colHeight + 8
        }

        const bioWidth = 180 // 18 cm
        const bioHeight = 105 // 10.5 cm

        // Check if biometry fits on this page
        if (currentY + bioHeight + 8 > pageHeight - marginY - 12) {
          renderFooter(doc, imagePageNumber)
          doc.addPage()
          imagePageNumber++
          renderHeader(doc, template, imagePageNumber)
          currentY = 32
        }

        // Draw Biometry border/card
        const dataUrl = await getRotatedImageDataUrl(img, 1200, 700)
        doc.addImage(dataUrl, 'JPEG', marginX, currentY, bioWidth, bioHeight, undefined, 'FAST')

        // Gold border for biometry
        doc.setDrawColor(212, 168, 67) // #D4A843
        doc.setLineWidth(0.8)
        doc.roundedRect(marginX, currentY, bioWidth, bioHeight, 1, 1, 'D')

        // Badge
        doc.setFillColor(212, 168, 67)
        doc.rect(marginX, currentY, 32, 5, 'F')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6.5)
        doc.setTextColor(255, 255, 255)
        doc.text('BIOMETRIA FETAL', marginX + 2, currentY + 3.8)

        currentY += bioHeight + 8
        colIndex = 0
      } else {
        // Standard Image (85mm x 49.4mm)
        // Check if new row fits
        if (colIndex === 0 && currentY + colHeight + 6 > pageHeight - marginY - 12) {
          renderFooter(doc, imagePageNumber)
          doc.addPage()
          imagePageNumber++
          renderHeader(doc, template, imagePageNumber)
          currentY = 32
        }

        const posX = marginX + colIndex * (colWidth + colGap)
        const dataUrl = await getRotatedImageDataUrl(img, 800, 465)

        // Draw Image
        doc.addImage(dataUrl, 'JPEG', posX, currentY, colWidth, colHeight, undefined, 'FAST')

        // Border & frame
        doc.setDrawColor(200, 200, 200)
        doc.setLineWidth(0.3)
        doc.roundedRect(posX, currentY, colWidth, colHeight, 0.5, 0.5, 'D')

        // Subtle number index badge
        doc.setFillColor(13, 124, 158)
        doc.rect(posX, currentY, 14, 4, 'F')
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(6)
        doc.setTextColor(255, 255, 255)
        doc.text(`FIG. ${(i + 1).toString().padStart(2, '0')}`, posX + 2, currentY + 3)

        if (colIndex === 0) {
          colIndex = 1
        } else {
          colIndex = 0
          currentY += colHeight + 6
        }
      }
    }

    renderFooter(doc, imagePageNumber)
  }

  // Update total page numbers
  const totalPages = doc.getNumberOfPages()
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(140, 140, 140)
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - marginY + 6, {
      align: 'right',
    })
  }

  return doc.output('blob')
}

function renderHeader(doc: jsPDF, template: ExtractedDocxContent, pageNum: number) {
  const marginX = 15
  const pageWidth = 210

  // Header band
  doc.setFillColor(13, 124, 158)
  doc.rect(marginX, 10, pageWidth - marginX * 2, 1.5, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor(13, 124, 158)
  doc.text('CENTRO DE DIAGNÓSTICO POR IMAGEM', marginX, 18)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(100, 100, 100)
  doc.text('Ultrassonografia Geral e Obstétrica de Alta Resolução', marginX, 22.5)

  doc.setDrawColor(220, 220, 220)
  doc.setLineWidth(0.3)
  doc.line(marginX, 26, pageWidth - marginX, 26)
}

function renderFooter(doc: jsPDF, pageNum: number) {
  const marginX = 15
  const pageHeight = 297
  const pageWidth = 210
  const footerY = pageHeight - 15

  doc.setDrawColor(220, 220, 220)
  doc.setLineWidth(0.3)
  doc.line(marginX, footerY, pageWidth - marginX, footerY)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(7)
  doc.setTextColor(120, 120, 120)
  doc.text(
    'Laudo emitido eletronicamente • Sistema Montador de Laudos de Ultrassonografia',
    marginX,
    footerY + 4,
  )
  doc.text('🔒 Processamento 100% local no navegador • Conforme à LGPD', marginX, footerY + 8)
}
