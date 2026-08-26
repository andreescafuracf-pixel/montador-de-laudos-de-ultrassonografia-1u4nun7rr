import JSZip from 'jszip'
import { ExtractedDocxContent } from './docxProcessor'
import { ExamImage, getRotatedImageDataUrl, dataUrlToUint8Array } from './imageUtils'

/**
 * Standard sizes required by the specification:
 * - Common images: 8.50 cm width x 4.94 cm height
 * - Biometry image: 18.46 cm width x 10.74 cm height
 *
 * In OpenXML WordprocessingML:
 * 1 cm = 360,000 EMUs (English Metric Units)
 * 8.50 cm = 3,060,000 EMUs
 * 4.94 cm = 1,778,400 EMUs
 * 18.46 cm = 6,645,600 EMUs
 * 10.74 cm = 3,866,400 EMUs
 */

const CM_TO_EMU = 360000

export async function generateDocxDocument(
  template: ExtractedDocxContent,
  images: ExamImage[],
): Promise<Blob> {
  // If we have original docx ArrayBuffer, we can use it as the visual model base!
  let zip: JSZip
  if (template.originalFileArrayBuffer) {
    zip = await JSZip.loadAsync(template.originalFileArrayBuffer)
  } else {
    // Generate clean base docx template
    zip = await createBlankDocxZip()
  }

  // Prepare images to be added into Word zip package
  const docRelsFile = zip.file('word/_rels/document.xml.rels')
  let relsXmlStr = docRelsFile ? await docRelsFile.async('string') : getDefaultDocRelsXml()
  const relsParser = new DOMParser()
  const relsDoc = relsParser.parseFromString(relsXmlStr, 'text/xml')
  const relationshipsNode =
    relsDoc.getElementsByTagName('Relationships')[0] || relsDoc.documentElement

  // Find max rId
  let maxRId = 10
  const relNodes = relationshipsNode.getElementsByTagName('Relationship')
  for (let i = 0; i < relNodes.length; i++) {
    const id = relNodes[i].getAttribute('Id') || ''
    const match = id.match(/rId(\d+)/)
    if (match) {
      maxRId = Math.max(maxRId, parseInt(match[1], 10))
    }
  }

  // Load document.xml
  const docXmlFile = zip.file('word/document.xml')
  let docXmlStr = docXmlFile ? await docXmlFile.async('string') : getDefaultDocumentXml()
  const docParser = new DOMParser()
  const docXml = docParser.parseFromString(docXmlStr, 'text/xml')
  const bodyNode = docXml.getElementsByTagName('w:body')[0]

  if (!bodyNode) {
    throw new Error('Formato do documento Word inválido.')
  }

  // Save sectPr (page setup/header/footer references)
  let sectPrNode: Element | null = null
  const existingSectPr = bodyNode.getElementsByTagName('w:sectPr')
  if (existingSectPr.length > 0) {
    sectPrNode = existingSectPr[existingSectPr.length - 1].cloneNode(true) as Element
  }

  // Add a Page Break before appending images
  const pageBreakXml = `
    <w:p xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:r>
        <w:br w:type="page"/>
      </w:r>
    </w:p>
  `
  const pageBreakNode = parseXmlFragment(pageBreakXml)
  if (existingSectPr.length > 0) {
    bodyNode.insertBefore(pageBreakNode, existingSectPr[existingSectPr.length - 1])
  } else {
    bodyNode.appendChild(pageBreakNode)
  }

  // Add heading for Exam Images
  const headingXml = `
    <w:p xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="120" w:after="160"/>
      </w:pPr>
      <w:r>
        <w:rPr>
          <w:rFonts w:ascii="Inter" w:hAnsi="Inter"/>
          <w:b/>
          <w:color w:val="0D7C9E"/>
          <w:sz w:val="24"/>
        </w:rPr>
        <w:t>DOCUMENTAÇÃO FOTOGRÁFICA DO EXAME</w:t>
      </w:r>
    </w:p>
  `
  const headingNode = parseXmlFragment(headingXml)
  if (existingSectPr.length > 0) {
    bodyNode.insertBefore(headingNode, existingSectPr[existingSectPr.length - 1])
  } else {
    bodyNode.appendChild(headingNode)
  }

  // Group images into pages / grid
  // Standard images: 2 per line, up to 4-6 per page depending on size
  // Biometry image: 1 full width (18.46cm x 10.74cm)
  let imageCounter = 0
  let itemsInCurrentRow: { rId: string; image: ExamImage; docPrId: number }[] = []

  for (let i = 0; i < images.length; i++) {
    const img = images[i]
    imageCounter++
    maxRId++
    const rId = `rIdImg${maxRId}`
    const docPrId = 1000 + imageCounter
    const imgFileName = `media/image_exam_${imageCounter}.jpg`

    // Render rotated image to base64 & bytes
    const isBiometry = img.isBiometry
    const targetW = isBiometry ? 1200 : 800
    const targetH = isBiometry ? 700 : 465
    const dataUrl = await getRotatedImageDataUrl(img, targetW, targetH)
    const u8arr = dataUrlToUint8Array(dataUrl)

    // Add media file into zip
    zip.file(`word/${imgFileName}`, u8arr)

    // Add relationship entry
    const relNode = relsDoc.createElement('Relationship')
    relNode.setAttribute('Id', rId)
    relNode.setAttribute(
      'Type',
      'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
    )
    relNode.setAttribute('Target', imgFileName)
    relationshipsNode.appendChild(relNode)

    if (isBiometry) {
      // Flush previous row if any
      if (itemsInCurrentRow.length > 0) {
        const rowNode = createStandardImageRowParagraph(itemsInCurrentRow)
        if (existingSectPr.length > 0) {
          bodyNode.insertBefore(rowNode, existingSectPr[existingSectPr.length - 1])
        } else {
          bodyNode.appendChild(rowNode)
        }
        itemsInCurrentRow = []
      }

      // Add biometry image paragraph
      const biometryNode = createBiometryImageParagraph(rId, docPrId, img.name, i + 1)
      if (existingSectPr.length > 0) {
        bodyNode.insertBefore(biometryNode, existingSectPr[existingSectPr.length - 1])
      } else {
        bodyNode.appendChild(biometryNode)
      }
    } else {
      itemsInCurrentRow.push({ rId, image: img, docPrId })
      if (itemsInCurrentRow.length === 2) {
        const rowNode = createStandardImageRowParagraph(itemsInCurrentRow)
        if (existingSectPr.length > 0) {
          bodyNode.insertBefore(rowNode, existingSectPr[existingSectPr.length - 1])
        } else {
          bodyNode.appendChild(rowNode)
        }
        itemsInCurrentRow = []
      }
    }
  }

  // Flush leftover standard images
  if (itemsInCurrentRow.length > 0) {
    const rowNode = createStandardImageRowParagraph(itemsInCurrentRow)
    if (existingSectPr.length > 0) {
      bodyNode.insertBefore(rowNode, existingSectPr[existingSectPr.length - 1])
    } else {
      bodyNode.appendChild(rowNode)
    }
  }

  // Put sectPr at the very end
  if (sectPrNode) {
    const finalSectPrs = bodyNode.getElementsByTagName('w:sectPr')
    while (finalSectPrs.length > 0) {
      bodyNode.removeChild(finalSectPrs[0])
    }
    bodyNode.appendChild(sectPrNode)
  }

  // Update [Content_Types].xml to ensure jpg extension is present
  const contentTypesFile = zip.file('[Content_Types].xml')
  if (contentTypesFile) {
    let ctStr = await contentTypesFile.async('string')
    if (!ctStr.includes('Extension="jpg"')) {
      ctStr = ctStr.replace(
        '</Types>',
        '<Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/></Types>',
      )
      zip.file('[Content_Types].xml', ctStr)
    }
  }

  // Serialize updated XMLs
  const serializer = new XMLSerializer()
  zip.file('word/_rels/document.xml.rels', serializer.serializeToString(relsDoc))
  zip.file('word/document.xml', serializer.serializeToString(docXml))

  // Generate output DOCX blob
  const docxBlob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    compression: 'DEFLATE',
  })

  return docxBlob
}

