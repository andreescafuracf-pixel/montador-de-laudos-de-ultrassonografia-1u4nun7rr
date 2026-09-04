import { ExtractedDocxContent, PdfRenderedPage } from './docxProcessor'
import { ExamImage } from './imageUtils'

import JSZip from 'jszip'

/**
 * Creates synthetic high-res 2-page PDF sheet images simulating a real 2-page clinic ultrasound report
 */
function createSyntheticPdfPages(
  patientData: {
    patientName: string
    examDate: string
    examType: string
    doctorName: string
    crm: string
    gestationalAge: string
  },
  paragraphs: string[],
): PdfRenderedPage[] {
  if (typeof document === 'undefined') return []

  // Page 1: Clinical Data & Biometry
  const p1Canvas = document.createElement('canvas')
  p1Canvas.width = 1240
  p1Canvas.height = 1754
  const ctx1 = p1Canvas.getContext('2d')

  if (ctx1) {
    ctx1.fillStyle = '#ffffff'
    ctx1.fillRect(0, 0, 1240, 1754)

    // Clinic Header
    ctx1.fillStyle = '#0D7C9E'
    ctx1.fillRect(60, 60, 1120, 6)

    ctx1.fillStyle = '#0D7C9E'
    ctx1.font = 'bold 30px sans-serif'
    ctx1.fillText('INSTITUTO DE DIAGNÓSTICO POR IMAGEM E MEDICINA FETAL', 60, 110)

    ctx1.fillStyle = '#64748b'
    ctx1.font = '16px sans-serif'
    ctx1.fillText('Av. Médica Especializada, 1500 • Tel: (11) 3456-7890 • São Paulo - SP', 60, 138)

    ctx1.strokeStyle = '#e2e8f0'
    ctx1.lineWidth = 1.5
    ctx1.strokeRect(60, 160, 1120, 140)

    ctx1.fillStyle = '#f8fafc'
    ctx1.fillRect(61, 161, 1118, 32)
    ctx1.fillStyle = '#0D7C9E'
    ctx1.font = 'bold 16px sans-serif'
    ctx1.fillText('DADOS DA PACIENTE E DO EXAME', 80, 183)

    ctx1.fillStyle = '#1e293b'
    ctx1.font = '15px sans-serif'
    ctx1.fillText(`Paciente: ${patientData.patientName}`, 80, 220)
    ctx1.fillText(`Exame: ${patientData.examType}`, 80, 250)
    ctx1.fillText(`Idade Gestacional: ${patientData.gestationalAge}`, 80, 280)

    ctx1.fillText(`Data: ${patientData.examDate}`, 760, 220)
    ctx1.fillText(`Médico: ${patientData.doctorName}`, 760, 250)
    ctx1.fillText(`CRM: ${patientData.crm}`, 760, 280)

    // Body content (Folha 1)
    ctx1.fillStyle = '#0D7C9E'
    ctx1.font = 'bold 22px sans-serif'
    ctx1.fillText('RELATÓRIO DE ULTRASSONOGRAFIA (FOLHA 1 DE 2)', 60, 350)

    ctx1.fillStyle = '#334155'
    ctx1.font = '17px sans-serif'
    let y = 400
    const page1Paras = paragraphs.slice(0, 11)
    for (const p of page1Paras) {
      const isHeader = p.startsWith('INDICAÇÃO') || p.startsWith('BIOMETRIA')
      if (isHeader) {
        ctx1.fillStyle = '#0D7C9E'
        ctx1.font = 'bold 18px sans-serif'
        y += 10
      } else {
        ctx1.fillStyle = '#334155'
        ctx1.font = '17px sans-serif'
      }
      ctx1.fillText(p, 80, y, 1080)
      y += 42
    }

    // Official Stamp simulation
    ctx1.strokeStyle = '#0284c7'
    ctx1.lineWidth = 2
    ctx1.strokeRect(820, 1500, 340, 140)
    ctx1.fillStyle = '#0369a1'
    ctx1.font = 'bold 14px sans-serif'
    ctx1.fillText('DOCUMENTO ASSINADO DIGITALMENTE', 840, 1530)
    ctx1.font = '13px sans-serif'
    ctx1.fillText(`Dr. Alexandre Silveira Ramos`, 840, 1560)
    ctx1.fillText(`CRM/SP 148.920 • RQE 42.110`, 840, 1585)
    ctx1.fillText(`Autenticidade ICP-Brasil garantida`, 840, 1610)

    // Footer
    ctx1.fillStyle = '#94a3b8'
    ctx1.font = '13px sans-serif'
    ctx1.fillText(
      'Folha 1 de 2 • Laudo original emitido pelo sistema de ultrassonografia',
      60,
      1700,
    )
  }

  // Page 2: Doppler & Conclusion
  const p2Canvas = document.createElement('canvas')
  p2Canvas.width = 1240
  p2Canvas.height = 1754
  const ctx2 = p2Canvas.getContext('2d')

  if (ctx2) {
    ctx2.fillStyle = '#ffffff'
    ctx2.fillRect(0, 0, 1240, 1754)

    // Clinic Header Mini
    ctx2.fillStyle = '#0D7C9E'
    ctx2.fillRect(60, 60, 1120, 4)

    ctx2.fillStyle = '#0D7C9E'
    ctx2.font = 'bold 22px sans-serif'
    ctx2.fillText('INSTITUTO DE DIAGNÓSTICO POR IMAGEM - CONTINUAÇÃO (FOLHA 2 DE 2)', 60, 100)

    ctx2.fillStyle = '#64748b'
    ctx2.font = '14px sans-serif'
    ctx2.fillText(`Paciente: ${patientData.patientName} • Data: ${patientData.examDate}`, 60, 130)

    ctx2.strokeStyle = '#e2e8f0'
    ctx2.lineWidth = 1
    ctx2.beginPath()
    ctx2.moveTo(60, 150)
    ctx2.lineTo(1180, 150)
    ctx2.stroke()

    // Body content (Folha 2)
    let y = 200
    const page2Paras = paragraphs.slice(11)
    for (const p of page2Paras) {
      const isHeader = p.startsWith('ESTUDO') || p.startsWith('CONCLUSÃO')
      if (isHeader) {
        ctx2.fillStyle = '#0D7C9E'
        ctx2.font = 'bold 20px sans-serif'
        y += 20
      } else {
        ctx2.fillStyle = '#334155'
        ctx2.font = '17px sans-serif'
      }
      ctx2.fillText(p, 80, y, 1080)
      y += 46
    }

    // Doctor signature line
    ctx2.strokeStyle = '#334155'
    ctx2.lineWidth = 1.5
    ctx2.beginPath()
    ctx2.moveTo(420, 1300)
    ctx2.lineTo(820, 1300)
    ctx2.stroke()

    ctx2.fillStyle = '#1e293b'
    ctx2.font = 'bold 16px sans-serif'
    ctx2.textAlign = 'center'
    ctx2.fillText(patientData.doctorName, 620, 1330)
    ctx2.font = '14px sans-serif'
    ctx2.fillStyle = '#64748b'
    ctx2.fillText(`Especialista em Medicina Fetal • ${patientData.crm}`, 620, 1355)
    ctx2.textAlign = 'left'

    // Footer
    ctx2.fillStyle = '#94a3b8'
    ctx2.font = '13px sans-serif'
    ctx2.fillText('Folha 2 de 2 • Final do Laudo Clínico', 60, 1700)
  }

  return [
    {
      pageNumber: 1,
      dataUrl: p1Canvas.toDataURL('image/jpeg', 0.95),
      width: 1240,
      height: 1754,
      aspectRatio: 1240 / 1754,
    },
    {
      pageNumber: 2,
      dataUrl: p2Canvas.toDataURL('image/jpeg', 0.95),
      width: 1240,
      height: 1754,
      aspectRatio: 1240 / 1754,
    },
  ]
}

