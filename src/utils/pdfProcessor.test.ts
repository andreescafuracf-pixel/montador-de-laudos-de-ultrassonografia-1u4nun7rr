import { describe, it, expect } from 'vitest'
import { parsePdfFile } from './pdfProcessor'

describe('pdfProcessor', () => {
  it('rejeita imediatamente arquivos vazios (0 bytes)', async () => {
    const emptyFile = new File([new Uint8Array(0)], 'vazio.pdf', {
      type: 'application/pdf',
    })

    await expect(parsePdfFile(emptyFile)).rejects.toThrow('vazio (0 bytes)')
  })

  it('extrai dados via fallback nativo quando pdfjs não interpreta streams padrão', async () => {
    // Um PDF sintético simples com objeto de stream de texto
    const simplePdf = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length 120 >>
stream
BT
/F1 12 Tf
72 712 Td
(PACIENTE: MARIA APARECIDA DA SILVA) Tj
0 -20 Td
(INDICAÇÃO: EXAME DE ROTINA) Tj
0 -20 Td
(CONCLUSÃO: EXAME NORMAL) Tj
ET
endstream
endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer
<< /Size 5 /Root 1 0 R >>
startxref
380
%%EOF`

    const file = new File([simplePdf], 'laudo_teste.pdf', {
      type: 'application/pdf',
    })

    const result = await parsePdfFile(file)
    expect(result).toBeDefined()
    expect(result.originalFileName).toBe('laudo_teste.pdf')
    expect(result.paragraphs.length).toBeGreaterThan(0)
    expect(result.rawText).toContain('MARIA APARECIDA')
    expect(result.patientData.patientName).toContain('MARIA APARECIDA')
    expect(result.isPdfSource).toBe(true)
  })
})
