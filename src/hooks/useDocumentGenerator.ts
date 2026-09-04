import { useState, useCallback } from 'react'
import { ExtractedDocxContent } from '@/utils/docxProcessor'
import { ExamImage, sanitizeFilename } from '@/utils/imageUtils'
import { generateDocxDocument } from '@/utils/docxGenerator'
import { useToast } from '@/hooks/use-toast'

export interface GeneratedDocuments {
  docxBlob: Blob | null
  docxUrl: string | null
  docxFileName: string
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

        // Generate DOCX with full fidelity (all original XML formatting, headers, footers and photos)
        const isPdf =
          template.isPdfSource ||
          (template.originalFileName && template.originalFileName.toLowerCase().endsWith('.pdf')) ||
          (template.pdfPages && template.pdfPages.length > 0)

        setProgressStage(
          isPdf
            ? `Montando Word: inserindo ${template.pdfPages?.length || 'as'} folhas do PDF original e diagramando fotos...`
            : 'Gerando documento Word com layout original e diagramando fotos...',
        )
        await new Promise((r) => setTimeout(r, 150))
        const docxBlob = await generateDocxDocument(template, images)
        const docxUrl = URL.createObjectURL(docxBlob)

        setGeneratedDocs({
          docxBlob,
          docxUrl,
          docxFileName,
        })

        toast({
          title: 'Laudo Word gerado com sucesso!',
          description: `O arquivo ${docxFileName} está pronto para download.`,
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