function parseXmlFragment(xmlStr: string): Node {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xmlStr, 'text/xml')
  return doc.documentElement
}

/**
 * Standard image row: 2 images of 8.50 cm x 4.94 cm with spacing
 */
function createStandardImageRowParagraph(
  items: { rId: string; image: ExamImage; docPrId: number }[],
): Node {
  const widthEmu = Math.round(8.5 * CM_TO_EMU) // 3060000
  const heightEmu = Math.round(4.94 * CM_TO_EMU) // 1778400

  let runsXml = ''
  items.forEach((item, idx) => {
    const marginSpacing = idx > 0 ? 'margin-left: 20px;' : ''
    runsXml += `
      <w:r xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
           xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
           xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
           xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
           xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="72000" distR="72000">
            <wp:extent cx="${widthEmu}" cy="${heightEmu}"/>
            <wp:effectExtent l="0" t="0" r="0" b="0"/>
            <wp:docPr id="${item.docPrId}" name="Imagem ${item.image.name}"/>
            <wp:cNvGraphicFramePr>
              <a:graphicFrameLocks noChangeAspect="1"/>
            </wp:cNvGraphicFramePr>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr>
                    <pic:cNvPr id="${item.docPrId}" name="${item.image.name}"/>
                    <pic:cNvPicPr>
                      <a:picLocks noChangeAspect="1"/>
                    </pic:cNvPicPr>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="${item.rId}"/>
                    <a:stretch>
                      <a:fillRect/>
                    </a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm>
                      <a:off x="0" y="0"/>
                      <a:ext cx="${widthEmu}" cy="${heightEmu}"/>
                    </a:xfrm>
                    <a:prstGeom prst="rect">
                      <a:avLst/>
                    </a:prstGeom>
                    <a:ln w="9525">
                      <a:solidFill>
                        <a:srgbClr val="CCCCCC"/>
                      </a:solidFill>
                    </a:ln>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    `
  })

  const pXml = `
    <w:p xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
         xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
         xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
         xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
         xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="80" w:after="80" w:line="240" w:lineRule="auto"/>
      </w:pPr>
      ${runsXml}
    </w:p>
  `

  return parseXmlFragment(pXml)
}