export async function createDemoReportAndImages(isPdf = false): Promise<{
  report: ExtractedDocxContent
  images: ExamImage[]
}> {
  const patientData = {
    patientName: 'MARIA KAROLLYNA RODRIGUES DE CARVALHO MARINHO',
    examDate: '15/03/2025',
    examType: 'ULTRASSONOGRAFIA OBSTÉTRICA COM DOPPLER',
    doctorName: 'Dr. Alexandre Silveira Ramos',
    crm: 'CRM/SP 148.920',
    gestationalAge: '24 semanas e 2 dias (pelo DBP/CC)',
  }

  const paragraphs = [
    'INDICAÇÃO CLÍNICA: Avaliação morfológica e biométrica de rotina do 2º trimestre gestacional.',
    'Útero gravídico contendo feto único, em situação longitudinal, apresentação cefálica e dorso à esquerda.',
    'Batimentos cardíacos fetais presentes e rítmicos: 146 bpm.',
    'Movimentação fetal ativa observada durante todo o exame.',
    'Líquido amniótico com volume normal (Índice de Líquido Amniótico = 14,2 cm).',
    'Placenta corporal posterior, grau I de Granum, distante do orifício interno do colo uterino.',
    'BIOMETRIA FETAL:',
    '• Diâmetro Biparietal (DBP): 60,0 mm (compatível com 24s 3d)',
    '• Circunferência Cefálica (CC): 224,0 mm (compatível com 24s 2d)',
    '• Circunferência Abdominal (CA): 198,0 mm (compatível com 24s 1d)',
    '• Comprimento do Fêmur (CF): 43,5 mm (compatível com 24s 2d)',
    '• Peso Fetal Estimado (Hadlock): 685 g (Percentil 52 para a idade gestacional)',
    'ESTUDO DOPPLERVELOCIMÉTRICO:',
    '• Artéria Umbilical: IP = 0,98 (Dentro dos limites normais)',
    '• Artéria Cerebral Média: IP = 1,74 (Sem sinais de centralização fetal)',
    'CONCLUSÃO: Gestação tópica única com feto em crescimento adequado para a idade gestacional de 24 semanas e 2 dias. Dopplerfluxometria materno-fetal normal.',
  ]

  const htmlContent = paragraphs
    .map((p) => {
      const isHeader =
        p.startsWith('INDICAÇÃO') ||
        p.startsWith('BIOMETRIA') ||
        p.startsWith('ESTUDO') ||
        p.startsWith('CONCLUSÃO')
      if (isHeader) {
        return `<p class="my-2 font-bold text-gray-900 text-sm border-b border-gray-100 pb-1">${p}</p>`
      }
      return `<p class="my-1.5 text-gray-700 leading-relaxed text-xs">${p}</p>`
    })
    .join('')

  // Build a synthetic valid DOCX ArrayBuffer if Word mode, or omit it if PDF mode
  const demoDocxArrayBuffer = isPdf
    ? undefined
    : await createDemoDocxArrayBuffer(paragraphs, patientData)

  const pdfPages = isPdf ? createSyntheticPdfPages(patientData, paragraphs) : undefined

  const report: ExtractedDocxContent = {
    rawText: paragraphs.join('\n'),
    htmlContent,
    paragraphs,
    tables: [],
    patientData,
    originalFileName: isPdf
      ? 'Laudo_Obstetrico_2_Folhas.pdf'
      : 'Modelo_Laudo_Obstetrico_Padrao.docx',
    originalFileArrayBuffer: demoDocxArrayBuffer,
    hasHeader: !isPdf,
    hasFooter: !isPdf,
    isPdfSource: isPdf,
    pdfPages,
  }

  // Generate synthetic ultrasound exam images using HTML Canvas (clean SVG ultrasound aesthetic)
  const images: ExamImage[] = []

  const sampleSpecs = [
    {
      name: '1_Perfil_Face_Fetal.jpg',
      title: 'PERFIL FETAL / OSSO NASAL',
      isBio: false,
      suggested: false,
    },
    {
      name: '2_Corte_4_Cavidades_Cardiacas.jpg',
      title: '4 CAVIDADES CARDÍACAS',
      isBio: false,
      suggested: false,
    },
    {
      name: '3_Trato_Saida_VE_VD.jpg',
      title: 'TRATOS DE SAÍDA ARTERIAIS',
      isBio: false,
      suggested: false,
    },
    {
      name: '4_Tabela_Biometria_DBP_CC_CA_CF.jpg',
      title: 'TABELA BIOMETRIA FETAL (DBP / CC / CA / CF / PESO)',
      isBio: true,
      suggested: true,
    },
    {
      name: '5_Doppler_Arteria_Umbilical.jpg',
      title: 'DOPPLER ARTÉRIA UMBILICAL',
      isBio: false,
      suggested: false,
    },
    {
      name: '6_Polo_Cefalico_Cerebelo.jpg',
      title: 'CEREBELO / CISTERNA MAGNA',
      isBio: false,
      suggested: false,
    },
  ]

  for (let i = 0; i < sampleSpecs.length; i++) {
    const spec = sampleSpecs[i]
    const dataUrl = createSyntheticUltrasoundImage(spec.title, spec.isBio)
    const blob = await (await fetch(dataUrl)).blob()
    const file = new File([blob], spec.name, { type: 'image/jpeg' })
    const objectUrl = URL.createObjectURL(blob)

    images.push({
      id: `demo-img-${i + 1}`,
      file,
      name: spec.name,
      url: objectUrl,
      rotation: 0,
      isBiometry: spec.isBio,
      suggestedBiometry: spec.suggested,
      width: spec.isBio ? 1200 : 800,
      height: spec.isBio ? 700 : 465,
      sizeBytes: blob.size,
    })
  }

  return { report, images }
}

