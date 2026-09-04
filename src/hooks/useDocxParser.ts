import { useState, useCallback } from 'react'
import { parseDocxFile, ExtractedDocxContent } from '@/utils/docxProcessor'
import { useToast } from '@/hooks/use-toast'

export function useDocxParser() {
  const [report, setReport] = useState<ExtractedDocxContent | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const parseFile = useCallback(
    async (file: File): Promise<ExtractedDocxContent | null> => {
      if (!file) {
        return null
      }

      const fileNameLower = (file.name || '').toLowerCase()
      const fileType = (file.type || '').toLowerCase()

      const isPdf =
        fileNameLower.endsWith('.pdf') ||
        fileType === 'application/pdf' ||
        fileType === 'application/x-pdf'

      if (isPdf) {
        const errorDesc =
          'O envio em PDF não é suportado para evitar falhas no laudo médico. Por favor, envie o laudo em formato Word (.docx ou .doc).'
        setError(errorDesc)
        toast({
          title: 'Envie o laudo em Word (.docx)',
          description: errorDesc,
          variant: 'destructive',
        })
        return null
      }

      const isDocx =
        fileNameLower.endsWith('.docx') ||
        fileType.includes('wordprocessingml') ||
        fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      const isDoc = fileNameLower.endsWith('.doc') || fileType === 'application/msword'

      if (!isDocx && !isDoc) {
        const errorDesc = `Arquivo "${file.name}" não é suportado. Por favor, selecione um laudo em formato Word (.docx ou .doc).`
        setError(errorDesc)
        toast({
          title: 'Formato não suportado',
          description: errorDesc,
          variant: 'destructive',
        })
        return null
      }

      if (isDoc && !isDocx) {
        toast({
          title: 'Formato .doc detectado',
          description: 'Para melhor fidelidade visual, recomendamos salvar como .docx no Word.',
          variant: 'default',
        })
      }

      setIsLoading(true)
      setError(null)
      setLoadingMessage('Processando arquivo Word...')

      try {
        console.info(
          `[useDocxParser] Iniciando extração do laudo Word: ${file.name} (${file.size} bytes)`,
        )
        const result = await parseDocxFile(file)

        if (!result) {
          throw new Error('Não foi possível obter dados a partir do arquivo fornecido.')
        }

        setReport(result)
        toast({
          title: 'Laudo Word carregado com sucesso!',
          description: `Arquivo: ${file.name} (${result.paragraphs.length} parágrafos identificados)`,
        })
        return result
      } catch (err: any) {
        console.error('[useDocxParser] Falha detalhada ao processar arquivo Word:', {
          fileName: file?.name,
          fileSize: file?.size,
          fileType: file?.type,
          errorObject: err,
          errorMessage: err?.message,
          errorStack: err?.stack,
        })

        const friendlyMsg =
          'O arquivo Word não pôde ser lido. Verifique se o arquivo é um documento Word válido (.docx) e tente novamente.'

        setError(friendlyMsg)
        toast({
          title: 'Erro ao processar laudo Word',
          description: friendlyMsg,
          variant: 'destructive',
        })
        return null
      } finally {
        setIsLoading(false)
        setLoadingMessage('')
      }
    },
    [toast],
  )

  const clearReport = useCallback(() => {
    setReport(null)
    setError(null)
  }, [])

  const updatePatientData = useCallback((field: string, value: string) => {
    setReport((prev) => {
      if (!prev) return null
      return {
        ...prev,
        patientData: {
          ...prev.patientData,
          [field]: value,
        },
      }
    })
  }, [])

  return {
    report,
    isLoading,
    loadingMessage,
    error,
    parseFile,
    clearReport,
    updatePatientData,
    setReport,
  }
}