/**
 * Biometry image: 18.46 cm x 10.74 cm centered full width
 */
function createBiometryImageParagraph(
  rId: string,
  docPrId: number,
  name: string,
  index: number,
): Node {
  const widthEmu = Math.round(18.46 * CM_TO_EMU) // 6645600
  const heightEmu = Math.round(10.74 * CM_TO_EMU) // 3866400

  const pXml = `
    <w:p xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
         xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
         xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
         xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
         xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:pPr>
        <w:jc w:val="center"/>
        <w:spacing w:before="140" w:after="140"/>
      </w:pPr>
      <w:r>
        <w:drawing>
          <wp:inline distT="0" distB="0" distL="0" distR="0">
            <wp:extent cx="${widthEmu}" cy="${heightEmu}"/>
            <wp:effectExtent l="0" t="0" r="0" b="0"/>
            <wp:docPr id="${docPrId}" name="Biometria ${name}"/>
            <wp:cNvGraphicFramePr>
              <a:graphicFrameLocks noChangeAspect="1"/>
            </wp:cNvGraphicFramePr>
            <a:graphic>
              <a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr>
                    <pic:cNvPr id="${docPrId}" name="Biometria ${name}"/>
                    <pic:cNvPicPr>
                      <a:picLocks noChangeAspect="1"/>
                    </pic:cNvPicPr>
                  </pic:nvPicPr>
                  <pic:blipFill>
                    <a:blip r:embed="${rId}"/>
                    <a:stretch>
                      <a:fillRect/>
                    </a:stretch>
                  </pic:blipFill>
                  <pic:spPr>
                    <a:xfrm>
                      <a:off x="0" y="0"/>
                      <a:ext cx="${widthEmu}" cy="${heightEmu}"/>
                    </a:xfrm>
                    <a:prstGeom prst="rect">
                      <a:avLst/>
                    </a:prstGeom>
                    <a:ln w="19050">
                      <a:solidFill>
                        <a:srgbClr val="D4A843"/>
                      </a:solidFill>
                    </a:ln>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData>
            </a:graphic>
          </wp:inline>
        </w:drawing>
      </w:r>
    </w:p>
  `

  return parseXmlFragment(pXml)
}

function getDefaultDocRelsXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
}

function getDefaultDocumentXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`
}

async function createBlankDocxZip(): Promise<JSZip> {
  const zip = new JSZip()
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Default Extension="jpeg" ContentType="image/jpeg"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  )

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  )

  zip.file('word/document.xml', getDefaultDocumentXml())
  zip.file('word/_rels/document.xml.rels', getDefaultDocRelsXml())

  return zip
}