function createSyntheticUltrasoundImage(title: string, isBiometry: boolean): string {
  const canvas = document.createElement('canvas')
  canvas.width = isBiometry ? 1200 : 800
  canvas.height = isBiometry ? 700 : 465
  const ctx = canvas.getContext('2d')

  if (!ctx) return ''

  // Dark medical background
  ctx.fillStyle = '#0a0d14'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Ultrasound cone gradient simulation
  const centerX = canvas.width / 2
  const centerY = isBiometry ? 80 : 40
  const radius = canvas.height * 0.95

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(centerX, centerY)
  ctx.arc(centerX, centerY, radius, (Math.PI / 180) * 45, (Math.PI / 180) * 135, false)
  ctx.closePath()
  ctx.clip()

  const grad = ctx.createRadialGradient(centerX, centerY, 50, centerX, centerY + 200, radius)
  grad.addColorStop(0, '#2d3748')
  grad.addColorStop(0.3, '#1a202c')
  grad.addColorStop(0.7, '#111827')
  grad.addColorStop(1, '#05070a')

  ctx.fillStyle = grad
  ctx.fill()

  // Synthetic anatomical echogenic grain & contours
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)'
  ctx.lineWidth = 2
  for (let r = 100; r < radius; r += 70) {
    ctx.beginPath()
    ctx.arc(centerX, centerY, r, (Math.PI / 180) * 55, (Math.PI / 180) * 125)
    ctx.stroke()
  }

  // Draw some organic echogenic shapes
  ctx.fillStyle = 'rgba(230, 240, 255, 0.35)'
  ctx.beginPath()
  ctx.ellipse(centerX - 40, centerY + 180, 70, 50, Math.PI / 6, 0, 2 * Math.PI)
  ctx.fill()

  ctx.fillStyle = 'rgba(200, 220, 255, 0.45)'
  ctx.beginPath()
  ctx.ellipse(centerX + 60, centerY + 220, 90, 60, -Math.PI / 8, 0, 2 * Math.PI)
  ctx.fill()

  if (isBiometry) {
    // Caliper measurement crosshairs & table overlay
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 4])

    // Crosshair 1 (DBP)
    ctx.beginPath()
    ctx.moveTo(centerX - 100, centerY + 170)
    ctx.lineTo(centerX + 80, centerY + 170)
    ctx.stroke()

    // Crosshair 2 (OFD)
    ctx.beginPath()
    ctx.moveTo(centerX - 10, centerY + 100)
    ctx.lineTo(centerX - 10, centerY + 240)
    ctx.stroke()
    ctx.setLineDash([])

    // Measurement data overlay box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)'
    ctx.fillRect(40, 40, 360, 220)
    ctx.strokeStyle = '#0284c7'
    ctx.lineWidth = 1
    ctx.strokeRect(40, 40, 360, 220)

    ctx.fillStyle = '#38bdf8'
    ctx.font = 'bold 16px monospace'
    ctx.fillText('BIOMETRIA FETAL (HADLOCK)', 55, 70)

    ctx.fillStyle = '#f8fafc'
    ctx.font = '13px monospace'
    ctx.fillText('1 DBP : 60.0 mm  [24w3d]', 55, 105)
    ctx.fillText('2 CC  : 224.0 mm [24w2d]', 55, 135)
    ctx.fillText('3 CA  : 198.0 mm [24w1d]', 55, 165)
    ctx.fillText('4 CF  : 43.5 mm  [24w2d]', 55, 195)
    ctx.fillText('5 EFW : 685 g    [p52%]', 55, 225)
  }

  ctx.restore()

  // On-screen Hospital Telemetry Header
  ctx.fillStyle = '#f8fafc'
  ctx.font = 'bold 14px sans-serif'
  ctx.fillText('CLÍNICA DE DIAGNÓSTICO • US OBSTÉTRICO', 25, 30)

  ctx.fillStyle = '#94a3b8'
  ctx.font = '12px sans-serif'
  ctx.fillText(`MI 0.9  TIS 0.3  F: 3.5MHz  GAIN: 54dB  DR: 65`, 25, 48)

  // Bottom caption bar
  ctx.fillStyle = 'rgba(0, 0, 0, 0.75)'
  ctx.fillRect(0, canvas.height - 36, canvas.width, 36)

  ctx.fillStyle = isBiometry ? '#facc15' : '#38bdf8'
  ctx.font = 'bold 13px sans-serif'
  ctx.fillText(title, 25, canvas.height - 14)

  return canvas.toDataURL('image/jpeg', 0.9)
}

