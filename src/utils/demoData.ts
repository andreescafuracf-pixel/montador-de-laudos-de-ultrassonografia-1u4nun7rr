import { ExtractedDocxContent } from './docxProcessor'
import { ExamImage } from './imageUtils'

export async function createDemoReportAndImages(): Promise<{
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

  const report: ExtractedDocxContent = {
    rawText: paragraphs.join('\n'),
    htmlContent,
    paragraphs,
    tables: [],
    patientData,
    originalFileName: 'Modelo_Laudo_Obstetrico_Padrao.docx',
    hasHeader: true,
    hasFooter: true,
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
