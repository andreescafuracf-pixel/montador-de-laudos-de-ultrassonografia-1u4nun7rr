import { useState, useCallback } from 'react'
import { parseDocxFile, ExtractedDocxContent } from '@/utils/docxProcessor'
import { parsePdfFile } from '@/utils/pdfProcessor'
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
      const isDocx =
        fileNameLower.endsWith('.docx') ||
        fileType.includes('wordprocessingml') ||
        fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      const isDoc = fileNameLower.endsWith('.doc') || fileType === 'application/msword'

      if (!isDocx && !isDoc && !isPdf) {
        const errorDesc = `Arquivo "${file.name}" não é suportado. Por favor, selecione um laudo em .docx, .doc ou .pdf.`
        setError(errorDesc)
        toast({
          title: 'Formato não suportado',
          description: errorDesc,
          variant: 'destructive',
        })
        return null
      }

      if (isDoc && !isDocx && !isPdf) {
        toast({
          title: 'Formato .doc legado detectado',
          description: 'Para melhor fidelidade visual, recomendamos salvar como .docx no Word.',
          variant: 'default',
        })
      }

      setIsLoading(true)
      setError(null)
      setLoadingMessage(isPdf ? 'Lendo PDF do laudo...' : 'Processando arquivo Word...')

      try {
        let result: ExtractedDocxContent

        if (isPdf) {
          // Enforce a strict 30s timeout safety net on parsing PDF so it can NEVER get permanently stuck
          console.info(
            `[useDocxParser] Iniciando extração do laudo PDF: ${file.name} (${file.size} bytes)`,
          )
          const parsePromise = parsePdfFile(file)
          const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(
              () =>
                reject(
                  new Error(
                    'Tempo de processamento esgotado (30s) ao ler o PDF. O arquivo pode estar corrompido ou protegido.',
                  ),
                ),
              30000,
            ),
          )

          result = await Promise.race([parsePromise, timeoutPromise])
        } else {
          console.info(
            `[useDocxParser] Iniciando extração do laudo Word: ${file.name} (${file.size} bytes)`,
          )
          result = await parseDocxFile(file)
        }

        if (!result) {
          throw new Error('Não foi possível obter dados a partir do arquivo fornecido.')
        }

        setReport(result)
        toast({
          title: isPdf
            ? 'Laudo em PDF processado com sucesso!'
            : 'Laudo Word carregado com sucesso!',
          description: `Arquivo: ${file.name} (${result.paragraphs.length} parágrafos identificados)`,
        })
        return result
      } catch (err: any) {
        // Detailed console diagnostics with full error object and stack trace
        console.error('[useDocxParser] Falha detalhada ao processar arquivo:', {
          fileName: file?.name,
          fileSize: file?.size,
          fileType: file?.type,
          isPdf,
          errorObject: err,
          errorMessage: err?.message,
          errorStack: err?.stack,
        })

        const rawMsg = err?.message || ''
        let friendlyMsg = rawMsg

        if (isPdf) {
          friendlyMsg =
            rawMsg.includes('Não foi possível') ||
            rawMsg.includes('Tempo de processamento') ||
            rawMsg.includes('Falha na leitura')
              ? rawMsg
              : `Não foi possível processar o arquivo PDF (${rawMsg || 'Falha de leitura'}). Verifique o arquivo e tente novamente.`
        } else {
          friendlyMsg =
            'O arquivo Word não pôde ser lido. Verifique se o arquivo é válido e tente novamente.'
        }

        setError(friendlyMsg)
        toast({
          title: 'Erro ao processar laudo',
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
