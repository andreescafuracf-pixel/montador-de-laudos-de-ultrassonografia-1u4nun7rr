import { useState, useCallback } from 'react'
import { ExtractedDocxContent } from '@/utils/docxProcessor'
import { ExamImage, sanitizeFilename } from '@/utils/imageUtils'
import { generateDocxDocument } from '@/utils/docxGenerator'
import { generatePdfDocument } from '@/utils/pdfGenerator'
import { useToast } from '@/hooks/use-toast'

export interface GeneratedDocuments {
  docxBlob: Blob | null
  docxUrl: string | null
  docxFileName: string
  pdfBlob: Blob | null
  pdfUrl: string | null
  pdfFileName: string
}

export function useDocumentGenerator() {
  const [isGenerating, setIsGenerating] = useState(false)
  const [progressStage, setProgressStage] = useState<string>('')
  const [generatedDocs, setGeneratedDocs] = useState<GeneratedDocuments | null>(null)
  const { toast } = useToast()

  const generate = useCallback(
    async (template: ExtractedDocxContent | null, images: ExamImage[]): Promise<boolean> => {
      if (!template) {
        toast({
          title: 'Laudo Word não encontrado',
          description: 'Por favor, carregue o arquivo .docx com o laudo do exame.',
          variant: 'destructive',
        })
        return false
      }

      if (images.length === 0) {
        toast({
          title: 'Nenhuma imagem selecionada',
          description: 'Por favor, adicione as imagens do ultrassom antes de gerar.',
          variant: 'destructive',
        })
        return false
      }

      setIsGenerating(true)
      setProgressStage('Iniciando processamento seguro...')

      try {
        const patientNameClean = template.patientData.patientName.trim()
          ? sanitizeFilename(template.patientData.patientName.trim().toUpperCase())
          : 'PACIENTE'

        const baseName = `${patientNameClean} - ULTRASSONOGRAFIA`
        const docxFileName = `${baseName}.docx`
        const pdfFileName = `${baseName}.pdf`

        // Step 1: Generate DOCX
        setProgressStage('Gerando documento Word com layout original...')
        await new Promise((r) => setTimeout(r, 200))
        const docxBlob = await generateDocxDocument(template, images)
        const docxUrl = URL.createObjectURL(docxBlob)

        // Step 2: Generate PDF
        setProgressStage('Convertendo e montando documento PDF...')
        await new Promise((r) => setTimeout(r, 200))
        const pdfBlob = await generatePdfDocument(template, images)
        const pdfUrl = URL.createObjectURL(pdfBlob)

        setGeneratedDocs({
          docxBlob,
          docxUrl,
          docxFileName,
          pdfBlob,
          pdfUrl,
          pdfFileName,
        })

        toast({
          title: 'Documentos gerados com sucesso!',
          description: 'Seu laudo em Word (.docx) e PDF (.pdf) estão prontos para download.',
        })

        return true
      } catch (err: any) {
        console.error('Erro na geração dos documentos:', err)
        toast({
          title: 'Erro ao gerar documentos',
          description:
            err.message || 'Houve uma falha inesperada durante a montagem dos documentos.',
          variant: 'destructive',
        })
        return false
      } finally {
        setIsGenerating(false)
        setProgressStage('')
      }
    },
    [toast],
  )

  const downloadFile = useCallback((url: string, filename: string) => {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }, [])

  const clearGenerated = useCallback(() => {
    if (generatedDocs?.docxUrl) URL.revokeObjectURL(generatedDocs.docxUrl)
    if (generatedDocs?.pdfUrl) URL.revokeObjectURL(generatedDocs.pdfUrl)
    setGeneratedDocs(null)
  }, [generatedDocs])

  return {
    isGenerating,
    progressStage,
    generatedDocs,
    generate,
    downloadFile,
    clearGenerated,
  }
}
