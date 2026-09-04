import { describe, it, expect } from 'vitest'
import { generateDocxDocument } from './docxGenerator'
import { ExtractedDocxContent } from './docxProcessor'
import { ExamImage } from './imageUtils'
import JSZip from 'jszip'

describe('docxGenerator - Montagem de Laudo Word e fotos', () => {
  it('gera DOCX com cabeçalho, dados da paciente e fotos do exame com biometria', async () => {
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
      originalFileName: 'Modelo_Laudo.docx',
      hasHeader: true,
      hasFooter: true,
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

    // Verifica se as imagens do exame foram adicionadas na pasta media/
    expect(zip.file('word/media/image_exam_1.jpg')).not.toBeNull()
    expect(zip.file('word/media/image_exam_2.jpg')).not.toBeNull()

    // Verifica o document.xml
    const docXml = await zip.file('word/document.xml')?.async('string')
    expect(docXml).toBeDefined()
    expect(docXml).toContain('DOCUMENTAÇÃO FOTOGRÁFICA DO EXAME')
    expect(docXml).toContain('FULANA DE TAL')
  })

  it('funciona corretamente quando template possui originalFileArrayBuffer com tabelas e múltiplos sectPr', async () => {
    const dummyPhotoData = 'data:image/jpeg;base64,' + btoa('dummy-ultrasound-photo-binary')

    // Cria um docx zip com múltiplos sectPr (incluindo em tabelas e parágrafos)
    const zipSource = new JSZip()
    const docXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:body>
        <w:p><w:r><w:t>Paciente Teste</w:t></w:r></w:p>
        <w:tbl>
          <w:tr><w:tc><w:p><w:pPr><w:sectPr><w:headerReference/></w:sectPr></w:pPr></w:tc></w:tr>
        </w:tbl>
        <w:p><w:pPr><w:sectPr><w:type w:val="nextPage"/></w:sectPr></w:pPr><w:r><w:t>Seção 2</w:t></w:r></w:p>
        <w:sectPr>
          <w:pgSz w:w="11906" w:h="16838"/>
        </w:sectPr>
      </w:body>
    </w:document>`

    zipSource.file('word/document.xml', docXml)
    zipSource.file(
      'word/_rels/document.xml.rels',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
    </Relationships>`,
    )
    zipSource.file(
      '[Content_Types].xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
    <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="xml" ContentType="application/xml"/>
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
    </Types>`,
    )

    const sourceArrayBuffer = await zipSource.generateAsync({ type: 'arraybuffer' })

    const templateWithBuffer: ExtractedDocxContent = {
      rawText: 'Paciente Teste',
      htmlContent: '<p>Paciente Teste</p>',
      paragraphs: ['Paciente Teste'],
      tables: [],
      patientData: {
        patientName: 'TESTE MULTIPLO SECTPR',
        examDate: '15/03/2025',
        examType: 'ULTRASSONOGRAFIA',
        doctorName: 'Dr. Teste',
        crm: '123',
        gestationalAge: '20 semanas',
      },
      originalFileName: 'Exame_Multiplo_SectPr.docx',
      originalFileArrayBuffer: sourceArrayBuffer,
      hasHeader: false,
      hasFooter: false,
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
        file: new File([], 'biometria.jpg'),
        name: 'biometria.jpg',
        url: dummyPhotoData,
        rotation: 0,
        isBiometry: true,
        suggestedBiometry: true,
        width: 1200,
        height: 700,
        sizeBytes: 2000,
      },
    ]

    // Não deve lançar NotFoundError ("Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node")
    const docxBlob = await generateDocxDocument(templateWithBuffer, mockImages)
    expect(docxBlob).toBeDefined()
    expect(docxBlob.size).toBeGreaterThan(0)
  })
})
