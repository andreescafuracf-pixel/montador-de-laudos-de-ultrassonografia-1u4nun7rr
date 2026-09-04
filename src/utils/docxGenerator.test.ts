import { describe, it, expect } from 'vitest'
import { generateDocxDocument } from './docxGenerator'
import { ExtractedDocxContent } from './docxProcessor'
import { ExamImage } from './imageUtils'
import JSZip from 'jszip'

describe('docxGenerator - Preservação de PDF e fotos', () => {
  it('gera DOCX com as 2 folhas do PDF preservadas como imagens no início seguidas pelas fotos', async () => {
    // Simula as 2 páginas renderizadas do PDF
    const dummyPage1Data = 'data:image/jpeg;base64,' + btoa('dummy-page-1-binary-jpeg-data')
    const dummyPage2Data = 'data:image/jpeg;base64,' + btoa('dummy-page-2-binary-jpeg-data')
    const dummyPhotoData = 'data:image/jpeg;base64,' + btoa('dummy-ultrasound-photo-binary')

    const template: ExtractedDocxContent = {
      rawText: 'PACIENTE: FULANA DE TAL\nDATA: 10/10/2025\nULTRASSONOGRAFIA OBSTÉTRICA',
      htmlContent: '<p>PACIENTE: FULANA DE TAL</p>',
      paragraphs: ['PACIENTE: FULANA DE TAL', 'DATA: 10/10/2025'],
      tables: [],
      patientData: {
        patientName: 'FULANA DE TAL',
        examDate: '10/10/2025',
        examType: 'ULTRASSONOGRAFIA OBSTÉTRICA',
        doctorName: 'Dr. Teste',
        crm: 'CRM/SP 12345',
        gestationalAge: '20 semanas',
      },
      originalFileName: 'Laudo_2_Folhas.pdf',
      hasHeader: false,
      hasFooter: false,
      isPdfSource: true,
      pdfPages: [
        {
          pageNumber: 1,
          dataUrl: dummyPage1Data,
          width: 1240,
          height: 1754,
          aspectRatio: 1240 / 1754,
        },
        {
          pageNumber: 2,
          dataUrl: dummyPage2Data,
          width: 1240,
          height: 1754,
          aspectRatio: 1240 / 1754,
        },
      ],
    }

    const mockImages: ExamImage[] = [
      {
        id: 'img-1',
        file: new File([], 'foto1.jpg'),
        name: 'foto1.jpg',
        url: dummyPhotoData,
        rotation: 0,
        isBiometry: false,
        suggestedBiometry: false,
        width: 800,
        height: 465,
        sizeBytes: 1000,
      },
      {
        id: 'img-2',
        file: new File([], 'medidas.jpg'),
        name: 'medidas.jpg',
        url: dummyPhotoData,
        rotation: 0,
        isBiometry: true,
        suggestedBiometry: true,
        width: 1200,
        height: 700,
        sizeBytes: 2000,
      },
    ]

    const docxBlob = await generateDocxDocument(template, mockImages)
    expect(docxBlob).toBeDefined()
    expect(docxBlob.size).toBeGreaterThan(0)

    // Descompacta o DOCX para validar conteúdo interno
    const arrayBuffer = await docxBlob.arrayBuffer()
    const zip = await JSZip.loadAsync(arrayBuffer)

    // Verifica se as duas folhas do PDF e as imagens do exame foram adicionadas na pasta media/
    expect(zip.file('word/media/pdf_page_1.jpg')).not.toBeNull()
    expect(zip.file('word/media/pdf_page_2.jpg')).not.toBeNull()
    expect(zip.file('word/media/image_exam_1.jpg')).not.toBeNull()
    expect(zip.file('word/media/image_exam_2.jpg')).not.toBeNull()

    // Verifica o document.xml
    const docXml = await zip.file('word/document.xml')?.async('string')
    expect(docXml).toBeDefined()
    expect(docXml).toContain('Folha 1 do Laudo Original')
    expect(docXml).toContain('Folha 2 do Laudo Original')
    expect(docXml).toContain('DOCUMENTAÇÃO FOTOGRÁFICA DO EXAME')
  })
})