/**
 * Helper to build a realistic base DOCX for demo mode
 */
async function createDemoDocxArrayBuffer(
  paragraphs: string[],
  pData: {
    patientName: string
    examDate: string
    examType: string
    doctorName: string
    crm: string
    gestationalAge: string
  },
): Promise<ArrayBuffer> {
  const zip = new JSZip()

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
</Types>`,
  )

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  )

  zip.file(
    'word/_rels/document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rIdH1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
  <Relationship Id="rIdF1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>`,
  )

  // Header
  zip.file(
    'word/header1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr>
      <w:jc w:val="center"/>
      <w:spacing w:after="100"/>
    </w:pPr>
    <w:r>
      <w:rPr>
        <w:b/>
        <w:color w:val="0D7C9E"/>
        <w:sz w:val="26"/>
      </w:rPr>
      <w:t>CENTRO DE DIAGNÓSTICO POR IMAGEM</w:t>
    </w:r>
  </w:p>
  <w:p>
    <w:pPr>
      <w:jc w:val="center"/>
      <w:spacing w:after="200"/>
      <w:pBdr>
        <w:bottom w:val="single" w:sz="12" w:space="4" w:color="0D7C9E"/>
      </w:pBdr>
    </w:pPr>
    <w:r>
      <w:rPr>
        <w:color w:val="666666"/>
        <w:sz w:val="18"/>
      </w:rPr>
      <w:t>Ultrassonografia Geral e Obstétrica de Alta Resolução</w:t>
    </w:r>
  </w:p>
</w:hdr>`,
  )

  // Footer
  zip.file(
    'word/footer1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr>
      <w:jc w:val="center"/>
      <w:pBdr>
        <w:top w:val="single" w:sz="6" w:space="4" w:color="CCCCCC"/>
      </w:pBdr>
    </w:pPr>
    <w:r>
      <w:rPr>
        <w:sz w:val="16"/>
        <w:color w:val="888888"/>
      </w:rPr>
      <w:t>Laudo emitido eletronicamente • Sistema Montador de Laudos de Ultrassonografia</w:t>
    </w:r>
  </w:p>
</w:ftr>`,
  )

  // Document XML with patient box and clinical paragraphs
  let docBodyContent = `
    <w:tbl>
      <w:tblPr>
        <w:tblW w:w="0" w:type="auto"/>
        <w:tblBorders>
          <w:top w:val="single" w:sz="6" w:space="0" w:color="D1D5DB"/>
          <w:left w:val="single" w:sz="6" w:space="0" w:color="D1D5DB"/>
          <w:bottom w:val="single" w:sz="6" w:space="0" w:color="D1D5DB"/>
          <w:right w:val="single" w:sz="6" w:space="0" w:color="D1D5DB"/>
          <w:insideH w:val="none"/>
          <w:insideV w:val="none"/>
        </w:tblBorders>
        <w:tblCellMar>
          <w:top w:w="120" w:type="dxa"/>
          <w:left w:w="160" w:type="dxa"/>
          <w:bottom w:w="120" w:type="dxa"/>
          <w:right w:w="160" w:type="dxa"/>
        </w:tblCellMar>
      </w:tblPr>
      <w:tr>
        <w:tc>
          <w:tcPr>
            <w:shd w:val="clear" w:color="auto" w:fill="F8FAFC"/>
          </w:tcPr>
          <w:p>
            <w:r><w:rPr><w:b/><w:color w:val="0D7C9E"/><w:sz w:val="18"/></w:rPr><w:t>DADOS DO PACIENTE E DO EXAME</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:rPr><w:b/><w:sz w:val="18"/></w:rPr><w:t>Paciente: </w:t></w:r>
            <w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>${pData.patientName}</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:rPr><w:b/><w:sz w:val="18"/></w:rPr><w:t>Exame: </w:t></w:r>
            <w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>${pData.examType}    </w:t></w:r>
            <w:r><w:rPr><w:b/><w:sz w:val="18"/></w:rPr><w:t>Data: </w:t></w:r>
            <w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>${pData.examDate}</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:rPr><w:b/><w:sz w:val="18"/></w:rPr><w:t>Médico: </w:t></w:r>
            <w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>${pData.doctorName} (${pData.crm})    </w:t></w:r>
            <w:r><w:rPr><w:b/><w:sz w:val="18"/></w:rPr><w:t>I.G.: </w:t></w:r>
            <w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>${pData.gestationalAge}</w:t></w:r>
          </w:p>
        </w:tc>
      </w:tr>
    </w:tbl>
    <w:p>
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="200" w:after="160"/>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:b/>
          <w:color w:val="0D7C9E"/>
          <w:sz w:val="22"/>
        </w:rPr>
        <w:t>LAUDO DO EXAME</w:t>
      </w:r>
    </w:p>
  `

  for (const para of paragraphs) {
    const isHeading =
      para.startsWith('INDICAÇÃO') ||
      para.startsWith('BIOMETRIA') ||
      para.startsWith('ESTUDO') ||
      para.startsWith('CONCLUSÃO')

    docBodyContent += `
      <w:p>
        <w:pPr>
          <w:spacing w:before="${isHeading ? '140' : '40'}" w:after="40" w:line="240" w:lineRule="auto"/>
        </w:pPr>
        <w:r>
          <w:rPr>
            ${isHeading ? '<w:b/><w:color w:val="0D7C9E"/><w:sz w:val="20"/>' : '<w:sz w:val="19"/>'}
          </w:rPr>
          <w:t>${para}</w:t>
        </w:r>
      </w:p>
    `
  }

  docBodyContent += `
    <w:p>
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="360" w:after="60"/>
      </w:pPr>
      <w:r>
        <w:rPr><w:b/><w:sz w:val="18"/></w:rPr>
        <w:t>_____________________________________________</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="20" w:after="20"/>
      </w:pPr>
      <w:r>
        <w:rPr><w:b/><w:sz w:val="18"/></w:rPr>
        <w:t>${pData.doctorName}</w:t>
      </w:r>
    </w:p>
    <w:p>
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="0" w:after="100"/>
      </w:pPr>
      <w:r>
        <w:rPr><w:color w:val="666666"/><w:sz w:val="16"/></w:rPr>
        <w:t>${pData.crm}</w:t>
      </w:r>
    </w:p>
  `

  const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${docBodyContent}
    <w:sectPr>
      <w:headerReference w:type="default" r:id="rIdH1"/>
      <w:footerReference w:type="default" r:id="rIdF1"/>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`

  zip.file('word/document.xml', docXml)

  return await zip.generateAsync({ type: 'arraybuffer' })
}
